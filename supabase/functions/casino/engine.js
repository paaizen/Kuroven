/* =====================================================================
   Kuroven Casino : moteur du Blackjack et du Poker (Texas Hold'em).
   Aucun affichage ici : uniquement les règles. Le même fichier sert
   - au site (parties contre l'ordinateur, chargé par casino.js),
   - au serveur en ligne (fonction Supabase supabase/functions/casino).
   Tout l'état d'une partie est un objet JSON ; chaque fonction le modifie
   et renvoie une erreur lisible quand une action est interdite.
   ===================================================================== */
(function(G){
'use strict';

/* ---------------- Cartes ---------------- */
const RANKS='23456789TJQKA',SUITS='SHDC';
function deck(n){const d=[];for(let k=0;k<(n||1);k++)for(const s of SUITS)for(const r of RANKS)d.push(r+s);return d}
function rnd(){ // vrai hasard quand il existe (serveur, navigateurs récents)
  try{const a=new Uint32Array(1);(G.crypto||crypto).getRandomValues(a);return a[0]/4294967296}catch(e){return Math.random()}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));const t=a[i];a[i]=a[j];a[j]=t}return a}
const rankV=c=>RANKS.indexOf(c[0])+2; // 2..14

class GameError extends Error{}
const fail=m=>{throw new GameError(m)};
const now=()=>Date.now();
function log(st,o){st.log.push(Object.assign({n:++st.seq,t:now()},o));if(st.log.length>40)st.log.splice(0,st.log.length-40)}
const BOTN=['Akira','Yumi','Kenji','Sora','Hana','Ren','Mika','Taro'];
function addBot(st){
  const used=st.players.map(p=>p.name),name=BOTN.find(n=>!used.includes(n))||('Bot '+(st.players.length+1));
  st.players.push({id:'bot-'+Math.floor(rnd()*1e9).toString(36),name,av:null,bot:true})}

/* =====================================================================
   BLACKJACK — sabot de 6 jeux, croupier reste sur 17, blackjack payé 3 pour 2,
   doubler sur les 2 premières cartes, séparer une paire (une fois).
   ===================================================================== */
const BJ={T_BET:20000,T_TURN:25000,T_PAY:6500,DEAL_STEP:420,DEALER_STEP:800,MIN:10};
function bjVal(cards){
  let t=0,a=0;for(const c of cards){if(!c)continue;const r=c[0];if(r==='A'){a++;t+=11}else if('TJQK'.includes(r))t+=10;else t+=+r}
  while(t>21&&a){t-=10;a--}return{t,soft:a>0}}
const bjIsBJ=h=>h.cards.length===2&&!h.split&&bjVal(h.cards).t===21;

function bjNew(opts){
  const o=Object.assign({rounds:10,start:1000},opts||{});
  if(![5,10,15].includes(o.rounds))o.rounds=10;
  return{kind:'bj',status:'lobby',opts:{rounds:o.rounds,start:1000},players:[],dealer:[],shoe:[],round:0,phase:null,turn:null,deadline:0,at:0,log:[],seq:0}}
function bjShoe(st){if(st.shoe.length<52){st.shoe=shuffle(deck(6));log(st,{a:'shuffle'})}}
const bjDraw=st=>{bjShoe(st);return st.shoe.pop()};
function bjStart(st){
  if(st.status!=='lobby')fail('La partie a déjà commencé');
  if(st.players.length<1)fail('Il faut au moins un joueur');
  st.players.forEach(p=>{p.chips=st.opts.start;p.out=false;p.hands=[];p.bet=0;p.won=0});
  st.status='playing';st.shoe=shuffle(deck(6));bjRound(st)}
function bjRound(st){
  st.round++;st.dealer=[];st.turn=null;
  st.players.forEach(p=>{p.hands=[];p.bet=0;p.won=0;if(p.chips<BJ.MIN)p.out=true});
  if(!st.players.some(p=>!p.out))return bjEnd(st);
  st.phase='bet';st.at=now();st.deadline=st.at+BJ.T_BET;log(st,{a:'round',r:st.round})}
