/* =====================================================================
   Kuroven Casino : Blackjack et Poker (Texas Hold'em) — affichage.
   Chargé à la demande par index.html (casEnter). Les règles sont dans
   supabase/functions/_shared/casino-engine.js (window.KCASINO).
   Style et animations repris de Ma Vie : salle, tapis ovale, joueurs autour
   de la table, anneau du minuteur, cartes qui volent depuis le sabot,
   annonces au centre, podium et confettis.
   Deux façons de jouer : contre des robots (tout se passe dans le navigateur)
   ou en ligne (fonction Supabase « casino », même moteur côté serveur).
   ===================================================================== */
(function(){
'use strict';
const E=window.KCASINO;
const KN={bj:'Blackjack',pk:'Poker'};
const SUIT={S:'♠',H:'♥',D:'♦',C:'♣'},RED={H:1,D:1};
const RK=r=>r==='T'?'10':r;

/* ---------------- Styles ---------------- */
const css=`
.kc-wrap{position:relative;margin:0 auto}
.kc-room{position:relative;overflow:hidden;border-radius:18px;padding:0!important;user-select:none;-webkit-user-select:none;--u:8px;--cw:calc(var(--u)*6)}
.kc-felt{position:absolute;left:3.5%;right:3.5%;top:5%;height:72%;border-radius:50%;border:calc(var(--u)*1.1) solid var(--edge);
  background:radial-gradient(circle,#ffffff10 1.5px,transparent 2px) 0 0/26px 26px,radial-gradient(ellipse at 50% 45%,var(--felt1) 0%,var(--felt2) 55%,var(--felt3) 100%);
  box-shadow:inset 0 0 calc(var(--u)*5) #0007,0 calc(var(--u)*1) calc(var(--u)*3) #000a,0 0 calc(var(--u)*2.5) var(--glow)}
.kc-bj .kc-felt{top:-30%;height:100%;border-radius:0 0 50% 50%/0 0 60% 60%;border-top:0}
.kc-arc{position:absolute;left:22%;right:22%;top:30%;height:16%;pointer-events:none;opacity:.5}
.kc-arc text{fill:#ffffff;font:800 9px/1 var(--sans,system-ui);letter-spacing:.22em;text-transform:uppercase}
.kc-room .kc-x{position:absolute;translate:-50% -50%}
/* cartes */
.kc-c{position:relative;width:var(--cw);height:calc(var(--cw)*1.45);flex:none;perspective:600px;display:inline-block}
.kc-c .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .45s cubic-bezier(.2,.7,0,1)}
.kc-c .f,.kc-c .b{position:absolute;inset:0;backface-visibility:hidden;border-radius:calc(var(--cw)*.1);overflow:hidden;box-shadow:0 calc(var(--cw)*.04) calc(var(--cw)*.1) #0007}
.kc-c .f{background:#fbfbf8;color:#17171f;border:1px solid #d9dbe0}
.kc-c .f.r{color:#d62839}
.kc-c .f.img{border:0;background:#fff;border-radius:calc(var(--cw)*.075)}
.kc-c .f.img img{display:block;width:100%;height:100%;padding:3% 3.5%;box-sizing:border-box;pointer-events:none;-webkit-user-drag:none}
.kc-c .f i{position:absolute;font-style:normal;font-weight:800;font-family:var(--sans,system-ui);line-height:.9;text-align:center}
.kc-c .f .tl{left:7%;top:5%;font-size:calc(var(--cw)*.26)}
.kc-c .f .tl small{display:block;font-size:calc(var(--cw)*.2)}
.kc-c .f .br{right:7%;bottom:5%;font-size:calc(var(--cw)*.26);transform:rotate(180deg)}
.kc-c .f .br small{display:block;font-size:calc(var(--cw)*.2)}
.kc-c .f .ct{left:0;right:0;top:50%;translate:0 -50%;font-size:calc(var(--cw)*.62)}
.kc-c .f.pic .ct{font:800 calc(var(--cw)*.42)/1 var(--display,system-ui);}
.kc-c .f.pic .ct small{display:block;font-size:calc(var(--cw)*.32);margin-top:2%}
.kc-c .b{transform:rotateY(180deg);background:#f6f2e7;border:1px solid #00000040}
/* dos style gravure, une seule encre : le dessin (cartes/dos.svg) sert de masque, l'encre prend la couleur choisie dans Ma Vie */
.kc-c .b:before{content:"";position:absolute;inset:4.5% 5.5%;background:var(--vback,#23262d);-webkit-mask:url(cartes/dos.svg) center/100% 100% no-repeat;mask:url(cartes/dos.svg) center/100% 100% no-repeat}
.kc-c{container-type:size}
@container (max-width:72px){.kc-c .b:before{-webkit-mask-image:url(cartes/dos-petit.svg);mask-image:url(cartes/dos-petit.svg)}}
.kc-c.down .in{transform:rotateY(180deg)}
.kc-c.hi .f{box-shadow:0 0 0 calc(var(--cw)*.05) #ffd84a,0 0 calc(var(--cw)*.4) #ffd84a}
.kc-c.lo{filter:brightness(.55) saturate(.6)}
.kc-row{display:flex;justify-content:center;align-items:flex-end}
.kc-row .kc-c+.kc-c{margin-left:calc(var(--cw)*-.42)}
.kc-row.wide .kc-c+.kc-c{margin-left:calc(var(--cw)*.12)}
/* jetons */
.kc-chip{--cc:#2c5cc0;width:calc(var(--u)*2.6);height:calc(var(--u)*2.6);border-radius:50%;background:radial-gradient(circle,var(--cc) 52%,#fff 53% 60%,var(--cc) 61%);
  box-shadow:0 0 0 calc(var(--u)*.22) #fff inset,0 calc(var(--u)*.25) 0 #0006;border:calc(var(--u)*.3) dashed #ffffffcc;flex:none}
.kc-stk{display:flex;flex-direction:column-reverse;align-items:center}
.kc-stk .kc-chip+.kc-chip{margin-bottom:calc(var(--u)*-2.1)}
.kc-bet{display:flex;align-items:center;gap:calc(var(--u)*.6)}
.kc-bet b{font:800 max(11px,calc(var(--u)*1.35))/1 var(--sans,system-ui);color:#fff;background:#000a;border-radius:999px;padding:calc(var(--u)*.35) calc(var(--u)*.8);white-space:nowrap}
/* sièges */
.kc-seat{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.5);z-index:2;width:calc(var(--u)*17)}
.kc-pl{display:flex;align-items:center;gap:calc(var(--u)*.7);padding:calc(var(--u)*.5) calc(var(--u)*1) calc(var(--u)*.5) calc(var(--u)*.5);background:#0000006b;border:calc(var(--u)*.22) solid #ffffff22;border-radius:999px;color:#fff;max-width:100%;transition:border-color .2s,box-shadow .2s,opacity .3s}
.kc-seat.cur .kc-pl{border-color:#ffd84a;box-shadow:0 0 0 calc(var(--u)*.3) #ffd84a55,0 0 calc(var(--u)*3) #ffd84a55}
.kc-seat.me .kc-pl{background:#00000090}
.kc-seat.fold .kc-pl,.kc-seat.out .kc-pl{opacity:.45}
.kc-pl .g{min-width:0;line-height:1.1}
.kc-pl .g b{display:block;font:800 max(11px,calc(var(--u)*1.3))/1.15 var(--sans,system-ui);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:calc(var(--u)*9)}
.kc-pl .g small{display:block;font:800 max(10px,calc(var(--u)*1.15))/1.2 var(--sans,system-ui);color:#ffd84a}
.kc-ring{--p:0%;--rc:#ffd84a;border-radius:50%;padding:calc(var(--u)*.3);background:#ffffff26;display:inline-flex;flex:none}
.kc-ring.on{background:conic-gradient(var(--rc) var(--p),#ffffff26 0)}
.kc-ring.low{--rc:#ff5a4d}
.kc-ring .avi{width:calc(var(--u)*3.6);height:calc(var(--u)*3.6);font-size:calc(var(--u)*1.7);border:0}
.kc-ring .avi.bot{background:#4b5563}
.kc-tag{font:800 max(10px,calc(var(--u)*1.05))/1 var(--sans,system-ui);letter-spacing:.06em;text-transform:uppercase;padding:calc(var(--u)*.3) calc(var(--u)*.8);border-radius:999px;background:#17171fdd;color:#fff;border:1px solid #ffffff44;white-space:nowrap}
.kc-tag.w{background:#4a3b00f2;color:#ffe9a0;border-color:#ffd84a}
.kc-tag.l{background:#5a1410f0;color:#ffd0cb;border-color:#ff5a4d}
.kc-tag.a{background:#0e2450f0;color:#cfe0ff;border-color:#5aa2ff}
.kc-btn{position:absolute;width:calc(var(--u)*2.6);height:calc(var(--u)*2.6);border-radius:50%;background:#fff;color:#17171f;display:grid;place-items:center;font:800 max(10px,calc(var(--u)*1.2))/1 var(--display,system-ui);box-shadow:0 calc(var(--u)*.2) calc(var(--u)*.6) #0008;z-index:3;transition:left .8s cubic-bezier(.2,.7,0,1),top .8s cubic-bezier(.2,.7,0,1);translate:-50% -50%}
.kc-blind{font:800 max(9px,calc(var(--u)*.95))/1 var(--sans,system-ui);background:#2c5cc0;color:#fff;border-radius:999px;padding:calc(var(--u)*.25) calc(var(--u)*.6)}
.kc-blind.bb{background:#d8b45a;color:#17171f}
.kc-val{font:800 max(11px,calc(var(--u)*1.3))/1 var(--display,system-ui);background:#fff;color:#17171f;border-radius:999px;padding:calc(var(--u)*.35) calc(var(--u)*.8);box-shadow:0 calc(var(--u)*.2) calc(var(--u)*.6) #0008}
.kc-val.bust{background:#ff5a4d;color:#fff}.kc-val.bj{background:#ffd84a}
.kc-hands{display:flex;gap:calc(var(--u)*1.4);align-items:flex-end}
.kc-hand{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.45);border-radius:calc(var(--u)*1);padding:calc(var(--u)*.3);transition:box-shadow .2s}
.kc-hand.cur{box-shadow:0 0 0 calc(var(--u)*.25) #ffd84a99}
/* centre */
.kc-pot{display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.4);z-index:1}
.kc-pot b{font:800 max(12px,calc(var(--u)*1.5))/1 var(--sans,system-ui);color:#fff;background:#0009;border-radius:999px;padding:calc(var(--u)*.4) calc(var(--u)*1.1)}
.kc-slots{display:flex;gap:calc(var(--u)*.7)}
.kc-slot{width:var(--cw);height:calc(var(--cw)*1.45);border-radius:calc(var(--cw)*.1);border:2px dashed #ffffff33}
.kc-shoe{width:calc(var(--u)*9);height:calc(var(--u)*7);border-radius:calc(var(--u)*1.2);background:linear-gradient(#3a2a1a,#1d140b);box-shadow:0 calc(var(--u)*.5) calc(var(--u)*1.4) #000a;display:grid;place-items:center;rotate:-8deg}
.kc-shoe .kc-c{--cw:calc(var(--u)*5);rotate:90deg}
.kc-deck .kc-c{--cw:calc(var(--u)*4.4)}
.kc-dealer{display:flex;align-items:center;gap:calc(var(--u)*1)}
/* ===== Poker : table ovale, grandes photos ===== */
.kc-pk .kc-felt{left:10%;right:10%;top:14%;height:62%;border-radius:999px;border:calc(var(--u)*1.7) solid var(--edge);box-shadow:inset 0 0 calc(var(--u)*6) #0008,0 calc(var(--u)*1.4) calc(var(--u)*3.5) #000c,0 0 0 calc(var(--u)*.35) #0006,0 0 calc(var(--u)*4) var(--glow)}
.kc-pk .kc-line{position:absolute;inset:calc(var(--u)*2.4);border-radius:999px;border:2px solid #ffffff1f;pointer-events:none}
.kc-pk .kc-logo{position:absolute;left:50%;top:76%;translate:-50% -50%;font:800 max(10px,calc(var(--u)*1.1))/1 var(--display,system-ui);letter-spacing:.3em;text-transform:uppercase;color:#ffffff22;white-space:nowrap;pointer-events:none}
.kc-pk .kc-logs{display:none}
.kc-croup{position:absolute;left:50%;top:17.6%;translate:-50% -100%;z-index:1;pointer-events:none}
.kc-dimg{display:block;width:calc(var(--u)*11.5);height:auto;filter:brightness(.9) saturate(.85);-webkit-user-drag:none}
.kc-cimg{display:block;width:calc(var(--u)*7.6);height:calc(var(--u)*8.4);border-radius:calc(var(--u)*1.4) calc(var(--u)*1.4) calc(var(--u)*.6) calc(var(--u)*.6);background:#0000004d center top/cover no-repeat;box-shadow:0 calc(var(--u)*.6) calc(var(--u)*1.6) #000a;overflow:hidden;border:calc(var(--u)*.25) solid #ffffff2a}
.kc-cimg svg{width:100%;height:100%;display:block}
.kc-pk .kc-deck .kc-c{--cw:calc(var(--u)*3.6);rotate:12deg}
.kc-ps{width:auto;gap:0;z-index:3}
.kc-ps .kc-pl{flex-direction:column;gap:calc(var(--u)*.3);padding:calc(var(--u)*.4);border-radius:calc(var(--u)*1.2);background:#000000b8;width:calc(var(--u)*8.6);box-shadow:0 calc(var(--u)*.5) calc(var(--u)*1.4) #0009}
.kc-ps.me .kc-pl{width:calc(var(--u)*9.6)}
.kc-ps .nm{font:800 max(11px,calc(var(--u)*1.25))/1.1 var(--sans,system-ui);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kc-ps .ch{font:800 max(11px,calc(var(--u)*1.25))/1 var(--sans,system-ui);color:#ffd84a}
.kc-ps .kc-ring{border-radius:calc(var(--u)*1.1);padding:calc(var(--u)*.3)}
.kc-ps .kc-ring .avi{width:calc(var(--u)*6.8);height:calc(var(--u)*6.8);border-radius:calc(var(--u)*.75);font-size:calc(var(--u)*3)}
.kc-ps.me .kc-ring .avi{width:calc(var(--u)*7.8);height:calc(var(--u)*7.8)}
.kc-ps.fold .kc-pl,.kc-ps.out .kc-pl{opacity:.5;filter:grayscale(1)}
.kc-ps.winner .kc-pl{border-color:#ffd84a;box-shadow:0 0 0 calc(var(--u)*.3) #ffd84a77,0 0 calc(var(--u)*4) #ffd84a88}
.kc-act{position:absolute;left:50%;top:calc(var(--u)*-1.4);translate:-50% 0;font:800 max(10px,calc(var(--u)*1.05))/1 var(--sans,system-ui);letter-spacing:.05em;text-transform:uppercase;white-space:nowrap;padding:calc(var(--u)*.35) calc(var(--u)*.8);border-radius:999px;background:#17171f;color:#ffd84a;border:1px solid #ffd84a88;z-index:4}
.kc-act.l{color:#ffd0cb;background:#5a1410;border-color:#ff5a4d}
.kc-act.f{color:#c9ccd3;border-color:#ffffff44}
.kc-act.w{color:#17171f;background:#ffd84a;border-color:#ffd84a}
.kc-pc{display:flex;z-index:2}
.kc-pc .kc-c+.kc-c{margin-left:calc(var(--cw)*-.45)}
.kc-pc .kc-c:first-child{rotate:-7deg}.kc-pc .kc-c:last-child{rotate:7deg}
.kc-pc.me .kc-c+.kc-c{margin-left:calc(var(--cw)*-.3)}
.kc-pc.fold{opacity:.4}
.kc-mine{font:800 max(11px,calc(var(--u)*1.25))/1 var(--sans,system-ui);color:#fff;background:#0b1812d9;border:1px solid #ffd84a99;border-radius:999px;padding:calc(var(--u)*.45) calc(var(--u)*1.2);white-space:nowrap;z-index:2}
/* barre de commandes en bas */
.kc-pk .kc-ctl{bottom:1.5%;flex-direction:column;align-items:center;gap:calc(var(--u)*.8);max-width:98%}
.kc-pk .kc-ctl .msg{white-space:nowrap;padding:calc(var(--u)*.45) calc(var(--u)*1)}
/* barre d'actions : trois gros boutons, minuteur en haut */
.kc-bar{position:relative;display:flex;align-items:stretch;gap:calc(var(--u)*.6);padding:calc(var(--u)*.6);background:linear-gradient(#0d1317f2,#05080af2);border:1px solid #ffffff24;border-radius:calc(var(--u)*1.6);box-shadow:0 calc(var(--u)*.6) calc(var(--u)*2) #000b,inset 0 1px 0 #ffffff14;overflow:hidden;animation:kcbarin .45s var(--ease,ease) both}
.kc-tbar{position:absolute;left:0;right:0;top:0;height:3px;background:linear-gradient(90deg,#ffd84a,#ffb43a);transform-origin:left;transition:transform 1s linear;pointer-events:none}
.kc-tbar.low{background:#ff5a4d}
.kc-tip{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:2px;padding:0 calc(var(--u)*1) 0 calc(var(--u)*.6);color:#cfd5da;font:700 max(11px,calc(var(--u)*1.05))/1.15 var(--sans,system-ui);white-space:nowrap;border-right:1px solid #ffffff1c}
.kc-tip b{color:#fff;font-weight:800}
.kc-tip small{font:800 max(12px,calc(var(--u)*1.5))/1 var(--display,system-ui);color:#ffd84a}
.kc-tip small b{color:inherit}
.kc-a{--c:#2b3440;position:relative;display:flex;align-items:center;gap:calc(var(--u)*.7);min-width:calc(var(--u)*13);padding:calc(var(--u)*.9) calc(var(--u)*1.4);border:0;border-radius:calc(var(--u)*1.1);background:linear-gradient(180deg,color-mix(in srgb,var(--c) 92%,#fff),var(--c));color:#fff;cursor:pointer;font:800 max(12px,calc(var(--u)*1.35))/1 var(--sans,system-ui);white-space:nowrap;box-shadow:inset 0 1px 0 #ffffff33,0 calc(var(--u)*.3) 0 color-mix(in srgb,var(--c) 60%,#000);transition:transform .15s var(--ease,ease),filter .15s}
.kc-a:hover{filter:brightness(1.12);transform:translateY(-2px)}
.kc-a:active{transform:translateY(1px);box-shadow:inset 0 1px 0 #ffffff33}
.kc-a:focus-visible{outline:2px solid #fff;outline-offset:2px}
.kc-a svg{width:max(16px,calc(var(--u)*1.9));height:max(16px,calc(var(--u)*1.9));flex:none;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.kc-a b{flex:1;text-align:left}
.kc-a small{font:800 max(9px,calc(var(--u)*.85))/1 var(--sans,system-ui);opacity:.75;border:1px solid currentColor;border-radius:4px;padding:2px 4px}
.kc-a.fold{--c:#b3262f}
.kc-a.call{--c:#2559c4}
.kc-a.raise{--c:#e5b52e;color:#1b1503}
.kc-a.alt{--c:#3a4452}
.kc-a.violet{--c:#6a3fb5}
.kc-a:disabled{opacity:.4;cursor:default;filter:none;transform:none}
.kc-bar .kc-pick{gap:calc(var(--u)*.4);padding:0 calc(var(--u)*.4)}
.kc-bar .kc-pick .kc-chip{width:calc(var(--u)*3.9);height:calc(var(--u)*3.9)}
.kc-a.raise.on{box-shadow:0 0 0 2px #fff,0 0 calc(var(--u)*2) #ffd84a99}
/* fenêtre de relance */
.kc-rpop{position:absolute;right:1.5%;bottom:13%;z-index:8;width:calc(var(--u)*19);min-width:170px;display:flex;flex-direction:column;gap:calc(var(--u)*.8);padding:calc(var(--u)*1.1) calc(var(--u)*1.3);background:linear-gradient(#141b20f7,#0a0f12f7);border:1px solid #ffd84a55;border-radius:calc(var(--u)*1.4);box-shadow:0 calc(var(--u)*1) calc(var(--u)*3) #000c;color:#fff;animation:kcpop .35s var(--ease,ease) both}
.kc-rpop .hd{display:flex;flex-direction:column;align-items:flex-start;gap:4px;font:700 max(12px,calc(var(--u)*1.15))/1 var(--sans,system-ui);color:#cfd5da}
.kc-rpop .hd b{font:800 max(20px,calc(var(--u)*2.6))/1 var(--display,system-ui);color:#ffd84a}
.kc-rpop input{width:100%;accent-color:#ffd84a;margin:0;padding:0;height:auto;min-height:0;border:0;background:none}
.kc-rpop .pre{display:flex;flex-direction:column;gap:calc(var(--u)*.45)}
.kc-rpop .pre button{flex:1;font:800 max(11px,calc(var(--u)*1.05))/1 var(--sans,system-ui);background:#ffffff14;color:#fff;border:1px solid #ffffff33;border-radius:calc(var(--u)*.8);padding:calc(var(--u)*.6) 0;cursor:pointer}
.kc-rpop .pre button.on{background:#ffd84a;color:#17171f;border-color:#ffd84a}
.kc-rpop .ft{display:flex;flex-direction:column-reverse;gap:calc(var(--u)*.45)}
.kc-rpop .ft button{flex:1;font:800 max(12px,calc(var(--u)*1.2))/1 var(--sans,system-ui);border:0;border-radius:calc(var(--u)*.9);padding:calc(var(--u)*.8) 0;cursor:pointer}
.kc-rpop .ft small{font-weight:700;opacity:.6;margin-left:4px;font-size:.8em}
.kc-rpop .ft .no{background:#ffffff1a;color:#fff}
.kc-rpop .ft .ok{background:#ffd84a;color:#17171f}
@keyframes kcbarin{from{opacity:0;transform:translateY(12px)}}
@keyframes kcpop{from{opacity:0;transform:translateY(10px) scale(.97)}}
/* coucher : cartes jetées, effet tapis */
.kc-pc.gone{visibility:hidden}
.kc-vig{position:fixed;pointer-events:none;z-index:60;border-radius:0;box-shadow:inset 0 0 0 3px #ff5a4d,inset 0 0 calc(var(--u,9px)*14) #ff3b2fa0;animation:kcvig 1.5s ease-out both}
@keyframes kcvig{0%{opacity:0}15%{opacity:1}100%{opacity:0}}
/* téléphone en paysage : tout plus compact */
@media (max-height:520px){
  .kc-pk .kc-ctl{bottom:1%;gap:6px}
  .kc-pk .kc-ctl .msg{font-size:11px;padding:4px 8px}
  .kc-bar{padding:4px;gap:4px;border-radius:12px}
  .kc-tip{font-size:10px;padding:0 6px}.kc-tip small{font-size:12px}
  .kc-a{min-width:0;padding:6px 10px;font-size:11px;gap:5px;border-radius:9px}
  .kc-a svg{width:13px;height:13px}.kc-a small{display:none}
  .kc-rpop{width:150px;min-width:0;padding:6px 8px;gap:4px;bottom:15%}
  .kc-rpop .pre{display:grid;grid-template-columns:1fr 1fr}
  .kc-rpop .hd b{font-size:16px}.kc-rpop .pre button,.kc-rpop .ft button{font-size:10px;padding:5px 0}
  .kc-rpop .ft small{display:none}
  .kc-pk .kc-info .pill.me{display:none}
  .kc-pk .kc-info .pill,.kc-room .kc-util .btn{font-size:10px;padding:4px 8px}
  .kc-ps .nm,.kc-ps .ch{font-size:10px}
  .kc-act{font-size:9px;padding:2px 6px;top:-10px}
}
/* le lecteur de musique du site ne doit pas couvrir la barre d'actions */
body.kcon #kvlofi{top:calc(56px + env(safe-area-inset-top,0px));bottom:auto}
/* écran étroit (blackjack en portrait) : la barre passe sur deux lignes */
@media (max-width:699px){
  .kc-room .kc-ctl{left:2%;right:2%;translate:0 0;max-width:none}
  .kc-bar{flex-wrap:wrap;justify-content:center;padding:5px;gap:5px;border-radius:12px;width:100%;box-sizing:border-box}
  .kc-bar>*{flex-shrink:0}
  .kc-tip{border:0;flex-direction:row;align-items:center;gap:8px;font-size:11px}.kc-tip small{font-size:13px}
  .kc-a{min-width:0;padding:7px 11px;font-size:12px;gap:5px;border-radius:9px}
  .kc-a svg{width:14px;height:14px}.kc-a small{display:none}
  .kc-bar .kc-pick .kc-chip{width:34px;height:34px;font-size:10px}
}
/* téléphone tenu droit : on demande de le tourner */
.kc-rot{display:none}
@media (orientation:portrait) and (max-width:699px){
  .kc-pk .kc-rot{display:flex;position:absolute;inset:0;z-index:50;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;background:#07120df2;color:#fff;font:600 15px/1.4 var(--sans,system-ui)}
  .kc-pk .kc-rot svg{width:72px;height:72px;color:#ffd84a;animation:kcrot 2.4s var(--ease,ease) infinite}
  .kc-pk .kc-rot b{font:800 20px/1.2 var(--display,system-ui)}
}
@keyframes kcrot{0%,20%{rotate:0deg}55%,80%{rotate:-90deg}100%{rotate:0deg}}
@media(prefers-reduced-motion:reduce){.kc-rot svg,.kc-bar,.kc-rpop,.kc-vig{animation:none!important}.kc-tbar{transition:none}}
@media(max-width:699px){.kc-arc{left:4%;right:4%}}
.kc-info{position:absolute;left:1.2%;top:2%;z-index:5;display:flex;gap:calc(var(--u)*.8);align-items:center;flex-wrap:wrap}
.kc-info .pill{font:800 max(11px,calc(var(--u)*1.15))/1 var(--sans,system-ui);background:#000a;color:#fff;border:1px solid #ffffff33;border-radius:999px;padding:calc(var(--u)*.5) calc(var(--u)*1.1)}
.kc-info .pill.me{background:#ffd84a;color:#17171f;border-color:#ffd84a}
.kc-util{position:absolute;right:1.2%;top:2%;z-index:6;display:flex;gap:6px}
.kc-room .kc-util .btn{background:#000a;color:#fff;border-color:#ffffff44;font-size:max(11px,calc(var(--u)*1.05));padding:calc(var(--u)*.4) calc(var(--u)*1)}
.kc-logs{position:absolute;right:1.2%;bottom:2%;width:calc(var(--u)*19);max-height:calc(var(--u)*13);overflow:hidden;padding:calc(var(--u)*.4) calc(var(--u)*.8);background:#0a1410b8;border:1px solid #ffffff22;border-radius:calc(var(--u)*1);font:600 max(10px,calc(var(--u)*.95))/1.35 var(--sans,system-ui);color:#e8efe9;z-index:3}
.kc-logs div{border-bottom:1px solid #ffffff1a;padding:2px 0}
/* commandes */
.kc-ctl{position:absolute;left:50%;bottom:2.5%;translate:-50% 0;z-index:7;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.7);max-width:96%}
/* plein écran pendant la partie (comme Ma Vie sur téléphone) : la table prend tout l'écran */
body.kcon{overflow:hidden;overscroll-behavior:none}
body.kcon header.top,body.kcon #live,body.kcon #gcB,body.kcon #mtabs{display:none!important}
body.kcon main#v-bj,body.kcon main#v-pk{position:fixed;inset:0;max-width:none;margin:0;padding:0;z-index:10;overflow:hidden;background:#07120d}
body.kcon main#v-bj>.back,body.kcon main#v-bj>h1,body.kcon main#v-pk>.back,body.kcon main#v-pk>h1{display:none}
body.kcon #bjBody,body.kcon #pkBody,body.kcon .kc-wrap{position:absolute;inset:0}
body.kcon .kc-room{position:absolute;inset:0;border-radius:0}
body.kcon #bjMsg,body.kcon #pkMsg{position:fixed;left:50%;top:calc(56px + env(safe-area-inset-top,0px));translate:-50% 0;margin:0;z-index:90;min-height:0;background:#000d;color:#fff;padding:4px 14px;border-radius:12px;max-width:92vw;text-align:center}
body.kcon #bjMsg:empty,body.kcon #pkMsg:empty{display:none}
.kc-room .kc-util .btn.ic{padding:calc(var(--u)*.4) calc(var(--u)*.7);display:inline-flex;align-items:center}
@media(max-width:699px){.kc-room .kc-util .btn.ic{display:none}}
.kc-room .kc-util .btn.ic svg{width:max(14px,calc(var(--u)*1.5));height:max(14px,calc(var(--u)*1.5))}
.kc-room .kc-ctl .msg{min-height:0;margin:0;font:800 max(12px,calc(var(--u)*1.3))/1.3 var(--sans,system-ui);color:#fff;background:#0b1812e8;border:1px solid #ffffff33;border-radius:calc(var(--u)*1);padding:calc(var(--u)*.5) calc(var(--u)*1.4);text-align:center}
.kc-ctl .msg b{color:#ffd84a}
.kc-room .kc-ctl .btn.alt{background:#0b1812e0;color:#fff;border-color:#ffffff44}
.kc-room .kc-ctl .btn.alt:disabled{opacity:.45}
.kc-ctl .row{display:flex;gap:calc(var(--u)*.7);flex-wrap:wrap;justify-content:center;margin:0}
.kc-ctl .btn{font-size:max(13px,calc(var(--u)*1.4));padding:calc(var(--u)*.8) calc(var(--u)*1.8);box-shadow:0 calc(var(--u)*.4) calc(var(--u)*1.2) #0008}
.kc-ctl .btn.go{background:#ffd84a;border-color:#ffd84a;color:#17171f}
.kc-ctl .btn.red{background:#d12b2b;border-color:#d12b2b;color:#fff}
.kc-pick{display:flex;gap:calc(var(--u)*.8);align-items:center}
.kc-pick button{border:0;background:none;padding:0;cursor:pointer;transition:transform .2s cubic-bezier(.2,.7,0,1)}
.kc-pick button:hover{transform:translateY(-4px) scale(1.06)}
.kc-pick button:disabled{opacity:.35;cursor:default;transform:none}
.kc-pick .kc-chip{width:calc(var(--u)*4.6);height:calc(var(--u)*4.6);display:grid;place-items:center;font:800 max(10px,calc(var(--u)*1.25))/1 var(--sans,system-ui);color:#fff;text-shadow:0 1px 2px #000}
.kc-raise{display:flex;align-items:center;gap:calc(var(--u)*.7);background:#0b1812e8;border:1px solid #ffffff33;border-radius:999px;padding:calc(var(--u)*.4) calc(var(--u)*1);color:#fff;font:800 max(12px,calc(var(--u)*1.2))/1 var(--sans,system-ui)}
.kc-raise input{width:calc(var(--u)*16);accent-color:#ffd84a}
.kc-raise button{font:800 max(11px,calc(var(--u)*1.05))/1 var(--sans,system-ui);background:#ffffff1f;color:#fff;border:1px solid #ffffff44;border-radius:999px;padding:calc(var(--u)*.35) calc(var(--u)*.8);cursor:pointer}
/* effets */
.kc-fly{position:fixed;z-index:1250;pointer-events:none;will-change:transform;filter:drop-shadow(0 10px 14px #000a)}
.kc-flyc{position:fixed;z-index:1250;pointer-events:none;will-change:transform}
.kc-ann{position:fixed;translate:-50% -50%;text-align:center;color:#fff;background:#0b1812ee;border:calc(var(--u,9px)*.3) solid #ffd84a;border-radius:calc(var(--u,9px)*2);padding:calc(var(--u,9px)*1.2) calc(var(--u,9px)*3);box-shadow:0 0 calc(var(--u,9px)*5) #ffd84a88;z-index:1260;pointer-events:none;animation:vstin .5s cubic-bezier(.2,1.5,.4,1) both,vstout .4s ease var(--hold,2.4s) forwards}
.kc-ann small{display:block;letter-spacing:.2em;text-transform:uppercase;font-weight:900;color:#ffd84a;font-size:calc(var(--u,9px)*1.1)}
.kc-ann b{display:block;font-size:calc(var(--u,9px)*2.5);font-weight:900;white-space:nowrap;margin-top:calc(var(--u,9px)*.3)}
.kc-ann span{display:block;margin-top:calc(var(--u,9px)*.5);font-size:calc(var(--u,9px)*1.3);font-weight:700;color:#ffe9a0}
.kc-ann .kc-row{margin-top:calc(var(--u,9px)*.8)}
.kc-seat.win .kc-pl{animation:vwin 1.1s ease 2}
.kc-seat.hit .kc-pl{animation:vhit .8s}
.kc-c.flip .in{animation:kcflip .5s cubic-bezier(.2,.7,0,1)}
@keyframes kcflip{from{transform:rotateY(180deg)}to{transform:none}}
.kc-badge{position:absolute;translate:-50% -50%;z-index:6;font:900 max(12px,calc(var(--u)*1.6))/1 var(--sans,system-ui);background:#17171fee;color:#fff;border:calc(var(--u)*.25) solid #ffffff88;border-radius:999px;padding:calc(var(--u)*.4) calc(var(--u)*1.1);white-space:nowrap;box-shadow:0 4px 14px #0008;animation:vbadin .5s cubic-bezier(.2,1.7,.4,1) both}
.kc-badge.w{border-color:#ffd84a;background:#4a3b00f2;color:#ffe9a0}.kc-badge.l{border-color:#ff5a4d;background:#5a1410f0}
/* menus */
.kc-menu .sub{max-width:640px}
.kc-opt{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
.kc-opt .lb{font-weight:800;min-width:150px}
.kc-lobby .fr-row .avi.bot{background:#4b5563}
.kc-end{max-width:760px;margin:0 auto}
.kc-end .vpd .ps{color:#ffd84a}
.kc-end table{width:100%;border-collapse:collapse;margin-top:10px}
.kc-end td,.kc-end th{padding:8px;border-top:1px solid var(--bd);text-align:left}
.kc-end td:last-child,.kc-end th:last-child{text-align:right;font-weight:800}
@media(max-width:700px){.kc-logs{display:none}.kc-seat{width:calc(var(--u)*20)}.kc-pl .g b{max-width:calc(var(--u)*11)}}
@media(prefers-reduced-motion:reduce){.kc-room *,.kc-ann,.kc-fly,.kc-flyc{animation:none!important;transition:none!important}}
`;
const stEl=document.createElement('style');stEl.textContent=css;document.head.appendChild(stEl);

/* ---------------- Outils ---------------- */
const CHIPV=[[500,'#6a3fb5'],[100,'#23262d'],[25,'#1f8a5c'],[10,'#2c5cc0'],[5,'#d12b2b']];
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||(typeof vieAnimOn==='function'&&!vieAnimOn());
const fmt=n=>String(Math.round(n||0)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const isMe=u=>!!R&&u===R.me;
function chipCol(v){for(const c of CHIPV)if(v>=c[0])return c[1];return CHIPV[CHIPV.length-1][1]}
function stack(amount){
  if(!amount)return'';const out=[];let a=amount;
  for(const [v,c] of CHIPV){while(a>=v&&out.length<6){out.push(c);a-=v}}
  if(!out.length)out.push(CHIPV[3][1]);
  return'<span class="kc-stk">'+out.map(c=>'<i class="kc-chip" style="--cc:'+c+'"></i>').join('')+'</span>'}
function card(c,key,cls){
  const k=key?' data-ck="'+key+'" data-cv="'+(c||'')+'"':'';
  if(!c)return'<span class="kc-c down'+(cls?' '+cls:'')+'"'+k+'><span class="in"><span class="f"></span><span class="b"></span></span></span>';
  // vraies cartes à jouer (« Vector Playing Cards » de Byron Knoll, domaine public : voir cartes/SOURCE.txt)
  return'<span class="kc-c'+(cls?' '+cls:'')+'"'+k+'><span class="in"><span class="f img"><img src="cartes/'+c+'.webp" alt="'+RK(c[0])+' '+SUIT[c[1]]+'" draggable="false"></span><span class="b"></span></span></span>'}
function cardTxt(c,key,cls){ // ancienne carte dessinée (gardée au cas où)
  const k=key?' data-ck="'+key+'" data-cv="'+(c||'')+'"':'';
  const r=c[0],s=c[1],red=RED[s],pic='JQK'.includes(r);
  const ct=pic?'<i class="ct">'+({J:'V',Q:'D',K:'R'}[r])+'<small>'+SUIT[s]+'</small></i>':'<i class="ct">'+SUIT[s]+'</i>';
  return'<span class="kc-c'+(cls?' '+cls:'')+'"'+k+'><span class="in"><span class="f'+(red?' r':'')+(pic?' pic':'')+'"><i class="tl">'+RK(r)+'<small>'+SUIT[s]+'</small></i>'+ct+'<i class="br">'+RK(r)+'<small>'+SUIT[s]+'</small></i></span><span class="b"></span></span></span>'}
function ava(p){
  if(p.bot)return'<span class="avi bot" aria-hidden="true">'+esc((p.name||'?').charAt(0))+'</span>';
  return avh({id:p.id,pseudo:p.name,avatar_url:p.av})}
const pt=el=>{if(!el)return null;const r=el.getBoundingClientRect();if(!r.width&&!r.height)return null;return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}};
const FX=()=>typeof vieFxL==='function'?vieFxL():document.body;
function toast(el,txt,cls){const p=pt(el);if(!p)return;if(typeof vieToast==='function')vieToast({x:p.x,y:p.y-p.h*.2},txt,cls||'')}

/* ---------------- État ---------------- */
let R=null;            // table en cours : {kind,mode,me,st?,id?,v,prev,offs,key,seen,tm,tk,busy,pend,annKey}
const MV={bj:'menu',pk:'menu'},OPT={bj:{bots:3,rounds:10},pk:{bots:4}};
let note='',lastBet=50;
const body=k=>$(k==='bj'?'bjBody':'pkBody');
const msgEl=k=>$(k==='bj'?'bjMsg':'pkMsg');
const say=(k,t)=>{const m=msgEl(k);if(m)m.textContent=t||''};
const curKind=()=>curView==='bj'?'bj':curView==='pk'?'pk':null;
const left=()=>!R||!R.v||!R.v.deadline?0:Math.max(0,(R.v.deadline-(Date.now()+R.offs))/1000);

function myName(){return me&&me.pseudo?me.pseudo:(store.get('name','')||'Moi')}
/* --- partie contre l'ordinateur --- */
function startLocal(kind){
  stop();
  const st=E.create(kind,{rounds:OPT.bj.rounds});
  E.join(st,{id:'moi',name:myName(),av:me&&me.avatar});
  const n=kind==='bj'?OPT.bj.bots:OPT.pk.bots;for(let i=0;i<n;i++)E.addBot(st);
  if(kind==='bj'){ // le joueur s'assoit au milieu de la table
    const m=st.players.shift();st.players.splice(Math.floor(st.players.length/2),0,m)}
  E.start(st);
  R={kind,mode:'local',me:'moi',st,v:null,prev:null,offs:0,key:'',seen:0,busy:false,pend:0};
  R.tm=setInterval(()=>{if(!R||R.mode!=='local')return;if(E.tick(R.st))apply(E.view(R.st,R.me))},200);
  R.tk=setInterval(clock,200);
  apply(E.view(st,'moi'))}
function stop(){if(R){clearInterval(R.tm);clearInterval(R.tk)}R=null;try{updateLive()}catch(e){}}
/* --- partie en ligne (fonction Supabase « casino ») --- */
async function call(op,args){
  if(!sb)throw new Error('Connexion impossible');
  const r=await sb.functions.invoke('casino',{body:Object.assign({op},args||{})});
  if(r.error){let m=r.error.message||'Erreur';try{const j=await r.error.context.json();if(j&&j.error)m=j.error}catch(e){}
    if(/not found|404|failed to send/i.test(m))m='Le jeu en ligne n’est pas encore activé sur le serveur. En attendant, joue contre l’ordinateur.';
    throw new Error(m)}
  if(r.data&&r.data.error)throw new Error(r.data.error);
  return r.data}
function attachOnline(kind,view,id){
  stop();
  R={kind,mode:'online',me:me&&me.id,id,v:null,prev:null,offs:0,key:'',seen:0,busy:false,pend:0,code:view.code,host:view.host};
  R.tm=setInterval(poll,1300);R.tk=setInterval(clock,200);apply(view)}
async function poll(){
  if(!R||R.mode!=='online'||R.polling||document.hidden)return;R.polling=true;const id=R.id;
  try{const d=await call('get',{id});if(R&&R.id===id)apply(d.view)}
  catch(e){if(R&&R.id===id&&/introuvable/i.test(e.message)){note='Tu n’es plus à cette table.';const k=R.kind;stop();MV[k]='menu';render()}}
  finally{if(R)R.polling=false}}
async function act(a,v){
  if(!R||R.busy)return;
  try{
    if(R.mode==='local'){E.act(R.st,R.me,a,v);apply(E.view(R.st,R.me));return}
    R.busy=true;const d=await call('act',{id:R.id,a,v});apply(d.view)}
  catch(e){say(R.kind,e.message||String(e));setTimeout(()=>{if(R)say(R.kind,'')},2600)}
  finally{if(R)R.busy=false}}
function apply(v){
  if(!R||!v)return;
  if(v.code)R.code=v.code;if(v.host)R.host=v.host;
  R.offs=(v.now||Date.now())-Date.now();
  const key=JSON.stringify(Object.assign({},v,{now:0}));
  if(key===R.key)return;R.key=key;
  R.prev=R.v;R.v=v;
  try{updateLive()}catch(e){}
  if(curKind()===R.kind)render()}

/* ---------------- Rendu ---------------- */
let preloaded=false;
function preloadCards(){if(preloaded)return;preloaded=true;const go=()=>{for(const r of '23456789TJQKA')for(const s of 'SHDC'){const i=new Image();i.src='cartes/'+r+s+'.webp'}};setTimeout(()=>{if(window.requestIdleCallback)requestIdleCallback(go);else go()},300)}
function render(){
  const k=curKind();if(!k)return;const b=body(k);if(!b)return;
  document.body.classList.toggle('kcon',!!(R&&R.kind===k&&R.v&&R.v.status==='playing'));
  if(!R||R.kind!==k){renderMenu(k);return}
  const v=R.v;if(!v)return;preloadCards();
  if(v.kind==='pk'&&R.raiseOpen&&!(v.turn>=0&&v.players[v.turn]&&isMe(v.players[v.turn].id)))R.raiseOpen=false;
  if(v.status==='lobby')return renderLobby();
  if(v.status==='finished')return renderEnd();
  const old=snap();
  b.innerHTML='<div class="kc-wrap"><div class="vsc th-'+(typeof vieTable==='function'?vieTable():'vert')+' kc-room kc-'+v.kind+'" id="kcRoom" style="--vback:'+(typeof vieBackCol==='function'?vieBackCol():'#23262d')+'">'+(v.kind==='bj'?bjHTML(v):pkHTML(v))+'</div></div>';
  size();bindCtl();clock();
  fx(old)}
function size(){
  const room=$('kcRoom');if(!room)return;
  const W=room.clientWidth,phone=W<700,H=room.clientHeight||window.innerHeight;room.style.setProperty('--u',(phone?Math.min(W*1.7,1.2*H):Math.min(W,1.55*H))/100+'px')}
window.addEventListener('resize',()=>{if(R&&R.v&&R.v.status==='playing'&&curKind()===R.kind)size()});
/* positions des joueurs autour de la table (en % de la salle) */
function seatsBJ(n){const rx=window.innerWidth<700?34:41,out=[];for(let j=0;j<n;j++){const t=n===1?.5:j/(n-1),a=(160-t*140)*Math.PI/180;out.push([50+rx*Math.cos(a),33+36*Math.sin(a)])}return out}
/* poker : vraie table ovale ; toi en bas au centre, les autres autour (dans le sens du jeu : à gauche, en haut, à droite) */
const PK_SLOTS=[[28,76],[7.5,50],[12,23],[31,12.5],[69,12.5],[88,23],[92.5,50],[72,76]];
const PK_PICK={1:[3],2:[2,5],3:[1,3,6],4:[1,3,4,6],5:[1,2,3,5,6],6:[0,1,3,4,6,7],7:[0,1,2,3,5,6,7]};
const PK_CTR=[50,46];
function seatsPK(n){return[[50,77]].concat((PK_PICK[n-1]||[]).map(k=>PK_SLOTS[k]))}
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
function betPos(v,i){ // où se posent les jetons misés : devant le joueur, vers le centre (à droite de mes cartes pour moi)
  const n=v.players.length,mi=Math.max(0,v.players.findIndex(p=>isMe(p.id))),s=seatsPK(n)[(i-mi+n)%n];
  return i===mi?[50,62]:lerp(s,PK_CTR,.5)}
function infoHTML(v,txt){
  const myT=v.kind==='bj'?(v.turn&&isMe(v.turn.u)):(v.turn>=0&&v.players[v.turn]&&isMe(v.players[v.turn].id));
  return'<div class="kc-info"><span class="pill">'+txt+'</span>'+(myT?'<span class="pill me">À toi de jouer</span>':'')+'</div>'+
    '<div class="kc-util">'+(document.fullscreenEnabled?'<button class="btn alt sm ic" data-kc="fs" title="Plein écran du navigateur (touche E)">'+fsIcon()+'</button>':'')+'<button class="btn alt sm" data-kc="quit">Quitter la table</button></div>'+
    '<div class="kc-logs">'+v.log.slice().reverse().map(e=>{const t=line(v,e);return t?'<div>'+t+'</div>':''}).join('').slice(0,4000)+'</div>'}
function fsIcon(){const on=!!document.fullscreenElement;return'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(on?'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>':'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')+'</svg>'}
function toggleFs(){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})}catch(e){}}
document.addEventListener('fullscreenchange',()=>{const b=document.querySelector('#kcRoom [data-kc="fs"]');if(b)b.innerHTML=fsIcon();setTimeout(()=>{if($('kcRoom'))size()},60)});
function nm(v,u){if(isMe(u))return'Toi';const p=v.players.find(x=>x.id===u);return p?esc(p.name):'?'}
function line(v,e){
  const w=nm(v,e.u);
  switch(e.a){
    case 'round':return'Manche '+e.r;case 'hand':return'Main '+e.h+' · blindes '+e.sb+'/'+e.bb;
    case 'bet':return w+' mise '+fmt(e.v);case 'hit':return w+' tire une carte';case 'stand':return w+(e.auto?' reste (temps écoulé)':' reste');
    case 'double':return w+' double';case 'split':return w+' sépare sa paire';case 'dealer':return'Le croupier joue';case 'dealerbj':return'Le croupier a un blackjack';
    case 'pay':return'Les gains sont payés';case 'shuffle':return'Le sabot est mélangé';case 'skip':return'Personne n’a misé';
    case 'sb':return w+' paie la petite blinde ('+e.v+')';case 'bb':return w+' paie la grosse blinde ('+e.v+')';
    case 'fold':return w+' se couche'+(e.auto?' (temps écoulé)':'');case 'check':return w+' parle'+(e.auto?' (temps écoulé)':'');
    case 'call':return w+' suit ('+fmt(e.v)+')';case 'raise':return w+' relance à '+fmt(e.v);case 'allin':return w+' fait tapis !';
    case 'flop':return'Le flop';case 'turn':return'Le tournant';case 'river':return'La rivière';
    case 'win':return w+' remporte '+fmt(e.v);case 'show':return(e.w||[]).map(x=>x.u.map(u=>nm(v,u)).join(' et ')+' gagne '+fmt(x.amt)+(x.name?' ('+esc(x.name)+')':'')).join(' · ');
    case 'end':return'Fin de la partie';default:return''}}

