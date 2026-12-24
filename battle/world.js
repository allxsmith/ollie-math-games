/* Battle mode, part 3: the endless map.
   The ground is made of 16-unit squares that are worked out from their position the first time
   the player comes near, so walking any way for ever keeps finding new ground, and walking back
   finds the same places again. */
(function(){
'use strict';
const BT=window.BT,CH=16,TAU=Math.PI*2;
const hash=(x,y,s)=>{let h=(x*374761393+y*668265263+(s|0)*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>16),2246822519);return ((h^(h>>>15))>>>0)/4294967296};
const sm=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,step=(a,b,v)=>sm(clamp((v-a)/(b-a),0,1));
const noise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

// a: main ground, b: second ground (paths, soil, ice, water)
const BIOMES=[
 {id:'coop',name:'Sunny Coop',a:'#86d04e',a2:'#6cbf46',b:'#dcb988',tuft:'grass',tn:26,
  props:[['tree',.9,1.1,.45],['tree',.5,.8,.4],['sunflower',1.5,1,0],['flower',4,1.2,0],['hay',.7,1,.55,'b'],['fence',1.1,1,0],['mushroom',.4,.8,0],['rock',.4,.9,.5],['stump',.3,1,.4],['pumpkin',.4,.8,.35,'b']],big:['coop',.22,1.25,1.7]},
 {id:'patch',name:'Pumpkin Patch',a:'#c9b04c',a2:'#b0a044',b:'#9c6a42',tuft:'grasso',tn:16,rows:1,
  props:[['pumpkin',4.6,1,.38,'b'],['jack',.9,1.1,.4,'b'],['corn',2.4,1.1,0],['scarecrow',.5,1.15,.3],['hay',.6,1.05,.55,'b'],['fence',.8,1,0],['tree',.25,.9,.4]],big:['coop',.08,1.25,1.7]},
 {id:'woods',name:'Web Woods',a:'#469a70',a2:'#38855f',b:'#7a6a86',tuft:'grassd',tn:20,
  props:[['pine',3.2,1.12,.45],['pine',1.8,.85,.35],['web',.55,1.15,0],['mushroom',2,1.2,0],['stump',.6,1,.4],['rock',.7,1,.5],['glowshroom',.8,1,0],['deadtree',.5,1,.35]],big:['hut',.08,1.05,1.3]},
 {id:'grave',name:'Spooky Graveyard',a:'#8279c0',a2:'#6f66ae',b:'#574d84',tuft:'grassp',tn:16,
  props:[['tomb',4.2,1.05,.4],['deadtree',1.1,1.2,.35],['ironfence',1.4,1,0],['lamp',.75,1.1,.2],['bones',1.1,1,0],['jack',.7,1,.4,'b'],['rock',.4,.9,.5],['glowshroom',.4,.9,0]],big:['hut',.06,1.05,1.3]},
 {id:'rink',name:'Zombie Hockey Rink',a:'#eef5ff',a2:'#dbe8fb',b:'#a6def8',tuft:null,tn:0,ice:1,
  props:[['snowpine',2.4,1.2,.45],['snowman',.6,1.1,.45],['rock',.4,.9,.5],['lamp',.35,1.1,.2]]},
 {id:'swamp',name:'Witchy Wetlands',a:'#5fae78',a2:'#4b9a78',b:'#2fa8a4',tuft:'grassd',tn:18,water:1,
  props:[['reeds',3.2,1.1,0],['glowshroom',2.2,1.15,0],['deadtree',.7,1.15,.35],['cauldron',.35,1.05,.6],['mushroom',.8,1,0],['rock',.6,1,.5],['pine',.6,1,.4]],big:['hut',.16,1.1,1.3]}
];
BIOMES.forEach(b=>{b.A=hex(b.a);b.A2=hex(b.a2);b.B=hex(b.b)});
BT.BIOMES=BIOMES;
const CELL=58;
// the nine areas around the start show every kind of place
const NEAR={'0,0':0,'1,0':4,'-1,0':1,'0,1':5,'0,-1':2,'1,1':1,'-1,-1':3,'1,-1':3,'-1,1':2};

class World{
  constructor(R,seed){this.R=R;this.seed=seed|0;this.chunks=new Map();this.cells=new Map();this.fresh=0}
  reset(seed){for(const c of this.chunks.values())this.free(c);this.chunks.clear();this.cells.clear();this.seed=seed|0}
  free(c){if(c.vb){this.R.gl.deleteBuffer(c.vb);c.vb=null}}
  cell(i,j){const k=i+','+j;let c=this.cells.get(k);if(!c){const near=NEAR[k];c={i,j,x:i===0&&j===0?0:(i+(hash(i,j,this.seed+1)-.5)*.5)*CELL,z:i===0&&j===0?0:(j+(hash(i,j,this.seed+2)-.5)*.5)*CELL,b:near!=null?near:Math.floor(hash(i,j,this.seed+3)*6)};this.cells.set(k,c)}return c}
  // which area a spot belongs to, and how much of the neighbouring area is mixed in
  area(x,z){
    const wx=x+(noise(x*.06,z*.06,this.seed+5)-.5)*15,wz=z+(noise(x*.06,z*.06,this.seed+6)-.5)*15,ci=Math.round(wx/CELL),cj=Math.round(wz/CELL);let a=null,b=null,da=1e9,db=1e9;
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const c=this.cell(i,j),d=Math.hypot(c.x-wx,c.z-wz);if(d<da){b=a;db=da;a=c;da=d}else if(d<db){b=c;db=d}}
    return {a,b,t:.5*(1-step(0,7,db-da))};
  }
  rink(c,x,z){const dx=(x-c.x)/15,dz=(z-c.z)/9.5;return Math.pow(Math.pow(Math.abs(dx),3)+Math.pow(Math.abs(dz),3),1/3)}
  // second ground: 0..1, over .5 means path / soil / ice / water
  second(ar,x,z){
    const s=this.seed,one=(c)=>{const B=BIOMES[c.b];
      if(B.ice){const r=this.rink(c,x,z);let v=1-step(.86,1.14,r);const p=1-step(.05,.16,Math.abs(noise(x*.045,z*.045,s+31)-.5));return [Math.max(v,p*.75),1,0]}
      if(B.water){const v=step(.5,.72,noise(x*.095,z*.095,s+41));return [v,0,1]}
      if(B.rows){const f=step(.42,.56,noise(x*.05,z*.05,s+21)),w=Math.sin((x*.35+z*.94)*2.1);return [f*step(-.55,.75,w),0,0]}
      const p=1-step(.035,.13,Math.abs(noise(x*.035,z*.035,s+11)-.5));return [p,0,0]};
    const a=one(ar.a);if(ar.t<.02||!ar.b)return a;const b=one(ar.b),t=ar.t;return [mix(a[0],b[0],t),mix(a[1],b[1],t>.5?1:0),mix(a[2],b[2],t>.5?1:0)];
  }
  surface(x,z){const ar=this.area(x,z),s=this.second(ar,x,z);return {biome:ar.a.b,on:s[0]>.5,ice:s[1]>.5&&s[0]>.5,water:s[2]>.5&&s[0]>.5}}
  get(cx,cz){
    const k=cx+','+cz;let c=this.chunks.get(k);if(c)return c;
    c={cx,cz,props:[],solid:[],marks:[],lights:[],seen:0};this.chunks.set(k,c);this.fresh++;
    const N=16,s=this.seed,x0=cx*CH,z0=cz*CH,nv=(N+1)*(N+1),buf=new ArrayBuffer(nv*24),f=new Float32Array(buf),u=new Uint8Array(buf);
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){
      const x=x0+i,z=z0+j,ar=this.area(x,z),A=BIOMES[ar.a.b],B=ar.b?BIOMES[ar.b.b]:A,t=ar.t,q=noise(x*.13,z*.13,s+8),sec=this.second(ar,x,z),o=j*(N+1)+i;
      f[o*6]=x;f[o*6+1]=0;f[o*6+2]=z;const e=o*24;
      for(let c2=0;c2<3;c2++){const va=mix(A.A[c2],A.A2[c2],q),vb=mix(B.A[c2],B.A2[c2],q);u[e+12+c2]=mix(va,vb,t);u[e+16+c2]=Math.min(255,mix(A.B[c2],B.B[c2],t)*(.95+.1*q))}
      u[e+15]=255;u[e+19]=255;u[e+20]=sec[0]*255;u[e+21]=sec[1]*255;u[e+22]=sec[2]*255;u[e+23]=255;
    }
    c.data=buf;this.up(c);this.fill(c);return c;
  }
  up(c){
    const gl=this.R.gl;c.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,c.vb);gl.bufferData(gl.ARRAY_BUFFER,c.data,gl.STATIC_DRAW);
    if(!this.eb){const N=16,a=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=j*(N+1)+i;a.push(p,p+N+1,p+1,p+1,p+N+1,p+N+2)}this.eb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(a),gl.STATIC_DRAW);this.count=a.length}
    c.eb=this.eb;c.count=this.count;
  }
  restore(){this.eb=null;for(const c of this.chunks.values())this.up(c)}
  fill(c){
    const s=this.seed,x0=c.cx*CH,z0=c.cz*CH;let n=0;const rnd=()=>hash(c.cx*131+n++,c.cz*97,s+77),spots=[];
    const mid=this.area(x0+8,z0+8),free=(x,z,r)=>spots.every(p=>Math.hypot(p[0]-x,p[1]-z)>r+p[2]);
    const add=(m,x,z,yaw,size,r,brk)=>{const p={m,x,z,yaw,size,r,brk:!!brk,gone:false};c.props.push(p);if(r)c.solid.push(p);if(m==='lamp')c.lights.push([x+Math.sin(yaw)*.55*size,2,z+Math.cos(yaw)*.55*size,3.4,[1,.72,.3]]);if(m==='jack')c.lights.push([x,.6,z+.3,2.2,[1,.5,.12]]);if(m==='glowshroom')c.lights.push([x,.6,z,1.8,[.2,.9,.8]]);if(m==='cauldron')c.lights.push([x,1.3,z,2.8,[.45,1,.2]]);if(m==='hut'||m==='coop')c.lights.push([x,1.3,z+1.5,3,[1,.8,.35]]);return p};
    const home=Math.hypot(x0+8,z0+8)<15;
    // rinks: real ice with boards, two goals and painted lines
    const ci=Math.round((x0+8)/CELL),cj=Math.round((z0+8)/CELL),inside=(x,z)=>x>=x0&&x<x0+CH&&z>=z0&&z<z0+CH;
    for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const k=this.cell(i,j);if(!BIOMES[k.b].ice)continue;
      for(const s2 of [1,-1]){const gx=k.x+s2*11.5;if(inside(gx,k.z)){add('goal',gx,k.z,-s2*Math.PI/2,1.25,1);spots.push([gx,k.z,2])}
        if(inside(k.x+s2*4.6,k.z))c.marks.push([k.x+s2*4.6,k.z,.16,8.6,'#3d7ff0'])}
      if(inside(k.x,k.z)){c.marks.push([k.x,k.z,.16,8.6,'#f0503c']);c.marks.push([k.x,k.z,2.7,2.7,'#3d7ff0',1])}
      for(let q=0;q<36;q++){if([0,9,18,27].some(g=>Math.abs(((q-g+18)%36+36)%36-18)<=1.6))continue;const a=TAU*(q+.5)/36,ca=Math.cos(a),sa=Math.sin(a),rr=1/Math.pow(Math.pow(Math.abs(ca),3)+Math.pow(Math.abs(sa),3),1/3),bx=k.x+ca*rr*16.2,bz=k.z+sa*rr*10.6;
        if(!inside(bx,bz))continue;const a2=a+.02,r2=1/Math.pow(Math.pow(Math.abs(Math.cos(a2)),3)+Math.pow(Math.abs(Math.sin(a2)),3),1/3),tx=Math.cos(a2)*r2*16.2-ca*rr*16.2,tz=Math.sin(a2)*r2*10.6-sa*rr*10.6;add('boards',bx,bz,-Math.atan2(tz,tx),1.12,.55);spots.push([bx,bz,1.2])}}
    const B=BIOMES[mid.a.b];
    if(B.big&&!home&&rnd()<B.big[1]){const x=x0+4+rnd()*8,z=z0+4+rnd()*8;if(this.second(this.area(x,z),x,z)[0]<.4){add(B.big[0],x,z,(rnd()-.5)*.7,B.big[2],B.big[3]);spots.push([x,z,2.6])}}
    if(c.cx===0&&c.cz===-1){add('coop',5.5,-6.5,-.25,1.25,1.7);spots.push([5.5,-6.5,3])}
    for(let i=0,tot=B.props.reduce((a,p)=>a+p[1],0);i<Math.round(tot*1.35);i++){
      const x=x0+rnd()*CH,z=z0+rnd()*CH,ar=this.area(x,z),b=BIOMES[ar.a.b];let q=rnd()*b.props.reduce((a,p)=>a+p[1],0),p=b.props[0];for(const e of b.props){q-=e[1];if(q<=0){p=e;break}}
      const r=p[3]||.3;if(Math.hypot(x,z)<3.2||!free(x,z,r+.5))continue;const se=this.second(ar,x,z);
      if(b.ice&&this.rink(ar.a,x,z)<1.3)continue;if(se[0]>(b.rows?2:p[0]==='reeds'?.62:.4))continue;
      const flat=/fence|web|scarecrow|tomb|hay|lamp|cauldron/.test(p[0]);
      add(p[0],x,z,flat?(rnd()-.5)*.6:/jack|deadtree|snowman/.test(p[0])?(rnd()-.5)*.9:rnd()*TAU,p[2]*(.85+rnd()*.3),p[3]?p[3]*p[2]:0,p[4]);spots.push([x,z,r]);
    }
    if(B.water)for(let i=0;i<4;i++){const x=x0+rnd()*CH,z=z0+rnd()*CH;if(this.second(this.area(x,z),x,z)[0]>.8&&free(x,z,1)){add('lily',x,z,rnd()*TAU,1,0);spots.push([x,z,.8])}}
    for(let i=0;i<B.tn;i++){const x=x0+rnd()*CH,z=z0+rnd()*CH,ar=this.area(x,z),b=BIOMES[ar.a.b];if(!b.tuft||this.second(ar,x,z)[0]>.4||!free(x,z,.1))continue;add(b.tuft,x,z,rnd()*TAU,.85+rnd()*.7,0)}
  }
  // make sure the ground around the view exists; far squares are dropped
  around(x,z,hw,hu,hd,all){
    const out=[],a=Math.floor((x-hw)/CH),b=Math.floor((x+hw)/CH),c=Math.floor((z-hu)/CH),d=Math.floor((z+hd)/CH);
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)out.push(this.get(i,j));
    if(!all){let made=0;for(let j=c-1;j<=d+1&&!made;j++)for(let i=a-1;i<=b+1&&!made;i++)if(!this.chunks.has(i+','+j)){this.get(i,j);made=1}}
    if(this.chunks.size>90)for(const [k,q] of this.chunks)if(Math.abs(q.cx*CH-x)>CH*5||Math.abs(q.cz*CH-z)>CH*5){this.free(q);this.chunks.delete(k)}
    return out;
  }
  // push a round body out of trees, stones and walls
  block(o,r){const a=Math.floor((o.x-2)/CH),b=Math.floor((o.x+2)/CH),c=Math.floor((o.z-2)/CH),d=Math.floor((o.z+2)/CH);
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const q=this.chunks.get(i+','+j);if(!q)continue;for(const p of q.solid){if(p.gone)continue;const dx=o.x-p.x,dz=o.z-p.z,m=p.r*p.size*.9+r,d2=dx*dx+dz*dz;if(d2<m*m&&d2>1e-6){const l=Math.sqrt(d2);o.x=p.x+dx/l*m;o.z=p.z+dz/l*m}}}}
  near(x,z,r,fn){const a=Math.floor((x-r)/CH),b=Math.floor((x+r)/CH),c=Math.floor((z-r)/CH),d=Math.floor((z+r)/CH);for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){const q=this.chunks.get(i+','+j);if(q)for(const p of q.solid)if(p.brk&&!p.gone&&Math.hypot(p.x-x,p.z-z)<r+p.r)fn(p)}}
}
BT.World=World;BT.hash=hash;BT.noise=noise;