function bjBet(st,uid,amount){
  const p=st.players.find(x=>x.id===uid);if(!p||p.out)fail('Tu ne joues pas cette manche');
  if(st.phase!=='bet')fail('Les mises sont fermées');
  if(p.bet)fail('Tu as déjà misé');
  amount=Math.floor(+amount||0);
  if(amount<BJ.MIN)fail('Mise minimum : '+BJ.MIN);
  if(amount>p.chips)fail('Tu n’as pas assez de jetons');
  p.bet=amount;p.chips-=amount;log(st,{a:'bet',u:uid,v:amount});
  if(st.players.every(x=>x.out||x.bet))bjDeal(st)}
function bjDeal(st){
  const live=st.players.filter(p=>p.bet>0);
  if(!live.length){ // personne n'a misé : manche passée
    log(st,{a:'skip'});st.phase='pay';st.at=now();st.deadline=st.at+1500;return}
  live.forEach(p=>{p.hands=[{cards:[],bet:p.bet,done:false,res:null}]});
  for(let k=0;k<2;k++){live.forEach(p=>p.hands[0].cards.push(bjDraw(st)));st.dealer.push(bjDraw(st))}
  st.phase='deal';st.at=now();st.deadline=st.at+BJ.DEAL_STEP*(live.length*2+2)+400;
  live.forEach(p=>{if(bjIsBJ(p.hands[0]))p.hands[0].done=true});
  log(st,{a:'deal'})}
function bjAfterDeal(st){
  // le croupier regarde s'il a un blackjack (carte visible As ou 10)
  if(bjVal(st.dealer).t===21){log(st,{a:'dealerbj'});return bjDealer(st)}
  st.phase='play';bjNext(st,null)}
function bjNext(st){ // prochain joueur / prochaine main encore à jouer
  for(let i=0;i<st.players.length;i++){const p=st.players[i];
    for(let h=0;h<p.hands.length;h++){if(!p.hands[h].done){st.turn={u:p.id,h};st.at=now();st.deadline=st.at+BJ.T_TURN;return}}}
  st.turn=null;bjDealer(st)}
function bjAct(st,uid,a){
  if(st.phase!=='play'||!st.turn||st.turn.u!==uid)fail('Ce n’est pas ton tour');
  const p=st.players.find(x=>x.id===uid),h=p.hands[st.turn.h];
  if(a==='hit'){h.cards.push(bjDraw(st));const v=bjVal(h.cards).t;log(st,{a:'hit',u:uid,h:st.turn.h});if(v>=21)h.done=true}
  else if(a==='stand'){h.done=true;log(st,{a:'stand',u:uid,h:st.turn.h})}
  else if(a==='double'){
    if(h.cards.length!==2)fail('On double seulement avec 2 cartes');
    if(p.chips<h.bet)fail('Pas assez de jetons pour doubler');
    p.chips-=h.bet;h.bet*=2;h.dbl=true;h.cards.push(bjDraw(st));h.done=true;log(st,{a:'double',u:uid,h:st.turn.h})}
  else if(a==='split'){
    if(h.cards.length!==2||p.hands.length>1)fail('Séparation impossible');
    if(bjVal([h.cards[0]]).t!==bjVal([h.cards[1]]).t)fail('Il faut deux cartes de même valeur');
    if(p.chips<h.bet)fail('Pas assez de jetons pour séparer');
    p.chips-=h.bet;
    const h2={cards:[h.cards.pop()],bet:h.bet,done:false,res:null,split:true};h.split=true;
    h.cards.push(bjDraw(st));h2.cards.push(bjDraw(st));p.hands.push(h2);
    if(h.cards[0][0]==='A'){h.done=true;h2.done=true} // As séparés : une seule carte chacun
    log(st,{a:'split',u:uid})}
  else fail('Action inconnue');
  if(!h.done){st.at=now();st.deadline=st.at+BJ.T_TURN;return}
  bjNext(st)}