/* --- Blackjack --- */
function bjHTML(v){
  const n=v.players.length,pos=seatsBJ(n),hideHole=v.phase==='deal'||v.phase==='play';
  const dv=E.bjVal(v.dealer.filter(Boolean)),showDV=v.dealer.length&&!hideHole;
  let h='<div class="kc-felt"></div><svg class="kc-arc" viewBox="0 0 400 60" aria-hidden="true"><path id="kcArcP" d="M10,8 Q200,70 390,8" fill="none"/><text text-anchor="middle"><textPath href="#kcArcP" startOffset="50%">Le croupier reste sur 17 · Blackjack paie 3 pour 2</textPath></text></svg>';
  h+=infoHTML(v,'Blackjack · manche '+v.round+' sur '+v.opts.rounds);
  h+='<div class="kc-x kc-shoe" style="left:84%;top:13%" id="kcShoe">'+card(null)+'</div>';
  h+='<div class="kc-x" style="left:50%;top:15%;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*.6);--cw:calc(var(--u)*7)" id="kcDealer"><span class="kc-tag">Croupier</span><div class="kc-row wide">'+
    (v.dealer.length?v.dealer.map((c,i)=>card(c,'d'+i)).join(''):'<span class="kc-slot"></span><span class="kc-slot"></span>')+'</div>'+
    (showDV?'<span class="kc-val'+(dv.t>21?' bust':dv.t===21&&v.dealer.length===2?' bj':'')+'">'+(dv.t>21?'Brûlé · '+dv.t:dv.t)+'</span>':v.dealer.length?'<span class="kc-val">'+E.bjVal([v.dealer[0]]).t+'</span>':'')+'</div>';
  v.players.forEach((p,i)=>{
    const [x,y]=pos[i],cur=v.turn&&v.turn.u===p.id,mine=isMe(p.id);
    const hands=p.hands.length?p.hands.map((hd,hi)=>{
      const val=E.bjVal(hd.cards),bj=hd.cards.length===2&&val.t===21&&p.hands.length===1,bust=val.t>21;
      const tag=hd.res?'<span class="kc-tag '+(hd.res==='bj'||hd.res==='win'?'w':hd.res==='push'?'a':'l')+'">'+({bj:'Blackjack',win:'Gagné',push:'Égalité',lose:'Perdu',bust:'Brûlé'}[hd.res])+(hd.gain>0?' +'+fmt(hd.gain):hd.gain<0?' '+fmt(hd.gain):'')+'</span>':'';
      return'<div class="kc-hand'+(cur&&v.turn.h===hi&&p.hands.length>1?' cur':'')+'" data-hand="'+i+'-'+hi+'"><div class="kc-row">'+hd.cards.map((c,ci)=>card(c,'p'+i+'h'+hi+'c'+ci)).join('')+'</div>'+
        '<span class="kc-val'+(bust?' bust':bj?' bj':'')+'">'+(bj?'21 · Blackjack':bust?'Brûlé · '+val.t:(val.soft&&val.t<21?(val.t-10)+' / '+val.t:val.t))+'</span>'+
        '<div class="kc-bet" data-bet="'+i+'-'+hi+'">'+stack(hd.bet)+'<b>'+fmt(hd.bet)+(hd.dbl?' · doublé':'')+'</b></div>'+tag+'</div>'}).join(''):
      (p.bet?'<div class="kc-bet" data-bet="'+i+'-0">'+stack(p.bet)+'<b>'+fmt(p.bet)+'</b></div>':v.phase==='bet'&&!p.out?'<span class="kc-tag">'+(mine?'À toi de miser':'Mise…')+'</span>':'');
    h+='<div class="kc-x kc-seat'+(cur?' cur':'')+(mine?' me':'')+(p.out?' out':'')+'" data-seat="'+i+'" data-pid="'+esc(p.id)+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%;--cw:calc(var(--u)*'+(mine?6.4:5.4)+')">'+
      '<div class="kc-hands">'+hands+'</div>'+
      '<div class="kc-pl"><span class="kc-ring'+(cur||(v.phase==='bet'&&!p.bet&&!p.out)?' on':'')+'" data-ring="'+esc(p.id)+'">'+ava(p)+'</span><div class="g"><b>'+(mine?'Toi':esc(p.name))+'</b><small>'+(p.out?'Plus de jetons':fmt(p.chips)+' jetons')+'</small></div></div></div>'});
  return h+bjCtl(v)}