// ---------- light through the night: sunny farm, sunset, moonlight, sunrise ----------
const SKIES=[
 [0,  {sun:[-.52,.74,.42],sunCol:[1.22,1.06,.76],sky:[.46,.55,.74],gnd:[.30,.28,.18],fog:[.10,.30,.30],lamp:[.10,.08,.04]}],
 [150,{sun:[-.62,.62,.42],sunCol:[1.42,1.00,.56],sky:[.48,.46,.66],gnd:[.34,.22,.18],fog:[.30,.20,.24],lamp:[.18,.12,.06]}],
 [260,{sun:[-.72,.50,.40],sunCol:[1.45,.72,.42],sky:[.44,.34,.66],gnd:[.30,.16,.24],fog:[.26,.09,.26],lamp:[.45,.30,.14]}],
 [360,{sun:[-.35,.80,.45],sunCol:[.46,.60,1.10],sky:[.27,.30,.62],gnd:[.17,.13,.30],fog:[.035,.035,.14],lamp:[1.0,.72,.36]}],
 [620,{sun:[-.25,.84,.45],sunCol:[.50,.64,1.15],sky:[.28,.30,.64],gnd:[.17,.13,.30],fog:[.035,.03,.14],lamp:[1.0,.72,.36]}],
 [700,{sun:[.62,.58,.42],sunCol:[1.40,.86,.62],sky:[.46,.42,.70],gnd:[.30,.20,.24],fog:[.30,.16,.28],lamp:[.3,.2,.1]}],
 [780,{sun:[.52,.74,.42],sunCol:[1.22,1.06,.76],sky:[.46,.55,.74],gnd:[.30,.28,.18],fog:[.10,.30,.30],lamp:[.10,.08,.04]}],
 [900,{sun:[-.52,.74,.42],sunCol:[1.22,1.06,.76],sky:[.46,.55,.74],gnd:[.30,.28,.18],fog:[.10,.30,.30],lamp:[.10,.08,.04]}]
];
BT.lightAt=function(t){t=t%900;let i=0;while(i<SKIES.length-2&&SKIES[i+1][0]<=t)i++;const a=SKIES[i],b=SKIES[i+1],k=sm(clamp((t-a[0])/(b[0]-a[0]),0,1)),o={};for(const n in a[1])o[n]=a[1][n].map((v,j)=>mix(v,b[1][n][j],k));const l=Math.hypot(...o.sun);o.sun=o.sun.map(v=>v/l);o.lamp=[...o.lamp,.055];o.dark=clamp(o.lamp[0],0,1);return o};