function bjDealer(st){
  st.phase='dealer';st.turn=null;
  const need=st.players.some(p=>p.hands.some(h=>bjVal(h.cards).t<=21&&!bjIsBJ(h)));
  let n=0;if(need){while(bjVal(st.dealer).t<17){st.dealer.push(bjDraw(st));n++}}
  st.at=now();st.deadline=st.at+900+n*BJ.DEALER_STEP;log(st,{a:'dealer',n})}
function bjPay(st){
  const d=bjVal(st.dealer).t,dbj=st.dealer.length===2&&d===21;
  st.players.forEach(p=>{p.won=0;p.hands.forEach(h=>{
    const v=bjVal(h.cards).t,bj=bjIsBJ(h);let r,g=0;
    if(v>21){r='bust'}
    else if(bj&&!dbj){r='bj';g=h.bet+Math.floor(h.bet*1.5)}
    else if(dbj&&!bj){r='lose'}
    else if(d>21||v>d){r='win';g=h.bet*2}
    else if(v===d){r='push';g=h.bet}
    else r='lose';
    h.res=r;h.gain=g-h.bet;p.chips+=g;p.won+=g-h.bet})});
  st.phase='pay';st.at=now();st.deadline=st.at+BJ.T_PAY;log(st,{a:'pay'})}
function bjEnd(st){st.status='finished';st.phase=null;st.turn=null;st.deadline=0;log(st,{a:'end'})}
/* robot : stratégie de base simplifiée */
function bjBot(st,p){
  if(st.phase==='bet'&&!p.bet&&!p.out){const b=Math.max(BJ.MIN,Math.min(p.chips,Math.round(p.chips*(.05+rnd()*.08)/10)*10));return bjBet(st,p.id,b)}
  if(st.phase!=='play'||!st.turn||st.turn.u!==p.id)return;
  const h=p.hands[st.turn.h],{t,soft}=bjVal(h.cards),up=bjVal([st.dealer[0]]).t;
  if(h.cards.length===2&&p.hands.length===1&&bjVal([h.cards[0]]).t===bjVal([h.cards[1]]).t&&(h.cards[0][0]==='A'||h.cards[0][0]==='8')&&p.chips>=h.bet)return bjAct(st,p.id,'split');
  if(h.cards.length===2&&(t===11||(t===10&&up<10))&&!soft&&p.chips>=h.bet)return bjAct(st,p.id,'double');
  let hit;if(soft)hit=t<=17||(t===18&&up>=9);else hit=t<=11||(t<=16&&up>=7)||(t===12&&up<=3);
  return bjAct(st,p.id,hit?'hit':'stand')}
function bjTick(st){
  if(st.status!=='playing')return false;const T=now();let ch=false;
  for(let i=0;i<20;i++){
    // robots : ils réfléchissent un peu avant d'agir
    if(st.phase==='bet'){const b=st.players.find(p=>p.bot&&!p.bet&&!p.out);if(b&&T-st.at>700+rnd()*900){bjBot(st,b);ch=true;continue}}
    if(st.phase==='play'&&st.turn){const p=st.players.find(x=>x.id===st.turn.u);if(p&&p.bot&&T-st.at>900){bjBot(st,p);ch=true;continue}}
    if(T<st.deadline)break;ch=true;
    if(st.phase==='bet')bjDeal(st);
    else if(st.phase==='deal')bjAfterDeal(st);
    else if(st.phase==='play'){const p=st.players.find(x=>x.id===st.turn.u);p.hands[st.turn.h].done=true;log(st,{a:'stand',u:p.id,h:st.turn.h,auto:true});bjNext(st)}
    else if(st.phase==='dealer')bjPay(st);
    else if(st.phase==='pay'){if(st.round>=st.opts.rounds)bjEnd(st);else bjRound(st)}
    else break;
    if(st.status!=='playing')break}
  return ch}