function bjCtl(v){
  const mp=v.players.find(p=>isMe(p.id));let h='';
  if(!mp)return'<div class="kc-ctl"><div class="msg">Tu regardes la partie.</div></div>';
  if(v.phase==='bet'){
    if(mp.out)h='<div class="msg">Tu n’as plus assez de jetons : tu regardes la fin de la partie.</div>';
    else if(mp.bet)h='<div class="msg">Mise posée : <b>'+fmt(mp.bet)+'</b>. On attend les autres joueurs…</div>';
    else{const pend=R.pend||0;
      h='<div class="kc-bar"><i class="kc-tbar" data-tbar></i><span class="kc-tip"><span>Ta mise <b id="kcPend">'+fmt(pend)+'</b></span><small><b data-left>'+Math.ceil(left())+'</b> s</small></span>'+
        '<div class="kc-pick">'+[10,25,100,500].map(c=>'<button type="button" data-kc="chip" data-v="'+c+'"'+(pend+c>mp.chips?' disabled':'')+' aria-label="Ajouter '+c+'"><i class="kc-chip" style="--cc:'+chipCol(c)+'">'+c+'</i></button>').join('')+'</div>'+
        '<button class="kc-a alt" data-kc="clear"'+(pend?'':' disabled')+'>'+IC.fold+'<b>Effacer</b></button>'+
        (lastBet<=mp.chips?'<button class="kc-a call" data-kc="same">'+IC.again+'<b>Même mise '+fmt(lastBet)+'</b><small>M</small></button>':'')+
        '<button class="kc-a raise" data-kc="bet"'+(pend>=10?'':' disabled')+'>'+IC.call+'<b>Miser '+fmt(pend)+'</b><small>Entrée</small></button></div>'}}
  else if(v.phase==='play'&&v.turn&&isMe(v.turn.u)){
    const hd=mp.hands[v.turn.h],val=E.bjVal(hd.cards).t,two=hd.cards.length===2;
    const canD=two&&mp.chips>=hd.bet,canS=two&&mp.hands.length===1&&E.bjVal([hd.cards[0]]).t===E.bjVal([hd.cards[1]]).t&&mp.chips>=hd.bet;
    h='<div class="kc-bar"><i class="kc-tbar" data-tbar></i><span class="kc-tip"><span>'+(mp.hands.length>1?'Main '+(v.turn.h+1)+' · ':'')+'Tu as <b>'+val+'</b></span><small><b data-left>'+Math.ceil(left())+'</b> s</small></span>'+
      '<button class="kc-a raise" data-kc="hit">'+IC.plus+'<b>Tirer</b><small>H</small></button>'+
      '<button class="kc-a call" data-kc="stand">'+IC.stop+'<b>Rester</b><small>R</small></button>'+
      (canD?'<button class="kc-a violet" data-kc="double">'+IC.dbl+'<b>Doubler</b><small>D</small></button>':'')+
      (canS?'<button class="kc-a alt" data-kc="split">'+IC.split+'<b>Séparer</b><small>S</small></button>':'')+'</div>'}
  else if(v.phase==='play'&&v.turn){const p=v.players.find(x=>x.id===v.turn.u);h='<div class="msg">Tour de <b>'+esc(p?p.name:'?')+'</b></div>'}
  else if(v.phase==='deal')h='<div class="msg">Le croupier distribue…</div>';
  else if(v.phase==='dealer')h='<div class="msg">Le croupier retourne sa carte…</div>';
  else if(v.phase==='pay')h='<div class="msg">'+(mp.won>0?'Tu gagnes <b>+'+fmt(mp.won)+'</b> jetons':mp.won<0?'Tu perds <b>'+fmt(-mp.won)+'</b> jetons':mp.hands.length?'Égalité : ta mise t’est rendue':'Manche suivante…')+'</div>';
  return'<div class="kc-ctl">'+h+'</div>'}

