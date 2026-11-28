// =====================================================================
// Fonction serveur « casino » : Blackjack et Poker en ligne.
// Le moteur des règles (engine.js) est une copie exacte de casino-engine.js
// (le test tests/casino-engine.test.js vérifie qu'elles sont identiques).
// Le serveur garde le paquet et les cartes cachées : chaque joueur ne reçoit
// que ce qu'il a le droit de voir (E.view).
// Tables utilisées : cas_games, cas_players (supabase/migrations/…_casino.sql).
// =====================================================================
import "./engine.js";
import { createClient } from "npm:@supabase/supabase-js@2";

// deno-lint-ignore no-explicit-any
const E = (globalThis as any).KCASINO;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 6 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json({ ok: true });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: au } = await db.auth.getUser(token);
  const uid = au?.user?.id;
  if (!uid) return json({ error: "Connexion requise" }, 401);

  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { /* corps vide */ }
  const op = String(body.op || "");

  // deno-lint-ignore no-explicit-any
  const view = (g: any) => ({ id: g.id, view: { ...E.view(g.state, uid), code: g.code, host: g.host } });
  const load = async (id: unknown) => {
    const { data } = await db.from("cas_games").select("*").eq("id", String(id)).maybeSingle();
    if (!data || data.status === "closed") throw new E.GameError("Table introuvable");
    return data;
  };
  const member = async (id: string) => {
    const { data } = await db.from("cas_players").select("user_id").eq("game_id", id).eq("user_id", uid).maybeSingle();
    return !!data;
  };
  // applique une modification ; si quelqu'un d'autre a écrit entre-temps, on recharge et on recommence
  // deno-lint-ignore no-explicit-any
  const change = async (id: string, fn: (g: any) => void) => {
    for (let k = 0; k < 4; k++) {
      const g = await load(id);
      fn(g);
      const status = g.state.status === "lobby" || g.state.status === "playing" || g.state.status === "finished" ? g.state.status : "playing";
      const { data } = await db.from("cas_games")
        .update({ state: g.state, status: g.closed ? "closed" : status, version: g.version + 1, updated_at: new Date().toISOString() })
        .eq("id", id).eq("version", g.version).select("*").maybeSingle();
      if (data) return data;
    }
    throw new E.GameError("La table est très occupée, réessaie");
  };

  try {
    const { data: prof } = await db.from("profiles").select("pseudo, avatar_url").eq("id", uid).maybeSingle();
    const me = { id: uid, name: prof?.pseudo || "Joueur", av: prof?.avatar_url || null };

    if (op === "create") {
      const kind = body.kind === "pk" ? "pk" : "bj";
      // une seule table active à la fois : on ferme les salles d'attente qu'on avait ouvertes
      await db.from("cas_games").update({ status: "closed" }).eq("host", uid).eq("status", "lobby");
      const st = E.create(kind, body.opts || {});
      E.join(st, me);
      for (let k = 0; k < 6; k++) {
        const { data, error } = await db.from("cas_games").insert({ code: newCode(), kind, host: uid, status: "lobby", state: st }).select("*").single();
        if (data) {
          await db.from("cas_players").insert({ game_id: data.id, user_id: uid });
          return json(view(data));
        }
        if (error && !/duplicate/i.test(error.message)) throw error;
      }
      throw new E.GameError("Impossible de créer la table, réessaie");
    }

    if (op === "join") {
      const code = String(body.code || "").trim().toUpperCase();
      const { data: g } = await db.from("cas_games").select("*").eq("code", code).in("status", ["lobby", "playing"]).maybeSingle();
      if (!g) throw new E.GameError("Code inconnu ou partie terminée");
      if (await member(g.id)) return json(view(g));
      const ng = await change(g.id, (x) => E.join(x.state, me));
      await db.from("cas_players").insert({ game_id: g.id, user_id: uid });
      return json(view(ng));
    }

    if (op === "mine") {
      const kind = body.kind === "pk" ? "pk" : "bj";
      const { data: rows } = await db.from("cas_players").select("game_id, cas_games!inner(id, kind, status, created_at)")
        .eq("user_id", uid).eq("cas_games.kind", kind).in("cas_games.status", ["lobby", "playing"]).limit(1);
      if (!rows || !rows.length) return json({ view: null });
      return json(view(await load(rows[0].game_id)));
    }

    const id = String(body.id || "");
    if (!id || !(await member(id))) throw new E.GameError("Table introuvable");

    if (op === "get") {
      const g = await load(id);
      if (g.state.status === "playing") {
        const copy = structuredClone(g.state);
        if (E.tick(copy)) return json(view(await change(id, (x) => E.tick(x.state))));
      }
      return json(view(g));
    }
    if (op === "start" || op === "addbot" || op === "rmbot") {
      const g = await load(id);
      if (g.host !== uid) throw new E.GameError("Seul l’hôte peut faire ça");
      return json(view(await change(id, (x) => {
        if (op === "start") E.start(x.state);
        else if (op === "addbot") E.addBot(x.state);
        else E.removeBot(x.state, String(body.bot || ""));
      })));
    }
    if (op === "act") {
      return json(view(await change(id, (x) => {
        E.tick(x.state);
        E.act(x.state, uid, String(body.a || ""), body.v);
        E.tick(x.state);
      })));
    }
    if (op === "leave") {
      await change(id, (x) => {
        E.leave(x.state, uid);
        if (x.state.status === "lobby" && (x.host === uid || !x.state.players.length)) x.closed = true;
      });
      await db.from("cas_players").delete().eq("game_id", id).eq("user_id", uid);
      return json({ ok: true });
    }
    throw new E.GameError("Action inconnue");
  } catch (e) {
    if (e instanceof E.GameError) return json({ error: (e as Error).message }, 400);
    console.error(e);
    return json({ error: "Erreur du serveur" }, 500);
  }
});