function bjView(st,uid){
  const hide=st.phase==='deal'||st.phase==='play';
  return{kind:'bj',status:st.status,opts:st.opts,round:st.round,phase:st.phase,turn:st.turn,deadline:st.deadline,now:now(),
    shoe_n:st.shoe.length,log:st.log.slice(-12),
    dealer:st.dealer.map((c,i)=>i===1&&hide?null:c),
    players:st.players.map(p=>({id:p.id,name:p.name,av:p.av,bot:!!p.bot,chips:p.chips||0,bet:p.bet||0,out:!!p.out,won:p.won||0,
      hands:(p.hands||[]).map(h=>({cards:h.cards,bet:h.bet,done:h.done,res:h.res,gain:h.gain||0,dbl:!!h.dbl}))}))}}

/* =====================================================================
   POKER — Texas Hold'em sans limite. 1000 jetons, petite et grosse blinde
   qui doublent toutes les 8 mains. Pots annexes gérés pour les tapis.
   ===================================================================== */
const PK={T_TURN:30000,T_SHOW:7500,T_FOLD:3500,DEAL_STEP:300,STREET:900,BLIND_EVERY:8};
const HN=['Carte haute','Paire','Deux paires','Brelan','Quinte','Couleur','Full','Carré','Quinte flush'];
const RN={2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'Valet',12:'Dame',13:'Roi',14:'As'};
const RNP={2:'2',3:'3',4:'4',5:'5',6:'6',7:'7',8:'8',9:'9',10:'10',11:'Valets',12:'Dames',13:'Rois',14:'As'};
/* force d'une main de 5 cartes : [catégorie, départages...] */
function eval5(cs){
  const v=cs.map(rankV).sort((a,b)=>b-a),fl=cs.every(c=>c[1]===cs[0][1]);
  const cnt={};v.forEach(x=>cnt[x]=(cnt[x]||0)+1);
  const grp=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a);
  let u=[...new Set(v)],st=0;
  if(u.length===5){if(u[0]-u[4]===4)st=u[0];else if(u[0]===14&&u[1]===5)st=5}
  if(st&&fl)return[8,st];
  if(cnt[grp[0]]===4)return[7,grp[0],grp[1]];
  if(cnt[grp[0]]===3&&cnt[grp[1]]===2)return[6,grp[0],grp[1]];
  if(fl)return[5,...v];
  if(st)return[4,st];
  if(cnt[grp[0]]===3)return[3,grp[0],...grp.slice(1)];
  if(cnt[grp[0]]===2&&cnt[grp[1]]===2)return[2,grp[0],grp[1],grp[2]];
  if(cnt[grp[0]]===2)return[1,grp[0],...grp.slice(1)];
  return[0,...v]}
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d}return 0};
function best(cards){ // meilleure combinaison de 5 cartes parmi 5, 6 ou 7
  let b=null,bc=null;const n=cards.length;
  (function rec(start,pick){
    if(pick.length===5){const five=pick.map(i=>cards[i]),s=eval5(five);if(!b||cmp(s,b)>0){b=s;bc=five}return}
    for(let i=start;i<=n-(5-pick.length);i++)rec(i+1,pick.concat(i))})(0,[]);
  return{s:b,cards:bc,name:handName(b)}}
function handName(s){
  if(!s)return'';const k=s[0];
  if(k===1)return'Paire de '+RNP[s[1]];
  if(k===2)return'Deux paires, '+RNP[s[1]]+' et '+RNP[s[2]];
  if(k===3)return'Brelan de '+RNP[s[1]];
  if(k===4)return'Quinte au '+RN[s[1]];
  if(k===6)return'Full aux '+RNP[s[1]]+' par les '+RNP[s[2]];
  if(k===7)return'Carré de '+RNP[s[1]];
  if(k===8)return s[1]===14?'Quinte flush royale':'Quinte flush au '+RN[s[1]];
  if(k===5)return'Couleur hauteur '+RN[s[1]];
  return'Hauteur '+RN[s[1]]}