/* --- Poker --- */
function pkHTML(v){
  const n=v.players.length,mi=Math.max(0,v.players.findIndex(p=>isMe(p.id))),pos=seatsPK(n),ctr=PK_CTR;
  const at=i=>pos[(i-mi+n)%n];
  const sd=v.phase==='showdown'&&v.show,win=new Set(sd?[].concat(...v.show.wins.map(w=>w.u)):[]);
  const bestC=new Set();if(sd&&!v.show.alone)v.show.wins.forEach(w=>w.u.forEach(u=>{const r=v.show.res[u];if(r)r.cards.forEach(c=>bestC.add(c))}));
  let h='<div class="kc-felt"><i class="kc-line"></i><span class="kc-logo">Kuroven · Texas Hold’em</span></div>'+infoHTML(v,'Poker · main '+v.hand+' · blindes '+v.sb+'/'+v.bb);
  h+='<div class="kc-croup">'+croupHTML()+'</div>';
  h+='<div class="kc-x kc-deck" style="left:59%;top:19%" id="kcDeck">'+card(null)+'</div>';
  h+='<div class="kc-x kc-pot" style="left:50%;top:30.5%" id="kcPot">'+(v.pot?stack(v.pot)+'<b>Pot : '+fmt(v.pot)+'</b>':'')+'</div>';
  h+='<div class="kc-x" style="left:50%;top:'+ctr[1]+'%;--cw:calc(var(--u)*6.2)"><div class="kc-slots">'+[0,1,2,3,4].map(i=>v.board[i]?card(v.board[i],'b'+i,sd&&!v.show.alone?(bestC.has(v.board[i])?'hi':'lo'):''):'<span class="kc-slot"></span>').join('')+'</div></div>';
  const mp=v.players[mi];
  if(mp&&!mp.folded&&mp.cards&&mp.cards[0]&&v.board.length>=3&&!sd){const b=E.best(mp.cards.concat(v.board));if(b&&b.name)h+='<div class="kc-x kc-mine" style="left:50%;top:55.5%">'+esc(b.name)+'</div>'}
  const bp=v.btn>=0?lerp(at(v.btn),ctr,.36):null;
  if(bp)h+='<span class="kc-btn" style="left:'+(bp[0]+(isMe(v.players[v.btn].id)?-8:4)).toFixed(1)+'%;top:'+bp[1].toFixed(1)+'%" title="Donneur">D</span>';
  v.players.forEach((p,i)=>{
    const [x,y]=at(i),cur=v.turn===i,mine=isMe(p.id),bpos=betPos(v,i);
    const r=sd&&v.show.res&&v.show.res[p.id];
    const cards=p.n?p.cards.map((c,ci)=>card(c,'s'+i+'c'+ci,sd&&!v.show.alone&&!p.folded?(c&&bestC.has(c)?'hi':'lo'):'')).join(''):'';
    const cp=mine?[x+10.5,y]:lerp([x,y],ctr,.3);
    if(cards)h+='<div class="kc-x kc-pc'+(mine?' me':'')+(p.folded?(mine?' fold':' gone'):'')+'" data-seat="'+i+'" style="left:'+cp[0].toFixed(1)+'%;top:'+cp[1].toFixed(1)+'%;--cw:calc(var(--u)*'+(mine?6.6:3.7)+')">'+cards+'</div>';
    const lastT={fold:'Couché',check:'Parole',call:'Suit',raise:'Relance',allin:'Tapis',sb:'Petite blinde',bb:'Grosse blinde'}[p.last]||'';
    const act=r?'<span class="kc-act'+(win.has(p.id)?' w':'')+'">'+esc(r.name)+'</span>':lastT&&!p.out?'<span class="kc-act'+(p.last==='allin'?' l':p.last==='fold'?' f':'')+'">'+lastT+'</span>':'';
    h+='<div class="kc-x kc-seat kc-ps'+(cur?' cur':'')+(mine?' me':'')+(p.folded?' fold':'')+(p.out?' out':'')+(win.has(p.id)?' winner':'')+'" data-seat="'+i+'" data-pid="'+esc(p.id)+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%">'+
      '<div class="kc-pl"><b class="nm">'+(mine?'Toi':esc(p.name))+'</b><span class="kc-ring'+(cur?' on':'')+'" data-ring="'+esc(p.id)+'">'+ava(p)+'</span>'+
      '<small class="ch">'+(p.out&&!p.chips?'Éliminé':fmt(p.chips))+'</small></div>'+act+'</div>';
    if(p.bet)h+='<div class="kc-x kc-bet" data-bet="'+i+'" style="left:'+bpos[0].toFixed(1)+'%;top:'+bpos[1].toFixed(1)+'%">'+stack(p.bet)+'<b>'+fmt(p.bet)+'</b></div>'});
  h+='<div class="kc-rot"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="6" width="20" height="36" rx="4"/><path d="M6 30a18 18 0 0 0 12 12M42 18A18 18 0 0 0 30 6"/></svg><b>Tourne ton téléphone</b><span>Le poker se joue en mode paysage.</span>'+(document.fullscreenEnabled?'<button class="btn go" data-kc="land">Plein écran en paysage</button>':'')+'</div>';
  return h+pkCtl(v)}