// ---------- painted textures ----------
BT.detailTexture=function(){
  const S=512,mk=()=>{const c=document.createElement('canvas');c.width=c.height=S;return c},rn=(()=>{let i=0;return()=>hash(i++,7,99)})();
  const wrap=(g,x,y,r,f)=>{for(const a of [-S,0,S])for(const b of [-S,0,S])if(x+a>-r&&x+a<S+r&&y+b>-r&&y+b<S+r){g.save();g.translate(x+a,y+b);f(g);g.restore()}};
  const layer=(base,draw)=>{const c=mk(),g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,S,S);draw(g);return g.getImageData(0,0,S,S).data};
  const gray=(v,a)=>`rgba(${v},${v},${v},${a})`;
  // short painted grass strokes in tidy clumps
  const R=layer('#6e6e6e',g=>{for(let i=0;i<340;i++){const v=rn()<.5?70:150;wrap(g,rn()*S,rn()*S,70,q=>{q.fillStyle=gray(v,.16);q.beginPath();q.ellipse(0,0,22+rn()*36,14+rn()*22,rn()*3,0,TAU);q.fill()})}
    for(let i=0;i<1500;i++){const v=rn()<.45?40:215,x=rn()*S,y=rn()*S,n=2+Math.floor(rn()*3),h=7+rn()*8;wrap(g,x,y,20,q=>{q.strokeStyle=gray(v,.34);q.lineWidth=2.4;q.lineCap='round';for(let k=0;k<n;k++){q.beginPath();q.moveTo((k-1)*4,0);q.quadraticCurveTo((k-1)*5,-h*.6,(k-1)*7,-h);q.stroke()}})}});
  const G=layer('#808080',g=>{for(let i=0;i<260;i++)wrap(g,rn()*S,rn()*S,60,q=>{q.fillStyle=gray(rn()<.5?80:180,.16);q.beginPath();q.ellipse(0,0,14+rn()*34,8+rn()*18,rn()*3,0,TAU);q.fill()});
    for(let i=0;i<330;i++){const r=2.5+rn()*6;wrap(g,rn()*S,rn()*S,20,q=>{q.fillStyle=gray(40,.35);q.beginPath();q.ellipse(1,2.5,r,r*.75,0,0,TAU);q.fill();q.fillStyle=gray(200+rn()*50,.7);q.beginPath();q.ellipse(0,0,r,r*.75,0,0,TAU);q.fill()})}});
  const B=layer('#707070',g=>{for(let i=0;i<200;i++)wrap(g,rn()*S,rn()*S,100,q=>{const r=30+rn()*60,l=q.createRadialGradient(0,0,0,0,0,r),v=rn()<.5?40:150;l.addColorStop(0,gray(v,.3));l.addColorStop(1,gray(v,0));q.fillStyle=l;q.fillRect(-r,-r,2*r,2*r)});
    for(let i=0;i<46;i++)wrap(g,rn()*S,rn()*S,130,q=>{q.rotate(rn()*TAU);q.strokeStyle=gray(255,.9);q.lineWidth=1.3+rn();q.beginPath();q.moveTo(-60,0);q.quadraticCurveTo(0,(rn()-.5)*60,60,(rn()-.5)*20);q.stroke()})});
  const A=layer('#808080',g=>{for(let i=0;i<900;i++)wrap(g,rn()*S,rn()*S,60,q=>{const r=8+rn()*30,l=q.createRadialGradient(0,0,0,0,0,r),v=rn()<.5?0:255;l.addColorStop(0,gray(v,.34));l.addColorStop(1,gray(v,0));q.fillStyle=l;q.fillRect(-r,-r,2*r,2*r)})});
  const d=new Uint8Array(S*S*4);for(let i=0;i<S*S;i++){d[i*4]=R[i*4];d[i*4+1]=G[i*4];d[i*4+2]=B[i*4];d[i*4+3]=A[i*4]}
  return {w:S,h:S,data:d};
};
const CELLS={glow:0,puff:1,star:2,feather:3,ring:4,soft:5,blob:6,spark:7,d0:8,bang:18,heart:19,drop:20,arc:21,flake:22,splash:23,web:24,chunk:25,note:26,plus:27,puddle:28,crack:29,target:30,yolk:31,bonk:32,pow:33,splat:34,boom:35,leaf:36,zz:37,square:38,shell:39,poof:40,chomp:41,slap:42};
BT.CELLS=CELLS;
BT.atlas=function(){
  const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.lineJoin='round';g.lineCap='round';
  const at=(i,f)=>{g.save();g.beginPath();g.rect((i%8)*128,((i/8)|0)*128,128,128);g.clip();g.translate((i%8)*128+64,((i/8)|0)*128+64);f(g);g.restore()};
  const rad=(r,st)=>{const l=g.createRadialGradient(0,0,0,0,0,r);st.forEach(s=>l.addColorStop(s[0],s[1]));return l},C=CELLS;
  at(C.glow,g=>{g.fillStyle=rad(62,[[0,'rgba(255,255,255,1)'],[.25,'rgba(255,255,255,.62)'],[.6,'rgba(255,255,255,.16)'],[1,'rgba(255,255,255,0)']]);g.fillRect(-64,-64,128,128)});
  at(C.puff,g=>{const p=[[0,6,34],[-26,8,24],[26,10,23],[-12,-18,26],[16,-16,25],[0,28,20]];g.fillStyle='#6d5a86';p.forEach(q=>{g.beginPath();g.arc(q[0],q[1],q[2]+5,0,TAU);g.fill()});g.fillStyle='#d9d2ea';p.forEach(q=>{g.beginPath();g.arc(q[0],q[1],q[2],0,TAU);g.fill()});g.fillStyle='#ffffff';p.forEach(q=>{g.beginPath();g.arc(q[0]-4,q[1]-5,q[2]*.76,0,TAU);g.fill()})});
  const star=(r,q,n)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,k=i%2?r*q:r;g.lineTo(Math.cos(a)*k,Math.sin(a)*k)}g.closePath()};
  at(C.star,g=>{star(50,.5,5);g.lineWidth=12;g.strokeStyle='rgba(90,50,10,.9)';g.stroke();g.fillStyle='#fff';g.fill();star(26,.5,5);g.fillStyle='rgba(255,255,255,1)';g.fill()});
  at(C.feather,g=>{g.rotate(.5);g.beginPath();g.moveTo(0,54);g.bezierCurveTo(-30,26,-26,-30,0,-54);g.bezierCurveTo(26,-30,30,26,0,54);g.lineWidth=7;g.strokeStyle='rgba(70,45,40,.7)';g.stroke();g.fillStyle='#fff';g.fill();g.lineWidth=3;g.strokeStyle='rgba(150,120,110,.8)';g.beginPath();g.moveTo(0,58);g.lineTo(0,-36);g.stroke()});
  at(C.ring,g=>{g.lineWidth=7;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,56,0,TAU);g.stroke()});
  at(C.soft,g=>{g.fillStyle=rad(63,[[0,'rgba(255,255,255,0)'],[.55,'rgba(255,255,255,.05)'],[.86,'rgba(255,255,255,.85)'],[.93,'rgba(255,255,255,1)'],[1,'rgba(255,255,255,0)']]);g.fillRect(-64,-64,128,128)});
  at(C.blob,g=>{g.fillStyle=rad(62,[[0,'rgba(255,255,255,1)'],[.55,'rgba(255,255,255,.75)'],[1,'rgba(255,255,255,0)']]);g.fillRect(-64,-64,128,128)});
  at(C.spark,g=>{g.scale(1,.16);g.fillStyle=rad(62,[[0,'rgba(255,255,255,1)'],[.4,'rgba(255,255,255,.9)'],[1,'rgba(255,255,255,0)']]);g.beginPath();g.arc(0,0,62,0,TAU);g.fill()});
  const F='800 104px "Baloo 2","Arial Rounded MT Bold",system-ui,sans-serif',txt=(t,f,y,lw)=>{g.font=f;g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=lw||18;g.strokeStyle='#2a1838';g.strokeText(t,0,y);g.fillStyle='#fff';g.fillText(t,0,y)};
  for(let i=0;i<10;i++)at(C.d0+i,()=>txt(String(i),F,36));
  at(C.bang,()=>txt('!',F,36));at(C.plus,()=>txt('+',F,36));at(C.zz,()=>txt('Z',F,36));
  at(C.heart,g=>{g.beginPath();g.moveTo(0,44);g.bezierCurveTo(-70,-4,-40,-56,0,-20);g.bezierCurveTo(40,-56,70,-4,0,44);g.lineWidth=10;g.strokeStyle='#5a1230';g.stroke();g.fillStyle='#fff';g.fill()});
  at(C.drop,g=>{g.beginPath();g.moveTo(0,-50);g.bezierCurveTo(14,-20,36,0,36,18);g.arc(0,18,36,0,Math.PI);g.bezierCurveTo(-36,0,-14,-20,0,-50);g.fillStyle='#fff';g.fill();g.fillStyle='rgba(120,190,255,.55)';g.beginPath();g.ellipse(12,24,12,16,.4,0,TAU);g.fill()});
  at(C.arc,g=>{const l=g.createLinearGradient(-60,0,60,0);l.addColorStop(0,'rgba(255,255,255,0)');l.addColorStop(.6,'rgba(255,255,255,.7)');l.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=l;g.beginPath();g.arc(0,0,60,-1.35,1.35);g.quadraticCurveTo(46,0,13,-58);g.fill()});
  at(C.flake,g=>{g.strokeStyle='#fff';g.lineWidth=8;for(let i=0;i<6;i++){g.rotate(TAU/6);g.beginPath();g.moveTo(0,0);g.lineTo(0,-52);g.moveTo(-15,-42);g.lineTo(0,-28);g.lineTo(15,-42);g.stroke()}});
  at(C.splash,g=>{g.fillStyle='#fff';for(let i=0;i<11;i++){const a=TAU*i/11,r=34+((i*7)%5)*5;g.save();g.rotate(a);g.beginPath();g.ellipse(0,-r*.72,8,r*.42,0,0,TAU);g.fill();g.beginPath();g.arc(0,-r-8,6,0,TAU);g.fill();g.restore()}g.beginPath();g.arc(0,0,26,0,TAU);g.fill()});
  at(C.web,g=>{g.strokeStyle='#fff';g.lineWidth=4;for(let i=0;i<8;i++){g.rotate(TAU/8);g.beginPath();g.moveTo(0,0);g.lineTo(0,-60);g.stroke()}for(const r of [18,34,50]){g.beginPath();for(let i=0;i<=8;i++){const a=TAU*i/8-Math.PI/2,b=a-TAU/16;if(i)g.quadraticCurveTo(Math.cos(b)*r*.78,Math.sin(b)*r*.78,Math.cos(a)*r,Math.sin(a)*r);else g.moveTo(Math.cos(a)*r,Math.sin(a)*r)}g.stroke()}});
  at(C.chunk,g=>{g.beginPath();g.moveTo(-34,-10);g.lineTo(-8,-38);g.lineTo(30,-22);g.lineTo(36,14);g.lineTo(4,36);g.lineTo(-30,22);g.closePath();g.lineWidth=9;g.strokeStyle='rgba(60,30,16,.9)';g.stroke();g.fillStyle='#fff';g.fill()});
  at(C.note,g=>{g.fillStyle='#fff';g.strokeStyle='#2a1838';g.lineWidth=9;const p=()=>{g.beginPath();g.ellipse(-14,30,20,15,-.3,0,TAU);g.moveTo(4,30);g.lineTo(4,-44);g.lineTo(34,-26);g.lineTo(34,-6);g.lineTo(12,-20);g.lineTo(12,30);g.closePath()};p();g.stroke();p();g.fill()});
  at(C.puddle,g=>{const p=k=>{g.beginPath();for(let i=0;i<=40;i++){const a=TAU*i/40,r=(50+5*Math.sin(a*5+1)+4*Math.sin(a*3))*k;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath()};p(1);g.fillStyle='rgba(255,255,255,.95)';g.fill();p(.9);g.globalCompositeOperation='destination-out';g.fill();g.globalCompositeOperation='source-over';g.fillStyle='rgba(255,255,255,.74)';g.fill();g.strokeStyle='rgba(255,255,255,1)';g.lineWidth=5;g.beginPath();g.arc(-6,-6,26,3.4,5);g.stroke();g.beginPath();g.arc(10,8,20,.3,1.5);g.stroke()});
  at(C.crack,g=>{g.strokeStyle='#fff';for(let i=0;i<9;i++){g.save();g.rotate(TAU*i/9+(i%3)*.12);g.lineWidth=7;g.beginPath();g.moveTo(0,-8);g.lineTo(5,-26);g.lineTo(-4,-40);g.stroke();g.lineWidth=3.5;g.beginPath();g.moveTo(-4,-40);g.lineTo(3,-58);g.moveTo(5,-26);g.lineTo(16,-40);g.stroke();g.restore()}});
  at(C.target,g=>{g.strokeStyle='#fff';g.lineWidth=7;g.setLineDash([22,14]);g.beginPath();g.arc(0,0,55,0,TAU);g.stroke();g.setLineDash([]);g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(0,0,50,0,TAU);g.fill()});
  at(C.yolk,g=>{g.fillStyle='#fff';g.beginPath();for(let i=0;i<=40;i++){const a=TAU*i/40,r=44+9*Math.sin(a*4+.6)+5*Math.sin(a*7);g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.fillStyle='#ffc02e';g.beginPath();g.arc(2,2,20,0,TAU);g.fill();g.fillStyle='#ffe28a';g.beginPath();g.arc(-4,-5,7,0,TAU);g.fill()});
  const word=(i,t,c1,c2)=>at(i,g=>{star(63,.74,11);g.fillStyle='#2a1838';g.fill();star(57,.74,11);g.fillStyle=c1;g.fill();g.rotate(-.12);g.font='800 '+(t.length>4?33:40)+'px "Baloo 2","Arial Rounded MT Bold",system-ui,sans-serif';g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=9;g.strokeStyle='#2a1838';g.strokeText(t,0,13);g.fillStyle=c2;g.fillText(t,0,13)});
  word(C.bonk,'BONK','#ffcf33','#ffffff');word(C.pow,'POW!','#ff5a6a','#fff3a0');word(C.splat,'SPLAT','#7fdc4a','#ffffff');word(C.boom,'BOOM','#ff9a2e','#ffffff');word(C.poof,'POOF','#b58cff','#ffffff');word(C.chomp,'CHOMP','#58c94a','#ffffff');word(C.slap,'SLAP!','#4fa8ff','#ffffff');
  at(C.leaf,g=>{g.beginPath();g.moveTo(-46,10);g.quadraticCurveTo(-10,-48,48,-14);g.quadraticCurveTo(16,44,-46,10);g.fillStyle='#fff';g.fill()});
  at(C.square,g=>{g.fillStyle='#fff';g.fillRect(-64,-64,128,128)});
  at(C.shell,g=>{g.beginPath();g.moveTo(-36,8);g.quadraticCurveTo(-34,-36,0,-38);g.quadraticCurveTo(34,-34,36,8);g.lineTo(22,-4);g.lineTo(10,12);g.lineTo(-4,-2);g.lineTo(-18,14);g.closePath();g.lineWidth=8;g.strokeStyle='rgba(110,80,60,.8)';g.stroke();g.fillStyle='#fff';g.fill()});
  return c;
};
})();