function pkNew(opts){
  const o=Object.assign({start:1000},opts||{});
  return{kind:'pk',status:'lobby',opts:{start:1000,sb:10,bb:20},players:[],deck:[],board:[],btn:-1,hand:0,phase:null,turn:-1,cur:0,minr:0,deadline:0,at:0,show:null,log:[],seq:0}}
function pkStart(st){
  if(st.status!=='lobby')fail('La partie a déjà commencé');
  if(st.players.length<2)fail('Il faut au moins 2 joueurs (ajoute un robot)');
  st.players.forEach(p=>{p.chips=st.opts.start;p.out=false});
  st.status='playing';st.btn=Math.floor(rnd()*st.players.length)-1;pkHand(st)}
const live=st=>st.players.filter(p=>!p.out);
function nextIdx(st,i,f){const n=st.players.length;for(let k=1;k<=n;k++){const j=(i+k+n)%n;if(f(st.players[j]))return j}return -1}
function pkHand(st){
  st.players.forEach(p=>{if(p.chips<=0)p.out=true});
  if(live(st).length<2)return pkEnd(st);
  st.hand++;
  const lvl=Math.floor((st.hand-1)/PK.BLIND_EVERY);st.sb=10*Math.pow(2,lvl);st.bb=st.sb*2;
  st.deck=shuffle(deck(1));st.board=[];st.show=null;
  st.players.forEach(p=>{p.cards=[];p.bet=0;p.total=0;p.folded=!!p.out;p.allin=false;p.acted=false;p.last=null;p.win=0});
  st.btn=nextIdx(st,st.btn,p=>!p.out);
  const heads=live(st).length===2;
  const sbi=heads?st.btn:nextIdx(st,st.btn,p=>!p.out),bbi=nextIdx(st,sbi,p=>!p.out);
  pkPost(st,sbi,st.sb,'sb');pkPost(st,bbi,st.bb,'bb');
  for(let k=0;k<2;k++){let i=st.btn;for(let c=0;c<live(st).length;c++){i=nextIdx(st,i,p=>!p.out);st.players[i].cards.push(st.deck.pop())}}
  st.cur=st.bb;st.minr=st.bb;st.phase='preflop';st.sbi=sbi;st.bbi=bbi;
  log(st,{a:'hand',h:st.hand,b:st.players[st.btn].id,sb:st.sb,bb:st.bb});
  st.turn=nextIdx(st,bbi,p=>!p.folded&&!p.allin);
  st.at=now();st.deadline=st.at+PK.DEAL_STEP*(live(st).length*2)+PK.T_TURN;st.dealt=st.at;
  pkCheckRound(st)}