/* croupière (image fournie par paaizen) : petite, en retrait, les bras posés sur le rebord de la table */
const CROUP_IMG='casino/croupiere.webp';
function croupHTML(){
  if(CROUP_IMG)return'<img class="kc-dimg" src="'+CROUP_IMG+'" alt="" draggable="false">';
  return'<span class="kc-cimg"><svg viewBox="0 0 100 110" aria-hidden="true"><circle cx="50" cy="38" r="19" fill="#ffffff2e"/><path d="M12 110c2-27 18-41 38-41s36 14 38 41z" fill="#ffffff2e"/><path d="M40 80l10 7 10-7-10 18z" fill="#ffffff55"/></svg></span>'}
const IC={
  fold:'<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>',
  call:'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  raise:'<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  allin:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  stop:'<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>',
  dbl:'<svg viewBox="0 0 24 24"><path d="M7 17V9l5-5 5 5v8M7 13l5-5 5 5"/></svg>',
  split:'<svg viewBox="0 0 24 24"><path d="M12 20v-7M12 13 6 6M12 13l6-7M6 6v4M6 6h4M18 6v4M18 6h-4"/></svg>',
  again:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/></svg>'};
function pkCtl(v){
  const mi=v.players.findIndex(p=>isMe(p.id)),mp=v.players[mi];let h='',pop='';
  if(!mp)return'<div class="kc-ctl"><div class="msg">Tu regardes la partie.</div></div>';
  if(v.phase==='showdown'){
    const w=v.show.wins[0],names=[].concat(...v.show.wins.map(x=>x.u)).filter((u,i,a)=>a.indexOf(u)===i);
    h='<div class="msg">'+(names.includes(mp.id)?'Tu remportes <b>+'+fmt(mp.win)+'</b>':names.map(u=>nm(v,u)).join(' et ')+' remporte le pot')+(w&&w.name?' · '+esc(w.name):'')+'</div>'}
  else if(v.turn===mi){
    const call=v.cur-mp.bet,maxTo=mp.bet+mp.chips,minTo=Math.min(maxTo,v.cur+v.minr),pot=v.pot,canR=maxTo>v.cur&&mp.chips>call;
    const r10=x=>Math.round(x/10)*10,clamp=x=>Math.min(maxTo,Math.max(minTo,x));
    R.raiseTo=clamp(R.raiseTo||minTo);
    const ra=canR&&R.raiseOpen;
    // fenêtre de relance
    if(ra){
      const opts=[['Min',minTo],['½ pot',clamp(v.cur+r10(pot/2))],['¾ pot',clamp(v.cur+r10(pot*.75))],['Pot',clamp(v.cur+pot)],['Tapis',maxTo]];
      pop='<div class="kc-rpop" role="dialog" aria-label="Relance"><div class="hd"><span>'+(call>0?'Relancer à':'Miser')+'</span><b id="kcRv">'+fmt(R.raiseTo)+'</b></div>'+
        '<input type="range" id="kcRange" min="'+minTo+'" max="'+maxTo+'" step="'+(v.bb>=20?10:5)+'" value="'+R.raiseTo+'" aria-label="Montant">'+
        '<div class="pre">'+(()=>{let done=false;return opts.map(o=>{const on=!done&&o[1]===R.raiseTo;if(on)done=true;return'<button type="button" data-kc="rset" data-v="'+o[1]+'"'+(on?' class="on"':'')+'>'+o[0]+'</button>'}).join('')})()+'</div>'+
        '<div class="ft"><button type="button" class="no" data-kc="rclose">Annuler <small>Échap</small></button><button type="button" class="ok" data-kc="raise">Confirmer <small>Entrée</small></button></div></div>'}
    h+='<div class="kc-bar"><i class="kc-tbar" data-tbar></i>'+
      '<span class="kc-tip"><span>'+(call>0?'À suivre <b>'+fmt(Math.min(call,mp.chips))+'</b>':'Personne n’a misé')+'</span><small><b data-left>'+Math.ceil(left())+'</b> s</small></span>'+
      '<button class="kc-a fold" data-kc="fold">'+IC.fold+'<b>Se coucher</b><small>F</small></button>'+
      (call>0?'<button class="kc-a call" data-kc="call">'+IC.call+'<b>'+(call>=mp.chips?'Suivre · tapis':'Suivre '+fmt(call))+'</b><small>C</small></button>'
             :'<button class="kc-a call" data-kc="check">'+IC.call+'<b>Parole</b><small>P</small></button>')+
      (canR?'<button class="kc-a raise'+(ra?' on':'')+'" data-kc="'+(ra?'rclose':'ropen')+'">'+IC.raise+'<b>'+(call>0?'Relancer':'Miser')+'</b><small>R</small></button>'
           :(mp.chips>call?'':'<button class="kc-a raise" data-kc="allin">'+IC.allin+'<b>Tapis '+fmt(mp.chips)+'</b><small>T</small></button>'))+
      '</div>'}
  else if(mp.out&&!mp.chips)h='<div class="msg">Tu es éliminé : tu regardes la fin de la partie.</div>';
  else if(mp.folded)h='<div class="msg">Tu t’es couché pour cette main.</div>';
  else if(v.turn>=0){const p=v.players[v.turn];h='<div class="msg">Tour de <b>'+esc(p?p.name:'?')+'</b>'+(mp.allin?' · tu es à tapis':'')+'</div>'}
  else h='<div class="msg">Les cartes sont dévoilées…</div>';
  return pop+'<div class="kc-ctl">'+h+'</div>'}
function bindCtl(){
  const r=$('kcRange');if(r)r.oninput=()=>{R.raiseTo=+r.value;$('kcRv').textContent=fmt(r.value);let done=false;document.querySelectorAll('#kcRoom .kc-rpop .pre button').forEach(b=>{const on=!done&&+b.dataset.v===R.raiseTo;if(on)done=true;b.classList.toggle('on',on)})}}

/* --- minuteur : l'anneau autour de la photo se vide --- */
function clock(){
  if(!R||!R.v||R.v.status!=='playing'||curKind()!==R.kind)return;
  const v=R.v,l=left(),tot=v.kind==='bj'?(v.phase==='bet'?E.BJ.T_BET:E.BJ.T_TURN)/1000:E.PK.T_TURN/1000;
  document.querySelectorAll('#kcRoom .kc-ring.on').forEach(el=>{el.style.setProperty('--p',Math.max(0,Math.min(100,l/tot*100)).toFixed(1)+'%');el.classList.toggle('low',l<6)});
  document.querySelectorAll('#kcRoom [data-left]').forEach(el=>{el.textContent=Math.ceil(l)});
  document.querySelectorAll('#kcRoom [data-tbar]').forEach(el=>{el.style.transform='scaleX('+Math.max(0,Math.min(1,l/tot)).toFixed(3)+')';el.classList.toggle('low',l<6)})}

/* ---------------- Animations (comme Ma Vie) ---------------- */
function snap(){ // ce qui était affiché avant la mise à jour
  const o={cards:{},bets:{},pot:0,seats:{}};const room=$('kcRoom');if(!room)return o;
  room.querySelectorAll('[data-ck]').forEach(el=>{o.cards[el.dataset.ck]=el.dataset.cv});
  return o}
function fly(html,from,to,o){
  return new Promise(res=>{
    if(!from||!to||reduce()){res();return}
    const d=document.createElement('div');d.className=o&&o.chip?'kc-flyc':'kc-fly';
    d.style.cssText='left:'+(from.x-to.w/2)+'px;top:'+(from.y-to.h/2)+'px;width:'+to.w+'px;height:'+to.h+'px;--cw:'+to.w+'px;--u:'+(o&&o.u||8)+'px;opacity:0';
    d.innerHTML=html;FX().appendChild(d);
    const rot=o&&o.rot!=null?o.rot:(Math.random()*16-8);
    const a=d.animate([{opacity:1,transform:'translate(0,0) rotate(-14deg) scale(.7)'},{opacity:1,transform:'translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px) rotate('+rot+'deg) scale(1)',offset:.88},{opacity:1,transform:'translate('+(to.x-from.x)+'px,'+(to.y-from.y)+'px) rotate(0) scale(1)'}],
      {duration:o&&o.dur||560,delay:o&&o.delay||0,easing:'cubic-bezier(.22,.8,.25,1)',fill:'both'});
    a.onfinish=()=>{d.remove();res()}})}
function ann(small,big,sub,extra,hold){
  const room=$('kcRoom');if(!room||reduce())return;const r=room.getBoundingClientRect(),d=document.createElement('div');
  d.className='kc-ann';d.style.left=(r.left+r.width/2)+'px';d.style.top=(r.top+r.height*.38)+'px';d.style.setProperty('--u',getComputedStyle(room).getPropertyValue('--u'));
  d.style.setProperty('--hold',(hold||2.2)+'s');
  d.innerHTML='<small>'+small+'</small><b>'+big+'</b>'+(sub?'<span>'+sub+'</span>':'')+(extra||'');FX().appendChild(d);setTimeout(()=>d.remove(),(hold||2.2)*1000+500)}
function pulse(el,cls){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),2300)}
async function fx(old){
  const v=R.v,p0=R.prev,room=$('kcRoom');if(!room)return;
  const u=parseFloat(getComputedStyle(room).getPropertyValue('--u'))||8;
  const firstShow=!p0||p0.status!=='playing';
  // 1. cartes nouvelles : elles volent depuis le sabot / le paquet ; cartes retournées : elles pivotent
  const src=pt($(v.kind==='bj'?'kcShoe':'kcDeck'))||pt(room);
  const fresh=[],flips=[];
  room.querySelectorAll('[data-ck]').forEach(el=>{
    const k=el.dataset.ck,prev=old.cards[k];
    if(prev===undefined){if(!firstShow||v.kind){fresh.push(el)}}
    else if(!prev&&el.dataset.cv)flips.push(el)});
  // ordre de distribution : carte par carte, joueur par joueur
  const ord=el=>{const k=el.dataset.ck,m=k.match(/c(\d+)$/),ci=m?+m[1]:+(k.match(/\d+$/)||[0])[0];
    const seat=el.closest('[data-seat]');const si=seat?+seat.dataset.seat:99;return k[0]==='b'?1000+ci:ci*100+si};
  fresh.sort((a,b)=>ord(a)-ord(b));
  const step=v.kind==='bj'?E.BJ.DEAL_STEP*.8:E.PK.DEAL_STEP*.8;
  fresh.forEach(el=>{el.style.visibility='hidden'});
  flips.forEach((el,i)=>{setTimeout(()=>pulse(el,'flip'),i*180)});
  fresh.forEach((el,i)=>{
    const to=pt(el),face=el.dataset.cv,isBoard=el.dataset.ck[0]==='b';
    const delay=isBoard?Math.max(0,i-fresh.findIndex(x=>x.dataset.ck[0]==='b'))*180:i*step;
    fly(card(null),src,to,{delay,u,rot:Math.random()*10-5}).then(()=>{el.style.visibility='';if(face)pulse(el,'flip')})});
  // 2. annonces au centre de la table
  if(v.kind==='bj'){
    if(v.phase==='bet'&&(!p0||p0.round!==v.round))ann('Blackjack','Manche '+v.round+' sur '+v.opts.rounds,'Place ta mise',null,1.8);
    if(v.phase==='pay'&&p0&&p0.phase!=='pay'){
      const mp=v.players.find(p=>isMe(p.id));
      v.players.forEach((p,i)=>p.hands.forEach((hd,hi)=>{const el=room.querySelector('[data-hand="'+i+'-'+hi+'"]');
        if(hd.gain>0){toast(el,'+'+fmt(hd.gain));const s=room.querySelector('[data-seat="'+i+'"]');pulse(s,'win')}
        else if(hd.res==='lose'||hd.res==='bust'){const s=room.querySelector('[data-seat="'+i+'"]');pulse(s,'hit')}}));
      if(mp&&mp.hands.length){const r=mp.hands.map(h=>h.res);
        ann('Résultat',r.includes('bj')?'Blackjack !':mp.won>0?'Gagné !':mp.won<0?'Perdu':'Égalité',mp.won>0?'+'+fmt(mp.won)+' jetons':mp.won<0?fmt(mp.won)+' jetons':'Ta mise t’est rendue',null,2)}}
    if(v.phase==='dealer'&&p0&&p0.phase!=='dealer'){const dv=E.bjVal(v.dealer).t;if(dv>21)setTimeout(()=>toast($('kcDealer'),'Le croupier saute !'),900+(v.dealer.length-2)*E.BJ.DEALER_STEP)}}
  else{
    if(v.hand&&(!p0||p0.hand!==v.hand))ann('Main '+v.hand,v.players[v.btn]?(isMe(v.players[v.btn].id)?'Tu es donneur':esc(v.players[v.btn].name)+' donne'):'Nouvelle main','Blindes '+v.sb+' / '+v.bb,null,1.6);
    if(v.phase==='showdown'&&p0&&p0.phase!=='showdown'){
      const w=v.show.wins;const ids=[].concat(...w.map(x=>x.u)).filter((x,i,a)=>a.indexOf(x)===i);
      setTimeout(()=>{
        const potEl=$('kcPot');
        ids.forEach(id=>{const s=room.querySelector('[data-pid="'+CSS.escape(id)+'"]'),p=v.players.find(x=>x.id===id);if(!s||!p)return;pulse(s,'win');
          fly(stack(Math.max(25,p.win)),pt(potEl),pt(s.querySelector('.kc-pl')),{chip:true,u,dur:700,rot:0}).then(()=>toast(s.querySelector('.kc-pl'),'+'+fmt(p.win)))});
        if(!v.show.alone){const best=v.show.res[ids[0]];
          ann(ids.length>1?'Partage du pot':(isMe(ids[0])?'Tu gagnes':esc(nm(v,ids[0]))+' gagne'),esc(best?best.name:''),ids.length>1?ids.map(u=>nm(v,u)).join(' et '):'+'+fmt(v.players.find(x=>x.id===ids[0]).win)+' jetons',
            '<div class="kc-row wide" style="--cw:calc(var(--u,9px)*4.4)">'+(best?best.cards.map(c=>card(c)).join(''):'')+'</div>',3.4)}
      },fresh.length?fresh.length*200+600:500)}}
  // 3. jetons : une mise qui monte vole depuis le joueur ; les mises rejoignent le pot
  if(p0&&p0.status==='playing'){
    v.players.forEach((p,i)=>{const q=p0.players.find(x=>x.id===p.id);if(!q)return;
      const s=room.querySelector('[data-seat="'+i+'"] .kc-pl');
      const nb=v.kind==='pk'?p.bet:(p.hands.length?p.hands.reduce((a,h)=>a+h.bet,0):p.bet),ob=v.kind==='pk'?q.bet:(q.hands.length?q.hands.reduce((a,h)=>a+h.bet,0):q.bet);
      if(nb>ob&&(v.kind==='pk'?p0.hand===v.hand:p0.round===v.round)){const be=room.querySelector(v.kind==='pk'?'[data-bet="'+i+'"]':'[data-bet^="'+i+'-"]');if(be){be.style.visibility='hidden';fly(stack(nb-ob),pt(s),pt(be),{chip:true,u,rot:0,dur:480}).then(()=>{be.style.visibility=''})}}});
    if(v.kind==='pk'&&p0.hand===v.hand&&p0.phase!==v.phase&&p0.players.some(p=>p.bet>0)){
      const potEl=$('kcPot'),to=pt(potEl);
      p0.players.forEach((q,i)=>{if(!q.bet)return;const bp=betPos(v,i);
        const rr=room.getBoundingClientRect(),from={x:rr.left+rr.width*bp[0]/100,y:rr.top+rr.height*bp[1]/100,w:0,h:0};
        if(to)fly(stack(q.bet),from,to,{chip:true,u,rot:0,dur:520})})}}
  // 3 bis. poker : cartes jetées quand on se couche, pot qui défile
  if(v.kind==='pk'&&p0&&p0.status==='playing'&&p0.hand===v.hand){
    const potEl=$('kcPot'),to=pt(potEl);
    v.players.forEach((p,i)=>{const q=p0.players.find(x=>x.id===p.id);if(!q||q.folded||!p.folded)return;
      const el=room.querySelector('.kc-pc[data-seat="'+i+'"]'),from=pt(el);if(!from||!to)return;
      const w=from.w/1.7,h=from.h,dst={x:to.x+(Math.random()*30-15),y:to.y+(Math.random()*16-8),w,h};
      fly(card(null),{x:from.x-w*.35,y:from.y},dst,{u,dur:520,rot:Math.random()*40-20}).then(()=>{});
      fly(card(null),{x:from.x+w*.35,y:from.y},dst,{u,dur:560,delay:60,rot:Math.random()*40-20}).then(()=>{})});
    const pb=potEl&&potEl.querySelector('b');
    if(pb&&p0.pot!==v.pot&&!reduce()){const a=p0.pot||0,z=v.pot,t0=performance.now();
      const step=t=>{const k=Math.min(1,(t-t0)/650),e=1-Math.pow(1-k,3);if(!pb.isConnected)return;pb.textContent='Pot : '+fmt(a+(z-a)*e);if(k<1)requestAnimationFrame(step)};
      pb.textContent='Pot : '+fmt(a);requestAnimationFrame(step)}}
  // 4. actions des joueurs : petite bulle au-dessus de leur place
  const news=v.log.filter(e=>e.n>R.seen);R.seen=v.log.length?v.log[v.log.length-1].n:R.seen;
  if(p0&&p0.status==='playing')news.forEach(e=>{
    const t={hit:'Tire',stand:'Reste',double:'Double !',split:'Sépare !',check:'Parole',fold:'Se couche',call:'Suit',raise:'Relance à '+fmt(e.v),allin:'Tapis !'}[e.a];
    if(!t||!e.u)return;const s=room.querySelector('[data-pid="'+CSS.escape(e.u)+'"] .kc-pl');if(s)toast(s,t,e.a==='allin'||e.a==='fold'?'bad':'');
    if(e.a==='allin'&&v.kind==='pk'&&!reduce()){const r=room.getBoundingClientRect(),d=document.createElement('div');d.className='kc-vig';
      d.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;--u:'+u+'px';FX().appendChild(d);setTimeout(()=>d.remove(),1600);
      if(s)pulse(s.closest('.kc-seat'),'hit')}})}

