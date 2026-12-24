/* Battle mode, part 4: the survivor game itself.
   One "night" carries on across battles: the clock, the hero, the weapons and the level are saved
   between them, so every stretch of fractions leads back to the same growing flock. */
(function(){
'use strict';
const BT=window.BT,C=BT.CELLS,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,pick=a=>a[Math.floor(Math.random()*a.length)];
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

// ---------- the hero's flock ----------
const HEROES={
  rooster:{name:'Egg Blaster',wep:'egg',stars:0,perk:'Hits 10% harder',mod:{dmg:.1}},
  hen:{name:'Tater Hen',wep:'spud',stars:0,perk:'+25 health',mod:{hp:25}},
  duck:{name:'Splash Duck',wep:'splash',stars:0,perk:'Extra stamina, loves water',mod:{sta:40}},
  flamingo:{name:'Kick Flamingo',wep:'whip',stars:3,perk:'Runs 12% faster',mod:{spd:.12}},
  owl:{name:'Triple Owl',wep:'feather',stars:6,perk:'Pulls potatoes from far away',mod:{mag:.6}},
  parrot:{name:'Double Parrot',wep:'puck',stars:10,perk:'Shoots 1 extra of everything',mod:{amt:1}},
  turkey:{name:'Gobble Wall',wep:'crow',stars:15,perk:'+50 health and armor, but slow',mod:{hp:50,arm:2,spd:-.1}},
  raptor:{name:'Chomp-a-saurus',wep:'chomp',stars:21,perk:'Hits 20% harder',mod:{dmg:.2}},
  peacock:{name:'Rainbow Peacock',wep:'rainbow',stars:28,perk:'Super lucky',mod:{luck:.5}}
};
// ---------- weapons: 6 levels, then a super version from a golden egg ----------
const WEPS={
  egg:{name:'Egg Blaster',icon:'i_egg',mate:'amount',sup:'Golden Goose Gun',supTip:'A storm of golden eggs that splat',tip:'Fires eggs at the nearest baddie',col:'#ffb43c',
    up:['','+1 egg','Eggs hit harder','+1 egg and faster','Eggs fly through a baddie','+2 eggs, hits harder'],n:[1,2,2,3,3,5],d:[10,10,15,15,18,21],cd:[1,1,.95,.85,.85,.75],p:[0,0,0,0,1,1]},
  whip:{name:'Worm Whip',icon:'i_worm',mate:'heart',sup:'Mega Worm',supTip:'Whips all the way round and heals you',tip:'A big wiggly worm that whips side to side',col:'#ff7fa6',
    up:['','Whips behind you too','Hits harder','Longer worm','Hits harder, faster','Huge worm'],n:[1,2,2,2,2,2],d:[14,14,20,24,32,42],cd:[1.35,1.35,1.3,1.25,1.1,1],r:[3.5,3.6,3.8,4.4,4.6,5.3]},
  spud:{name:'Spud Chucker',icon:'potato',mate:'big',sup:'Loaded Baked Potato',supTip:'Each potato bursts into more potatoes',tip:'Lobs potatoes that go BOOM',col:'#d9994e',
    up:['','Bigger boom','+1 potato','Hits harder','+1 potato','+1 potato, bigger boom'],n:[1,1,2,2,3,4],d:[22,28,28,38,42,52],cd:[1.8,1.8,1.9,1.8,1.8,1.7],r:[1.7,1.9,1.9,2.1,2.2,2.6]},
  chicks:{name:'Chick Parade',icon:'chick',mate:'shoe',sup:'Chick-nado',supTip:'Two rings of chicks that never stop',tip:'Karate chicks circle around you',col:'#ffe04a',
    up:['','+1 chick','Hits harder','+1 chick, wider','+1 chick, longer','+1 chick, hits harder'],n:[2,3,3,4,5,6],d:[8,8,12,13,16,21],cd:[6.2,6.2,6.2,6,5.8,5.6],r:[1.9,1.9,2,2.3,2.4,2.6],on:[3.6,3.6,3.8,4,4.6,4.8]},
  splash:{name:'Splash Puddle',icon:'i_splash',mate:'juice',sup:'Duck Pond Flood',supTip:'Giant puddles that chase baddies',tip:'Puddles that soak and slow baddies',col:'#46b8ff',
    up:['','Bigger puddle','+1 puddle','Hits harder','+1 puddle','Bigger and stronger'],n:[1,1,2,2,3,3],d:[5,6,6,9,9,13],cd:[3.2,3.1,3,2.9,2.7,2.5],r:[1.5,1.8,1.8,1.9,2,2.4]},
  feather:{name:'Triple Feather',icon:'feather',mate:'clock',sup:'Feather Storm',supTip:'Feathers fly out in every direction',tip:'Throws a fan of sharp feathers',col:'#c98b4b',
    up:['','Hits harder','+2 feathers','Feathers go through more','+2 feathers','+2 feathers, hits harder'],n:[3,3,5,5,7,9],d:[8,11,11,13,16,20],cd:[1.3,1.25,1.2,1.1,1.05,.9],p:[1,1,1,2,2,3]},
  puck:{name:'Slap Shot',icon:'puck',mate:'sauce',sup:'Hat Trick',supTip:'Every bounce goes BOOM',tip:'A puck that bounces from baddie to baddie',col:'#ff5a4a',
    up:['','More bounces','+1 puck','Hits harder','More bounces, faster','+1 puck, hits harder'],n:[1,1,2,2,2,3],d:[16,18,18,26,28,36],cd:[2.1,2,2,1.9,1.7,1.5],p:[4,6,6,7,10,12]},
  rainbow:{name:'Rainbow Ray',icon:'rainbow',mate:'clover',sup:'Double Rainbow',supTip:'Rainbows shoot out all around',tip:'A rainbow that zooms through everybody',col:'#a56bff',
    up:['','Hits harder','Wider rainbow','+1 rainbow','Hits harder','Faster and stronger'],n:[1,1,1,2,2,2],d:[20,28,32,34,46,62],cd:[2.6,2.5,2.4,2.3,2.1,1.7],r:[.8,.8,1.1,1.1,1.2,1.3]},
  crow:{name:'Cock-a-doodle-BOOM',icon:'i_crow',mate:'armor',sup:'Rooster Rock Concert',supTip:'Three giant shockwaves',tip:'A crow so loud it pushes baddies back',col:'#ffcf33',
    up:['','Louder','Hits harder','Louder and faster','Hits harder','REALLY loud'],n:[1,1,1,1,1,1],d:[10,14,20,24,32,42],cd:[2.7,2.6,2.5,2.2,2.1,1.9],r:[2.5,2.9,3.1,3.6,3.9,4.6]},
  stomp:{name:'Stomp-a-saurus',icon:'i_foot',mate:'magnet',sup:'Dino Dance',supTip:'STOMP STOMP STOMP STOMP STOMP',tip:'A giant dino foot drops from the sky',col:'#7d8cf2',
    up:['','Stomps harder','Bigger foot','+1 stomp','Stomps harder','+1 stomp, faster'],n:[1,1,1,2,2,3],d:[60,85,100,105,150,210],cd:[5.6,5.4,5.2,5,4.6,3.9],r:[2.1,2.2,2.6,2.6,2.8,3.1]},
  chomp:{name:'Chomp Buddy',icon:'raptor',mate:'bandaid',sup:'T-Wrecks',supTip:'Giant dino buddies',tip:'A dino buddy who runs around chomping',col:'#5fc34d',
    up:['','Chomps harder','Chews faster','+1 buddy','Chomps harder','+1 buddy, chews faster'],n:[1,1,1,2,2,3],d:[40,60,66,70,110,150],cd:[2.2,2.2,1.6,1.6,1.4,1]}
};
const PERKS={
  heart:{name:'Corn on the Cob',icon:'i_corn',tip:'+20 health',max:5,col:'#ffd23b'},
  armor:{name:'Trash Can Lid',icon:'i_armor',tip:'Armor: hits hurt less',max:5,col:'#aab8cc'},
  shoe:{name:'Turbo Sneakers',icon:'i_shoe',tip:'Run 8% faster',max:5,col:'#ff5a6a'},
  juice:{name:'Juice Box',icon:'i_juice',tip:'More stamina, refills faster',max:5,col:'#ff9a2e'},
  sauce:{name:'Hot Sauce',icon:'i_sauce',tip:'Everything hits 12% harder',max:5,col:'#f03a2a'},
  clock:{name:'Alarm Clock',icon:'i_clock',tip:'Weapons fire 8% faster',max:5,col:'#42b8ff'},
  big:{name:'Big-ifier',icon:'i_big',tip:'Attacks are 10% bigger',max:5,col:'#ff7fc4'},
  amount:{name:'Extra Eggs',icon:'i_plus',tip:'+1 of everything you shoot',max:2,col:'#5cf27a'},
  magnet:{name:'Tater Magnet',icon:'magnet',tip:'Pull potatoes from farther away',max:5,col:'#f0403c'},
  clover:{name:'Lucky Clover',icon:'i_clover',tip:'More BONKs and better eggs',max:5,col:'#4fd05a'},
  bandaid:{name:'Band-Aids',icon:'i_bandaid',tip:'Heal a little all the time',max:5,col:'#ffb98a'}
};
const SLOTS=5,MAXW=6;
// ---------- the witch gang ----------
const FOES={
  spider:{hp:7,spd:2.5,r:.42,dmg:6,xp:1,size:.78,step:15,puff:'#b69cff'},
  witch:{hp:13,spd:1.6,r:.42,dmg:8,xp:1,size:.92,step:8,puff:'#c78bff'},
  bat:{hp:5,spd:3.3,r:.38,dmg:5,xp:1,size:.95,step:5,fly:.35,puff:'#a98be0'},
  zombie:{hp:34,spd:1.12,r:.45,dmg:12,xp:2,size:1,step:5.5,heavy:.5,puff:'#a6dc80'},
  broomwitch:{hp:16,spd:6,r:.5,dmg:10,xp:2,size:.95,step:3,fly:.55,puff:'#ffb46a'},
  pumpkinwitch:{hp:18,shield:26,spd:1.6,r:.46,dmg:10,xp:3,size:.95,step:8,puff:'#ffa040'},
  hockey:{hp:42,spd:3.1,r:.46,dmg:12,xp:3,size:1,step:7,heavy:.6,puff:'#a6dc80'},
  giantspider:{hp:340,spd:1.75,r:.95,dmg:16,xp:20,size:1.75,step:9,elite:1,heavy:.15,puff:'#8d74b8',name:'Giant Hairy Spider'},
  bigzombie:{hp:620,spd:1.15,r:.95,dmg:22,xp:28,size:1.75,step:4.5,elite:1,heavy:.08,puff:'#a6dc80',name:'Mega Zombie'},
  grandwitch:{hp:5200,spd:1.35,r:1.05,dmg:24,xp:120,size:2.05,step:5,elite:1,boss:1,heavy:.02,puff:'#c77dff',name:'The Grand Witch'}
};
const BOSS_AT=480,BOSS_EVERY=360;
const EVENTS=[[45,'bats'],[90,'giantspider'],[135,'ring','spider'],[180,'bigzombie'],[215,'power'],[270,'giantspider',2],[300,'brooms'],[345,'ring','witch'],[375,'bigzombie',2],[425,'power'],[455,'bats']];
const LATE=[[40,'power'],[85,'giantspider',2],[120,'ring','zombie'],[160,'bigzombie',2],[200,'brooms'],[245,'bats'],[290,'giantspider',3],[325,'power']];

class Battle{
  constructor(){this.on=false;this.M={};this.quality=3;this.ft=16;this.slow=0;this.keys={};this.ready=false}
  // ---------- setting up: models are sculpted a few at a time behind a loading bar ----------
  attach(glc,hud){
    this.glc=glc;this.hudc=hud;const R=this.R=new BT.Renderer(glc);if(!R.ok)return false;
    this.world=new BT.World(R,1);
    const J=this.jobs=[];const add=(k,n,o,det)=>J.push(()=>{BT.Kit.detail=det||1;this.M[k]=R.mesh(BT.models[n](),o);BT.Kit.detail=1});
    J.push(()=>{R.detail=R.tex(BT.detailTexture(),true)});J.push(()=>{R.atlas=R.tex(BT.atlas())});
    for(const k in HEROES)add('h_'+k,k,{face:1,keep:1});
    for(const k in FOES)add(k,k,{face:1,crowd:!FOES[k].elite},FOES[k].elite?.85:.62);
    add('pumpkinwitch2','pumpkinwitch2',{face:1,crowd:1},.62);add('chick','chick',{face:1},.75);add('buddy','raptor',{face:1},.62);
    for(const k of ['egg','goldegg','potato','puck','epuck','feather','rainbow','wormhead','wormseg','wormband','dinofoot','gem','gem2','gem3','pie','magnet','whistle','snowglobe','warnstar','webball'])add(k,k,{outline:!/^warn/.test(k),crowd:/^gem/.test(k),shadow:!/^gem/.test(k)},/^gem/.test(k)?.9:1);
    for(const k of ['tree','pine','snowpine','deadtree','pumpkin','jack','tomb','rock','hay','sunflower','flower','grass','grassd','grassp','grasso','mushroom','glowshroom','fence','ironfence','lamp','corn','scarecrow','goal','boards','snowman','cauldron','coop','hut','stump','web','lily','reeds','bones'])add('p_'+k,k,{outline:!/^grass|flower|lily|reeds/.test(k),shadow:!/^grass|flower|lily/.test(k),crowd:/fence|corn|web/.test(k)},.9);
    // draw the card pictures now, behind the loading bar, so none of them stalls a battle
    const pic=(n,s)=>J.push(()=>this.icon(n,s));for(const k in HEROES)pic('h_'+k,160);for(const T of [WEPS,PERKS])for(const k in T){pic(T[k].icon,96);pic(T[k].icon,innerHeight>innerWidth?160:256)}pic('witch',96);
    this.njobs=J.length;R.onrestore=()=>{R.detail=R.tex(BT.detailTexture(),true);R.atlas=R.tex(BT.atlas());this.world.restore()};
    this.ui=new BT.UI(this);return true;
  }
  icon(name,size){const k='i|'+name+'|'+size;if(!this.icons)this.icons={};if(!this.icons[k]){let m=this.M[name]||this.M['h_'+name];if(!m||HEROES[name]){m=this.M['h_'+name]||this.R.mesh(BT.models[name]());if(!this.M[name]&&!HEROES[name])this.M[name]=m}this.icons[k]=this.R.icon(m,size,{yaw:name==='feather'||name==='rainbow'?1.1:name==='egg'?.9:.42,tilt:name==='puck'||name==='rainbow'||name==='feather'?.75:name==='i_foot'?.2:.32,phase:.8})}return this.icons[k]}

  /* o: seconds of battle, save (a night to go on with, or null), stars (for unlocking heroes), gold (start with a golden egg),
        sandbox (no clock, every hero, nothing saved), endless (no clock, saved as it goes, over at a knockout), kick/title/back (words for the cards), onSave(save), onEnd(result) */
  start(o){
    this.o=o;this.on=true;this.sandbox=!!o.sandbox;this.glc.hidden=false;this.hudc.hidden=false;this.resize();this.keys={};this.ptr=null;this.t0=0;this.clock=0;this.err=null;
    this.g=null;this.mode='load';this.after=()=>{this.ready=true;if(o.save&&HEROES[o.save.hero])this.ui.show('resume');else this.ui.show('heroes')};
    if(BT.sound)BT.sound.scene('menu');
  }
  begin(hero,save){
    const h=HEROES[hero],m=h.mod||{},o=this.o;
    const g=this.g={hero,save:save||null,seed:save?save.seed:1+Math.floor(Math.random()*1e6),t:save?save.t:0,left:o.sandbox||o.endless?1e9:o.seconds,x:save?save.x:0,z:save?save.z:0,vx:0,vz:0,fx:1,fz:0,yaw:.3,ph:0,inv:2,dash:0,slowT:0,att:0,
      lv:save?save.lv:1,xp:save?save.xp:0,kills:save?save.kills:0,wins:save?save.wins||0:0,ease:save?save.ease||0:0,weps:save?Object.assign({},save.weps):{[h.wep]:1},perks:save?Object.assign({},save.perks):{},sup:save?Object.assign({},save.sup):{},cd:{},mod:m,
      foes:[],shots:[],bad:[],gems:[],drops:[],zones:[],rings:[],stomps:[],whips:[],pals:[],flying:[],parts:[],nums:[],decals:[],orbit:{t:0,on:0},id:1,spawn:.2,shake:0,freeze:0,stop:0,startLv:save?save.lv:1,startKills:save?save.kills:0,startT:save?save.t:0,picked:[],toast:[],combo:0,comboT:0,biome:-1};
    this.world.reset(g.seed);this.stats();g.hp=g.maxHp;if(o.endless&&save){g.wind=save.wind?1:0;if(save.hp)g.hp=clamp(save.hp,g.maxHp*.3,g.maxHp)}g.sta=g.maxSta;g.need=this.needFor(g.lv);
    this.world.block(g,.4);if(save&&save.boss)this.spawnBoss(save.boss);
    this.mode='play';this.ui.hide();BT.sound&&BT.sound.scene('play');BT.sound&&BT.sound.play('crow');
    if(!save)g.tutor=9;if(o.gold)g.golden=.8;this.say(save?o.endless?'Back in the fight!':'Round '+(Math.floor(g.t/60)+1)+'!':'Protect the coop!','#ffe14a');
    this.cam={x:g.x,z:g.z};
  }
  needFor(l){return Math.round(3+l*2.6+l*l*.36)}
  stats(){
    const g=this.g,p=g.perks,m=g.mod,q=k=>p[k]||0,min=Math.floor(g.t/60);
    const old=g.maxHp||0;g.maxHp=100+(m.hp||0)+q('heart')*20+min*5;g.maxSta=100+(m.sta||0)+q('juice')*25+min*3;g.staUp=16*(1+q('juice')*.22);
    g.dmg=(1+(m.dmg||0)+q('sauce')*.12)*(1+min*.03);g.haste=Math.pow(.92,q('clock'));g.area=1+q('big')*.1;g.amt=(m.amt||0)+q('amount');g.spd=4.5*(1+(m.spd||0)+q('shoe')*.08);
    g.arm=(m.arm||0)+q('armor')*1.4+min*.25;g.mag=2*(1+(m.mag||0)+q('magnet')*.38);g.luck=(m.luck||0)+q('clover')*.18;g.regen=q('bandaid')*.45;
    if(old&&g.maxHp>old)g.hp=Math.min(g.maxHp,g.hp+g.maxHp-old);
  }
  saveNight(){const g=this.g,b=g.foes.find(e=>e.boss&&e.hp>0);return {v:1,ease:g.ease||0,hero:g.hero,seed:g.seed,t:Math.round(g.t*10)/10,x:Math.round(g.x*10)/10,z:Math.round(g.z*10)/10,lv:g.lv,xp:g.xp,kills:g.kills,wins:g.wins,weps:g.weps,perks:g.perks,sup:g.sup,wind:g.wind?1:0,hp:Math.round(g.hp),boss:b?Math.round(b.hp):0}}
  keep(){if(this.o.endless&&this.g&&this.g.hp>0&&this.o.onSave){this.g.keptAt=this.clock;this.o.onSave(this.saveNight(),null)}}

  // ---------- frame ----------
  resize(){
    if(!this.glc)return;const w=this.W=innerWidth,h=this.H=innerHeight,q=this.quality,dp=window.devicePixelRatio||1;
    let s=Math.min(dp,[.8,1.1,1.5,2][q]);s=Math.min(s,Math.sqrt(3.2e6/(w*h)));this.scale=s;this.glc.width=Math.round(w*s);this.glc.height=Math.round(h*s);
    this.hudRes(true);
    const p=h>w;this.fov=.52;const d=p?25.5:27,vh=2*Math.tan(this.fov/2)*d;let dist=d;if(!p&&w/h>1.9)dist=25;this.dist=dist;this.tilt=.82;
    const hh=Math.tan(this.fov/2)*dist,asp=w/h;this.hw=hh*asp*1.28+1;this.hu=hh/Math.sin(this.tilt)*1.62+1;this.hd=hh/Math.sin(this.tilt)*.92+1.6;const nd=5.9/(Math.tan(this.fov/2)*asp);if(nd>dist){this.dist=Math.min(38,nd);const k=this.dist/dist;this.hw*=k;this.hu*=k;this.hd*=k}
    if(this.ui)this.ui.layout();
  }
  // the bars don't need full sharpness while everything is moving, and a smaller layer is much cheaper on tablets
  hudRes(force){const u=Math.min(window.devicePixelRatio||1,this.ui&&this.ui.view||!this.g?2:[1,1.25,1.5,1.5][this.quality]);if(!force&&u===this.ud)return;this.ud=u;this.hudc.width=Math.round(this.W*u);this.hudc.height=Math.round(this.H*u);if(this.ui)this.ui.dirty=1}
  // step the picture quality down when frames stay slow, and back up when they stay quick. One hiccup changes nothing,
  // each trip back down makes the next climb wait longer, and shadows and outlines only go when it is really struggling
  tune(ms){
    if(this.mode!=='play'||this.noTune)return;this.ft+=(Math.min(60,ms)-this.ft)*.025;this.tc=(this.tc||0)+1;if(this.tc<150)return;
    if(this.ft>(this.quality>1?24:40)&&this.quality>0){this.quality--;this.tc=0;this.ft=18;this.falls=(this.falls||0)+1;this.applyQ()}else if(this.ft<18.5&&this.quality<3&&this.tc>500*Math.pow(2,Math.min(4,this.falls||0))){this.quality++;this.tc=0;this.applyQ()}
  }
  applyQ(){const R=this.R,q=this.quality;R.crowdOutline=q>=2;R.shadows=q>=1;R.outline=q>=1;this.resize()}
  frame(dt,ms){
    if(!this.on)return;this.clock+=dt;
    if(this.mode==='load'){const t=Date.now();while(this.jobs.length&&Date.now()-t<24)this.jobs.shift()();this.ui.loading(1-this.jobs.length/this.njobs);if(!this.jobs.length){this.mode='menu';this.after()}return}
    if(ms)this.tune(ms);
    const g=this.g;
    if(g){if(this.mode==='play'||this.mode==='finale'||this.mode==='ko'){if(g.stop>0){g.stop-=dt;dt*=.12}let n=dt>.034?2:1;for(let i=0;i<n;i++)this.sim(dt/n)}this.draw(dt)}else this.menuScene(dt);
    this.ui.draw(dt);
  }
  menuScene(dt){ // a quiet corner of the farm behind the hero cards
    const R=this.R;R.begin();if(!this.cam)this.cam={x:0,z:0};const c=this.cam;this.scenery(c.x,c.z,BT.lightAt(0));
    const h=this.ui.sel||'rooster',L=this.light,st=this.ui.stage,D=this.dist*.8,tl=this.tilt*.86,t=Math.tan(this.fov/2)*D;
    // stand the hero in the part of the screen the cards leave free
    const nx=st?st[0]*2-1:0,ny=st?1-st[1]*2:0,q=ny/Math.sin(tl)*t,k=1+q*Math.cos(tl)/D,hx=c.x+nx*t*(this.W/this.H)*k,hz=c.z-q*k;
    if(st){R.put(this.M['h_'+h],hx,0,hz,Math.sin(this.clock*.7)*.5,this.H>this.W?1.6:2.1,this.clock*6,0,.35);R.spr(1,hx,.02,hz,1.5,C.blob,0,1,0,1,.05,.05,.12,.4);R.spr(1,hx,.03,hz,2.1,C.ring,0,1,0,1,1,.9,.4,.8)}
    R.render({x:c.x,z:c.z,dist:D,tilt:tl,fov:this.fov,w:this.glc.width,h:this.glc.height,hero:[c.x,0,c.z],ground:this.ground,time:this.clock},L);
  }
  scenery(x,z,L){
    const R=this.R,W=this.world;this.light=L;L.fogR=[Math.max(12,this.hu*.72),Math.max(18,this.hu*1.25)];
    const ch=this.ground=W.around(x,z,this.hw+1,this.hu+1,this.hd+2),l=x-this.hw-1.5,r=x+this.hw+1.5,u=z-this.hu-1,d=z+this.hd+3,low=this.quality<1;
    for(const q of ch){for(const p of q.props){if(p.gone||p.x<l||p.x>r||p.z<u||p.z>d)continue;if(low&&p.m[0]==='g'&&p.m[1]==='r'&&p.size<1.2)continue;const m=this.M['p_'+p.m];if(m)R.put(m,p.x,0,p.z,p.yaw,p.size,0,p.hit>0?p.hit:0,0,p.hit>0?p.hit*.3:0);if(p.hit>0)p.hit-=.06}
      for(const g of q.lights)if(g[0]>l&&g[0]<r&&g[2]>u&&g[2]<d)R.spr(0,g[0],g[1],g[2],g[3],C.glow,0,0,1,1,g[4][0],g[4][1],g[4][2],.16+.5*L.dark);
      for(const m of q.marks){const c=hx(m[4]);R.spr(1,m[0],.02,m[1],m[3],m[5]?C.ring:C.square,0,1,0,m[2]/m[3],c[0],c[1],c[2],.62)}}
  }

  // ---------- simulation ----------
  sim(dt){
    const g=this.g,play=this.mode==='play';
    if(play){
      const a=g.t;g.t+=dt;g.left-=dt;if(Math.floor(a/60)!==Math.floor(g.t/60)){this.stats();this.say((Math.floor(g.t/60))+(g.t<120?' minute':' minutes')+'! Your flock gets stronger',"#8dffb0");this.fx('ring',g.x,.1,g.z,'#8dffb0');BT.sound&&BT.sound.play('power')}
      this.director(a,g.t,dt);
      if(g.left<=0){this.finale();return}
      const s=Math.ceil(g.left);if(s<=5&&s!==g.tick){g.tick=s;BT.sound&&BT.sound.play('tick')}
      if(g.golden){g.golden-=dt;if(g.golden<=0){g.golden=0;g.drops.push({k:'goldegg',x:g.x+1.6,z:g.z+.6,t:0,vy:5,y:3})}}
      if(g.tutor>0)g.tutor-=dt;
      if(this.o.endless&&this.clock-(g.keptAt||0)>8)this.keep();
    }
    if(g.freeze>0)g.freeze-=dt;
    if(this.mode!=='ko')this.moveHero(dt);else{g.ph+=dt*2;g.koT+=dt;if(g.koT>2.1&&!g.koDone){g.koDone=1;this.endBout(true)}}
    this.hashFoes();this.moveFoes(dt);if(play)this.fire(dt);this.moveShots(dt);this.pickups(dt);this.effects(dt);
    if(this.mode==='finale'){g.fin+=dt;if(g.fin>2.4&&!g.gems.some(q=>q.pull)&&!g.pend&&this.mode==='finale'||g.fin>6){this.endBout(false)}}
    if(g.pend&&(this.mode==='play'||this.mode==='finale'))this.nextPick();
    const c=this.cam,k=1-Math.exp(-dt*7);c.x+=(g.x+g.vx*.12-c.x)*k;c.z+=(g.z+g.vz*.1-c.z)*k;g.shake=Math.max(0,g.shake-dt*2.6);
    // when the ground changes, say where we are
    g.bt=(g.bt||0)-dt;if(g.bt<=0){g.bt=.5;const s=this.surf=this.world.surface(g.x,g.z);if(s.biome!==g.biome){if(g.biome>=0&&play)this.place=[BT.BIOMES[s.biome].name,2.6];g.biome=s.biome}}
  }
  input(){
    const k=this.keys;let x=0,z=0;if(k.ArrowLeft||k.a||k.A)x--;if(k.ArrowRight||k.d||k.D)x++;if(k.ArrowUp||k.w||k.W)z--;if(k.ArrowDown||k.s||k.S)z++;
    const p=this.ptr;if(p){const dx=p.x-p.ox,dy=p.y-p.oy,d=Math.hypot(dx,dy),m=Math.min(64,Math.min(this.W,this.H)*.13);if(d>7){const f=Math.min(1,d/(m*.7));return [dx/d*f,dy/d*f]}return [0,0]}
    if(this.bot)return this.bot(this);const l=Math.hypot(x,z);return l?[x/l,z/l]:[0,0];
  }
  dash(){const g=this.g;if(this.mode!=='play'||!g||g.dash>0||g.sta<30)return;g.sta-=30;g.dash=.26;g.inv=Math.max(g.inv,.42);const [x,z]=this.input(),l=Math.hypot(x,z);g.dx=l>.2?x/l:g.fx;g.dz=l>.2?z/l:g.fz;BT.sound&&BT.sound.play('dash');for(let i=0;i<7;i++)this.part(g.x,.5,g.z,{cell:C.feather,vx:rnd(-2,2)-g.dx*3,vz:rnd(-2,2)-g.dz*3,vy:rnd(1,3),g:4,life:.6,size:.2,vr:6,c:'#fff4dc'})}
  moveHero(dt){
    const g=this.g,[ix,iz]=this.input(),l=Math.hypot(ix,iz),s=this.surf||{};
    let sp=g.spd*(g.slowT>0?.55:1);if(s.water)sp*=g.hero==='duck'?1.15:.84;g.slowT-=dt;
    if(l>.15){g.fx=ix/l;g.fz=iz/l}
    if(g.dash>0){g.dash-=dt;g.vx=g.dx*sp*3.1;g.vz=g.dz*sp*3.1;this.part(g.x+rnd(-.3,.3),.35,g.z+rnd(-.3,.3),{cell:C.puff,life:.35,size:.26,grow:.4,vy:.5,c:'#ffffff',a:.7})}
    else{const k=1-Math.exp(-dt*(s.ice?3.2:14));g.vx+=(ix*sp-g.vx)*k;g.vz+=(iz*sp-g.vz)*k;g.sta=Math.min(g.maxSta,g.sta+g.staUp*dt)}
    g.x+=g.vx*dt;g.z+=g.vz*dt;this.world.block(g,.36);
    const v=Math.hypot(g.vx,g.vz);g.walk=clamp(v/g.spd,0,1.2);g.ph+=dt*(4+v*2.6);const want=l>.15?Math.atan2(g.fx,g.fz*.75+.5):Math.atan2(Math.sin(g.yaw)*.6,1);let d=want-g.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));g.yaw+=d*(1-Math.exp(-dt*12));
    g.inv-=dt;g.att=Math.max(0,g.att-dt*4.5);g.hurtT=Math.max(0,(g.hurtT||0)-dt*4);if(g.regen&&this.mode==='play')g.hp=Math.min(g.maxHp,g.hp+g.regen*dt);
    if(v>1&&Math.random()<dt*7){const c=s.ice?'#ffffff':s.water?'#a8f0ff':['#cbe89a','#d8a878','#9ac8a8','#b0a6e0','#ffffff','#a8dcc0'][Math.max(0,g.biome)];this.part(g.x-g.vx*.05,.1,g.z-g.vz*.05,{cell:s.water?C.splash:C.puff,life:.4,size:.12,grow:.35,vy:.6,c,a:.6})}
  }
  // neighbours are looked up in a coarse grid around the hero
  hashFoes(){const g=this.g,N=64,h=this.hh||(this.hh=new Int32Array(N*N));h.fill(-1);const f=g.foes;if(!this.nx||this.nx.length<f.length)this.nx=new Int32Array(f.length+256);this.gx=g.x-N*.75;this.gz=g.z-N*.75;for(let i=0;i<f.length;i++){const e=f[i],a=clamp(((e.x-this.gx)/1.5)|0,0,N-1),b=clamp(((e.z-this.gz)/1.5)|0,0,N-1),k=b*N+a;this.nx[i]=h[k];h[k]=i}}
  near(x,z,r,fn){const N=64,f=this.g.foes,R=r+1.1,a=clamp(((x-R-this.gx)/1.5)|0,0,N-1),b=clamp(((x+R-this.gx)/1.5)|0,0,N-1),c=clamp(((z-R-this.gz)/1.5)|0,0,N-1),d=clamp(((z+R-this.gz)/1.5)|0,0,N-1);
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)for(let k=this.hh[j*N+i];k>=0;k=this.nx[k]){const e=f[k];if(!e||e.hp<=0)continue;const dx=e.x-x,dz=e.z-z,m=r+e.r;if(dx*dx+dz*dz<m*m&&fn(e)===false)return}}
  nearest(x,z,r,skip){let best=null,bd=r*r;for(const e of this.g.foes){if(e.hp<=0||(skip&&skip.includes(e.id)))continue;const d=(e.x-x)*(e.x-x)+(e.z-z)*(e.z-z);if(d<bd){bd=d;best=e}}return best}

  // ---------- waves ----------
  // ease: every knockout makes the next battles a bit kinder, every win takes one step of that back
  // late: with no clock to end it, a straight battle keeps climbing after the first Grand Witch, so every run has an ending
  tough(){const m=this.g.t/60,z=this.g.ease||0,l=this.o.endless?Math.max(0,m-8):0;return {hp:(1+.27*m+.08*m*m)*(1+.1*l)*Math.pow(.86,z),dmg:Math.pow(.84,z)*(.5+.5*Math.min(1,m/3.5))*(1+.06*m)*(1+.16*l+.035*l*l),spd:Math.min(1.35,1+.022*m)+Math.min(.45,l*.04)}}
  foe(k,x,z,o){
    const g=this.g,d=FOES[k],s=this.tough(),hp=d.hp*(d.boss?1+.8*g.wins:s.hp),e=Object.assign({k,d,x,z,hp,max:hp,shield:d.shield?d.shield*s.hp:0,spd:d.spd*s.spd*rnd(.9,1.1),r:d.r,dmg:d.dmg*s.dmg,id:g.id++,ph:rnd(0,9),yaw:0,flash:0,kx:0,kz:0,wet:0,sq:0,cd:rnd(1,2.5),st:0,boss:d.boss,elite:d.elite,born:0,hitT:0},o);
    if(k==='broomwitch')this.aim(e);g.foes.push(e);return e;
  }
  aim(e){const g=this.g,a=Math.atan2(g.x+rnd(-3,3)-e.x,g.z+rnd(-3,3)-e.z);e.ax=Math.sin(a);e.az=Math.cos(a);e.far=0}
  edge(m){const g=this.g,w=this.hw+(m||1),u=this.hu+(m||1),d=this.hd+(m||1),r=Math.random()*(4*w+2*(u+d)),c=this.cam||g;let q=r;if(q<2*w)return [c.x-w+q,c.z-u];q-=2*w;if(q<2*w)return [c.x-w+q,c.z+d];q-=2*w;if(q<u+d)return [c.x-w,c.z-u+q];q-=u+d;return [c.x+w,c.z-u+q]}
  mixAt(m){const t=[['spider',m<1?5:3],['witch',5]];if(m>.6)t.push(['bat',1.5]);if(m>1.2)t.push(['zombie',2+m*.5]);if(m>2)t.push(['broomwitch',1]);if(m>2.6)t.push(['pumpkinwitch',2+m*.25]);if(m>3.4)t.push(['hockey',1+m*.2]);let s=0;for(const q of t)s+=q[1];let r=Math.random()*s;for(const q of t){r-=q[1];if(r<=0)return q[0]}return 'witch'}
  director(a,b,dt){
    const g=this.g,m=b/60,boss=g.foes.find(e=>e.boss&&e.hp>0);
    for(const [t,k,x] of EVENTS)if(a<t&&b>=t)this.event(k,x);
    if(b>BOSS_AT){const c=(b-BOSS_AT)%BOSS_EVERY,p=(a-BOSS_AT)%BOSS_EVERY;if(a>BOSS_AT)for(const [t,k,x] of LATE)if(p<t&&c>=t)this.event(k,x);if(a<=BOSS_AT||c<p)this.spawnBoss()}
    g.spawn-=dt;if(g.spawn>0)return;g.spawn=.25;
    const cap=[110,160,210,260][this.quality],want=Math.min(cap,(10+4*Math.min(1,m)+19*m+2.4*m*m)*(boss?.55:1)*(g.t-g.startT<4?.6:1)),n=g.foes.length;if(n>=want)return;
    let q=Math.min(10,Math.ceil((want-n)*.09));if(Math.random()<.12&&m>.8){const k=pick(['spider','witch','bat']),[x,z]=this.edge(1.5);for(let i=0;i<Math.min(9,q+4);i++)this.foe(k,x+rnd(-1.6,1.6),z+rnd(-1.6,1.6));return}
    while(q-->0){const [x,z]=this.edge(1.2);this.foe(this.mixAt(m),x,z)}
  }
  event(k,x){
    const g=this.g,m=g.t/60;
    if(k==='bats'){this.say('Bat attack!','#c9a6ff');const a=rnd(0,TAU);for(let i=0;i<16+m*4;i++){const d=19+rnd(0,5),s=rnd(-6,6);this.foe('bat',g.x+Math.cos(a)*d-Math.sin(a)*s,g.z+Math.sin(a)*d*.8+Math.cos(a)*s)}}
    else if(k==='ring'){this.say(x==='zombie'?'Zombie circle!':x==='witch'?'Witch circle!':'Spider circle!','#ffb46a');const n=Math.round(20+m*3);for(let i=0;i<n;i++){const c=TAU*i/n;this.foe(x,g.x+Math.cos(c)*10.5,g.z+Math.sin(c)*9.5,{spd:1.15*(x==='spider'?1.3:1)});this.fx('poof',g.x+Math.cos(c)*10.5,.5,g.z+Math.sin(c)*9.5)}}
    else if(k==='power'){this.say('POWER PLAY! Zombie hockey team!','#8fd0ff');for(let i=0;i<5+m*.7;i++){const [a,b]=this.edge(1.5);this.foe('hockey',a,b)}BT.sound&&BT.sound.play('horn')}
    else if(k==='brooms'){this.say('Broom squadron!','#ffd23b');const a=rnd(0,TAU),n=9+Math.round(m);for(let i=0;i<n;i++){const s=(i-(n-1)/2)*1.7,e=this.foe('broomwitch',g.x+Math.cos(a)*21-Math.sin(a)*s,g.z+Math.sin(a)*19+Math.cos(a)*s);e.ax=-Math.cos(a);e.az=-Math.sin(a)}}
    else{this.say(FOES[k].name+(x>1?'s!':'!'),'#ff8a7a');for(let i=0;i<(x||1);i++){const [a,b]=this.edge(1.6);this.foe(k,a,b)}BT.sound&&BT.sound.play('roar')}
  }
  spawnBoss(hp){const g=this.g;if(g.foes.some(e=>e.boss))return;const e=this.foe('grandwitch',g.x+2,g.z-9.5);if(hp)e.hp=Math.min(e.max,hp);e.cd=3;g.boss=e;this.say('THE GRAND WITCH!','#ff7ae0',3.2);for(let i=0;i<10;i++)this.fx('poof',e.x+rnd(-1.5,1.5),rnd(.4,2.6),e.z);g.shake=.9;BT.sound&&(BT.sound.play('cackle'),BT.sound.scene('boss'))}
  moveFoes(dt){
    const g=this.g,F=g.foes,W=this.world,frozen=g.freeze>0,ko=this.mode==='ko';let n=0;
    for(let i=0;i<F.length;i++){const e=F[i],d=e.d;if(e.hp<=0)continue;F[n++]=e;e.born+=dt;e.flash=Math.max(0,e.flash-dt*7);e.sq=Math.max(0,e.sq-dt*5);e.att=Math.max(0,(e.att||0)-dt*2.2);if(e.wet>0)e.wet-=dt;
      let dx=g.x-e.x,dz=g.z-e.z,l=Math.hypot(dx,dz)||1;
      if(l>30&&!e.boss){const [a,b]=this.edge(1.2);e.x=a;e.z=b;if(e.k==='broomwitch')this.aim(e);continue}
      if(l>34&&e.boss){e.x=g.x+dx/l*14;e.z=g.z-10;continue}
      dx/=l;dz/=l;let sp=e.spd*(e.wet>0?.5:1),vx=dx,vz=dz;
      if(frozen){e.mv=0;vx=vz=0;sp=0}
      else if(ko){vx=-dx*.3+Math.sin(e.ph)*.6;vz=-dz*.3+Math.cos(e.ph*1.3)*.6;sp*=.5}
      else if(e.k==='bat'){const w=Math.sin(e.born*3+e.id)*.75;vx=dx-dz*w;vz=dz+dx*w}
      else if(e.k==='broomwitch'){vx=e.ax;vz=e.az;if(l>15&&(e.x-g.x)*vx+(e.z-g.z)*vz>0)this.aim(e);if(Math.random()<dt*9)this.part(e.x-vx,.8,e.z-vz,{cell:C.star,life:.5,size:.13,c:pick(['#ffe14a','#c78bff','#ffffff']),add:1,vy:-.4})}
      else if(e.k==='hockey')this.hockey(e,dt,l,dx,dz);
      else if(e.k==='giantspider'){e.cd-=dt;if(e.cd<0&&l<11){e.cd=rnd(3,4.4);e.att=1;this.bad('webball',e,dx,dz,6.2,e.dmg*.5,{web:1})}}
      else if(e.k==='bigzombie'){e.cd-=dt;if(e.st===1){sp=0;if(e.cd<0){e.st=0;e.cd=rnd(3.5,5);e.att=1;g.shake=Math.max(g.shake,.5);g.rings.push({x:e.x,z:e.z,r:.5,max:3.4,sp:7,bad:e.dmg,c:'#a6dc80',hit:[]});this.crack(e.x,e.z,2);BT.sound&&BT.sound.play('thud')}}else if(e.cd<0&&l<4.4){e.st=1;e.cd=.75;e.sq=1;this.fx('bang',e.x,2.9,e.z)}}
      else if(e.boss)sp*=this.bossTurn(e,dt,l,dx,dz);
      if(e.k==='hockey'&&!frozen&&!ko){vx=e.ux;vz=e.uz;sp=Math.hypot(vx,vz)*(e.wet>0?.6:1);if(sp>0){const q=Math.hypot(vx,vz)||1;vx/=q;vz/=q}}
      // keep a little space between neighbours
      let px=0,pz=0,c=0;if(!d.fly||e.k==='bat')this.near(e.x,e.z,e.r*.55,o=>{if(o===e)return;const ax=e.x-o.x,az=e.z-o.z,q=ax*ax+az*az;if(q<1e-5){px+=Math.random()-.5;return}const s=Math.sqrt(q),m=(e.r+o.r)*.92;if(s<m){const f=(m-s)/m*(o.elite&&!e.elite?2.2:e.elite&&!o.elite?.15:1);px+=ax/s*f;pz+=az/s*f}if(++c>6)return false});
      const k=e.boss?0:1;e.x+=(vx*sp+e.kx*k+px*3.4)*dt;e.z+=(vz*sp+e.kz*k+pz*3.4)*dt;const f=Math.exp(-dt*7);e.kx*=f;e.kz*=f;
      if(!d.fly&&!e.elite&&((i+this.odd)&3)===0)W.block(e,e.r*.6);
      e.mv=frozen?0:clamp(sp/Math.max(.8,d.spd),0,1.2);e.ph+=dt*d.step*(frozen?0:Math.max(.4,sp/Math.max(.5,d.spd)));
      const want=e.k==='broomwitch'?Math.atan2(vx,vz):Math.atan2(vx,vz*.7+.75);let q=want-e.yaw;q=Math.atan2(Math.sin(q),Math.cos(q));e.yaw+=q*Math.min(1,dt*8);
      if(!ko&&!frozen&&this.mode==='play'&&l<e.r*.8+.34&&g.inv<=0)this.ouch(e.dmg,e);
    }
    F.length=n;this.odd=(this.odd|0)+1;
  }
  hockey(e,dt,l,dx,dz){ // skate in, wind up, SLAP SHOT, glide off
    e.cd-=dt;e.ux=e.ux||0;e.uz=e.uz||0;const k=Math.min(1,dt*2.4);
    if(e.st===0){e.ux+=(dx*e.spd-e.ux)*k;e.uz+=(dz*e.spd-e.uz)*k;if(l<6.5&&l>2.4&&e.cd<0){e.st=1;e.cd=.6;this.fx('bang',e.x,2.1,e.z)}}
    else if(e.st===1){e.ux*=1-k;e.uz*=1-k;e.lean=-.25;if(e.cd<0){e.st=2;e.cd=rnd(1.2,2);e.att=1;e.lean=0;const s=Math.random()<.5?1:-1;e.gx=-dz*s-dx*.3;e.gz=dx*s-dz*.3;this.bad('epuck',e,dx,dz,8.2,e.dmg*.8);BT.sound&&BT.sound.play('slap',.5)}}
    else{e.ux+=(e.gx*e.spd*1.05-e.ux)*k;e.uz+=(e.gz*e.spd*1.05-e.uz)*k;if(e.cd<0){e.st=0;e.cd=rnd(.6,1.6)}}
    if(Math.random()<dt*4)this.part(e.x,.06,e.z,{cell:C.flake,life:.5,size:.09,vy:1,c:'#e8f8ff'});
  }
  bossTurn(e,dt,l,dx,dz){
    const g=this.g;e.cd-=dt;const mad=e.hp<e.max*.5;if(mad&&!e.mad){e.mad=1;this.say('Now she is really cross!','#ff7ae0');g.shake=.7;BT.sound&&BT.sound.play('cackle')}
    if(Math.random()<dt*8)this.part(e.x+rnd(-.8,.8),rnd(.4,3),e.z+.4,{cell:C.star,life:.7,size:.12,vy:1,c:'#e6b4ff',add:1});
    if(e.st){if(e.cd<0){const w=e.st;e.st=0;e.cd=mad?1.9:2.9;e.att=1;
        if(w===1){for(let i=0;i<(mad?10:7);i++){const a=rnd(0,TAU);const x=e.x+Math.cos(a)*2.4,z=e.z+Math.sin(a)*2;this.foe(mad&&i%2?'bat':'spider',x,z);this.fx('poof',x,.4,z)}}
        else if(w===2){const n=mad?9:7,b=Math.atan2(dx,dz);for(let i=0;i<n;i++){const a=b+(i-(n-1)/2)*.24;this.bad('warnstar',e,Math.sin(a),Math.cos(a),6.4,e.dmg*.6,{y:1.1})}}
        else{const n=mad?18:14,o=rnd(0,1);for(let i=0;i<n;i++){const a=TAU*(i+o)/n;this.bad('warnstar',e,Math.sin(a),Math.cos(a),5,e.dmg*.6,{y:1.1})}}BT.sound&&BT.sound.play('magic')}return .15}
    if(e.cd<0){e.st=1+((e.turn=(e.turn|0)+1)%3);e.cd=.8;this.fx('bang',e.x,4.4,e.z)}
    return mad?1.45:1;
  }
  bad(k,e,dx,dz,v,dmg,o){const g=this.g;if(g.bad.length>90)return;g.bad.push(Object.assign({k,x:e.x+dx*e.r,z:e.z+dz*e.r,y:.5,vx:dx*v,vz:dz*v,dmg,life:4,r:.24,rot:0},o))}
  ouch(d,e){
    const g=this.g;if(g.inv>0||this.mode!=='play'||g.god)return;d=Math.max(1,(d-g.arm)*Math.pow(.97,g.arm));g.hp-=d;g.inv=.6;g.hurtT=1;g.shake=Math.max(g.shake,.45);this.num(g.x,1.9,g.z,Math.round(d),'#ff6a6a',.42);BT.sound&&BT.sound.play('hurt');for(let i=0;i<5;i++)this.part(g.x,.9,g.z,{cell:C.feather,vx:rnd(-3,3),vz:rnd(-3,3),vy:rnd(2,4),g:6,life:.8,size:.17,vr:7,c:'#ffffff'});
    if(g.hp<=0&&!g.wind){ // one free comeback in every battle
      g.wind=1;g.hp=g.maxHp*.5;g.inv=2.2;g.stop=.35;g.shake=.8;this.say('SECOND WIND!','#8dffb0',2);BT.sound&&BT.sound.play('crow');this.near(g.x,g.z,7,e=>{const l=Math.hypot(e.x-g.x,e.z-g.z)||1,q=(e.d.heavy==null?1:e.d.heavy)*26;e.kx+=(e.x-g.x)/l*q;e.kz+=(e.z-g.z)/l*q;e.wet=2.5});for(const s of g.bad)s.life=0;this.fx('ring',g.x,.1,g.z,'#8dffb0');for(let i=0;i<14;i++)this.part(g.x,.8,g.z,{cell:C.feather,vx:rnd(-5,5),vz:rnd(-5,5),vy:rnd(2,6),g:7,life:1,size:.22,vr:7,c:pick(['#ffffff','#8dffb0','#ffe14a'])});return}
    if(g.hp<=0){g.hp=0;this.mode='ko';g.koT=0;g.shake=.8;g.stop=.25;BT.sound&&(BT.sound.play('ko'),BT.sound.scene('menu'))}
  }
  hurt(e,d,x,z,push,quiet){
    const g=this.g;if(e.hp<=0)return;const crit=Math.random()<.05+g.luck*.16;d*=g.dmg*rnd(.9,1.1);if(crit)d*=2;
    if(e.shield>0){e.shield-=d;d=0;e.flash=1;if(e.shield<=0){this.word(C.bonk,e.x,2.2,e.z);for(let i=0;i<7;i++)this.part(e.x,1.7,e.z,{cell:C.chunk,vx:rnd(-3,3),vz:rnd(-2,3),vy:rnd(2,5),g:12,life:.7,size:.17,vr:9,c:'#ff9a2e'});BT.sound&&BT.sound.play('crack')}}else e.hp-=d;
    e.flash=1;e.sq=Math.max(e.sq,.55);const p=(push||0)*(e.d.heavy==null?1:e.d.heavy);if(p){const l=Math.hypot(e.x-x,e.z-z)||1;e.kx+=(e.x-x)/l*p;e.kz+=(e.z-z)/l*p}
    if(d>=1&&(crit||Math.random()<(quiet?.3:.75)))this.num(e.x+rnd(-.2,.2),1.5*e.d.size+.3,e.z,Math.round(d),crit?'#ffe14a':'#ffffff',crit?.42:.26,crit);
    if(crit&&Math.random()<.25)this.word(pick([C.bonk,C.pow]),e.x,2,e.z);
    if(!quiet&&BT.sound)BT.sound.play('hit',.5);if(e.hp<=0)this.poof(e);
  }
  poof(e){
    const g=this.g,c=e.d.puff;g.kills++;g.comboT=2;g.combo++;
    if(g.flying.length<60){const l=Math.hypot(e.kx,e.kz)||1;g.flying.push({k:e.k==='pumpkinwitch'?'pumpkinwitch2':e.k,x:e.x,z:e.z,y:0,vx:e.kx/l*rnd(1.5,3.5),vz:e.kz/l*rnd(1.5,3.5),vy:rnd(5,7),yaw:e.yaw,lean:0,vr:rnd(5,9)*(Math.random()<.5?-1:1),t:0,size:e.d.size})}
    const n=this.quality>1?4:2;for(let i=0;i<n;i++)this.part(e.x+rnd(-.3,.3)*e.r*2,rnd(.3,1)*e.d.size,e.z+rnd(-.1,.3),{cell:C.puff,vx:rnd(-1.2,1.2),vz:rnd(-1,1),vy:rnd(.6,1.8),life:rnd(.35,.6),size:.3*e.d.size,grow:.55,vr:rnd(-2,2),c:i?'#ffffff':c,a:.95});
    for(let i=0;i<2;i++)this.part(e.x,.8,e.z,{cell:C.star,vx:rnd(-3,3),vz:rnd(-3,3),vy:rnd(2,5),g:9,life:.6,size:.13,vr:8,c:pick(['#ffe14a',c])});
    BT.sound&&BT.sound.play('poof',.45);
    if(e.elite){for(let i=0;i<14;i++)this.part(e.x,1.2,e.z,{cell:C.puff,vx:rnd(-4,4),vz:rnd(-4,4),vy:rnd(1,5),g:3,life:rnd(.5,.9),size:.5,grow:.8,vr:2,c:i%2?'#ffffff':c});this.word(C.boom,e.x,2.4,e.z,1.4);g.shake=Math.max(g.shake,.7);g.stop=.1;g.drops.push({k:'goldegg',x:e.x,z:e.z,t:0,vy:6,y:1})}
    if(e.boss){g.wins++;g.boss=null;g.stop=.5;this.say('YOU BEAT THE GRAND WITCH!','#ffe14a',4);this.party=3;BT.sound&&(BT.sound.play('win'),BT.sound.scene('play'));for(const o of g.foes)if(o!==e&&o.hp>0&&!o.elite){o.hp=0;this.poof(o)}}
    // magic potatoes
    let v=e.d.xp;if(e.elite){for(let i=0;i<8;i++)this.gem(e.x+rnd(-1.4,1.4),e.z+rnd(-1.2,1.2),v/8)}else this.gem(e.x,e.z,v);
    const r=Math.random(),lk=1+g.luck;if(r<.006*lk)g.drops.push({k:'pie',x:e.x+.4,z:e.z,t:0,vy:4,y:.6});else if(r<.0075*lk)g.drops.push({k:'magnet',x:e.x+.4,z:e.z,t:0,vy:4,y:.6});else if(r<.0088*lk)g.drops.push({k:'whistle',x:e.x+.4,z:e.z,t:0,vy:4,y:.6});else if(r<.0101*lk)g.drops.push({k:'snowglobe',x:e.x+.4,z:e.z,t:0,vy:4,y:.6});
  }
  gem(x,z,v){const G=this.g.gems;if(G.length>=170){let b=null,bd=1e9;for(const q of G){const d=(q.x-x)*(q.x-x)+(q.z-z)*(q.z-z);if(d<bd){bd=d;b=q}}if(b){b.v+=v;return}}G.push({x,z,v,y:.6,vy:3.4,t:rnd(0,6),pull:0})}

  // ---------- weapons ----------
  fire(dt){
    const g=this.g;
    for(const id in g.weps){const w=WEPS[id],i=g.weps[id]-1,S=!!g.sup[id];if(id==='chicks'||id==='chomp'){this[id](dt,w,i,S);continue}g.cd[id]=(g.cd[id]==null?.35:g.cd[id])-dt;if(g.cd[id]>0)continue;if(this['w_'+id](w,i,S)===false){g.cd[id]=.12;continue}g.cd[id]=w.cd[i]*g.haste*(S?.85:1)}
  }
  shot(k,x,z,dx,dz,v,o){const s=Object.assign({k,x,z,y:.62,vx:dx*v,vz:dz*v,yaw:Math.atan2(dx,dz),life:1.6,r:.3,p:0,hit:[],push:2,t:0},o);this.g.shots.push(s);return s}
  w_egg(w,i,S){const g=this.g,e=this.nearest(g.x,g.z,12);if(!e)return false;const n=w.n[i]+g.amt+(S?3:0),b=Math.atan2(e.x-g.x,e.z-g.z);for(let k=0;k<n;k++){const a=b+(k-(n-1)/2)*.13;this.shot(S?'gold':'egg',g.x+Math.sin(a)*.5,g.z+Math.cos(a)*.5,Math.sin(a),Math.cos(a),11.5,{d:w.d[i]*(S?1.35:1),p:w.p[i]+(S?2:0),r:.3*g.area,size:g.area*(S?1.15:1),splat:S,delay:k*.02})}g.att=1;g.aim=b;BT.sound&&BT.sound.play('pop');this.part(g.x+Math.sin(b)*.9,.9,g.z+Math.cos(b)*.9,{cell:C.puff,life:.25,size:.25,grow:.4,c:'#ffffff'})}
  w_feather(w,i,S){const g=this.g,n=S?20+g.amt*2:w.n[i]+g.amt,b=Math.atan2(g.fx,g.fz);for(let k=0;k<n;k++){const a=S?TAU*k/n+g.t:b+(k-(n-1)/2)*Math.min(.24,1.5/n);this.shot('feather',g.x,g.z,Math.sin(a),Math.cos(a),13,{d:w.d[i]*(S?1.25:1),p:w.p[i]+(S?2:0),r:.32*g.area,size:1.15*g.area,life:.95,push:1.5})}g.att=1;BT.sound&&BT.sound.play('swish')}
  w_rainbow(w,i,S){const g=this.g,e=this.nearest(g.x,g.z,14);if(!e&&!S)return false;const n=S?6+g.amt:w.n[i]+g.amt,b=e?Math.atan2(e.x-g.x,e.z-g.z):0;for(let k=0;k<n;k++){const a=S?b+TAU*k/n:k===0?b:b+(k%2?1:-1)*Math.PI*(k>1?.5:1);this.shot('rainbow',g.x,g.z,Math.sin(a),Math.cos(a),15,{d:w.d[i]*(S?1.3:1),p:999,r:w.r[i]*.75*g.area,size:1.5*w.r[i]*g.area,life:1.15,push:3,y:.7})}g.att=1;BT.sound&&BT.sound.play('rainbow')}
  w_puck(w,i,S){const g=this.g,e=this.nearest(g.x,g.z,12);if(!e)return false;const n=w.n[i]+g.amt,b=Math.atan2(e.x-g.x,e.z-g.z);for(let k=0;k<n;k++){const a=b+(k-(n-1)/2)*.5;this.shot('puck',g.x,g.z,Math.sin(a),Math.cos(a),13.5,{d:w.d[i]*(S?1.3:1),p:w.p[i]+(S?4:0),r:.34*g.area,size:1.15*g.area,life:3,bounce:1,boom:S,y:.35,push:3})}g.att=1;BT.sound&&BT.sound.play('slap')}
  w_spud(w,i,S){const g=this.g,n=w.n[i]+g.amt,near=g.foes.filter(e=>e.hp>0&&Math.hypot(e.x-g.x,e.z-g.z)<9.5);if(!near.length)return false;for(let k=0;k<n;k++){const e=pick(near);this.lob(g.x,g.z,e.x+e.d.spd*0,e.z,{d:w.d[i],r:w.r[i]*g.area,mini:S,delay:k*.12,size:1+(S?.4:0)})}g.att=1;BT.sound&&BT.sound.play('lob')}
  lob(x,z,tx,tz,o){this.g.shots.push(Object.assign({k:'potato',lob:1,x,z,y:.9,ox:x,oz:z,tx,tz,t:-(o.delay||0),T:.72,rot:rnd(0,6)},o))}
  w_whip(w,i,S){const g=this.g,s=g.side=-(g.side||-1),n=S?1:w.n[i],b=Math.atan2(g.fx||1,g.fz);for(let k=0;k<n;k++)g.whips.push({t:-k*.14,T:S?.62:.36,a:b+(k?Math.PI:0),s:k?-s:s,len:w.r[i]*g.area*(S?1.15:1),d:w.d[i]*(S?1.5:1),spin:S,hit:[]});if(g.amt&&!S)for(let k=0;k<Math.min(2,g.amt);k++)g.whips.push({t:-.28-k*.12,T:.36,a:b+(k?-1:1)*Math.PI/2,s,len:w.r[i]*g.area*.9,d:w.d[i],hit:[]});BT.sound&&BT.sound.play('whip')}
  w_splash(w,i,S){const g=this.g,n=w.n[i]+g.amt+(S?1:0),near=g.foes.filter(e=>e.hp>0&&Math.hypot(e.x-g.x,e.z-g.z)<8.5);for(let k=0;k<n;k++){const e=near.length?pick(near):null,x=e?e.x:g.x+rnd(-3,3),z=e?e.z:g.z+rnd(-3,3);g.zones.push({x,z,r:w.r[i]*g.area*(S?1.4:1),d:w.d[i]*(S?1.3:1),life:4.2,T:4.2,tick:0,chase:S,rot:rnd(0,6)});for(let q=0;q<7;q++)this.part(x,.3,z,{cell:C.drop,vx:rnd(-2.6,2.6),vz:rnd(-2.6,2.6),vy:rnd(3,6),g:13,life:.7,size:.15,c:'#8fe0ff'})}BT.sound&&BT.sound.play('splash')}
  w_crow(w,i,S){const g=this.g;for(let k=0;k<(S?3:1);k++)g.rings.push({x:g.x,z:g.z,r:.4,delay:k*.28,max:w.r[i]*g.area*(S?1.25:1),sp:11,d:w.d[i]*(S?1.2:1),c:S?['#ff7ae0','#5ce0ff','#ffe14a'][k]:'#ffe14a',hit:[],follow:1});for(let k=0;k<4;k++)this.part(g.x+rnd(-.4,.4),1.7,g.z,{cell:C.note,vx:rnd(-2.5,2.5),vy:rnd(2,3.5),vz:rnd(-1,1),life:.8,size:.24,c:pick(['#ffe14a','#ff8ad0','#8fe0ff'])});g.att=1;BT.sound&&BT.sound.play(S?'rock':'crow')}
  w_stomp(w,i,S){const g=this.g,n=w.n[i]+g.amt+(S?2:0),r=w.r[i]*g.area,near=g.foes.filter(e=>e.hp>0&&Math.hypot(e.x-g.x,(e.z-g.z)*1.2)<9);if(!near.length)return false;for(let k=0;k<n;k++){let b=null,bs=-1;for(let q=0;q<5;q++){const e=pick(near);let c=e.elite?6:0;this.near(e.x,e.z,r,()=>{c++});if(c>bs){bs=c;b=e}}g.stomps.push({x:b.x,z:b.z,r,d:w.d[i]*(S?1.3:1),t:-k*.3})}}
  chicks(dt,w,i,S){const g=this.g,o=g.orbit;o.t+=dt;if(!S){o.w=(o.w==null?0:o.w)-dt;if(o.w<=0){o.w=w.cd[i]*g.haste;o.on=w.on[i];BT.sound&&BT.sound.play('cheep')}o.on-=dt}else o.on=1;o.k=clamp((o.k||0)+(o.on>0?dt*4:-dt*4),0,1);o.n=w.n[i]+g.amt+(S?2:0);o.r=w.r[i]*g.area;o.two=S;if(o.k<=0)return;
    for(let ring=0;ring<(S?2:1);ring++){const n=ring?o.n+2:o.n;for(let k=0;k<n;k++){const a=(ring?-1:1)*o.t*(S?3.4:2.9)+TAU*k/n,r=(o.r+ring*1.35)*o.k,x=g.x+Math.sin(a)*r,z=g.z+Math.cos(a)*r;this.near(x,z,.36*g.area,e=>{if(e.ct>g.t)return;e.ct=g.t+.42;this.hurt(e,w.d[i]*(S?1.35:1),g.x,g.z,4)});this.smash(x,z,.4)}}}
  chomp(dt,w,i,S){const g=this.g,n=w.n[i]+g.amt;while(g.pals.length<n)g.pals.push({x:g.x+rnd(-1,1),z:g.z+rnd(-1,1),yaw:0,ph:rnd(0,5),cd:0,att:0,e:null});
    for(const p of g.pals){p.cd-=dt;p.att=Math.max(0,p.att-dt*4);if(p.e&&(p.e.hp<=0||Math.hypot(p.e.x-g.x,p.e.z-g.z)>10))p.e=null;if(!p.e&&p.cd<.4){let b=null,bs=1e9;for(const e of g.foes){if(e.hp<=0)continue;const d=Math.hypot(e.x-p.x,e.z-p.z)+Math.hypot(e.x-g.x,e.z-g.z)*.6+(g.pals.some(q=>q!==p&&q.e===e)?4:0);if(d<bs){bs=d;b=e}}if(bs<13)p.e=b}
      const tx=p.e?p.e.x:g.x-1.4,tz=p.e?p.e.z:g.z+.8,dx=tx-p.x,dz=tz-p.z,l=Math.hypot(dx,dz)||1,sp=p.cd>0?2.4:Math.min(8.5,3+l*2.5);if(l>.5){p.x+=dx/l*sp*dt;p.z+=dz/l*sp*dt;p.ph+=dt*sp*2.2;p.yaw=Math.atan2(dx,dz*.7+l*.4)}
      if(Math.hypot(p.x-g.x,p.z-g.z)>16){p.x=g.x;p.z=g.z}
      if(p.e&&p.cd<=0&&l<p.e.r+(S?1:.6)){p.cd=w.cd[i]*g.haste;p.att=1;const e=p.e;p.e=null;this.near(p.x,p.z,(S?1.7:.75)*g.area,q=>{if(q!==e)this.hurt(q,w.d[i]*.6,p.x,p.z,4)});this.hurt(e,w.d[i]*(S?1.6:1),p.x,p.z,3);if(Math.random()<.35)this.word(C.chomp,p.x,2,p.z);BT.sound&&BT.sound.play('chomp')}}}
  smash(x,z,r){this.world.near(x,z,r,p=>{p.gone=true;const pk=p.m!=='hay';for(let i=0;i<8;i++)this.part(p.x,.5,p.z,{cell:pk?C.chunk:C.leaf,vx:rnd(-3.4,3.4),vz:rnd(-3,3),vy:rnd(2,5.5),g:12,life:.8,size:.17,vr:8,c:pk?pick(['#ff9a2e','#ffb84a','#e8741c']):'#f2cf62'});this.fx('poof',p.x,.4,p.z);BT.sound&&BT.sound.play('crack');const r=Math.random();if(r<.16)this.g.drops.push({k:'pie',x:p.x,z:p.z,t:0,vy:4,y:.5});else if(r<.2)this.g.drops.push({k:pick(['magnet','snowglobe','whistle']),x:p.x,z:p.z,t:0,vy:4,y:.5});else for(let i=0;i<2;i++)this.gem(p.x+rnd(-.4,.4),p.z+rnd(-.3,.3),1)})}
  blast(x,z,r,d,o){o=o||{};const g=this.g;this.near(x,z,r,e=>{this.hurt(e,d,x,z,o.push==null?5:o.push,o.quiet)});this.smash(x,z,r);const c=o.c||'#ffb84a';g.decals.push({x,z,cell:C.soft,size:r*.4,to:r*1.15,t:0,T:.3,c,a:.9,add:1});for(let i=0;i<(this.quality>1?7:4);i++){const a=rnd(0,TAU);this.part(x+Math.cos(a)*r*.4,.4,z+Math.sin(a)*r*.4,{cell:C.puff,vx:Math.cos(a)*r*1.4,vz:Math.sin(a)*r*1.4,vy:rnd(.6,2),life:rnd(.35,.6),size:.26*Math.sqrt(r),grow:.6,vr:rnd(-2,2),c:i%3?'#fff4dc':c})}}
  crack(x,z,r){this.g.decals.push({x,z,cell:C.crack,size:r,to:r,t:0,T:1.6,c:'#4a3a2e',a:.7,hold:1,rot:rnd(0,6)})}
  moveShots(dt){
    const g=this.g;
    for(let i=g.shots.length-1;i>=0;i--){const s=g.shots[i];
      if(s.lob){s.t+=dt;if(s.t<0)continue;const p=s.t/s.T;s.x=mix(s.ox,s.tx,p);s.z=mix(s.oz,s.tz,p);s.y=.9+Math.sin(p*Math.PI)*3.4-p*.8;s.rot+=dt*9;
        if(p>=1){g.shots.splice(i,1);this.blast(s.tx,s.tz,s.r,s.d,{c:'#ffb84a'});this.crack(s.tx,s.tz,s.r*.55);for(let k=0;k<5;k++)this.part(s.tx,.4,s.tz,{cell:C.chunk,vx:rnd(-3,3),vz:rnd(-3,3),vy:rnd(2,5),g:12,life:.7,size:.12,vr:9,c:'#e0a860'});if(!s.small)g.shake=Math.max(g.shake,.18);if(Math.random()<.2)this.word(C.boom,s.tx,1.7,s.tz);BT.sound&&BT.sound.play('boom',s.small?.35:.7);if(s.mini)for(let k=0;k<4;k++){const a=TAU*k/4+rnd(0,1);this.lob(s.tx,s.tz,s.tx+Math.cos(a)*2,s.tz+Math.sin(a)*1.8,{d:s.d*.45,r:s.r*.62,size:.55,small:1,T:.45})}}continue}
      if(s.delay>0){s.delay-=dt;s.x=g.x;s.z=g.z;continue}
      s.t+=dt;s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;let dead=s.life<=0;
      if(s.k==='rainbow'&&Math.random()<dt*20)this.part(s.x,.7,s.z,{cell:C.star,life:.45,size:.13,vy:rnd(0,1.4),vx:rnd(-1,1),c:pick(['#ff6a7a','#ffe14a','#6af08a','#6ac4ff','#c08aff']),add:1});
      if(!dead)this.near(s.x,s.z,s.r,e=>{if(s.hit.includes(e.id))return;s.hit.push(e.id);if(s.hit.length>24)s.hit.shift();this.hurt(e,s.d,s.x-s.vx*.1,s.z-s.vz*.1,s.push);
        if(s.k==='egg')for(let k=0;k<3;k++)this.part(s.x,.7,s.z,{cell:C.shell,vx:rnd(-2,2),vz:rnd(-2,2),vy:rnd(1,3.4),g:10,life:.45,size:.1,vr:9,c:'#fff6e4'});
        if(s.splat){this.blast(s.x,s.z,1.05*g.area,s.d*.5,{c:'#ffe14a',quiet:1,push:1});if(Math.random()<.3)g.decals.push({x:s.x,z:s.z,cell:C.yolk,size:.5,to:.62,t:0,T:1.4,c:'#ffffff',a:.95,hold:1,rot:rnd(0,6)})}
        if(s.boom)this.blast(s.x,s.z,1.25*g.area,s.d*.5,{c:'#ff8a4a',quiet:1});
        if(s.p--<=0){dead=true;return false}
        if(s.bounce){const n=this.nearest(s.x,s.z,7,s.hit);if(n){const a=Math.atan2(n.x-s.x,n.z-s.z),v=13.5;s.vx=Math.sin(a)*v;s.vz=Math.cos(a)*v}else{s.hit=[e.id];const a=rnd(0,TAU);s.vx=Math.sin(a)*13;s.vz=Math.cos(a)*13;s.life=Math.min(s.life,.8)}this.part(s.x,.6,s.z,{cell:C.spark,life:.18,size:.45,rot:rnd(0,3),c:'#ffffff',add:1});BT.sound&&BT.sound.play('tock',.4);return false}});
      this.smash(s.x,s.z,s.r*.7);if(dead)g.shots.splice(i,1)}
    for(let i=g.whips.length-1;i>=0;i--){const w=g.whips[i];w.t+=dt;if(w.t<0)continue;const p=w.t/w.T,sw=w.spin?TAU*1.05:2.5,from=w.a-w.s*sw/2;w.cur=from+w.s*sw*(p<1?p*p*(3-2*p):1);w.ext=Math.pow(Math.sin(Math.min(1,p)*Math.PI),.45);
      const a0=w.prev==null?from:w.prev;this.near(g.x,g.z,w.len,e=>{if(w.hit.includes(e.id))return;const a=Math.atan2(e.x-g.x,e.z-g.z);let q=(a-a0)*w.s;q=((q%TAU)+TAU)%TAU;const span=(w.cur-a0)*w.s;if(q<=span+.25||q>TAU-.25){w.hit.push(e.id);this.hurt(e,w.d,g.x,g.z,6);if(w.spin&&Math.random()<.16)g.hp=Math.min(g.maxHp,g.hp+1);if(Math.random()<.07)this.word(C.slap,e.x,1.8,e.z)}});this.smash(g.x+Math.sin(w.cur)*w.len*.7,g.z+Math.cos(w.cur)*w.len*.7,.9);w.prev=w.cur;if(p>=1)g.whips.splice(i,1)}
    for(let i=g.zones.length-1;i>=0;i--){const z=g.zones[i];z.life-=dt;z.tick-=dt;if(z.chase){const e=this.nearest(z.x,z.z,6);if(e){const l=Math.hypot(e.x-z.x,e.z-z.z)||1;z.x+=(e.x-z.x)/l*1.7*dt;z.z+=(e.z-z.z)/l*1.7*dt}}if(z.tick<=0){z.tick=.42;this.near(z.x,z.z,z.r*.92,e=>{e.wet=1;this.hurt(e,z.d,z.x,z.z,0,1)});this.part(z.x+rnd(-.6,.6)*z.r,.1,z.z+rnd(-.5,.5)*z.r,{cell:C.splash,life:.4,size:.15,grow:.4,c:'#d8f6ff'})}if(z.life<=0)g.zones.splice(i,1)}
    for(let i=g.rings.length-1;i>=0;i--){const r=g.rings[i];if(r.delay>0){r.delay-=dt;continue}if(r.follow){r.x=g.x;r.z=g.z}r.r+=r.sp*dt;if(r.bad){const d=Math.hypot(g.x-r.x,g.z-r.z);if(Math.abs(d-r.r)<.4)this.ouch(r.bad)}else this.near(r.x,r.z,Math.min(r.r,r.max),e=>{if(r.hit.includes(e.id))return;r.hit.push(e.id);this.hurt(e,r.d,r.x,r.z,9,1)});if(r.r>r.max)g.rings.splice(i,1)}
    for(let i=g.stomps.length-1;i>=0;i--){const s=g.stomps[i];s.t+=dt;if(!s.done&&s.t>.62){s.done=1;this.blast(s.x,s.z,s.r,s.d,{c:'#a4b2ff',push:8});this.crack(s.x,s.z,s.r*.95);g.shake=Math.max(g.shake,.6);if(Math.random()<.5)this.word(C.boom,s.x,2.2,s.z,1.3);BT.sound&&BT.sound.play('thud')}if(s.t>1.25)g.stomps.splice(i,1)}
    for(let i=g.bad.length-1;i>=0;i--){const s=g.bad[i];s.life-=dt;s.x+=s.vx*dt;s.z+=s.vz*dt;s.rot+=dt*8;if(s.k==='warnstar'&&Math.random()<dt*10)this.part(s.x,s.y,s.z,{cell:C.star,life:.35,size:.1,c:'#ffd0ff',add:1});if(this.mode==='play'&&Math.hypot(s.x-g.x,s.z-g.z)<s.r+.32&&g.dash<=0){if(g.inv<=0){this.ouch(s.dmg);if(s.web){g.slowT=1.7;this.fx('web',g.x,.1,g.z)}}s.life=0}if(s.life<=0)g.bad.splice(i,1)}
  }
  pickups(dt){
    const g=this.g,fin=this.mode==='finale';if(this.mode==='ko')return;
    for(let i=g.gems.length-1;i>=0;i--){const q=g.gems[i];q.t+=dt;if(q.y>.28||q.vy>0){q.vy-=14*dt;q.y=Math.max(.28,q.y+q.vy*dt);if(q.y<=.28&&q.vy<0)q.vy=0}const dx=g.x-q.x,dz=g.z-q.z,l=Math.hypot(dx,dz)||1;if(!q.pull&&(l<g.mag||fin||g.suck>0))q.pull=.01;if(q.pull){q.pull=Math.min(1,q.pull+dt*2.2);const v=(q.pull<.12?-3:4+q.pull*24);q.x+=dx/l*v*dt;q.z+=dz/l*v*dt;if(l<.5){g.gems.splice(i,1);this.gain(q.v);BT.sound&&BT.sound.play('gem',.5)}}else if(l>45)g.gems.splice(i,1)}
    if(g.suck>0)g.suck-=dt;
    for(let i=g.drops.length-1;i>=0;i--){const d=g.drops[i];d.t+=dt;d.vy-=16*dt;d.y=Math.max(0,d.y+d.vy*dt);if(d.y===0)d.vy=Math.abs(d.vy)>2?-d.vy*.4:0;const dx=g.x-d.x,dz=g.z-d.z,l=Math.hypot(dx,dz)||1;if((fin||l<1.6)&&d.t>.5){d.x+=dx/l*8*dt;d.z+=dz/l*8*dt}if(l<.75&&d.t>.45){g.drops.splice(i,1);this.take(d.k)}}
  }
  take(k){
    const g=this.g;
    if(k==='goldegg'){g.pend=(g.pend||0)+1;(g.queue=g.queue||[]).push('egg');return}
    if(k==='pie'){const f=pick([[1,4],[1,4],[1,3],[1,2]]);g.hp=Math.min(g.maxHp,g.hp+g.maxHp*f[0]/f[1]);this.say(f[0]+'/'+f[1]+' of a pie = '+f[0]+'/'+f[1]+' of your health!','#ff9ab8',1.8);BT.sound&&BT.sound.play('yum');for(let i=0;i<8;i++)this.part(g.x+rnd(-.5,.5),.8,g.z,{cell:C.heart,vy:rnd(1.4,3),vx:rnd(-1,1),life:.8,size:.18,c:'#ff6a9a'})}
    if(k==='magnet'){g.suck=.4;this.say('Tater magnet!','#ff8a7a',1.4);BT.sound&&BT.sound.play('power')}
    if(k==='snowglobe'){g.freeze=5;this.say('FREEZE!','#a8ecff',1.6);BT.sound&&BT.sound.play('magic');for(let i=0;i<24;i++)this.part(g.x+rnd(-8,8),rnd(.4,3),g.z+rnd(-6,6),{cell:C.flake,vy:-.7,life:1.6,size:.2,vr:2,c:'#ffffff'})}
    if(k==='whistle'){this.say('STOMP-A-SAURUS!','#a4b2ff',1.6);for(let i=0;i<9;i++)g.stomps.push({x:g.x+rnd(-7,7),z:g.z+rnd(-6,5),r:3.2,d:140*this.tough().hp**.7,t:-i*.13});BT.sound&&BT.sound.play('roar')}
  }
  gain(v){const g=this.g;g.xp+=v;while(g.xp>=g.need){g.xp-=g.need;g.lv++;g.need=this.needFor(g.lv);g.pend=(g.pend||0)+1;(g.queue=g.queue||[]).push('lv')}}
  nextPick(){const g=this.g;g.pend--;const k=(g.queue||[]).shift()||'lv';this.back=this.mode;this.ptr=null;if(k==='egg')this.openEgg();else{this.mode='pick';this.fx('ring',g.x,.1,g.z,'#ffe14a');BT.sound&&BT.sound.play('level');this.ui.show('pick',{cards:this.choices(3+(Math.random()<g.luck*.5?1:0))})}}
  choices(n){
    const g=this.g,o=[],nw=Object.keys(g.weps).length,np=Object.keys(g.perks).length;
    for(const id in WEPS){const l=g.weps[id]||0;if(l?l<MAXW&&!g.sup[id]:nw<SLOTS)o.push({id,w:1,lv:l+1,q:l?2.4:nw<2?2.2:1.2})}
    for(const id in PERKS){const l=g.perks[id]||0;if(l?l<PERKS[id].max:np<SLOTS){const mate=Object.keys(g.weps).some(w=>WEPS[w].mate===id);o.push({id,w:0,lv:l+1,q:(l?1.4:.9)*(mate?1.8:1)*(g.lv<4?.55:1)})}}
    const r=[];while(r.length<n&&o.length){let s=0;for(const c of o)s+=c.q;let q=Math.random()*s,i=0;for(;i<o.length-1;i++){q-=o[i].q;if(q<=0)break}r.push(o.splice(i,1)[0])}
    if(!r.length)r.push({id:'pie',heal:1});return r;
  }
  info(c){if(c.heal)return {name:'Whole Pie',tip:'Fills all of your health',icon:'pie',col:'#ff9a5a'};const d=(c.w?WEPS:PERKS)[c.id];return {name:c.sup?d.sup:d.name,tip:c.sup?d.supTip:c.w?(c.lv===1?d.tip:d.up[c.lv-1]):d.tip,icon:d.icon,col:d.col,max:c.w?MAXW:d.max,lv:c.lv,isNew:c.lv===1&&!c.sup,mate:c.w?PERKS[d.mate]:Object.values(WEPS).find(w=>w.mate===c.id&&this.g.weps[Object.keys(WEPS).find(k=>WEPS[k]===w)])}}
  give(c){const g=this.g;if(c.heal)g.hp=g.maxHp;else if(c.sup){g.sup[c.id]=1}else if(c.w)g.weps[c.id]=c.lv;else g.perks[c.id]=c.lv;this.stats();if(c.id==='heart')g.hp=Math.min(g.maxHp,g.hp+20);g.picked.push(c)}
  choose(c){this.give(c);this.ui.hide();this.mode=this.back;const g=this.g;g.inv=Math.max(g.inv,.7);BT.sound&&BT.sound.play('pick')}
  openEgg(){
    const g=this.g,out=[],sup=Object.keys(g.weps).find(id=>g.weps[id]>=MAXW&&!g.sup[id]&&g.perks[WEPS[id].mate]);
    if(sup)out.push({id:sup,w:1,sup:1});else{const n=Math.random()<.08+g.luck*.2?5:Math.random()<.3+g.luck*.3?3:1;for(let i=0;i<n;i++){const own=[];for(const id in g.weps)if(g.weps[id]<MAXW)own.push({id,w:1,lv:g.weps[id]+1});for(const id in g.perks)if(g.perks[id]<PERKS[id].max)own.push({id,w:0,lv:g.perks[id]+1});const c=own.length?pick(own):this.choices(1)[0];this.give(c);out.push(c)}}
    if(sup)this.give(out[0]);this.mode='pick';BT.sound&&BT.sound.play('egg');this.ui.show('egg',{cards:out,sup:!!sup});
  }

  // ---------- the end of a battle ----------
  finale(){
    const g=this.g;this.mode='finale';g.fin=0;g.left=0;g.inv=99;g.stop=.1;this.say('Cock-a-doodle-doo!','#ffe14a',2);BT.sound&&(BT.sound.play('crow'),BT.sound.play('win'));
    this.kept=this.saveNight();g.rings.push({x:g.x,z:g.z,r:.5,max:24,sp:22,d:0,c:'#ffe14a',hit:[],follow:1});
    const L=g.foes.filter(e=>e.hp>0);for(const e of L){if(e.boss){e.gone=1;e.hp=0;for(let i=0;i<8;i++)this.fx('poof',e.x+rnd(-1,1),rnd(.4,2.5),e.z);continue}if(e.elite)e.elite=0;e.hp=0;this.poof(e)}g.bad.length=0;g.party=1;
  }
  endBout(ko){
    const g=this.g;this.mode='over';let s;
    if(ko){s=this.saveNight();s.t=Math.max(0,s.t-60);s.boss=0;s.ease=Math.min(4,s.ease+1)}else{s=this.saveNight();s.ease=Math.max(0,s.ease-1);s.boss=this.kept?this.kept.boss:0}
    const r={ko:!!ko,save:s,time:g.t,level:g.lv,levels:g.lv-g.startLv,kills:g.kills-g.startKills,totalKills:g.kills,wins:g.wins};this.result=r;if(!this.sandbox&&this.o.onSave)this.o.onSave(s,r);BT.sound&&BT.sound.scene('menu');this.ui.show(ko?'ko':'done',r);
  }
  finish(){const o=this.o,r=this.result;this.close();o.onEnd&&o.onEnd(r)}
  close(){this.on=false;this.g=null;this.mode='off';this.ui&&this.ui.hide();this.glc.hidden=true;this.hudc.hidden=true;BT.sound&&BT.sound.scene('off')}
  pause(){if(this.mode==='play'){this.back='play';this.mode='pause';this.keep();this.ptr=null;this.keys={};this.ui.show('pause')}}
  unpause(){if(this.mode==='pause'){this.ui.hide();this.mode='play'}}
  quit(){const r={quit:true,save:this.g&&!this.sandbox?this.saveNight():null};if(r.save&&this.o.onSave)this.o.onSave(r.save,r);const o=this.o;this.close();o.onQuit?o.onQuit(r):o.onEnd&&o.onEnd(r)}

  // ---------- effects ----------
  say(t,c,T){this.msg={t,c:c||'#ffffff',T:T||2.2,n:0}}
  part(x,y,z,o){const P=this.g.parts,m=[90,170,300,420][this.quality];if(P.length>m)return;const c=o.c?hx(o.c):[1,1,1];P.push({x,y,z,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,g:o.g||0,t:0,T:o.life||.5,s:o.size||.2,gr:o.grow||0,cell:o.cell,rot:o.rot==null?(o.vr?rnd(0,6):0):o.rot,vr:o.vr||0,c,a:o.a||1,add:o.add?1:0})}
  num(x,y,z,v,c,s,crit){const N=this.g.nums;if(N.length>[10,18,26,34][this.quality])N.shift();N.push({x,y,z,v:String(v),c:hx(c),s,t:0,vx:rnd(-.6,.6),crit})}
  word(cell,x,y,z,s){const g=this.g;if(g.wordT>g.t)return;g.wordT=g.t+.22;g.parts.push({x,y,z,vx:0,vy:.9,vz:0,g:0,t:0,T:.62,s:.85*(s||1),gr:0,cell,rot:rnd(-.2,.2),vr:0,c:[1,1,1],a:1,add:0,pop:1})}
  fx(k,x,y,z,c){const g=this.g;if(k==='poof')for(let i=0;i<3;i++)this.part(x+rnd(-.2,.2),y,z,{cell:C.puff,vx:rnd(-1,1),vy:rnd(.4,1.4),life:.5,size:.3,grow:.5,vr:2,c:i?'#ffffff':'#d9c2ff'});else if(k==='ring')g.decals.push({x,z,cell:C.soft,size:.6,to:4.2,t:0,T:.55,c:c||'#ffffff',a:.95,add:1,follow:1});else if(k==='bang')g.parts.push({x,y,z,vx:0,vy:.3,vz:0,g:0,t:0,T:.6,s:.45,gr:0,cell:C.bang,rot:0,vr:0,c:[1,.35,.3],a:1,add:0,pop:1});else if(k==='web')g.decals.push({x,z,cell:C.web,size:.9,to:1.1,t:0,T:1.7,c:'#ffffff',a:.9,hold:1,follow:1})}
  effects(dt){
    const g=this.g,upd=(a,f)=>{let n=0;for(let i=0;i<a.length;i++){const p=a[i];p.t+=dt;if(f(p))a[n++]=p}a.length=n};
    upd(g.parts,p=>{p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.rot+=p.vr*dt;if(p.g&&p.y<.08){p.y=.08;p.vy*=-.35;p.vx*=.6;p.vz*=.6}return p.t<p.T});
    upd(g.nums,p=>{p.y+=dt*(p.t<.12?6:1);p.x+=p.vx*dt;return p.t<.72});upd(g.decals,p=>p.t<p.T);
    upd(g.flying,p=>{p.vy-=17*dt;p.y+=p.vy*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.lean+=p.vr*dt;return p.t<.55});
    g.comboT-=dt;if(g.comboT<=0)g.combo=0;
    if(g.party>0||this.party>0){this.party=Math.max(0,(this.party||0)-dt);g.party=Math.max(0,(g.party||0)-dt*.5);if(Math.random()<dt*40)this.part(g.x+rnd(-9,9),6,g.z+rnd(-6,4),{cell:C.square,vy:-2,vx:rnd(-1,1),g:1.4,life:2.2,size:.11,vr:9,c:pick(['#ff5fa2','#ffe14a','#5cf2a0','#39d5ff','#ff8a3d','#a98bff'])})}
  }

  // ---------- drawing ----------
  draw(dt){
    const g=this.g,R=this.R,M=this.M,L=BT.lightAt(g.t),c=this.cam,T=this.clock,q=this.quality;R.begin();
    this.scenery(c.x,c.z,L);const l=c.x-this.hw-2,r=c.x+this.hw+2,u=c.z-this.hu-2,d=c.z+this.hd+3,vis=p=>p.x>l&&p.x<r&&p.z>u&&p.z<d,sh=q<1;
    const blob=(x,z,s,a)=>R.spr(1,x,.025,z,s,C.blob,0,1,0,1,.04,.03,.10,a||.34);
    // baddies
    for(const e of g.foes){if(e.hp<=0||!vis(e))continue;const f=e.d,y=f.fly?f.fly+Math.sin(T*4+e.id)*.12:0,m=e.k==='pumpkinwitch'&&e.shield<=0?M.pumpkinwitch2:M[e.k];const s=f.size*Math.min(1,.3+e.born*3);
      R.put(m,e.x,y,e.z,e.yaw,s,e.ph,e.flash,g.freeze>0?0:e.mv,e.sq,e.att||0,e.lean||0,g.freeze>0?.9:e.wet>0?.55:0);blob(e.x,e.z,e.r*(f.fly?1:1.25),sh?.42:.2);
      if(e.elite&&!e.boss){const w=1.1;R.spr(0,e.x,f.size*1.75+.35,e.z,w*.13,C.square,0,0,0,w/.13,.1,.05,.15,.85);const h=clamp(e.hp/e.max,0,1);R.spr(0,e.x-w*(1-h)*.96,f.size*1.75+.36,e.z+.02,w*.085,C.square,0,0,0,w*h*.96/(w*.085)||.01,1,.35,.35,1)}}
    for(const e of g.flying)R.put(M[e.k],e.x,e.y,e.z,e.yaw,e.size*(1-e.t*1.3),e.t*20,Math.max(0,.6-e.t*2),1,0,0,e.lean);
    // the hero
    const hm=M['h_'+g.hero],ko=this.mode==='ko'||(this.mode==='over'&&g.koT>0),bl=g.inv>0&&g.inv<50&&this.mode==='play'&&g.t-g.startT>2&&Math.floor(T*14)%2===0;
    const aim=g.att>.3&&g.aim!=null&&g.weps.egg?0:0;R.put(hm,g.x,ko?.05:0,g.z,ko?.2:g.yaw+aim,1.02,g.ph,bl?.55:0,ko?0:g.walk,ko?.35:g.dash>0?.3:(g.hurtT||0)*.4,ko?.6:g.att,ko?Math.min(1.45,g.koT*5):g.dash>0?-g.dx*.25:0,g.slowT>0?.3:0);
    blob(g.x,g.z,.72,.3);R.spr(1,g.x,.03,g.z,.95,C.ring,0,1,0,1,1,.95,.6,.55);
    if(ko)for(let i=0;i<4;i++){const a=T*3+TAU*i/4;R.spr(0,g.x+Math.cos(a)*.7,1.6+Math.sin(a)*.12,g.z+Math.sin(a)*.35,.2,C.star,T*2,0,0,1,1,.88,.3,1)}
    // weapons
    const o=g.orbit;if(g.weps.chicks&&o.k>0)for(let ring=0;ring<(o.two?2:1);ring++){const n=ring?o.n+2:o.n;for(let k=0;k<n;k++){const w=ring?-1:1,a=w*o.t*(o.two?3.4:2.9)+TAU*k/n,q2=(o.r+ring*1.35)*o.k,x=g.x+Math.sin(a)*q2,z=g.z+Math.cos(a)*q2;R.put(M.chick,x,.3+Math.abs(Math.sin(T*9+k))*.25,z,a+w*Math.PI/2,1.15*g.area*o.k,T*22+k,0,1);blob(x,z,.32,.25)}}
    for(const p of g.pals){const S=g.sup.chomp;R.put(M.buddy,p.x,0,p.z,p.yaw,(S?1.35:.82),p.ph,0,1,p.att*.5,p.att);blob(p.x,p.z,S?.9:.55,.28)}
    for(const s of g.shots){if(s.delay>0||(s.lob&&s.t<0))continue;if(s.lob){R.put(M.potato,s.x,s.y,s.z,s.rot,.95*s.size,0,0,0,0,0,s.rot);R.spr(1,s.tx,.04,s.tz,s.r*(.6+.4*s.t/s.T),C.target,T*2,1,0,1,1,.6,.2,.55);blob(s.x,s.z,.3,.3)}
      else if(s.k==='gold'){R.put(M.egg,s.x,s.y,s.z,s.yaw,s.size,0,.0);R.spr(0,s.x,s.y,s.z,.62,C.glow,0,0,1,1,1,.8,.2,.8)}else if(s.k==='puck')R.put(M.puck,s.x,s.y,s.z,s.t*16,s.size);else{R.put(M[s.k],s.x,s.y,s.z,s.yaw,s.size,0,0,0,0,0,s.k==='feather'?s.t*12:0);if(s.k==='rainbow')R.spr(0,s.x,s.y,s.z,1.1*s.size,C.glow,0,0,1,1,.8,.6,1,.42)}
      if(!s.lob&&q>0)blob(s.x,s.z,.24,.22)}
    for(const w of g.whips){if(w.t<0||w.cur==null)continue;const n=15,lag=w.spin?1.5:1.15;for(let i=1;i<=n;i++){const f=i/n,a=w.cur-w.s*lag*f*(1-w.t/w.T*.5)+Math.sin(f*9-T*26)*.05,rr=.35+w.len*f*w.ext,x=g.x+Math.sin(a)*rr,z=g.z+Math.cos(a)*rr,y=.55+Math.sin(f*Math.PI)*.35;const sz=(i===n?1.15:1.05-.25*Math.abs(f-.6))*(w.spin?1.3:1.02);R.put(i===n?M.wormhead:i%4===2?M.wormband:M.wormseg,x,y,z,a+w.s*1.2,sz);if(i%3===0)blob(x,z,.26,.2)}
      R.spr(1,g.x,.07,g.z,w.len*1.05,C.arc,-(w.cur-Math.PI/2)-w.s*.25,1,1,1,1,.62,.78,.42*w.ext)}
    for(const z of g.zones){const a=Math.min(1,z.life*2,(z.T-z.life)*6);R.spr(1,z.x,.03,z.z,z.r*1.12*(.7+.3*a),C.puddle,z.rot+Math.sin(T*1.4)*.06,1,0,1,.3,.76,1,.85*a);R.spr(1,z.x,.035,z.z,z.r*(.3+((T*.7+z.rot)%1)*.75),C.ring,0,1,0,1,.9,.98,1,(1-((T*.7+z.rot)%1))*.6*a)}
    for(const w of g.rings){if(w.delay>0)continue;const col=hx(w.c),a=clamp(1.25-w.r/w.max,0,1);R.spr(1,w.x,.06,w.z,w.r*1.06,C.soft,0,1,1,1,col[0],col[1],col[2],a);R.spr(1,w.x,.065,w.z,w.r*.86,C.ring,0,1,0,1,col[0],col[1],col[2],a*.7)}
    for(const s of g.stomps){if(s.t<0)continue;const k=clamp(s.t/.62,0,1);R.spr(1,s.x,.04,s.z,s.r*(.45+.6*k),C.blob,0,1,0,1,.03,.03,.12,.6*k*(s.t>1?Math.max(0,1-(s.t-1)*4):1));const y=s.t<.62?Math.max(0,(1-Math.pow(s.t/.62,3))*16):s.t<.85?0:(s.t-.85)*(s.t-.85)*95;if(y<15)R.put(M.dinofoot,s.x,y,s.z,.12,s.r*.62,0,0,0,s.t>.62&&s.t<.75?.5:0)}
    for(const s of g.bad){R.put(M[s.k],s.x,s.y,s.z,s.rot,s.k==='warnstar'?1.05:1.05,0,0,0,0,0,s.k==='warnstar'?s.rot:0);const p=s.k==='warnstar'?[1,.4,.9]:s.k==='epuck'?[.6,1,.2]:[.9,.9,1];R.spr(0,s.x,s.y,s.z,.72,C.glow,0,0,1,1,p[0],p[1],p[2],.85);R.spr(1,s.x,.04,s.z,.4,C.ring,0,1,0,1,1,.25,.25,.75)}
    // things to pick up
    for(const p of g.gems){if(!vis(p))continue;const m=p.v>=8?M.gem3:p.v>=3?M.gem2:M.gem,w=p.v>=8?[1,.4,.8]:p.v>=3?[.3,.85,1]:[1,.82,.25];R.put(m,p.x,p.y+Math.sin(T*4+p.t)*.05,p.z,Math.sin(T*2+p.t)*.5,1.2,0,0,0,0,0,Math.sin(T*3+p.t)*.18);if(q>0)R.spr(0,p.x,p.y+.05,p.z,.42,C.glow,0,0,1,1,w[0],w[1],w[2],.42)}
    for(const p of g.drops){const e=p.k==='goldegg',b=Math.sin(T*3+p.x)*.08;R.put(M[p.k],p.x,p.y+(e?.05:.22)+b,p.z,e?Math.sin(T*2)*.35:Math.sin(T*1.6)*.6,e?1.05:.95,0,0,0,e?Math.max(0,Math.sin(T*6))*.16:0);R.spr(0,p.x,p.y+.55,p.z,e?1.9:1.1,C.glow,0,0,1,1,1,.85,.4,.55);if(e){R.spr(1,p.x,.05,p.z,1.3+Math.sin(T*4)*.12,C.ring,0,1,0,1,1,.85,.2,.85);if(Math.random()<.12)this.part(p.x+rnd(-.6,.6),rnd(.2,1.4),p.z,{cell:C.star,life:.6,size:.11,vy:.8,c:'#fff2a0',add:1})}blob(p.x,p.z,.5,.3)}
    for(const p of g.decals){const k=p.t/p.T,s=p.hold?mix(p.size,p.to,Math.min(1,k*6)):mix(p.size,p.to,1-(1-k)*(1-k)),a=p.a*(p.hold?Math.min(1,(1-k)*2.5):1-k),w=p.cc||(p.cc=hx(p.c));R.spr(1,p.follow?g.x:p.x,.045,p.follow?g.z:p.z,s,p.cell,p.rot||0,1,p.add,1,w[0],w[1],w[2],a)}
    for(const p of g.parts){const k=p.t/p.T;let s=p.s+p.gr*p.t,a=p.a*(k>.6?(1-k)/.4:1);if(p.pop)s*=k<.18?k/.18*1.25:k<.3?1.25-(k-.18)*2:1;R.spr(0,p.x,p.y,p.z,s,p.cell,p.rot,0,p.add,1,p.c[0],p.c[1],p.c[2],a)}
    if(this.mode!=='pick')for(const n of g.nums){const k=n.t/.72,s=n.s*(n.t<.1?.5+n.t*8:1.3-Math.min(.3,(n.t-.1)*2)),a=k>.65?(1-k)/.35:1;for(let i=0;i<n.v.length;i++)R.spr(0,n.x+(i-(n.v.length-1)/2)*s*.98,n.y,n.z+.6,s,C.d0+(+n.v[i]),0,0,0,1,n.c[0],n.c[1],n.c[2],a)}
    const k=g.shake*g.shake*.5;
    R.render({x:c.x,z:c.z,sx:(Math.random()-.5)*k,sz:(Math.random()-.5)*k,dist:this.dist*(this.mode==='ko'?.8:1),tilt:this.tilt,fov:this.fov,w:this.glc.width,h:this.glc.height,hero:[g.x,0,g.z],ground:this.ground,time:T,ghost:hm,shR:Math.min(20,Math.max(13,this.hw*.95))},L);
  }
}
Object.assign(BT,{Battle,HEROES,WEPS,PERKS,FOES,SLOTS,MAXW,BOSS_AT});
})();