function pkPost(st,i,amt,kind){const p=st.players[i],a=Math.min(amt,p.chips);p.chips-=a;p.bet+=a;p.total+=a;if(!p.chips)p.allin=true;p.last=kind;log(st,{a:kind,u:p.id,v:a})}
function pkAct(st,uid,a,amount){
  if(st.status!=='playing'||!['preflop','flop','turn','river'].includes(st.phase))fail('Pas de mise en cours');
  const p=st.players[st.turn];if(!p||p.id!==uid)fail('Ce n’est pas ton tour');
  const call=st.cur-p.bet;
  if(a==='fold'){p.folded=true;p.last='fold';log(st,{a:'fold',u:uid})}
  else if(a==='check'){if(call>0)fail('Tu dois suivre, relancer ou te coucher');p.last='check';log(st,{a:'check',u:uid})}
  else if(a==='call'){if(call<=0)fail('Rien à suivre');const c=Math.min(call,p.chips);p.chips-=c;p.bet+=c;p.total+=c;if(!p.chips)p.allin=true;p.last=p.allin?'allin':'call';log(st,{a:p.allin?'allin':'call',u:uid,v:c})}
  else if(a==='raise'||a==='allin'){
    let to=a==='allin'?p.bet+p.chips:Math.floor(+amount||0);
    if(to>p.bet+p.chips)fail('Tu n’as pas assez de jetons');
    const full=to-st.cur>=st.minr;
    if(to<=st.cur)fail('La relance doit dépasser '+st.cur);
    if(!full&&to<p.bet+p.chips)fail('Relance minimum : '+(st.cur+st.minr));
    const add=to-p.bet;p.chips-=add;p.bet=to;p.total+=add;if(!p.chips)p.allin=true;
    if(full){st.minr=to-st.cur;st.players.forEach(x=>{if(x!==p)x.acted=false})}
    st.cur=to;p.last=p.allin?'allin':'raise';log(st,{a:p.allin?'allin':'raise',u:uid,v:to})}
  else fail('Action inconnue');
  p.acted=true;
  pkAdvance(st)}
function pkAdvance(st){
  const inHand=st.players.filter(p=>!p.folded);
  if(inHand.length===1)return pkWinAlone(st,inHand[0]);
  const nx=nextIdx(st,st.turn,p=>!p.folded&&!p.allin&&(!p.acted||p.bet<st.cur));
  if(nx>=0){st.turn=nx;st.at=now();st.deadline=st.at+PK.T_TURN;return}
  pkStreet(st)}
function pkCheckRound(st){ // après les blindes : si personne ne peut plus miser, on dévoile la suite
  const can=st.players.filter(p=>!p.folded&&!p.allin);
  if(st.turn<0||(can.length===1&&can[0].bet>=st.cur)){st.turn=-1;pkStreet(st)}}
function pkStreet(st){
  st.players.forEach(p=>{p.bet=0;p.acted=false;if(!p.folded&&!p.allin)p.last=null});st.cur=0;st.minr=st.bb;
  const order=['preflop','flop','turn','river'],k=order.indexOf(st.phase);
  if(k===3)return pkShowdown(st);
  const n=k===0?3:1;for(let i=0;i<n;i++)st.board.push(st.deck.pop());
  st.phase=order[k+1];log(st,{a:st.phase,c:st.board.slice()});
  const can=st.players.filter(p=>!p.folded&&!p.allin);
  if(can.length<=1){ // tout le monde est à tapis : on dévoile la suite tranquillement
    st.turn=-1;st.runout=true;st.at=now();st.deadline=st.at+PK.STREET+700;return}
  st.turn=nextIdx(st,st.btn,p=>!p.folded&&!p.allin);st.at=now();st.deadline=st.at+PK.STREET+PK.T_TURN}
function pkPots(st){ // pots principal et annexes
  const ps=st.players.filter(p=>p.total>0),lv=[...new Set(ps.filter(p=>!p.folded).map(p=>p.total))].sort((a,b)=>a-b);
  const pots=[];let prev=0;
  lv.forEach(L=>{let amt=0;ps.forEach(p=>{amt+=Math.max(0,Math.min(p.total,L)-prev)});
    const el=st.players.filter(p=>!p.folded&&p.total>=L);if(amt>0)pots.push({amt,el});prev=L});
  const rest=ps.reduce((a,p)=>a+Math.max(0,p.total-prev),0);if(rest>0&&pots.length)pots[pots.length-1].amt+=rest;
  return pots}