/* ---------------- Écrans hors table ---------------- */
function renderMenu(k){
  const b=body(k);say(k,note);note='';
  const v=MV[k];
  if(v==='local'){
    const o=OPT[k],maxB=k==='bj'?5:7;
    b.innerHTML='<div class="kc-menu"><p class="sub">Tu joues contre des robots : ils misent, relancent et bluffent tout seuls.</p>'+
      '<div class="kc-opt"><span class="lb">Nombre de robots</span>'+Array.from({length:maxB},(_,i)=>i+1).map(n=>'<button class="btn sm'+(n===o.bots?'':' alt')+'" data-kc="obots" data-v="'+n+'">'+n+'</button>').join('')+'</div>'+
      (k==='bj'?'<div class="kc-opt"><span class="lb">Nombre de manches</span>'+[5,10,15].map(n=>'<button class="btn sm'+(n===o.rounds?'':' alt')+'" data-kc="orounds" data-v="'+n+'">'+n+'</button>').join('')+'</div>':'<p class="hint">Chacun commence avec 1 000 jetons. Les blindes doublent toutes les 8 mains. Le dernier joueur avec des jetons gagne.</p>')+
      '<div class="row" style="margin-top:14px"><button class="btn" data-kc="golocal">Lancer la partie</button><button class="btn alt" data-kc="menu">Retour</button></div>'+
      '<p class="hint">Le décor de la table et la couleur du dos des cartes sont ceux de Ma Vie : tu peux les changer dans les <a href="#" data-go="set">Paramètres</a>.</p></div>';return}
  if(v==='join'){
    b.innerHTML='<p class="sub">Écris le code de la table que ton ami t’a donné.</p><div class="row"><input id="kcCode" maxlength="6" placeholder="CODE" autocomplete="off" style="text-transform:uppercase;letter-spacing:.2em;max-width:220px"><button class="btn" data-kc="join">Rejoindre</button><button class="btn alt" data-kc="menu">Retour</button></div>';
    const i=$('kcCode');if(i){i.focus();i.onkeydown=e=>{if(e.key==='Enter')menuAct('join')}}return}
  const rules=k==='bj'?['Tu joues contre le croupier, pas contre les autres joueurs : approche-toi le plus possible de 21 sans dépasser.','Les figures valent 10, l’As vaut 1 ou 11. Deux cartes qui font 21, c’est un <b>blackjack</b> : payé 3 pour 2.','Tirer : prendre une carte. Rester : s’arrêter. Doubler : doubler ta mise et prendre une seule carte. Séparer : faire deux mains avec une paire.','Le croupier tire jusqu’à 17. Le plus de jetons à la fin des manches gagne.']:
    ['Texas Hold’em : 2 cartes cachées pour toi, 5 cartes communes au centre (le flop, le tournant, la rivière).','À chaque tour de mise : te coucher, parler (si personne n’a misé), suivre, relancer ou faire tapis.','La meilleure combinaison de 5 cartes remporte le pot. Les blindes doublent toutes les 8 mains.','Le dernier joueur qui a encore des jetons gagne la partie.'];
  b.innerHTML='<div class="kc-menu"><p class="sub">'+(k==='bj'?'Le Blackjack de Kuroven : la même table que Ma Vie, un sabot de 6 jeux et le croupier en face de toi.':'Le Poker de Kuroven : Texas Hold’em sans limite, jusqu’à 8 joueurs autour de la table de Ma Vie.')+'</p>'+
    '<div class="mlg"><button class="mlb" data-kc="tolocal"><b>Jouer contre l’ordinateur</b><small>Avec des robots, sans compte, tout de suite.</small></button>'+
    '<button class="mlb" data-kc="create"><b>Créer une table en ligne</b><small>Chacun sur son appareil, tu partages un code. Compte requis.</small></button>'+
    '<button class="mlb" data-kc="tojoin"><b>Rejoindre avec un code</b><small>Un ami t’a donné le code de sa table.</small></button></div>'+
    '<details class="ucrules"><summary>Règles du jeu</summary><ul>'+rules.map(x=>'<li>'+x+'</li>').join('')+'</ul></details></div>'}
