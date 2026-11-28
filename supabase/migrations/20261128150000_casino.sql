-- =====================================================================
-- Casino en ligne (Blackjack, Poker) : 2 nouvelles tables, préfixe cas_
-- NON APPLIQUÉ : à valider par paaizen avant de l'envoyer sur Supabase.
-- Les tables sont fermées (RLS sans règle) : seule la fonction serveur
-- « casino » (supabase/functions/casino) y accède, avec la clé de service.
-- Aucune table existante n'est modifiée.
-- =====================================================================

create table public.cas_games (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind text not null check (kind in ('bj', 'pk')),
  host uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished', 'closed')),
  state jsonb not null,                       -- état complet de la partie (paquet compris : jamais envoyé tel quel)
  version int not null default 0,             -- évite que deux actions simultanées s'écrasent
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cas_players (
  game_id uuid not null references public.cas_games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (game_id, user_id)
);

create index cas_players_user on public.cas_players (user_id);
create index cas_games_status on public.cas_games (status);

alter table public.cas_games enable row level security;
alter table public.cas_players enable row level security;
revoke all on public.cas_games, public.cas_players from anon, authenticated;