function pkShowdown(st){
  st.phase='showdown';st.turn=-1;
  const res={};st.players.filter(p=>!p.folded).forEach(p=>{res[p.id]=best(p.cards.concat(st.board))});
  const pots=pkPots(st),wins=[];
  pots.forEach((pt,i)=>{let bs=null,w=[];pt.el.forEach(p=>{const s=res[p.id].s;const c=bs?cmp(s,bs):1;if(c>0){bs=s;w=[p]}else if(c===0)w.push(p)});
    const sh=Math.floor(pt.amt/w.length);let odd=pt.amt-sh*w.length;
    const ord=w.slice().sort((a,b)=>((st.players.indexOf(a)-st.btn+st.players.length)%st.players.length)-((st.players.indexOf(b)-st.btn+st.players.length)%st.players.length));
    ord.forEach(p=>{const g=sh+(odd>0?1:0);if(odd>0)odd--;p.chips+=g;p.win+=g});
    wins.push({pot:i,amt:pt.amt,u:w.map(p=>p.id),name:res[w[0].id].name})});
  st.show={res:Object.fromEntries(Object.entries(res).map(([u,r])=>[u,{name:r.name,cards:r.cards,cat:r.s[0]}])),wins};
  st.at=now();st.deadline=st.at+PK.T_SHOW+(st.runout?0:0);log(st,{a:'show',w:wins})}
function pkWinAlone(st,p){
  const pot=st.players.reduce((a,x)=>a+x.total,0);p.chips+=pot;p.win=pot;
  st.phase='showdown';st.turn=-1;st.show={alone:true,wins:[{pot:0,amt:pot,u:[p.id],name:''}],res:{}};
  st.at=now();st.deadline=st.at+PK.T_FOLD;log(st,{a:'win',u:p.id,v:pot})}
function pkEnd(st){st.status='finished';st.phase=null;st.turn=-1;st.deadline=0;log(st,{a:'end'})}
/* robot : force de la main + un peu de bluff */
function pkStrength(st,p){
  if(!st.board.length){const [a,b]=p.cards.map(rankV).sort((x,y)=>y-x),pair=a===b,suited=p.cards[0][1]===p.cards[1][1];
    let s=(a+b)/28;if(pair)s=.55+a/30;if(suited)s+=.06;if(a-b===1)s+=.04;if(a===14)s+=.08;return Math.min(1,s)}
  const r=best(p.cards.concat(st.board)),k=r.s[0];
  const boardOnly=st.board.length>=5?best(st.board).s[0]:-1;
  let s=[.18,.45,.62,.74,.82,.86,.93,.98,1][k];if(k<=boardOnly)s-=.25;if(k===1&&r.s[1]>=11)s+=.08;return Math.max(0,Math.min(1,s))}
function pkBot(st,p){
  const call=st.cur-p.bet,pot=st.players.reduce((a,x)=>a+x.total,0),s=pkStrength(st,p)+(rnd()-.5)*.18;
  const odds=call>0?call/(pot+call):0;
  if(s>.78&&rnd()<.7){const to=Math.min(p.bet+p.chips,st.cur+Math.max(st.minr,Math.round(pot*(.5+rnd()*.5)/st.bb)*st.bb));if(to>st.cur)return pkAct(st,p.id,to>=p.bet+p.chips?'allin':'raise',to)}
  if(call<=0)return pkAct(st,p.id,s>.6&&rnd()<.35?'raise':'check',st.cur+st.minr);
  if(s>odds+.12||call<=st.bb&&s>.3)return pkAct(st,p.id,'call');
  return pkAct(st,p.id,'fold')}
function pkTick(st){
  if(st.status!=='playing')return false;const T=now();let ch=false;
  for(let i=0;i<30;i++){
    const inBet=['preflop','flop','turn','river'].includes(st.phase)&&st.turn>=0;
    if(inBet){const p=st.players[st.turn];const ready=T-Math.max(st.at,st.dealt+PK.DEAL_STEP*live(st).length*2)>1100;
      if(p&&p.bot&&ready){try{pkBot(st,p)}catch(e){try{pkAct(st,p.id,st.cur>p.bet?'fold':'check')}catch(x){}}ch=true;continue}}
    if(T<st.deadline)break;ch=true;
    if(inBet){const p=st.players[st.turn];pkAct(st,p.id,st.cur>p.bet?'fold':'check');st.log[st.log.length-1].auto=true}
    else if(st.runout&&['flop','turn','river'].includes(st.phase)){if(st.phase==='river'){st.runout=false;pkShowdown(st)}else pkStreet(st)}
    else if(st.phase==='showdown'){st.runout=false;pkHand(st)}
    else break;
    if(st.status!=='playing')break}
  return ch}