function renderLobby(){
  const v=R.v,k=R.kind,b=body(k),host=isMe(R.host),max=k==='pk'?8:6;
  b.innerHTML='<div class="kc-lobby"><p class="sub">'+KN[k]+' · '+v.players.length+' sur '+max+' places'+(k==='bj'?' · '+v.opts.rounds+' manches':'')+'</p><div class="rmCode" aria-label="Code de la table">'+esc(R.code||'')+'</div><p class="sub">Partage ce code : tes amis le tapent dans « Rejoindre avec un code ».</p>'+
    v.players.map(p=>'<div class="fr-row">'+ava(p)+'<div class="g"><b>'+esc(p.name)+(isMe(p.id)?' (toi)':'')+'</b><small>'+(p.bot?'Robot':p.id===R.host?'Hôte':'Joueur')+'</small></div>'+(host&&p.bot?'<button class="btn alt sm" data-kc="rmbot" data-v="'+esc(p.id)+'">Retirer</button>':'')+'</div>').join('')+
    '<div class="row" style="margin-top:12px">'+(host?'<button class="btn" data-kc="start"'+(v.players.length<(k==='pk'?2:1)?' disabled':'')+'>Lancer la partie</button><button class="btn alt" data-kc="addbot"'+(v.players.length>=max?' disabled':'')+'>Ajouter un robot</button>':'<span class="hint">En attente du lancement par l’hôte…</span>')+'<button class="btn alt" data-kc="quit">Quitter</button></div></div>'}
