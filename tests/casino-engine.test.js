/* Tests du moteur Casino : node tests/casino-engine.test.js
   - mains de poker connues (classement correct)
   - milliers de parties entre robots : aucun jeton créé ni perdu, aucune erreur, chaque partie se termine
   - la copie du moteur utilisée par le serveur (supabase/functions/casino/engine.js) est identique */
'use strict';
const fs=require('fs'),path=require('path');
let T=1e12;Date.now=()=>T; // horloge simulée
require('../casino-engine.js');
const E=globalThis.KCASINO;let fails=0,checks=0;
const ok=(c,m)=>{checks++;if(!c){fails++;console.log('ECHEC :',m)}};

/* --- même moteur sur le site et sur le serveur --- */
const a=fs.readFileSync(path.join(__dirname,'..','casino-engine.js'),'utf8'),b=fs.readFileSync(path.join(__dirname,'..','supabase','functions','casino','engine.js'),'utf8');
ok(a===b,'supabase/functions/casino/engine.js doit être une copie exacte de casino-engine.js');

/* --- classement des mains --- */
const B=s=>E.best(s.split(' '));
const order=['2S 3D 5H 9C KD 7S 8H','2S 2D 5H 9C KD 7S 8H','2S 2D 5H 5C KD 7S 8H','2S 2D 2H 9C KD 7S 8H','AS 2D 3H 4C 5D 9S KH',
  '6S 7D 8H 9C TD 2S 2H','2H 5H 9H JH KH 3S 3D','2S 2D 2H 9C 9D 7S 8H','2S 2D 2H 2C KD 7S 8H','5H 6H 7H 8H 9H 2S 2D','TH JH QH KH AH 2S 3D'];
for(let i=1;i<order.length;i++)ok(E.cmp(B(order[i]).s,B(order[i-1]).s)>0,'ordre des mains '+i+' : '+B(order[i]).name+' > '+B(order[i-1]).name);
ok(B('AS 2D 3H 4C 5D 9S KH').name==='Quinte au 5','roue A-5 : '+B('AS 2D 3H 4C 5D 9S KH').name);
ok(B('TH JH QH KH AH 2S 3D').name==='Quinte flush royale','royale');
ok(E.cmp(B('AS AD KH QC 9D 2S 3H').s,B('AS AD KH QC 8D 2S 3H').s)>0,'kicker');
ok(E.cmp(B('AS AD 2H 2C 9D 9S KH').s,B('AS AD 9H 9C 3D 3S QH').s)>0,'deux paires : meilleure carte libre');
ok(E.best('2S 3D 4H 5C 6D 9S'.split(' ')).s[0]===4,'meilleure main parmi 6 cartes');
ok(E.bjVal(['AS','KD']).t===21&&E.bjVal(['AS','AD','9C']).t===21&&E.bjVal(['KS','QD','5C']).t===25,'valeurs au blackjack');

/* --- simulations --- */
function run(kind,nb,human){
  const st=E.create(kind,{rounds:5});
  for(let i=0;i<nb;i++)E.addBot(st);
  if(human)E.join(st,{id:'moi',name:'Moi'});
  E.start(st);
  const total=st.players.length*1000;let steps=0;
  while(st.status==='playing'&&steps<200000){
    steps++;T+=250;
    // l'humain joue au hasard (parfois des actions interdites, qui doivent être refusées proprement)
    if(human){try{
      const v=E.view(st,'moi'),me=v.players.find(p=>p.id==='moi');
      if(kind==='bj'){if(v.phase==='bet'&&!me.bet&&!me.out)E.act(st,'moi','bet',Math.min(me.chips,10+Math.floor(Math.random()*90)));
        else if(v.phase==='play'&&v.turn&&v.turn.u==='moi')E.act(st,'moi',['hit','stand','double','split'][Math.floor(Math.random()*4)])}
      else if(v.turn>=0&&v.players[v.turn].id==='moi'){const x=['fold','check','call','raise','allin'][Math.floor(Math.random()*5)];E.act(st,'moi',x,v.cur+v.minr+Math.floor(Math.random()*50))}
    }catch(e){if(!(e instanceof E.GameError))throw e}}
    E.tick(st);
    const chips=st.players.reduce((s,p)=>s+(p.chips||0),0);
    const inPlay=kind==='pk'&&['preflop','flop','turn','river'].includes(st.phase)?st.players.reduce((s,p)=>s+(p.total||0),0):0;
    if(kind==='pk'&&chips+inPlay!==total){ok(false,'poker : jetons '+(chips+inPlay)+' au lieu de '+total+' (main '+st.hand+', '+st.phase+')');return st}
    if(st.players.some(p=>(p.chips||0)<0)){ok(false,kind+' : jetons négatifs');return st}
  }
  ok(st.status==='finished',kind+' : la partie se termine ('+steps+' pas)');
  if(kind==='pk')ok(st.players.reduce((s,p)=>s+p.chips,0)===total,'poker : total final '+st.players.reduce((s,p)=>s+p.chips,0)+' = '+total);
  return st}
for(let g=0;g<300;g++)run('pk',g%2===0?1+(g%7):2+(g%6),g%2===0);
for(let g=0;g<300;g++)run('bj',1+(g%5),g%2===0);
/* blackjack : le croupier gagne un peu en moyenne (le jeu ne crée pas de jetons) */
let sum=0,n=0;for(let g=0;g<200;g++){const st=run('bj',5,false);st.players.forEach(p=>{sum+=p.chips;n++})}
const avg=sum/n;ok(avg<1050&&avg>700,'blackjack : moyenne des robots après 5 manches = '+avg.toFixed(0)+' (proche de 1000, légèrement moins)');
console.log(checks+' vérifications, '+fails+' échec(s)');process.exit(fails?1:0);