function pkView(st,uid){
  const sd=st.phase==='showdown'&&st.show&&!st.show.alone;
  return{kind:'pk',status:st.status,opts:st.opts,hand:st.hand,phase:st.phase,deadline:st.deadline,now:now(),
    btn:st.btn,sbi:st.sbi,bbi:st.bbi,turn:st.turn,cur:st.cur,minr:st.minr,sb:st.sb,bb:st.bb,board:st.board,dealt:st.dealt,
    pot:st.players.reduce((a,p)=>a+(p.total||0),0),show:st.show,log:st.log.slice(-12),
    players:st.players.map(p=>({id:p.id,name:p.name,av:p.av,bot:!!p.bot,chips:p.chips||0,bet:p.bet||0,total:p.total||0,folded:!!p.folded,allin:!!p.allin,out:!!p.out,last:p.last||null,win:p.win||0,
      cards:(p.cards||[]).map(c=>(p.id===uid||(sd&&!p.folded))?c:null),n:(p.cards||[]).length}))}}

/* ---------------- Interface commune ---------------- */
const E={
  GameError,bjVal,best,eval5,cmp,handName,BJ,PK,
  create(kind,opts){return kind==='pk'?pkNew(opts):bjNew(opts)},
  join(st,p){
    if(st.status!=='lobby')fail('La partie a déjà commencé');
    if(st.players.some(x=>x.id===p.id))return;
    if(st.players.length>=(st.kind==='pk'?8:6))fail('La table est complète');
    st.players.push({id:p.id,name:String(p.name||'Joueur').slice(0,24),av:p.av||null})},
  addBot(st){if(st.status!=='lobby')fail('La partie a déjà commencé');if(st.players.length>=(st.kind==='pk'?8:6))fail('La table est complète');addBot(st)},
  removeBot(st,id){if(st.status!=='lobby')fail('La partie a déjà commencé');st.players=st.players.filter(p=>!(p.bot&&p.id===id))},
  leave(st,uid){
    const i=st.players.findIndex(p=>p.id===uid);if(i<0)return;
    if(st.status==='lobby'){st.players.splice(i,1);return}
    const p=st.players[i];
    if(st.kind==='pk'){if(st.turn===i&&['preflop','flop','turn','river'].includes(st.phase)){pkAct(st,uid,'fold')}else p.folded=true;p.out=true;p.chips=0;p.gone=true;
      if(st.status==='playing'&&live(st).filter(x=>!x.gone).length<1)pkEnd(st)}
    else{p.out=true;p.gone=true;p.hands.forEach(h=>h.done=true);if(st.turn&&st.turn.u===uid)bjNext(st);if(st.phase==='bet'&&st.players.every(x=>x.out||x.bet))bjDeal(st)}},
  start(st){return st.kind==='pk'?pkStart(st):bjStart(st)},
  act(st,uid,a,v){
    if(st.status!=='playing')fail('La partie n’est pas en cours');
    if(st.kind==='pk')return pkAct(st,uid,a,v);
    if(a==='bet')return bjBet(st,uid,v);
    return bjAct(st,uid,a)},
  tick(st){return st.kind==='pk'?pkTick(st):bjTick(st)},
  view(st,uid){return st.kind==='pk'?pkView(st,uid):bjView(st,uid)},
  ranking(st){return st.players.slice().sort((a,b)=>(b.chips||0)-(a.chips||0)).map(p=>({u:p.id,s:p.chips||0}))}};
G.KCASINO=E;
})(typeof globalThis!=='undefined'?globalThis:window);