function renderEnd(){
  const v=R.v,k=R.kind,b=body(k),sc=v.players.slice().sort((a,c)=>c.chips-a.chips),top=sc.slice(0,3),ord=top.length===3?[1,0,2]:top.length===2?[1,0]:[0];
  const w=sc[0],mine=w&&isMe(w.id);
  b.innerHTML='<div class="kc-end"><h2 style="text-align:center">'+(mine?'Tu gagnes la partie !':esc(w?w.name:'?')+' gagne la partie')+'</h2>'+
    '<div class="vpod">'+ord.map(i=>{const p=top[i];return'<div class="vpd r'+(i+1)+'"><div class="vpav">'+ava(p)+'</div><div class="nm">'+(isMe(p.id)?'Toi':esc(p.name))+'</div><div class="ps">'+fmt(p.chips)+' jetons</div><div class="bl"><span>'+(i+1)+'</span></div></div>'}).join('')+'</div>'+
    '<table><tr><th>Joueur</th><th>Jetons</th></tr>'+sc.map((p,i)=>'<tr><td>'+(i+1)+'. '+(isMe(p.id)?'Toi':esc(p.name))+'</td><td>'+fmt(p.chips)+'</td></tr>').join('')+'</table>'+
    '<div class="row" style="margin-top:14px;justify-content:center">'+(R.mode==='local'?'<button class="btn" data-kc="again">Rejouer</button>':'')+'<button class="btn alt" data-kc="quit">Retour au menu</button></div></div>';
  if(R.conf!==R.key&&typeof vieConfetti==='function'&&!reduce()){R.conf=R.key;setTimeout(vieConfetti,400)}}

/* ---------------- Boutons ---------------- */
async function menuAct(a,b){
  const k=curKind();if(!k)return;
  try{
    switch(a){
      case 'menu':MV[k]='menu';break;
      case 'tolocal':MV[k]='local';break;
      case 'tojoin':if(!me){openWelcome();return}MV[k]='join';break;
      case 'obots':OPT[k].bots=+b.dataset.v;break;
      case 'orounds':OPT.bj.rounds=+b.dataset.v;break;
      case 'golocal':case 'again':MV[k]='menu';startLocal(k);return;
      case 'create':{if(!me){openWelcome();return}say(k,'Création de la table…');const d=await call('create',{kind:k,opts:{rounds:OPT.bj.rounds}});say(k,'');attachOnline(k,d.view,d.id);return}
      case 'join':{const c=(($('kcCode')||{}).value||'').trim();if(c.length<4){say(k,'Écris le code de la table.');return}say(k,'Connexion…');const d=await call('join',{code:c});if(d.view.kind!==k){say(k,'Ce code correspond à une table de '+KN[d.view.kind]+'.');return}say(k,'');attachOnline(k,d.view,d.id);return}
    }
    render()}
  catch(e){say(k,e.message||String(e))}}
async function tableAct(a,b){
  if(!R)return;const k=R.kind;
  try{
    switch(a){
      case 'fs':toggleFs();return;
      case 'land':try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch(e){}return;
      case 'quit':
        if(R.v&&R.v.status==='playing'&&Date.now()-(tableAct.q||0)>4000){tableAct.q=Date.now();b.textContent='Confirmer : quitter ?';return}
        tableAct.q=0;if(document.fullscreenElement)try{document.exitFullscreen()}catch(e){}if(R.mode==='online'){try{await call('leave',{id:R.id})}catch(e){}}stop();MV[k]='menu';render();return;
      case 'again':MV[k]='menu';startLocal(k);return;
      case 'start':{const d=await call('start',{id:R.id});apply(d.view);return}
      case 'addbot':{const d=await call('addbot',{id:R.id});apply(d.view);return}
      case 'rmbot':{const d=await call('rmbot',{id:R.id,bot:b.dataset.v});apply(d.view);return}
      case 'chip':R.pend=(R.pend||0)+(+b.dataset.v);R.key='';render();return;
      case 'clear':R.pend=0;R.key='';render();return;
      case 'same':R.pend=lastBet;R.key='';render();return;
      case 'bet':{const v=R.pend;if(v<10)return;lastBet=v;R.pend=0;await act('bet',v);return}
      case 'rset':R.raiseTo=+b.dataset.v;{const r=$('kcRange');if(r){r.value=R.raiseTo;$('kcRv').textContent=fmt(R.raiseTo)}document.querySelectorAll('#kcRoom .kc-rpop .pre button').forEach(x=>x.classList.toggle('on',x===b))}return;
      case 'ropen':R.raiseOpen=true;R.key='';render();return;
      case 'rclose':R.raiseOpen=false;R.key='';render();return;
      case 'raise':{const v=R.v,mp=v.players.find(p=>isMe(p.id));const to=R.raiseTo;R.raiseTo=0;R.raiseOpen=false;await act(to>=mp.bet+mp.chips?'allin':'raise',to);return}
      default:await act(a)}}
  catch(e){say(k,e.message||String(e))}}
document.addEventListener('click',e=>{
  const b=e.target.closest('#v-bj [data-kc],#v-pk [data-kc]');if(!b||b.disabled)return;e.preventDefault();
  const a=b.dataset.kc;
  if(['menu','tolocal','tojoin','obots','orounds','golocal','create','join'].includes(a)&&(!R||R.kind!==curKind()))return menuAct(a,b);
  if(a==='again'&&R&&R.mode==='local')return tableAct('again',b);
  return tableAct(a,b)});
document.addEventListener('keydown',e=>{ // raccourcis clavier pendant ton tour
  if(!R||!R.v||R.v.status!=='playing'||curKind()!==R.kind||/input|textarea/i.test((e.target.tagName||'')))return;
  if(R.kind==='pk'&&R.raiseOpen){if(e.key==='Escape'){e.preventDefault();tableAct('rclose');return}if(e.key==='Enter'){const ok=document.querySelector('#kcRoom [data-kc="raise"]');if(ok){e.preventDefault();ok.click()}return}}
  if(R.kind==='bj'&&R.v.phase==='bet'){const k=e.key.toLowerCase();const t=k==='m'?'same':e.key==='Enter'?'bet':'';if(t){const b=document.querySelector('#kcRoom [data-kc="'+t+'"]');if(b&&!b.disabled){e.preventDefault();b.click()}return}}
  const m={bj:{h:'hit',r:'stand',d:'double',s:'split'},pk:{c:'call',p:'check',f:'fold',r:'ropen',t:'allin'}}[R.kind];if(e.key.toLowerCase()==='e'&&!e.ctrlKey&&!e.metaKey&&document.fullscreenEnabled){e.preventDefault();toggleFs();return}const a=m[e.key.toLowerCase()];if(!a)return;
  const btn=document.querySelector('#kcRoom [data-kc="'+a+'"]');if(btn&&!btn.disabled){e.preventDefault();btn.click()}});

/* ---------------- Interface avec index.html ---------------- */
window.KCAS={
  async enter(k){
    if(!R&&me&&sb){try{const d=await call('mine',{kind:k});if(d&&d.view&&!R)attachOnline(k,d.view,d.id)}catch(e){}}
    render()},
  busy(){return!!(R&&R.mode==='online'&&R.v&&(R.v.status==='lobby'||R.v.status==='playing'))},
  live(){return R&&R.v&&(R.v.status==='lobby'||R.v.status==='playing')?{k:R.kind,t:KN[R.kind]+(R.code?' '+R.code:'')}:null}};
})();
