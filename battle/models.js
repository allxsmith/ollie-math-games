/* Battle mode, part 2: every creature, weapon and prop, sculpted in code.
   Characters follow the Chickens vs Witches game: same flock, same witch gang, same colours.
   Models face +z (towards the camera), feet at y = 0. */
(function(){
'use strict';
const BT=window.BT;
const PI=Math.PI,TAU=PI*2;
const rgb=h=>h.length<5?[1,2,3].map(i=>parseInt(h[i]+h[i],16)):[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mixc=(a,b,t)=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t);

// ---------- the sculpting kit ----------
class Kit{
  constructor(q){this.d=Kit.detail;this.q=(q||1)*Math.sqrt(this.d);this.pos=[];this.nor=[];this.col=[];this.mat=[];this.idx=[];this.limbs=[];this.occ=[];this.m=[[1,0,0,0,0,1,0,0,0,0,1,0]];this.lim=0;this.em=0;this.gl=.25;this.noAO=0}
  // transform stack: translate, rotate (x, then y, then z), scale
  push(t,r,s){const [rx,ry,rz]=r||[0,0,0],k=s==null?[1,1,1]:Array.isArray(s)?s:[s,s,s],cx=Math.cos(rx),sx=Math.sin(rx),cy=Math.cos(ry),sy=Math.sin(ry),cz=Math.cos(rz),sz=Math.sin(rz);
    const R=[cz*cy,cz*sy*sx-sz*cx,cz*sy*cx+sz*sx,sz*cy,sz*sy*sx+cz*cx,sz*sy*cx-cz*sx,-sy,cy*sx,cy*cx],a=this.m[this.m.length-1],o=[];
    const b=[R[0]*k[0],R[1]*k[1],R[2]*k[2],t[0],R[3]*k[0],R[4]*k[1],R[5]*k[2],t[1],R[6]*k[0],R[7]*k[1],R[8]*k[2],t[2]];
    for(let r=0;r<3;r++)for(let c=0;c<4;c++)o[r*4+c]=a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+(c==3?a[r*4+3]:0);this.m.push(o);return this}
  seg(s){return this.d>=1?s:Math.max(s<5?3:4,Math.round(s*this.d))}
  pop(){this.m.pop();return this}
  tp(p){const a=this.m[this.m.length-1];return [a[0]*p[0]+a[1]*p[1]+a[2]*p[2]+a[3],a[4]*p[0]+a[5]*p[1]+a[6]*p[2]+a[7],a[8]*p[0]+a[9]*p[1]+a[10]*p[2]+a[11]]}
  // a moving part: everything added inside fn turns around pivot in the given way (see gl.js pose())
  limb(type,pivot,fn){this.limbs.push([...this.tp(pivot),type]);const o=this.lim;this.lim=this.limbs.length;fn();this.lim=o;return this}
  glow(e,fn){const o=this.em;this.em=e;fn();this.em=o;return this}
  gloss(g,fn){const o=this.gl;this.gl=g;fn();this.gl=o;return this}
  // grid of points -> smooth surface. rows[r][s] = local point, c(r,s) = colour
  grid(rows,c,wrap,occ){
    const base=this.pos.length/3,R=rows.length,S=rows[0].length,W=rows.map(r=>r.map(p=>this.tp(p))),nn=[];
    for(let i=0;i<R*S;i++)nn.push([0,0,0]);
    const quad=[];for(let r=0;r<R-1;r++)for(let s=0;s<(wrap?S:S-1);s++){const s2=(s+1)%S;quad.push([r*S+s,r*S+s2,(r+1)*S+s2,(r+1)*S+s])}
    const P=[].concat(...W);const tri=(a,b,d)=>{const A=P[a],B=P[b],D=P[d],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[D[0]-A[0],D[1]-A[1],D[2]-A[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<1e-9)return;this.idx.push(base+a,base+b,base+d);for(const i of [a,b,d])for(let k=0;k<3;k++)nn[i][k]+=n[k]};
    for(const [a,b,d,e] of quad){tri(a,b,d);tri(a,d,e)}
    // a row that shrinks to a point shares one normal
    for(const r of [0,R-1]){const a=W[r][0],b=W[r][S>>1];if(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-5){const t=[0,0,0];for(let s=0;s<S;s++)for(let k=0;k<3;k++)t[k]+=nn[r*S+s][k];for(let s=0;s<S;s++)nn[r*S+s]=t}}
    for(let i=0;i<P.length;i++){const n=nn[i],l=Math.hypot(...n)||1,q=c((i/S)|0,i%S);this.pos.push(...P[i]);this.nor.push(n[0]/l,n[1]/l,n[2]/l);this.col.push(q[0],q[1],q[2],255);this.mat.push(this.em*255,this.gl*255,this.lim,this.noAO?1:0)}
    if(occ)for(const o of occ){const p=this.tp(o),a=this.m[this.m.length-1],k=Math.cbrt(Math.abs(a[0]*(a[5]*a[10]-a[6]*a[9])-a[1]*(a[4]*a[10]-a[6]*a[8])+a[2]*(a[4]*a[9]-a[5]*a[8])));this.occ.push([p[0],p[1],p[2],o[3]*k])}
  }
  ball(p,r,col,o){
    o=o||{};if(!Array.isArray(r))r=[r,r,r];const c=rgb(col),c2=o.to?rgb(o.to):c,big=Math.max(r[0],r[1],r[2]);
    const S=o.s?this.seg(o.s):Math.max(6,Math.min(18,Math.round((6+big*16)*this.q))),R=Math.max(this.d<1?3:4,Math.round(S*(this.d<1?.52:.6)));
    this.push(p,o.r);const rows=[];for(let i=0;i<=R;i++){const a=PI*i/R,y=Math.cos(a),q=Math.sin(a),row=[];for(let s=0;s<S;s++){const b=TAU*s/S;row.push([Math.cos(b)*q*r[0],y*r[1],Math.sin(b)*q*r[2]])}rows.push(row)}
    this.grid(rows,(i)=>mixc(c,c2,Math.pow(i/R,o.pow||1)),true,o.no?null:[[0,0,0,(r[0]+r[1]+r[2])/3]]);this.pop();return this}
  // tube through rings [x,y,z,rx,ry,(colour)]; ends in a point when the radius is ~0
  loft(rings,col,o){
    o=o||{};const pts=[],sub=Math.max(1,Math.round((o.sub==null?3:o.sub)*(this.d<1?.67:1))),C=rings.map(r=>rgb(r[5]||col));
    const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
    for(let i=0;i<rings.length-1;i++){const a=rings[Math.max(0,i-1)],b=rings[i],c=rings[i+1],d=rings[Math.min(rings.length-1,i+2)];for(let k=0;k<sub;k++){const t=k/sub;pts.push([0,1,2,3,4].map(j=>j>2?Math.max(0,cr(a[j],b[j],c[j],d[j],t)):cr(a[j],b[j],c[j],d[j],t)).concat([mixc(C[i],C[i+1],t)]))}}
    const L=rings[rings.length-1];pts.push([L[0],L[1],L[2],L[3],L[4],C[C.length-1]]);
    const S=o.s?this.seg(o.s):Math.max(6,Math.round(12*this.q)),rows=[],cols=[];let side=o.side||[1,0,0];
    const cap=(p)=>{rows.push(Array.from({length:S},()=>[p[0],p[1],p[2]]));cols.push(p[5])};
    if(pts[0][3]>.004)cap(pts[0]);
    pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let t=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...t)||1;t=t.map(v=>v/l);
      let d=side[0]*t[0]+side[1]*t[1]+side[2]*t[2],x=[side[0]-t[0]*d,side[1]-t[1]*d,side[2]-t[2]*d];l=Math.hypot(...x)||1;x=x.map(v=>v/l);side=x;
      const y=[t[1]*x[2]-t[2]*x[1],t[2]*x[0]-t[0]*x[2],t[0]*x[1]-t[1]*x[0]],row=[];
      for(let s=0;s<S;s++){const an=TAU*s/S,q=Math.cos(an)*p[3],w=Math.sin(an)*p[4];row.push([p[0]+x[0]*q+y[0]*w,p[1]+x[1]*q+y[1]*w,p[2]+x[2]*q+y[2]*w])}rows.push(row);cols.push(p[5])});
    if(pts[pts.length-1][3]>.004)cap(pts[pts.length-1]);
    this.grid(rows,r=>cols[r],true,o.no?null:rings.filter(r=>r[3]>.03).map(r=>[r[0],r[1],r[2],(r[3]+r[4])/2]));return this}
  tube(a,b,r0,r1,col,o){const c=r1==null?r0:r1;return this.loft([[...a,r0,r0],[...b,c,c]],col,Object.assign({sub:1,side:Math.abs(b[0]-a[0])>Math.abs(b[2]-a[2])*2+Math.abs(b[1]-a[1])?[0,0,1]:[1,0,0]},o))}
  // soft box
  box(p,h,col,o){o=o||{};const e=o.e||.22,c=rgb(col),c2=o.to?rgb(o.to):c,S=o.s||12,R=6,rows=[],pw=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v),k);this.push(p,o.r);
    for(let i=0;i<=R;i++){const a=PI*i/R,y=pw(Math.cos(a),e),q=pw(Math.sin(a),e),row=[];for(let s=0;s<S;s++){const b=TAU*(s+.5)/S;row.push([pw(Math.cos(b),e)*q*h[0],y*h[1],pw(Math.sin(b),e)*q*h[2]])}rows.push(row)}
    this.grid(rows,i=>mixc(c,c2,i/R),true,o.no?null:[[0,0,0,(h[0]+h[1]+h[2])/3]]);this.pop();return this}
  disc(p,r,h,col,o){o=o||{};this.push(p,o.r);const c=o.b==null?.04:o.b;this.loft([[0,-h,0,r-c,(o.rz||r)-c],[0,-h+c,0,r,o.rz||r],[0,h-c,0,r,o.rz||r],[0,h,0,r-c,(o.rz||r)-c]],col,{sub:1,s:o.s||Math.max(8,Math.round(18*this.q)),side:[1,0,0],no:o.no});this.pop();return this}
  star(p,r,col,o){o=o||{};this.push(p,o.r);const n=o.n||5,c=rgb(col),rows=[],S=n*2;for(const [z,k] of [[-.25,0],[-.25,.55],[0,1],[.25,.55],[.25,0]]){const row=[];for(let s=0;s<S;s++){const a=PI/2+TAU*s/S,q=(s%2?r*.5:r)*k;row.push([Math.cos(a)*q,Math.sin(a)*q,z*r*(k?1:1.35)])}rows.push(row)}this.grid(rows,()=>c,true);this.pop();return this}
  eye(p,r,o){o=o||{};const d=o.dir||[0,.12,1],l=Math.hypot(...d),n=d.map(v=>v/l);
    this.gloss(.95,()=>{this.ball(p,[r,r*1.12,r*.62],o.white||'#ffffff',{no:1,s:o.s||10});const at=(k,x,y)=>[p[0]+n[0]*r*k+(x||0)*r,p[1]+n[1]*r*k+(y||0)*r,p[2]+n[2]*r*.62*k];
      if(o.iris)this.ball(at(.38),[r*.72,r*.78,r*.42],o.iris,{no:1,s:8});
      this.ball(at(o.iris?.66:.5,o.lx||0,o.ly||0),[r*.56,r*.68,r*.34],o.pupil||'#1b1208',{no:1,s:8});
      this.glow(.8,()=>this.ball(at(.8,(o.lx||0)-.16,(o.ly||0)+.34),r*.17,'#ffffff',{no:1,s:5}))});
    if(o.brow!=null){const b=o.brow,sx=Math.sign(p[0])||1,y=p[1]+r*1.3,z=p[2]+r*.3;this.gloss(.1,()=>this.loft([[p[0]-sx*r*.85,y-b*r*.34,z+.01,r*.16,r*.16],[p[0],y,z+.02,r*.27,r*.27],[p[0]+sx*r*.95,y+b*r*.34,z-.03,r*.13,r*.13]],o.bcol||'#3a2114',{sub:1,s:6,no:1}))}return this}
  // soft contact shading: each part darkens its neighbours a little
  done(o){
    o=o||{};const n=this.pos.length/3,P=this.pos,N=this.nor;
    for(let i=0;i<n;i++){let a=1;const x=P[i*3],y=P[i*3+1],z=P[i*3+2],nx=N[i*3],ny=N[i*3+1],nz=N[i*3+2];
      if(!this.mat[i*4+3])for(const c of this.occ){const dx=c[0]-x,dy=c[1]-y,dz=c[2]-z,d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2)||1e-4,co=(nx*dx+ny*dy+nz*dz)/d;if(co>0&&d>c[3]*.55)a*=1-Math.min(.72,co*Math.min(1,c[3]*c[3]/d2)*.8)}
      if(!o.air)a*=.62+.38*Math.min(1,Math.max(0,(y+.05)/.55+Math.max(0,ny)*.8));
      this.col[i*4+3]=Math.round(255*Math.max(.22,a));this.mat[i*4+3]=0}
    return {pos:this.pos,nor:this.nor,col:this.col,mat:this.mat,idx:this.idx,limbs:this.limbs}}
}
Kit.detail=1;BT.Kit=Kit;

// ---------- shared bits ----------
const LEG_A=1,LEG_B=2,ARM_A=3,ARM_B=4,WING_L=5,WING_R=6,HEAD=7,TAIL=8,REACH=9,SPID=10,SPIN=11,FLAP_L=12,FLAP_R=13,SPID2=14;
function birdLegs(k,y,x,col,o){o=o||{};for(const s of [1,-1])k.limb(s>0?LEG_A:LEG_B,[s*x,y,0],()=>{k.tube([s*x,y,0],[s*x*1.05,.07,.02],o.r||.05,o.r||.045,col,{s:6});
  for(const a of [-.55,0,.55])k.loft([[s*x*1.05,.06,-.02,.04,.04],[s*x*1.05+Math.sin(a)*.13,.045,.02+Math.cos(a)*.13,.045,.035],[s*x*1.05+Math.sin(a)*.21,.035,.02+Math.cos(a)*.22,.02,.02]],col,{sub:1,s:5,no:1})})}
function wing(k,s,p,len,cols,o){o=o||{};k.limb(s>0?WING_L:WING_R,[p[0],p[1]+.1,p[2]],()=>{const w=o.w||.2;
  k.loft([[p[0],p[1]+.12,p[2]+.10,.04,.05],[p[0]+s*.07,p[1]+.04,p[2]+.02,.075,w],[p[0]+s*.11,p[1]-len*.38,p[2]-.10,.07,w*.92],[p[0]+s*.10,p[1]-len*.7,p[2]-.24,.03,w*.4]],cols[0],{side:[1,0,0],s:9});
  for(let i=0;i<3;i++)k.loft([[p[0]+s*.12,p[1]-len*(.12+i*.1),p[2]+.05-i*.08,.03,.05],[p[0]+s*.155,p[1]-len*(.38+i*.12),p[2]-.06-i*.09,.035,.075],[p[0]+s*.13,p[1]-len*(.62+i*.13),p[2]-.18-i*.09,.012,.02]],cols[1]||cols[0],{sub:2,s:6,no:1})})}
function beak(k,p,col,o){o=o||{};const l=o.l||.24,w=o.w||.1;k.gloss(.6,()=>{k.loft([[p[0],p[1]+.02,p[2]-.04,w,w*.8],[p[0],p[1]+.01,p[2]+l*.5,w*.72,w*.55],[p[0],p[1]-.05,p[2]+l,.012,.012]],col,{s:8,sub:2});k.loft([[p[0],p[1]-.075,p[2]-.03,w*.72,w*.4],[p[0],p[1]-.09,p[2]+l*.62,.02,.02]],o.lo||col,{s:7,sub:1})})}
function comb(k,p,s,col){k.gloss(.5,()=>[[0,.02,.10,.085],[0,.09,.0,.105],[0,.055,-.115,.09]].forEach(c=>k.ball([p[0],p[1]+c[1]*s,p[2]+c[2]*s],[.045*s,c[3]*s*1.25,c[3]*s*.8],col,{s:8})))}
function cheeks(k,x,y,z){k.gloss(.1,()=>{for(const s of [1,-1])k.ball([s*x,y,z],[.055,.038,.03],'#ff8f8f',{no:1,s:7})})}
const feather=(k,a,b,w,col,tip,o)=>{const m=[0,1,2].map(i=>(a[i]+b[i])/2+((o&&o.bend)?o.bend[i]:0));k.loft([[...a,.03,.03],[...m,w,.045,col],[...b,(o&&o.end)||w*.5,.03,tip||col]],col,{sub:3,s:7,side:(o&&o.side)||[1,0,0],no:1})};

const M={};
// ================= THE FLOCK =================
function chicken(k,c,o){
  o=o||{};birdLegs(k,.36,.17,c.leg||'#f5a11e');
  // one smooth body: tail, back, chest, neck
  k.loft([[0,.86,-.62,.0,.0],[0,.78,-.5,.17,.16],[0,.62,-.22,.36,.33],[0,.58,.06,.43,.37],[0,.68,.27,.36,.35],[0,.9,.32,.25,.27,c.neck||c.body],[0,1.08,.32,.2,.2,c.neck||c.body]],c.body,{s:16});
  k.gloss(.15,()=>k.ball([0,.56,.27],[.28,.27,.26],c.belly||c.body,{no:1,to:c.body,s:14}));
  k.limb(HEAD,[0,1.02,.3],()=>{
    k.ball([0,1.2,.36],[.285,.28,.275],c.head||c.body,{s:18});comb(k,[0,1.5,.34],1.05,c.comb||'#ec3b30');
    beak(k,[0,1.16,.6],'#ffb21e',{l:.2});
    k.gloss(.5,()=>{for(const s of [1,-1])k.ball([s*.045,1.0,.6],[.05,.085,.045],c.comb||'#ec3b30',{s:7,no:1})});
    for(const s of [1,-1])k.eye([s*.135,1.27,.565],.098,{dir:[s*.12,.2,1],brow:o.brow,lx:-s*.12});
    cheeks(k,.2,1.12,.55);if(o.head)o.head(k)});
  for(const s of [1,-1])wing(k,s,[s*.36,.72,.04],.5,[c.wing||c.body,c.wing2||c.wing||c.body]);
}
M.rooster=q=>{const k=new Kit(q);
  chicken(k,{body:'#d0682c',belly:'#f6ab48',neck:'#eb9138',head:'#e88434',wing:'#b9501f',wing2:'#8f3a18'},{brow:.55});
  k.limb(TAIL,[0,.8,-.45],()=>{[['#1f8a62',-.16,1.42,-.92],['#1f8a62',.16,1.42,-.92],['#2f49a8',0,1.58,-.86],['#2f49a8',-.27,1.12,-1.02],['#2f49a8',.27,1.12,-1.02],['#f07a2c',-.14,.98,-1.06],['#f07a2c',.14,.98,-1.06]].forEach(f=>k.gloss(.7,()=>feather(k,[f[1]*.3,.78,-.44],[f[1]*1.5,f[2]-.2,f[3]],.1,f[0],f[0],{bend:[f[1]*.1,.22,-.1],end:.06}))) });
  // the egg cannon, on his right side
  k.push([-.5,.74,.1],[-.1,0,0]);k.gloss(.85,()=>{k.loft([[0,0,-.42,.1,.1],[0,0,-.34,.165,.165],[0,0,.1,.15,.15],[0,0,.46,.135,.135]],'#8d9cb2',{sub:1,s:12});k.disc([0,0,.5],.185,.05,'#56627a',{r:[PI/2,0,0]});k.disc([0,0,-.12],.175,.035,'#56627a',{r:[PI/2,0,0]});k.disc([0,0,.18],.165,.03,'#ffcf33',{r:[PI/2,0,0]})});k.gloss(0,()=>k.disc([0,0,.545],.12,.012,'#17110f',{r:[PI/2,0,0],no:1}));k.disc([-.14,-.12,.02],.2,.045,'#a8703a',{r:[0,0,PI/2]});k.ball([-.2,-.12,.02],.06,'#ffcf33',{s:6});k.pop();
  k.loft([[-.34,.98,.2,.03,.05],[0,.8,.44,.03,.055],[.3,.55,.36,.03,.05]],'#6b3f1e',{s:6,no:1});
  return k.done()};
M.hen=q=>{const k=new Kit(q);
  chicken(k,{body:'#fffaf0',belly:'#ffffff',wing:'#f2e4c9',wing2:'#e3cfa8'},{brow:.1});
  k.limb(TAIL,[0,.78,-.45],()=>[-.18,0,.18].forEach(x=>feather(k,[x*.4,.76,-.45],[x*1.6,1.14,-.78],.12,'#fffaf0','#efe0c2',{bend:[0,.06,-.06],end:.07})));
  // gardener's straw hat and a potato friend riding along
  k.limb(HEAD,[0,1.02,.3],()=>{k.push([0,1.42,.3],[-.12,0,.08]);k.disc([0,0,0],.4,.035,'#f0c860',{s:16});k.ball([0,.06,0],[.23,.17,.23],'#f6d47a');k.disc([0,.05,0],.235,.035,'#e8483c',{s:14,no:1});k.pop()});
  k.push([0,1.0,-.28],[0,0,.1]);potato(k,.62);k.pop();
  return k.done()};
function potato(k,s,face){k.push([0,0,0],[0,0,0],s);k.loft([[-.34,.0,0,0,0],[-.27,.02,0,.17,.18],[0,.03,.0,.24,.25],[.24,-.02,0,.18,.19],[.33,-.03,0,0,0]],'#d49a58',{side:[0,0,1],s:12});for(const d of [[-.17,.13,.15],[.16,.1,.14],[.02,-.13,.2]])k.ball(d,[.035,.025,.03],'#9a6532',{no:1,s:5});
  for(const x of [-.07,.08])k.gloss(.9,()=>k.ball([x,.05,.235],[.035,.05,.02],'#2a1a10',{no:1,s:6}));k.loft([[-.06,-.05,.235,.008,.008],[.005,-.085,.245,.014,.014],[.07,-.05,.235,.008,.008]],'#2a1a10',{s:5,no:1});k.pop()}
M.duck=q=>{const k=new Kit(q);birdLegs(k,.3,.17,'#ff9a2a');
  k.loft([[0,.86,-.78,.0,.0],[0,.74,-.62,.13,.08,'#3a3a44'],[0,.58,-.36,.34,.27,'#e9e4da'],[0,.52,.0,.44,.35],[0,.56,.26,.37,.33],[0,.8,.34,.2,.21,'#ffffff'],[0,.96,.34,.17,.17,'#ffffff']],'#f4f0e8',{s:16});
  k.gloss(.15,()=>k.ball([0,.55,.33],[.28,.25,.2],'#b9794a',{no:1,to:'#f4f0e8',s:12}));
  k.limb(TAIL,[0,.8,-.6],()=>k.gloss(.6,()=>k.loft([[0,.8,-.66,.05,.04],[0,1.0,-.74,.045,.04],[0,1.03,-.6,.03,.03],[0,.94,-.57,0,0]],'#2a2a34',{s:7})));
  k.limb(HEAD,[0,.95,.32],()=>{k.gloss(.9,()=>k.ball([0,1.17,.38],[.275,.285,.28],'#1f9d55',{s:18,to:'#147a48'}));k.gloss(.7,()=>k.disc([0,.93,.34],.195,.035,'#ffffff',{no:1}));
    k.gloss(.6,()=>{k.loft([[0,1.12,.56,.1,.07],[0,1.09,.76,.13,.045],[0,1.08,.92,.125,.03],[0,1.075,.97,.04,.012]],'#ffb21e',{s:9});k.loft([[0,1.04,.56,.08,.04],[0,1.02,.82,.095,.025],[0,1.02,.88,.03,.01]],'#f08c14',{s:8,no:1})});
    for(const s of [1,-1])k.eye([s*.135,1.26,.585],.1,{dir:[s*.12,.2,1],brow:.25,lx:-s*.1,bcol:'#0d3a22'})});
  for(const s of [1,-1]){wing(k,s,[s*.38,.68,.0],.44,['#a4aebb','#7d8898'],{w:.21});k.gloss(.8,()=>k.ball([s*.52,.5,-.14],[.03,.05,.12],'#3c6fe1',{no:1,s:7}))}
  // swim goggles pushed up on his head
  k.limb(HEAD,[0,.95,.32],()=>{k.gloss(1,()=>{for(const s of [1,-1])k.ball([s*.105,1.44,.46],[.09,.075,.06],'#7fe0ff',{r:[-.7,0,0],s:9,no:1})});k.push([0,1.40,.37],[-.45,0,0]);k.disc([0,0,0],.245,.022,'#ff5a4a',{no:1,s:16});k.pop()});
  return k.done()};
M.flamingo=q=>{const k=new Kit(q);birdLegs(k,.78,.13,'#ff6fa9',{r:.04});
  k.loft([[0,1.1,-.62,0,0],[0,1.02,-.46,.14,.1,'#ff4f9a'],[0,.95,-.14,.31,.24],[0,.95,.14,.27,.23],[0,1.1,.33,.13,.14],[0,1.36,.36,.085,.09],[0,1.58,.22,.08,.08],[0,1.8,.24,.09,.09],[0,1.92,.32,.1,.1]],'#ff8fc2',{s:13});
  k.limb(HEAD,[0,1.8,.24],()=>{k.ball([0,1.96,.36],[.2,.19,.21],'#ff8fc2',{s:15});k.gloss(.7,()=>k.loft([[0,1.94,.52,.085,.08,'#fff3e4'],[0,1.92,.68,.08,.07,'#fff3e4'],[0,1.82,.79,.05,.05,'#2a2228'],[0,1.72,.8,.0,.0,'#2a2228']],'#fff3e4',{s:9}));for(const s of [1,-1])k.eye([s*.1,2.03,.5],.075,{dir:[s*.15,.2,1],brow:.4,lx:-s*.1,bcol:'#a3205a'});feather(k,[0,2.1,.3],[0,2.26,.12],.05,'#ff4f9a')});
  for(const s of [1,-1])wing(k,s,[s*.27,1.06,.0],.42,['#ff6cae','#f0468f'],{w:.19});
  k.limb(TAIL,[0,1.05,-.5],()=>[-.12,.12].forEach(x=>feather(k,[x*.4,1.02,-.5],[x*1.6,1.22,-.78],.09,'#ff4f9a')));
  k.gloss(.4,()=>k.disc([0,1.78,.235],.115,.05,'#4fc3f7',{no:1,r:[.1,0,0]}));
  return k.done()};
M.parrot=q=>{const k=new Kit(q);birdLegs(k,.32,.15,'#9b98a6');
  k.loft([[0,.5,-.42,.12,.1],[0,.56,-.18,.3,.28],[0,.68,.06,.36,.33],[0,.92,.16,.29,.28],[0,1.1,.2,.24,.24]],'#ef3b33',{s:15});k.gloss(.15,()=>k.ball([0,.66,.2],[.24,.27,.2],'#ff7a4a',{no:1,to:'#ef3b33'}));
  k.limb(TAIL,[0,.55,-.35],()=>[['#ef3b33',0,.0],['#2f6fe0',-.13,-.02],['#2f6fe0',.13,-.02],['#ffd23b',-.06,.05],['#ffd23b',.06,.05]].forEach(f=>feather(k,[f[1]*.4,.54+f[2],-.34],[f[1]*1.5,.3+f[2]*2,-1.08],.07,f[0],f[0],{bend:[0,.1,0]})));
  k.limb(HEAD,[0,1.06,.18],()=>{k.ball([0,1.24,.24],[.3,.29,.28],'#ef3b33',{s:18});for(const s of [1,-1]){k.ball([s*.135,1.27,.43],[.13,.135,.07],'#fff6ea',{no:1,s:10});k.eye([s*.14,1.29,.475],.088,{dir:[s*.12,.2,1],brow:.35,lx:-s*.1,iris:'#ffd23b'})}
    k.gloss(.7,()=>{k.loft([[0,1.24,.47,.09,.1],[0,1.24,.62,.085,.09],[0,1.12,.72,.05,.05],[0,1.01,.69,0,0]],'#f8ead0',{s:9});k.ball([0,1.1,.54],[.06,.05,.07],'#3a3540',{no:1,s:7})});
    [-.09,0,.09].forEach((x,i)=>feather(k,[x*.5,1.48,.2],[x*1.6,1.74-Math.abs(x),.0],.055,['#ffd23b','#ff8a1f','#ffd23b'][i]))});
  for(const s of [1,-1]){k.limb(s>0?WING_L:WING_R,[s*.32,.9,.08],()=>{k.loft([[s*.3,.98,.14,.05,.06,'#ef3b33'],[s*.38,.86,.08,.08,.19,'#ffd23b'],[s*.42,.62,-.06,.075,.2,'#2f6fe0'],[s*.4,.34,-.28,.03,.07,'#1f4fb8']],'#2f6fe0',{s:9})})}
  return k.done()};
M.owl=q=>{const k=new Kit(q);birdLegs(k,.24,.16,'#f39a1e',{r:.06});
  k.loft([[0,.12,-.02,.14,.14],[0,.24,-.02,.36,.33],[0,.58,0,.44,.38],[0,.95,.02,.42,.36],[0,1.24,.04,.34,.31],[0,1.4,.04,.14,.14],[0,1.43,.04,0,0]],'#94683f',{s:18,side:[1,0,0]});
  k.gloss(.1,()=>k.ball([0,.52,.17],[.32,.38,.26],'#f6e3c0',{no:1,s:14}));for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)k.loft([[j*.15-.05+(i%2)*.04,.72-i*.17,.42-Math.abs(j)*.05-i*.0,.012,.012],[j*.15+(i%2)*.04,.67-i*.17,.435-Math.abs(j)*.05,.02,.02],[j*.15+.05+(i%2)*.04,.72-i*.17,.42-Math.abs(j)*.05,.012,.012]],'#b98a55',{sub:1,s:5,no:1});
  k.limb(HEAD,[0,.95,0],()=>{for(const s of [1,-1]){k.loft([[s*.2,1.26,.08,.12,.1],[s*.31,1.46,.05,.07,.06],[s*.38,1.66,.02,0,0]],'#6b4728',{s:8});k.ball([s*.175,1.07,.29],[.21,.21,.1],'#fbeecb',{no:1,s:14});k.eye([s*.17,1.08,.355],.15,{dir:[s*.05,.15,1],iris:'#ffb81a',s:13,brow:.25,lx:-s*.1,bcol:'#5a3a1e'})}beak(k,[0,.96,.4],'#ff9c1a',{l:.13,w:.065})});
  for(const s of [1,-1])wing(k,s,[s*.4,.92,.0],.66,['#6f4a2a','#57381f'],{w:.24});
  return k.done()};
M.turkey=q=>{const k=new Kit(q);birdLegs(k,.34,.19,'#e0a090',{r:.06});
  k.limb(TAIL,[0,.62,-.3],()=>{for(let i=0;i<9;i++){const a=PI*(.02+.96*i/8),x=Math.cos(a),y=Math.sin(a);k.loft([[x*.1,.55+y*.1,-.3,.05,.03,'#6b3a1c'],[x*.55,.62+y*.55,-.36,.15,.045,i%2?'#8a4e26':'#a5632f'],[x*.82,.66+y*.82,-.4,.17,.04,'#e88f34'],[x*.96,.67+y*.96,-.42,.15,.035,'#fbe9c0'],[x*1.04,.68+y*1.04,-.43,.05,.02,'#fbe9c0']],'#8a4e26',{side:[-y,x,0],s:7,sub:2,no:1})}});
  k.loft([[0,.72,-.5,.1,.1],[0,.62,-.3,.38,.36],[0,.58,.02,.5,.45],[0,.7,.26,.38,.38],[0,.98,.34,.18,.18,'#aab9d4'],[0,1.14,.36,.15,.15,'#b9c8e2']],'#84502a',{s:16});for(let i=0;i<3;i++)k.loft([[-.22+i*.03,.78-i*.14,.5-i*.02,.015,.015],[0,.7-i*.14,.61-i*.03,.025,.025],[.22-i*.03,.78-i*.14,.5-i*.02,.015,.015]],'#5e3618',{s:5,no:1});
  k.limb(HEAD,[0,1.08,.34],()=>{k.ball([0,1.28,.4],[.23,.24,.24],'#b9c8e2',{s:16});beak(k,[0,1.24,.6],'#ffb21e',{l:.18,w:.08});k.gloss(.7,()=>k.loft([[.03,1.3,.64,.03,.03],[.09,1.2,.72,.045,.045],[.1,1.02,.66,.06,.06],[.07,.92,.6,0,0]],'#ee3a34',{s:8}));for(const s of [1,-1])k.eye([s*.115,1.35,.575],.085,{dir:[s*.12,.2,1],brow:.5,lx:-s*.1})});
  for(const s of [1,-1])wing(k,s,[s*.44,.74,.04],.52,['#5e3618','#472811'],{w:.24});
  return k.done()};
M.raptor=q=>{const k=new Kit(q);
  for(const s of [1,-1])k.limb(s>0?LEG_A:LEG_B,[s*.22,.5,0],()=>{k.loft([[s*.22,.6,-.02,.16,.18],[s*.25,.36,.04,.11,.12],[s*.25,.14,-.02,.075,.075],[s*.25,.07,.02,.09,.07]],'#4fae3e',{s:9});for(const a of [-.4,0,.4])k.ball([s*.25+a*.22,.05,.15],[.05,.045,.09],'#fff1cf',{s:6,no:1})});
  k.limb(TAIL,[0,.6,-.3],()=>k.loft([[0,.62,-.2,.3,.28],[0,.55,-.55,.19,.18],[0,.6,-.92,.09,.09],[0,.76,-1.2,0,0]],'#4fae3e',{s:12}));
  k.loft([[0,.52,-.34,.2,.2],[0,.6,-.12,.38,.36],[0,.76,.1,.38,.36],[0,1.02,.14,.27,.26],[0,1.22,.16,.22,.22]],'#5fc34d',{s:15});k.gloss(.15,()=>k.ball([0,.72,.24],[.27,.34,.22],'#d6f09a',{no:1,s:13}));
  for(const s of [1,-1])k.limb(s>0?ARM_A:ARM_B,[s*.3,.86,.28],()=>k.loft([[s*.28,.88,.26,.07,.07],[s*.34,.78,.42,.06,.06],[s*.27,.8,.56,.05,.05]],'#5fc34d',{s:7}));
  for(let i=0;i<4;i++)k.loft([[-.2,.98-i*.17,-.12-i*.13,.02,.02],[0,1.08-i*.17,-.2-i*.13,.04,.03],[.2,.98-i*.17,-.12-i*.13,.02,.02]],'#2f8a2c',{s:5,no:1});
  k.limb(HEAD,[0,1.18,.12],()=>{k.loft([[0,1.4,-.1,.16,.16],[0,1.44,.12,.32,.27],[0,1.38,.42,.28,.2],[0,1.34,.68,.2,.13],[0,1.33,.78,.06,.05]],'#5fc34d',{s:15});k.loft([[0,1.2,.08,.2,.1],[0,1.19,.42,.23,.09],[0,1.2,.66,.15,.06],[0,1.2,.72,.04,.02]],'#8ede6a',{s:11});
    for(const s of [1,-1]){k.eye([s*.18,1.6,.32],.115,{dir:[s*.1,.2,1],brow:.55,lx:-s*.1,bcol:'#22661f'});k.ball([s*.07,1.42,.75],.018,'#22661f',{no:1,s:5});for(let i=0;i<3;i++)k.loft([[s*(.2-i*.03),1.28,.46+i*.1,.03,.03],[s*(.2-i*.03),1.19,.47+i*.1,0,0]],'#ffffff',{sub:1,s:5,no:1})}
    [['#ffb21e',0,.3],['#ff7a1f',-.1,.18],['#ff7a1f',.1,.18]].forEach(f=>feather(k,[f[1]*.5,1.62,.04],[f[1]*2,1.72+f[2],-.24],.075,f[0]))});
  return k.done()};
M.peacock=q=>{const k=new Kit(q);birdLegs(k,.36,.14,'#9b98a6');
  k.limb(TAIL,[0,.55,-.25],()=>{for(let i=0;i<11;i++){const a=PI*(-.02+1.04*i/10),x=Math.cos(a),y=Math.sin(a),L=1.12;k.loft([[x*.08,.5+y*.08,-.28,.04,.03,'#167a56'],[x*.55*L,.6+y*.55*L,-.38,.1,.035,i%2?'#1fa878':'#34c791'],[x*.85*L,.62+y*.85*L,-.42,.14,.03,i%2?'#1fa878':'#34c791'],[x*1.06*L,.62+y*1.06*L,-.44,.04,.02,'#34c791']],'#1fa878',{side:[-y,x,0],s:7,sub:2,no:1});
    k.gloss(.8,()=>{k.ball([x*.88*L,.62+y*.88*L,-.385],[.1,.1,.03],'#f3c93a',{no:1,s:9});k.ball([x*.88*L,.62+y*.88*L,-.365],[.062,.062,.03],'#2456d8',{no:1,s:8});k.ball([x*.88*L,.62+y*.88*L,-.35],[.028,.028,.026],'#0d1c4a',{no:1,s:6})})}});
  k.gloss(.6,()=>k.loft([[0,.56,-.3,.12,.12],[0,.56,-.08,.29,.28],[0,.64,.12,.28,.29],[0,.92,.24,.14,.15],[0,1.18,.22,.115,.115],[0,1.36,.24,.12,.12]],'#2a6cf0',{s:14}));
  k.limb(HEAD,[0,1.26,.22],()=>{k.gloss(.6,()=>k.ball([0,1.45,.28],[.205,.2,.21],'#2a6cf0',{s:15}));beak(k,[0,1.42,.45],'#ffe0b0',{l:.15,w:.06});for(const s of [1,-1])k.eye([s*.1,1.51,.43],.078,{dir:[s*.12,.2,1],brow:.2,lx:-s*.1,bcol:'#123a94'});for(const x of [-.1,0,.1]){k.tube([x*.4,1.62,.24],[x,1.82,.16],.014,.012,'#2a6cf0',{s:5,no:1});k.ball([x,1.84,.16],.04,'#34c791',{s:6,no:1})}});
  for(const s of [1,-1])wing(k,s,[s*.27,.7,.04],.4,['#1f55c4','#c9a26a'],{w:.17});
  return k.done()};
M.chick=q=>{const k=new Kit(q||.7);k.ball([0,.3,0],[.27,.26,.26],'#ffdf45',{to:'#ffc828'});for(const s of [1,-1]){k.limb(s>0?WING_L:WING_R,[s*.22,.36,0],()=>k.loft([[s*.2,.38,.02,.03,.05],[s*.31,.3,-.02,.04,.09],[s*.33,.18,-.06,0,0]],'#ffc21b',{s:6}));k.eye([s*.1,.38,.215],.058,{dir:[s*.1,.2,1],s:7,brow:.4});k.ball([s*.09,.04,.05],[.05,.035,.08],'#ff9a2a',{s:5,no:1})}beak(k,[0,.3,.24],'#ff9a2a',{l:.09,w:.05});for(const x of [-.05,.03])k.tube([0,.54,0],[x*1.8,.68,-.02],.022,.012,'#ffc21b',{s:4,no:1});
  k.gloss(.4,()=>k.loft([[-.27,.44,0,.02,.03],[0,.47,.2,.02,.035],[.27,.44,0,.02,.03]],'#e8362c',{s:5,no:1}));return k.done()};

// ================= THE WITCH GANG =================
const SK='#93d94f',SK2='#74bb38';
function hat(k,p,o){o=o||{};k.push(p,o.r||[-.3,0,.06],o.s||1);k.gloss(.3,()=>{k.disc([0,0,0],.47,.035,o.col||'#3b2f52',{s:Math.round(18*k.q)});k.loft([[0,-.02,0,.29,.29],[0,.16,0,.255,.255],[0,.44,-.03,.16,.16],[-.02,.68,-.1,.085,.085],[-.12,.86,-.13,.045,.045],[-.24,.88,-.1,0,0]],o.col||'#3b2f52',{s:Math.round(13*k.q),sub:2})});k.gloss(.5,()=>k.loft([[0,.03,0,.298,.298],[0,.13,0,.275,.275]],o.band||'#b56ae8',{sub:1,s:Math.round(13*k.q),no:1}));
  if(o.crown)k.gloss(1,()=>{for(let i=0;i<7;i++){const a=TAU*i/7;k.loft([[Math.sin(a)*.27,.12,Math.cos(a)*.27,.075,.03],[Math.sin(a)*.3,.33,Math.cos(a)*.3,.012,.012]],'#ffd23b',{sub:1,s:5,no:1})}k.disc([0,.13,0],.29,.04,'#ffd23b',{no:1});k.ball([0,.17,.3],.05,'#ff3d5a',{no:1,s:7})});
  else k.gloss(.9,()=>k.box([0,.08,.285],[.07,.065,.025],'#ffd23b',{no:1,s:8,r:[-.12,0,0]}));k.pop()}
function witchHead(k,o){k.limb(HEAD,[0,1.0,0],()=>{const y=1.22;
    // hair: a soft cape down the back and two locks in front
    k.gloss(.35,()=>{k.loft([[0,y+.2,-.08,.24,.16],[0,y,-.17,.34,.2],[0,y-.3,-.2,.33,.15],[0,y-.56,-.2,.2,.08]],o.hair,{s:11,sub:2});for(const s of [1,-1])k.loft([[s*.23,y+.18,.1,.08,.09],[s*.31,y-.05,.1,.085,.1],[s*.29,y-.34,.12,.03,.03]],o.hair,{s:7,sub:2,no:1})});
    k.ball([0,y,.04],[.29,.285,.28],o.skin||SK,{s:Math.round(17*k.q),to:o.skin2||SK2});
    k.loft([[0,y+.02,.27,.06,.07],[0,y-.03,.44,.05,.05],[0,y-.12,.56,0,0]],o.skin||SK,{s:7,sub:2});k.ball([.05,y+.02,.42],.025,'#4f8a22',{no:1,s:5});
    k.gloss(.2,()=>k.loft([[-.13,y-.13,.25,.012,.012],[0,y-.18,.27,.026,.022],[.13,y-.13,.25,.012,.012]],'#3c1420',{s:5,no:1}));k.loft([[.05,y-.165,.285,.028,.02],[.05,y-.225,.285,.004,.004]],'#fff',{sub:1,s:4,no:1});
    for(const s of [1,-1])k.eye([s*.125,y+.07,.245],.094,{dir:[s*.1,.2,1],brow:.8,lx:-s*.12,bcol:o.brow||'#5a2a08',s:9});cheeks(k,.2,y-.06,.2);
    if(o.hat)hat(k,[0,y+.2,.0],o.hat);if(o.top)o.top(k,y)})}
function witchBody(k,c,o){o=o||{};for(const s of [1,-1])k.limb(s>0?LEG_A:LEG_B,[s*.13,.34,0],()=>{k.tube([s*.13,.36,0],[s*.13,.1,0],.055,.05,o.sock||'#f4e8ff',{s:6});k.gloss(.6,()=>k.loft([[s*.13,.08,-.09,.06,.06],[s*.13,.08,.06,.085,.075],[s*.13,.08,.2,.05,.05],[s*.13,.16,.28,0,0]],'#2a2235',{s:7,sub:2}))});
  k.loft([[0,.24,0,.42,.36],[0,.3,0,.43,.37],[0,.55,0,.3,.26],[0,.82,0,.23,.2],[0,1.0,0,.13,.13]],c,{s:Math.round(15*k.q),sub:2,side:[1,0,0]});
  // ragged hem
  for(let i=0;i<9;i++){const a=TAU*i/9;k.loft([[Math.sin(a)*.4,.3,Math.cos(a)*.345,.1,.03],[Math.sin(a)*.45,.15,Math.cos(a)*.39,.0,.0]],c,{sub:1,s:5,no:1,side:[Math.cos(a),0,-Math.sin(a)]})}
  k.gloss(.5,()=>k.loft([[0,.6,0,.275,.24],[0,.69,0,.262,.23]],o.belt||'#35214a',{sub:1,s:13,no:1}));k.gloss(.9,()=>k.box([0,.645,.24],[.06,.055,.02],'#ffd23b',{no:1,s:8}))}
function witchArms(k,c,skin,o){o=o||{};for(const s of [1,-1])k.limb(REACH,[s*.2,.88,.02],()=>{k.loft([[s*.18,.9,.0,.08,.08],[s*.33,.78,.16,.085,.085],[s*.31,.76,.38,.12,.12]],c,{s:8,sub:2});k.ball([s*.31,.77,.46],[.085,.08,.09],skin||SK,{s:8})})}
M.witch=q=>{const k=new Kit(q);witchBody(k,'#8f42cc');witchArms(k,'#8f42cc');witchHead(k,{hair:'#ff8424',hat:{}});return k.done()};
M.broomwitch=q=>{const k=new Kit(q);k.push([0,.28,0]);
  k.gloss(.3,()=>k.loft([[0,.3,-.7,.05,.05],[0,.3,1.0,.045,.045]],'#a8703a',{sub:1,s:7}));k.loft([[0,.3,-.62,.07,.07,'#c0392b'],[0,.3,-.74,.1,.1,'#e8b84e'],[0,.3,-1.0,.25,.2],[0,.3,-1.35,.3,.2],[0,.32,-1.42,.2,.12]],'#f0c55a',{s:10,sub:2});for(let i=0;i<6;i++){const a=TAU*i/6;k.loft([[Math.cos(a)*.18,.3+Math.sin(a)*.14,-1.2,.05,.05],[Math.cos(a)*.3,.3+Math.sin(a)*.2,-1.62,0,0]],'#dca53e',{sub:1,s:5,no:1})}
  k.loft([[0,.2,-.18,.3,.24],[0,.38,-.12,.33,.29],[0,.62,.0,.25,.22],[0,.88,.12,.15,.15]],'#8f42cc',{s:13,sub:2});k.gloss(.5,()=>k.loft([[0,.55,-.05,.275,.24],[0,.63,.0,.26,.23]],'#35214a',{sub:1,s:12,no:1}));
  for(const s of [1,-1]){k.loft([[s*.18,.3,.05,.075,.075],[s*.22,.12,.28,.06,.06],[s*.2,-.08,.2,.055,.055]],'#f4e8ff',{s:6,sub:2});k.gloss(.6,()=>k.loft([[s*.2,-.1,.12,.06,.06],[s*.2,-.12,.3,.07,.06],[s*.2,-.04,.42,0,0]],'#2a2235',{s:6,sub:1}));k.loft([[s*.17,.78,.1,.075,.075],[s*.2,.58,.34,.08,.08],[s*.07,.4,.52,.06,.06]],'#8f42cc',{s:7,sub:2});k.ball([s*.05,.35,.56],.075,SK,{s:7})}
  k.push([0,-.18,.16],[.0,0,0]);witchHead(k,{hair:'#ff8424',hat:{band:'#4fc3f7',r:[-.5,0,.05]}});k.pop();k.pop();return k.done({air:1})};
function pumpkinHead(k,p,s,lit){k.push(p,[0,0,0],s);k.gloss(.45,()=>{for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;k.ball([Math.sin(a)*.2,0,Math.cos(a)*.2],[.24,.31,.24],i%2?'#ff962e':'#f98a20',{s:Math.max(8,Math.round(11*k.q)),no:i>0})}});k.occ.push([...k.tp([0,0,0]),.36*s]);
  k.loft([[0,.24,0,.075,.075],[.02,.38,0,.05,.05],[.1,.46,.02,.045,.045]],'#4a9a34',{s:7,sub:2,no:1});k.gloss(.2,()=>k.loft([[.03,.34,0,.02,.02],[.16,.34,.1,.09,.03],[.27,.27,.16,0,0]],'#58b03e',{s:6,no:1}));
  k.glow(lit?1:.65,()=>{const f='#ffdf4a';for(const s2 of [1,-1])k.loft([[s2*.21,.17,.375,.012,.02],[s2*.13,.075,.43,.085,.04],[s2*.08,.05,.44,.03,.02]],f,{sub:2,s:6,no:1});k.loft([[0,.03,.44,.012,.012],[0,-.03,.445,.04,.03]],f,{sub:1,s:5,no:1});
    for(let i=-3;i<=3;i++){const x=i*.065;k.box([x,-.13+Math.abs(i)*.022+(i%2?.022:-.012),.43-Math.abs(i)*.022],[.036,.042,.03],f,{no:1,s:6,e:.5})}});k.pop()}
M.pumpkinwitch=q=>{const k=new Kit(q);witchBody(k,'#e8742c',{belt:'#4a2410'});witchArms(k,'#e8742c');witchHead(k,{hair:'#4a3428',brow:'#2a1a10',top:(k,y)=>pumpkinHead(k,[0,y+.36,.0],.88)});return k.done()};
M.pumpkinwitch2=q=>{const k=new Kit(q);witchBody(k,'#e8742c',{belt:'#4a2410'});witchArms(k,'#e8742c');witchHead(k,{hair:'#4a3428',brow:'#2a1a10',top:(k,y)=>{for(let i=0;i<7;i++){const a=TAU*i/7;k.tube([Math.sin(a)*.1,y+.24,Math.cos(a)*.08],[Math.sin(a)*.24,y+.5+(i%2)*.08,Math.cos(a)*.18],.04,.0,'#4a3428',{s:5,no:1})}}});return k.done()};
M.grandwitch=q=>{const k=new Kit(q||1.2);
  k.gloss(.2,()=>k.loft([[0,1.02,-.06,.24,.12],[0,.8,-.24,.4,.12],[0,.4,-.42,.52,.12],[0,.05,-.6,.6,.09]],'#b02a5e',{s:15,sub:3}));
  k.gloss(.4,()=>{for(const s of [1,-1])k.loft([[s*.12,1.0,-.06,.06,.1],[s*.3,1.12,-.12,.05,.16],[s*.38,1.34,-.2,0,0]],'#d23a72',{s:7,sub:2})});
  witchBody(k,'#5a27a0',{belt:'#c77dff',sock:'#ffd23b'});k.glow(.75,()=>{[[.2,.44,.32],[-.24,.38,.28],[-.05,.32,.375],[.31,.33,.24],[-.12,.5,.29]].forEach((p,i)=>k.star(p,.05+.012*(i%2),'#ffe14a',{r:[-.3,p[0],0]}))});
  k.limb(REACH,[.2,.88,.02],()=>{k.loft([[.18,.9,.0,.09,.09],[.36,.84,.14,.095,.095],[.44,.92,.34,.15,.15]],'#5a27a0',{s:9,sub:2});k.ball([.45,.97,.41],[.09,.085,.09],'#a6e85e',{s:8});k.tube([.45,.8,.42],[.47,1.36,.5],.03,.026,'#7a4a24',{s:6});k.glow(1,()=>k.star([.475,1.5,.52],.19,'#fff06a',{r:[-.15,.15,0]}))});
  k.limb(REACH,[-.2,.88,.02],()=>{k.loft([[-.18,.9,.0,.09,.09],[-.36,.8,.16,.095,.095],[-.34,.8,.4,.14,.14]],'#5a27a0',{s:9,sub:2});k.ball([-.34,.82,.48],[.09,.085,.09],'#a6e85e',{s:8})});
  witchHead(k,{hair:'#e6e4f6',skin:'#a6e85e',skin2:'#83c544',brow:'#8a86a8',hat:{col:'#2c1a4e',band:'#c77dff',crown:1,s:1.15}});return k.done()};
function spider(k,c,o){o=o||{};
  for(const g of [0,1])k.limb(g?SPID2:SPID,[0,.42,.0],()=>{for(const s of [1,-1])for(let i=0;i<4;i++){if(((i+(s>0?1:0))&1)!==g)continue;const z=.24-i*.16,sp=(i-1.5)*-.34;k.loft([[s*.12,.36,z*.6,.05,.05],[s*.42,.66,z+sp*.55,.045,.045],[s*.68,.34,z+sp*1.1,.04,.04],[s*.8,.0,z+sp*1.4,.012,.012]],c.leg,{sub:o.sub||2,s:6,no:1,side:[0,0,1]})}});
  k.gloss(.7,()=>k.ball([0,.5,-.34],[.38,.34,.4],c.body,{to:c.lo||c.body,s:Math.round(15*k.q)}));k.gloss(.4,()=>c.marks(k));
  k.limb(HEAD,[0,.42,.1],()=>{k.gloss(.5,()=>k.ball([0,.42,.2],[.25,.23,.23],c.body,{s:Math.round(13*k.q)}));for(const s of [1,-1]){k.eye([s*.1,.5,.36],.085,{dir:[s*.1,.25,1],pupil:'#e02222',brow:.7,s:8,bcol:'#120c1c'});k.glow(.6,()=>{k.ball([s*.2,.55,.31],.032,'#ff5a5a',{no:1,s:5});k.ball([s*.06,.62,.32],.028,'#ff5a5a',{no:1,s:5})});k.loft([[s*.06,.3,.38,.03,.03],[s*.05,.19,.41,0,0]],'#ffffff',{sub:1,s:5,no:1})}})}
M.spider=q=>{const k=new Kit(q||.8);spider(k,{body:'#5a43a0',lo:'#33265e',leg:'#40307a',marks:k=>{for(const [x,z] of [[0,-.3],[-.16,-.44],[.16,-.44],[0,-.58]])k.ball([x,.8-Math.abs(x)*.4-(z<-.5?.1:0),z],[.075,.03,.065],'#b69cff',{no:1,s:6,r:[(z+.34)*-1.4,0,-x*1.4]})}},{sub:1});return k.done()};
M.giantspider=q=>{const k=new Kit(q||1.1);spider(k,{body:'#4b3a5c',lo:'#2a1f38',leg:'#3a2c4a',marks:k=>{k.glow(.35,()=>{k.loft([[0,.84,-.18,.13,.03],[0,.86,-.32,.02,.03],[0,.84,-.46,.14,.03]],'#ff7a1f',{sub:3,s:7,no:1})});for(let i=0;i<34;i++){const a=i*2.4,h=1-(i+.5)/34*1.35,q=Math.sqrt(Math.max(0,1-h*h)),d=[Math.cos(a)*q,h,Math.sin(a)*q],b=[d[0]*.36,.5+d[1]*.32,-.34+d[2]*.38];k.loft([[...b,.028,.028],[b[0]+d[0]*.15,b[1]+d[1]*.15,b[2]+d[2]*.15,0,0]],'#6d5a80',{sub:1,s:4,no:1})}}},{sub:2});return k.done()};
function zombie(k,c,o){o=o||{};
  for(const s of [1,-1])k.limb(s>0?LEG_A:LEG_B,[s*.15,.46,0],()=>{k.loft([[s*.15,.5,0,.13,.14],[s*.15,.18,0,.115,.12]],c.pants,{sub:1,s:8});if(o.skate){k.gloss(.6,()=>k.loft([[s*.15,.17,-.1,.1,.1],[s*.15,.16,.08,.1,.09],[s*.15,.15,.22,.05,.05]],'#1c1a22',{s:7,sub:1}));k.gloss(1,()=>k.box([s*.15,.03,.07],[.02,.04,.25],'#dfe9f2',{no:1,s:8}))}else k.gloss(.4,()=>k.loft([[s*.15,.09,-.13,.09,.08],[s*.15,.09,.06,.115,.09],[s*.15,.08,.23,.06,.05]],c.shoe||'#3a2a20',{s:7,sub:1}))});
  if(o.body)o.body(k);else{k.loft([[0,.42,0,.29,.23],[0,.52,0,.31,.25],[0,.8,0,.3,.24],[0,1.0,0,.22,.18],[0,1.08,0,.1,.1]],c.shirt,{s:14,sub:2,side:[1,0,0]});for(let i=0;i<7;i++){const a=TAU*i/7+.2;k.loft([[Math.sin(a)*.29,.47,Math.cos(a)*.23,.1,.03],[Math.sin(a)*.3,.34,Math.cos(a)*.24,0,0]],c.shirt,{sub:1,s:5,no:1,side:[Math.cos(a),0,-Math.sin(a)]})}k.ball([-.12,.66,.235],[.09,.08,.03],c.skin,{no:1,s:7})}
  if(!o.arms)for(const s of [1,-1])k.limb(REACH,[s*.26,.92,0],()=>{k.loft([[s*.25,.93,0,.1,.1],[s*.31,.9,.2,.095,.095]],c.shirt,{sub:1,s:8});k.loft([[s*.31,.9,.18,.07,.07],[s*.3,.88,.5,.065,.065]],c.skin,{sub:1,s:7});k.ball([s*.3,.88,.58],[.095,.07,.1],c.skin,{s:8});for(const f of [-.05,0,.05])k.ball([s*.3+f,.87,.68],[.026,.028,.055],c.skin,{no:1,s:5})})
  else o.arms(k);
  k.limb(HEAD,[0,1.06,.02],()=>{const y=1.3;k.box([0,y,.05],[.285,.28,.27],c.skin,{e:.62,s:16,to:c.skin2});for(const s of [1,-1])k.ball([s*.285,y,.03],[.05,.075,.06],c.skin2,{s:7,no:1});
    // one big sleepy eye, one small
    k.eye([.13,y+.06,.29],.115,{dir:[.05,.05,1],pupil:'#4a3d10',s:9});k.eye([-.13,y+.07,.29],.08,{dir:[0,0,1],pupil:'#4a3d10',s:8});k.ball([.13,y+.145,.3],[.125,.06,.09],c.skin2,{no:1,s:8});
    k.ball([.0,y-.13,.29],[.14,.075,.05],'#4a1620',{no:1,s:9});k.box([-.05,y-.095,.335],[.028,.03,.018],'#fff6d8',{no:1,s:6});k.box([.065,y-.16,.33],[.028,.026,.018],'#fff6d8',{no:1,s:6});
    k.loft([[-.24,y+.0,.24,.01,.01],[-.23,y-.16,.24,.012,.012]],'#3c5a2a',{sub:1,s:4,no:1});for(let i=0;i<3;i++)k.tube([-.27,y-.03-i*.05,.215],[-.195,y-.03-i*.05,.265],.009,.009,'#3c5a2a',{s:4,no:1});
    if(o.top)o.top(k,y);else for(let i=0;i<9;i++){const a=i*2.4,r=.05+.2*Math.sqrt(i/9);k.loft([[Math.cos(a)*r,y+.24,Math.sin(a)*r,.09,.09],[Math.cos(a)*r*1.7,y+.44-r*.3,Math.sin(a)*r*1.6-.02,0,0]],'#4a3426',{sub:1,s:5,no:1})}})}
M.zombie=q=>{const k=new Kit(q);zombie(k,{skin:'#9bd274',skin2:'#7cb356',shirt:'#5b96d0',pants:'#80603c'});return k.done()};
M.hockey=q=>{const k=new Kit(q);zombie(k,{skin:'#9bd274',skin2:'#7cb356',shirt:'#e33b3b',pants:'#26242e'},{skate:1,body:k=>{
    k.loft([[0,.44,0,.3,.25],[0,.55,0,.35,.29,'#ffffff'],[0,.62,0,.355,.29,'#ffffff'],[0,.64,0,.355,.29],[0,.86,0,.37,.28],[0,1.02,0,.29,.22],[0,1.1,0,.13,.13]],'#e33b3b',{s:15,sub:1,side:[1,0,0]});for(const s of [1,-1])k.ball([s*.33,.98,0],[.15,.12,.17],'#e33b3b',{s:9});
    k.gloss(.1,()=>{k.tube([-.08,.92,.285],[-.08,.72,.3],.022,.022,'#ffffff',{s:5,no:1});k.loft([[.03,.91,.285,.02,.02],[.12,.9,.28,.022,.022],[.12,.83,.29,.022,.022],[.06,.815,.297,.02,.02],[.12,.8,.295,.022,.022],[.12,.73,.295,.022,.022],[.03,.72,.3,.02,.02]],'#ffffff',{sub:1,s:5,no:1})})},
  arms:k=>{k.limb(REACH,[0,.92,0],()=>{for(const s of [1,-1]){k.loft([[s*.32,.96,0,.11,.11],[s*.4,.78,.16,.1,.1],[s*.2,.7,.4,.085,.085]],'#e33b3b',{sub:2,s:8});k.ball([s*.17,.69,.45],[.11,.095,.11],'#26242e',{s:8})}
      k.gloss(.4,()=>k.loft([[-.3,.98,.4,.035,.035],[.1,.68,.46,.035,.035],[.52,.22,.52,.035,.035]],'#d79a55',{sub:1,s:6}));k.gloss(.3,()=>k.loft([[.5,.12,.5,.05,.12],[.62,.08,.6,.04,.12],[.84,.1,.74,.03,.09]],'#2a2830',{sub:2,s:7,side:[-.5,0,.8]}))})},
  top:(k,y)=>{k.gloss(.95,()=>{k.loft([[0,y+.06,-.01,.33,.33],[0,y+.2,0,.325,.32],[0,y+.34,.0,.2,.2],[0,y+.38,0,0,0]],'#2f6ae0',{s:15,sub:2,side:[1,0,0]});k.loft([[0,y+.1,.26,.24,.05],[0,y+.12,.38,.2,.03]],'#2f6ae0',{sub:1,s:9,no:1});k.tube([0,y+.385,-.12],[0,y+.39,.1],.04,.04,'#ffffff',{s:6,no:1})});k.gloss(1,()=>{for(const x of [-.17,0,.17])k.loft([[x,y+.12,.36,.013,.013],[x*1.05,y-.05,.43,.013,.013],[x*.9,y-.24,.36,.013,.013]],'#e8f0f8',{sub:2,s:4,no:1});for(const v of [-.02,-.15])k.loft([[-.29,y+v,.2,.013,.013],[0,y+v,.435,.013,.013],[.29,y+v,.2,.013,.013]],'#e8f0f8',{sub:3,s:4,no:1})})}});return k.done()};
M.bigzombie=q=>{const k=new Kit(q||1.15);const c={skin:'#8fc568',skin2:'#6fa24a',shirt:'#e6d6ae',pants:'#456cb4'};zombie(k,c,{body:k=>{
    k.loft([[0,.38,0,.36,.3,'#456cb4'],[0,.6,0,.5,.42,'#456cb4'],[0,.72,0,.5,.42,'#456cb4'],[0,.74,0,.5,.41],[0,.98,0,.46,.35],[0,1.12,0,.24,.2]],'#e6d6ae',{s:16,sub:1,side:[1,0,0]});k.box([0,.82,.37],[.25,.17,.05],'#456cb4',{no:1,s:10,r:[-.2,0,0]});for(const s of [1,-1]){k.loft([[s*.2,.92,.36,.045,.03],[s*.27,1.1,.12,.045,.03],[s*.25,1.0,-.24,.045,.03]],'#456cb4',{sub:2,s:6,no:1});k.gloss(1,()=>k.ball([s*.19,.93,.4],.045,'#ffd23b',{no:1,s:7}))}k.box([.0,.68,.44],[.11,.08,.02],'#385a9a',{no:1,s:8})},
  arms:k=>{for(const s of [1,-1])k.limb(REACH,[s*.42,.98,0],()=>{k.loft([[s*.38,1.0,0,.15,.15],[s*.5,.95,.2,.14,.14]],c.shirt,{sub:1,s:9});k.loft([[s*.5,.95,.16,.11,.11],[s*.48,.9,.55,.13,.13]],c.skin,{sub:1,s:8});k.ball([s*.48,.9,.7],[.17,.13,.17],c.skin,{s:9});for(const f of [-.1,0,.1])k.ball([s*.48+f,.88,.86],[.05,.05,.08],c.skin,{no:1,s:6})})},
  top:(k,y)=>{k.loft([[-.31,y+.2,.0,.03,.05],[0,y+.23,.33,.03,.055],[.31,y+.14,.0,.03,.05],[0,y+.16,-.27,.03,.05],[-.31,y+.2,.0,.03,.05]],'#fbf0d8',{sub:3,s:6,no:1});for(let i=0;i<3;i++)k.tube([-.05+i*.05,y+.27,0],[-.1+i*.1,y+.42,-.04],.018,.008,'#4a3426',{s:4,no:1})}});return k.done()};
M.bat=q=>{const k=new Kit(q||.8);k.push([0,.75,0]);k.ball([0,0,0],[.22,.21,.2],'#6a459c');for(const s of [1,-1]){k.limb(s>0?FLAP_L:FLAP_R,[s*.15,.02,0],()=>{k.loft([[s*.14,.02,.02,.05,.11],[s*.42,.16,.0,.035,.2],[s*.7,.06,-.02,.03,.17],[s*.92,-.06,-.05,0,0]],'#55347f',{sub:2,s:7,side:[0,1,0]});for(let i=0;i<3;i++)k.loft([[s*(.28+i*.2),.06,.13,.05,.02],[s*(.3+i*.2),.0,.27,0,0]],'#55347f',{sub:1,s:4,no:1})});k.loft([[s*.1,.16,0,.07,.05],[s*.16,.38,-.02,0,0]],'#6a459c',{sub:1,s:6,no:1});k.eye([s*.085,.05,.17],.068,{dir:[s*.1,.2,1],pupil:'#d81f1f',s:7,brow:.7,bcol:'#22123a'});k.loft([[s*.04,-.08,.18,.02,.02],[s*.04,-.16,.19,0,0]],'#fff',{sub:1,s:4,no:1})}k.pop();return k.done({air:1})};

// ================= WEAPONS AND PICKUPS =================
const thing=(q,fn,o)=>{const k=new Kit(q||.8);fn(k);return k.done(Object.assign({air:1},o))};
M.egg=()=>thing(.8,k=>k.gloss(.9,()=>{k.loft([[0,0,-.26,0,0],[0,0,-.2,.15,.15],[0,0,-.03,.2,.2],[0,0,.15,.13,.13],[0,0,.24,0,0]],'#fff6e4',{s:11,sub:2});for(const p of [[.12,.12,-.05],[-.14,.09,.03],[.02,.17,.08],[-.05,.18,-.12]])k.ball(p,.025,'#e2b98a',{no:1,s:5})}));
M.goldegg=()=>thing(1,k=>{k.gloss(1,()=>k.glow(.22,()=>k.loft([[0,0,0,0,0],[0,.05,0,.3,.3],[0,.36,0,.44,.44],[0,.74,0,.3,.3],[0,.96,0,0,0]],'#ffcf2e',{s:18,sub:4,side:[1,0,0]})));k.gloss(.9,()=>{k.disc([0,.36,0],.45,.05,'#ff5fa2',{no:1,s:18});for(let i=0;i<8;i++){const a=TAU*i/8;k.star([Math.sin(a)*.39,.62,Math.cos(a)*.39],.07,'#ffffff',{r:[-.3,a,0]})}})},{air:0});
M.potato=()=>thing(1,k=>{potato(k,1.15)});
M.gem=()=>thing(1,k=>{k.glow(.42,()=>k.gloss(1,()=>k.loft([[-.2,0,0,0,0],[-.15,.02,0,.11,.12],[0,.02,0,.155,.165],[.14,-.01,0,.115,.12],[.2,-.02,0,0,0]],'#ffd83d',{side:[0,0,1],s:12,sub:3})));for(const x of [-.045,.05])k.ball([x,.04,.15],[.02,.032,.012],'#5a3208',{no:1,s:5})});
M.gem2=()=>thing(1,k=>{k.glow(.5,()=>k.gloss(1,()=>k.loft([[-.22,0,0,0,0],[-.17,.02,0,.13,.14],[0,.02,0,.18,.19],[.16,-.01,0,.13,.14],[.22,-.02,0,0,0]],'#3fe0ff',{side:[0,0,1],s:12,sub:3})));for(const x of [-.05,.06])k.ball([x,.05,.172],[.022,.036,.012],'#0a3a5a',{no:1,s:5})});
M.gem3=()=>thing(1,k=>{k.glow(.5,()=>k.gloss(1,()=>k.loft([[-.27,0,0,0,0],[-.2,.02,0,.16,.17],[0,.02,0,.22,.23],[.19,-.01,0,.16,.17],[.27,-.02,0,0,0]],'#ff62b8',{side:[0,0,1],s:12,sub:3})));for(const x of [-.06,.07])k.ball([x,.06,.21],[.026,.042,.014],'#5a0a3a',{no:1,s:5});k.gloss(1,()=>k.star([0,.24,0],.1,'#fff06a',{}))});
M.puck=()=>thing(.9,k=>{k.gloss(.7,()=>{k.disc([0,0,0],.24,.075,'#2b2a35',{s:16});k.disc([0,.0,0],.243,.022,'#ff5a4a',{s:16,no:1});k.star([0,.075,0],.12,'#ffd23b',{r:[-PI/2,0,0]})})});
M.epuck=()=>thing(.8,k=>{k.gloss(.8,()=>{k.disc([0,0,0],.25,.09,'#1c1a24',{s:14});k.glow(.8,()=>k.disc([0,0,0],.255,.028,'#a8ff4a',{s:14,no:1}))})});
M.feather=()=>thing(.7,k=>{k.gloss(.6,()=>k.loft([[0,0,-.36,.02,.02,'#fff3da'],[0,0,-.18,.09,.02,'#8a5a30'],[0,0,.1,.11,.022,'#c98b4b'],[0,0,.34,0,0,'#fff3da']],'#c98b4b',{s:6,sub:2}));k.tube([0,.012,-.44],[0,.012,.24],.018,.008,'#fff3da',{s:4,no:1})});
M.rainbow=()=>thing(.8,k=>{k.glow(.62,()=>k.gloss(.8,()=>{const c=['#ff4d5e','#ff9a2e','#ffe14a','#54e07a','#3fb4ff','#a56bff'];k.loft(c.map((h,i)=>[0,0,.62-i*.24,[.02,.16,.21,.2,.15,.05][i],.04,h]),c[0],{s:8,sub:3})}))});
M.seed=()=>thing(.6,k=>k.gloss(.8,()=>k.loft([[0,0,-.17,0,0],[0,0,-.06,.09,.06],[0,0,.08,.07,.05],[0,0,.18,0,0]],'#ffe9a8',{s:7,sub:2})));
M.wormhead=()=>thing(.9,k=>{k.gloss(.75,()=>k.ball([0,0,0],[.27,.25,.28],'#ff86a8'));for(const s of [1,-1])k.eye([s*.1,.12,.17],.085,{dir:[s*.1,.4,1],s:8,brow:.3,bcol:'#a03a5a'});k.loft([[-.1,-.05,.25,.012,.012],[0,-.09,.27,.025,.025],[.1,-.05,.25,.012,.012]],'#7a1f3a',{s:5,no:1})});
M.wormseg=()=>thing(1,k=>k.gloss(.75,()=>k.ball([0,0,0],[.2,.19,.2],'#ff86a8',{to:'#f0648c'})));
M.wormband=()=>thing(1,k=>k.gloss(.75,()=>k.ball([0,0,0],[.235,.225,.17],'#ffb3c8',{to:'#ff86a8'})));
M.dinofoot=()=>thing(1.1,k=>{k.loft([[0,4.2,-.5,.75,.75,'#8290ee'],[0,2.4,-.2,.7,.7],[0,1.1,0,.68,.68],[0,.45,.12,.95,.95],[0,.12,.15,1.0,1.05],[0,.0,.15,.9,.95]],'#6c7fe8',{s:18,sub:3,side:[1,0,0]});k.gloss(.7,()=>{for(const a of [-.75,-.25,.25,.75])k.ball([Math.sin(a)*.98,.2,.2+Math.cos(a)*.98],[.2,.19,.2],'#fff3d4',{s:9,no:1})});for(const p of [[.5,1.5,.42],[-.46,2.1,.4],[.2,2.7,.44],[-.2,1.05,.62]])k.ball(p,[.17,.14,.09],'#a4b2ff',{no:1,s:8})});
M.pie=()=>thing(1,k=>{const c='#ffb74d',f='#e8433a';k.push([0,.12,0],[.5,0,0]);k.gloss(.4,()=>{const R=(a0,a1,r0,r1,y0,y1,col)=>{const n=6,rows=[];for(const [r,y] of [[r0,y0],[r1,y0],[r1,y1],[r0,y1]]){const row=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;row.push([Math.sin(a)*r,y,Math.cos(a)*r])}rows.push(row)}rows.push(rows[0]);k.grid(rows,()=>rgb(col),false)};R(-.5,.5,.02,.68,.0,.16,f);R(-.52,.52,.64,.78,-.04,.24,c);R(-.52,.52,.0,.74,-.06,.02,c)});k.gloss(.8,()=>{for(const p of [[0,.5],[-.12,.36],[.12,.38],[0,.22]])k.ball([p[0],.17,p[1]],[.075,.06,.075],'#ff6a5a',{s:7,no:1});k.ball([0,.24,.42],[.14,.1,.14],'#fffaf0',{s:9,no:1})});k.pop()});
M.magnet=()=>thing(1,k=>{k.gloss(.9,()=>{k.loft([[-.26,.05,0,.1,.1,'#eef2fa'],[-.26,.16,0,.1,.1,'#eef2fa'],[-.26,.17,0,.1,.1],[-.25,.42,0,.1,.1],[0,.66,0,.1,.1],[.25,.42,0,.1,.1],[.26,.17,0,.1,.1],[.26,.16,0,.1,.1,'#eef2fa'],[.26,.05,0,.1,.1,'#eef2fa']],'#f0403c',{s:10,sub:3,side:[0,0,1]})})},{air:0});
M.whistle=()=>thing(1,k=>{k.gloss(.9,()=>{k.push([0,.3,0]);k.disc([0,0,0],.26,.14,'#7d8cf2',{r:[PI/2,0,0],s:16});k.box([.32,.13,0],[.24,.1,.11],'#7d8cf2',{s:10});k.box([-.02,.24,0],[.07,.03,.08],'#2c2560',{no:1,s:8});k.star([0,0,.15],.13,'#ffd23b',{});k.pop()})},{air:0});
M.snowglobe=()=>thing(1,k=>{k.gloss(1,()=>{k.disc([0,.1,0],.3,.1,'#c0793a',{s:16});k.glow(.25,()=>k.ball([0,.48,0],.33,'#b8ecff',{to:'#e8fbff'}));k.star([0,.5,.28],.14,'#ffffff',{n:6})})},{air:0});
M.warnstar=()=>thing(.8,k=>k.glow(.8,()=>k.star([0,0,0],.3,'#fff06a')));
M.webball=()=>thing(.7,k=>{k.gloss(.5,()=>k.ball([0,0,0],.24,'#f4f2ff'));for(let i=0;i<6;i++){const a=i*1.05;k.loft([[Math.cos(a)*.25,Math.sin(a)*.25,0,.012,.012],[0,0,.26,.012,.012],[-Math.cos(a)*.25,-Math.sin(a)*.25,0,.012,.012]],'#cfc8ea',{sub:2,s:4,no:1})}});
// pictures for cards only
M.i_corn=()=>thing(1,k=>{k.push([0,.5,0],[0,0,-.35]);k.loft([[0,-.5,0,.1,.1],[0,-.3,0,.22,.22],[0,.1,0,.23,.23],[0,.45,0,.12,.12],[0,.58,0,0,0]],'#ffc928',{s:14,sub:3,side:[1,0,0]});k.gloss(.9,()=>{for(let r=0;r<7;r++)for(let i=0;i<9;i++){const a=TAU*(i+(r%2)*.5)/9,y=-.22+r*.11,q=.215-Math.max(0,r-3)*.022;k.ball([Math.sin(a)*q,y,Math.cos(a)*q],[.07,.06,.055],'#ffe05a',{no:1,s:6})}});for(const a of [-.9,.2,1.3,2.6,4])feather(k,[0,-.55,0],[Math.sin(a)*.34,.12,Math.cos(a)*.34],.14,'#58b947','#8fdc6a',{bend:[Math.sin(a)*.16,-.05,Math.cos(a)*.16],side:[Math.cos(a),0,-Math.sin(a)]});k.pop()});
M.i_armor=()=>thing(1,k=>k.gloss(1,()=>{k.push([0,.5,0],[.35,.25,0]);k.disc([0,0,0],.55,.07,'#aab8cc',{r:[PI/2,0,0],s:24,b:.05});k.disc([0,0,.08],.42,.05,'#c8d4e4',{r:[PI/2,0,0],s:22,no:1});k.ball([0,0,.16],[.12,.12,.12],'#ff5a4a',{no:1});for(let i=0;i<8;i++){const a=TAU*i/8;k.ball([Math.cos(a)*.49,Math.sin(a)*.49,.07],.04,'#7a889e',{no:1,s:6})}k.pop()}));
M.i_shoe=()=>thing(1,k=>{for(const [x,z] of [[-.2,-.1],[.22,.12]]){k.gloss(.5,()=>{k.loft([[x,.3,-.42+z,.14,.16],[x,.24,-.2+z,.17,.2],[x,.18,.15+z,.18,.15],[x,.15,.42+z,.15,.11],[x,.13,.52+z,.05,.05]],'#ff4a5a',{s:12});k.loft([[x,.05,-.5+z,.13,.05],[x,.04,-.1+z,.17,.055],[x,.05,.45+z,.17,.05],[x,.07,.56+z,.08,.03]],'#ffffff',{s:10,no:1});k.disc([x,.45,-.32+z],.13,.05,'#ffffff',{no:1});for(let i=0;i<3;i++)k.tube([x-.09,.36-i*.03,.0+i*.1+z],[x+.09,.36-i*.03,.0+i*.1+z],.02,.02,'#ffffff',{s:5,no:1})});k.gloss(.8,()=>{for(const s of [1,-1])feather(k,[x+s*.15,.3,-.25+z],[x+s*.32,.52,-.55+z],.07,'#ffe066')})}});
M.i_juice=()=>thing(1,k=>{k.gloss(.5,()=>{k.box([0,.45,0],[.28,.42,.2],'#ff9a2e',{e:.16});k.box([0,.42,.02],[.285,.18,.2],'#ffffff',{e:.16,no:1});k.ball([0,.42,.22],[.12,.12,.03],'#ff9a2e',{no:1});k.loft([[.1,.85,.0,.03,.03],[.1,1.12,.0,.03,.03],[.24,1.22,.0,.03,.03]],'#ff5a7a',{s:7,sub:2});k.glow(.5,()=>k.loft([[.06,.55,.235,.03,.02],[-.05,.43,.24,.045,.02],[.05,.42,.24,.04,.02],[-.05,.28,.235,.01,.01]],'#ffe14a',{sub:1,s:5,no:1}))})});
M.i_sauce=()=>thing(1,k=>{k.gloss(.95,()=>{k.loft([[0,0,0,.2,.2],[0,.04,0,.24,.24],[0,.6,0,.24,.24],[0,.78,0,.1,.1],[0,.95,0,.09,.09]],'#f03a2a',{s:14,sub:2,side:[1,0,0]});k.disc([0,1.0,0],.12,.08,'#48a83a');k.loft([[0,.18,0,.247,.247],[0,.5,0,.247,.247]],'#fff3d0',{sub:1,s:14,no:1});k.glow(.5,()=>k.loft([[0,.24,.25,.07,.02],[.02,.33,.25,.08,.02],[-.02,.42,.25,.03,.015],[0,.49,.25,0,0]],'#ff7a1a',{s:7,no:1}))})});
M.i_clock=()=>thing(1,k=>{k.push([0,.5,0],[.2,.2,0]);k.gloss(.8,()=>{k.disc([0,0,0],.44,.14,'#42b8ff',{r:[PI/2,0,0],s:22});k.disc([0,0,.12],.35,.03,'#ffffff',{r:[PI/2,0,0],s:20,no:1});k.tube([0,0,.17],[0,.24,.17],.03,.025,'#2a2040',{s:6,no:1});k.tube([0,0,.17],[.16,.06,.17],.03,.025,'#ff5a4a',{s:6,no:1});for(const s of [1,-1]){k.ball([s*.28,.42,0],[.15,.12,.14],'#ffd23b');k.tube([s*.25,-.36,0],[s*.36,-.54,0],.05,.04,'#ffd23b',{s:6})}k.disc([0,.48,0],.05,.06,'#ff5a4a')});k.pop()});
M.i_big=()=>thing(1,k=>{k.push([0,.45,0],[.1,.3,0]);k.gloss(.8,()=>{k.disc([0,.12,.1],.36,.05,'#ff5fa2',{r:[PI/2,0,0],s:20});k.gloss(1,()=>k.disc([0,.12,.12],.3,.045,'#aeeaff',{r:[PI/2,0,0],s:20,no:1}));k.loft([[.22,-.14,.08,.06,.06],[.44,-.42,.06,.07,.07]],'#ffd23b',{sub:1,s:8});k.star([0,.12,.2],.16,'#ffd23b',{})});k.pop()});
M.i_egg=()=>thing(1.3,k=>{k.push([0,.5,0],[0,0,-.35]);k.gloss(1,()=>{k.loft([[0,-.5,0,0,0],[0,-.44,0,.22,.22],[0,-.12,0,.4,.4],[0,.22,0,.29,.29],[0,.46,0,.1,.1],[0,.5,0,0,0]],'#fff3dc',{s:20,sub:5,side:[1,0,0]});for(const p of [[.12,.12,.33],[-.2,-.08,.34],[.05,-.28,.33],[.27,-.12,.27],[-.1,.27,.24]])k.ball(p,[.045,.05,.03],'#d9a876',{no:1,s:8})});k.pop();k.gloss(.3,()=>{for(let i=0;i<3;i++)k.loft([[-.72+i*.05,.08+i*.2,-.1,0,0],[-.55+i*.06,.13+i*.2,-.1,.035,.035],[-.4+i*.08,.18+i*.2,-.1,0,0]],'#ffffff',{sub:2,s:6,no:1})})});
M.i_worm=()=>thing(1,k=>{k.gloss(.8,()=>{k.loft([[-.55,.06,.1,.0,.0],[-.42,.08,.1,.09,.09],[-.2,.3,.0,.12,.12],[.02,.12,-.02,.125,.125],[.24,.26,.06,.135,.135],[.3,.55,.12,.15,.15],[.26,.72,.2,.12,.12],[.24,.78,.24,0,0]],'#ff86a8',{s:11,sub:4});for(const s of [1,-1])k.eye([.27+s*.08,.68,.24],.07,{dir:[s*.1,.2,1],s:8,brow:.4,bcol:'#a03a5a'});k.loft([[.2,.54,.255,.01,.01],[.28,.5,.27,.02,.02],[.36,.54,.255,.01,.01]],'#7a1f3a',{s:5,no:1})})});
M.i_crow=()=>thing(1,k=>{k.gloss(.9,()=>{k.push([0,.45,0],[0,.5,.25]);k.loft([[0,0,-.4,.09,.09],[0,0,-.1,.12,.12],[0,0,.2,.24,.24],[0,0,.38,.42,.42],[0,0,.42,.4,.4]],'#ffcf33',{s:18,sub:3});k.gloss(.2,()=>k.disc([0,0,.41],.36,.01,'#7a4a10',{r:[PI/2,0,0],no:1,s:18}));k.disc([0,0,-.42],.12,.06,'#ff5a4a',{r:[PI/2,0,0]});k.pop();k.glow(.5,()=>{[[.5,.7,.25],[.56,.42,.35],[-.42,.86,0]].forEach((p,i)=>k.star(p,.11,['#ff5fa2','#5ce0ff','#a6ff5c'][i],{}))})})});
M.i_clover=()=>thing(1,k=>{k.gloss(.6,()=>{for(let i=0;i<4;i++){const a=TAU*i/4+.78;k.push([Math.cos(a)*.24,.55+Math.sin(a)*.24,0],[0,0,a-PI/2]);for(const s of [1,-1])k.ball([s*.095,.06,0],[.15,.18,.07],'#4fd05a',{r:[0,0,-s*.5]});k.pop()}k.loft([[0,.52,0,.03,.03],[.06,.2,0,.035,.035],[.16,-.02,0,.03,.03]],'#2f9a3e',{s:7})})});
M.i_plus=()=>thing(1,k=>{k.push([-.06,.42,0],[-.5,.3,.3]);k.gloss(.9,()=>{for(const p of [[0,0,0],[.36,.12,-.1],[-.3,.2,-.12]]){k.push(p,[PI/2-.2,0,p[0]],.95);k.loft([[0,0,-.3,0,0],[0,0,-.22,.2,.2],[0,0,0,.25,.25],[0,0,.2,.16,.16],[0,0,.31,0,0]],'#fff6e4',{s:13,sub:3});k.pop()}});k.pop();k.glow(.4,()=>{k.box([.42,.82,.2],[.17,.055,.05],'#5cf27a',{no:1});k.box([.42,.82,.2],[.055,.17,.05],'#5cf27a',{no:1})})});
M.i_bandaid=()=>thing(1,k=>{k.push([0,.45,0],[.2,.2,.6]);k.gloss(.4,()=>{k.box([0,0,0],[.6,.17,.05],'#ffb98a',{e:.35,s:14});k.box([0,0,.045],[.19,.15,.03],'#ffe2cc',{no:1});k.gloss(.8,()=>k.loft([[0,-.1,.08,.0,.0],[0,-.02,.08,.09,.03],[0,.05,.08,.11,.03],[0,.09,.08,.06,.02]],'#ff4a5a',{s:8,sub:2,no:1}))});k.pop()});
M.i_splash=()=>thing(1,k=>{k.gloss(1,()=>{k.glow(.15,()=>k.loft([[0,.0,0,.0,.0],[0,.06,0,.3,.3],[0,.3,0,.36,.36],[0,.62,0,.17,.17],[0,.98,0,0,0]],'#35b6ff',{s:16,sub:4,side:[1,0,0]}));k.ball([-.12,.36,.27],[.07,.12,.04],'#d8f6ff',{no:1});for(const [x,y,r] of [[-.45,.2,.1],[.46,.3,.12],[.38,.7,.08]])k.ball([x,y,0],[r,r*1.2,r],'#6fd0ff')})});
M.i_foot=()=>thing(1,k=>{k.push([0,0,0],[0,.3,0],.42);k.loft([[0,1.9,-.2,.6,.6,'#8290ee'],[0,1.1,0,.66,.66],[0,.45,.12,.95,.95],[0,.12,.15,1.0,1.05],[0,.0,.15,.9,.95]],'#6c7fe8',{s:18,sub:3,side:[1,0,0]});k.gloss(.7,()=>{for(const a of [-.75,-.25,.25,.75])k.ball([Math.sin(a)*.98,.2,.2+Math.cos(a)*.98],[.2,.19,.2],'#fff3d4',{s:9,no:1})});k.pop()});

// ================= THE WORLD =================
const prop=(q,fn)=>{const k=new Kit(q||.7);k.gl=.08;fn(k);return k.done()};
const leaf=(k,p,r,a,b)=>k.ball(p,r,a,{to:b,s:Math.round(12*k.q)+2});
M.tree=()=>prop(.8,k=>{k.loft([[0,0,0,.3,.3],[0,.25,0,.17,.17],[.03,.9,0,.14,.14],[0,1.3,0,.18,.18]],'#9a6a3e',{s:8,sub:2,side:[1,0,0]});leaf(k,[0,1.85,0],[.95,.75,.9],'#8ddb4f','#3f9a3a');leaf(k,[-.5,1.6,.3],[.55,.48,.52],'#7ed048','#36893a');leaf(k,[.55,1.65,.2],[.55,.5,.55],'#86d64c','#3a9038');leaf(k,[.1,2.4,-.05],[.6,.5,.58],'#a4e860','#56b044');for(const p of [[-.4,1.95,.78],[.5,2.1,.7],[.05,1.55,.88],[-.75,1.55,.62],[.85,1.6,.6]])k.gloss(.8,()=>k.ball(p,.1,'#ff5040',{s:7,no:1}))});
M.pine=()=>prop(.8,k=>{k.tube([0,0,0],[0,.6,0],.17,.13,'#7a5236',{s:7});const L=(y,r,h,a)=>{k.loft([[0,y,0,r*.55,r*.55,'#1d5c48'],[0,y+.02,0,r,r],[0,y+h*.45,0,r*.55,r*.55],[0,y+h,0,0,0]],a,{s:11,sub:2,side:[1,0,0]})};L(.4,.95,1.0,'#2b8560');L(.95,.76,.95,'#35986a');L(1.5,.55,.95,'#44ac74')});
M.snowpine=()=>prop(.8,k=>{k.tube([0,0,0],[0,.6,0],.17,.13,'#7a5a4a',{s:7});const L=(y,r,h)=>{k.loft([[0,y,0,r*.55,r*.55,'#2d6f74'],[0,y+.02,0,r,r,'#4aa39a'],[0,y+h*.3,0,r*.72,r*.72,'#f4fbff'],[0,y+h,0,0,0,'#ffffff']],'#fff',{s:11,sub:2,side:[1,0,0]})};L(.4,.95,1.0);L(.95,.76,.95);L(1.5,.55,.95)});
M.deadtree=()=>prop(.8,k=>{const c='#6b5478';k.loft([[0,0,0,.34,.34],[.02,.3,0,.2,.2],[-.06,.9,0,.17,.17],[.08,1.5,0,.13,.13],[-.02,1.95,.02,.07,.07],[.1,2.4,0,0,0]],c,{s:9,sub:2,side:[1,0,0]});[[[-.04,1.0,0],[-.5,1.45,.1],[-.62,1.95,.1]],[[.05,1.3,0],[.55,1.6,.12],[.85,2.0,.05]],[[.03,1.6,0],[-.3,1.95,-.1],[-.35,2.35,-.1]],[[-.42,1.38,.08],[-.8,1.5,.2],[-1.02,1.42,.24]],[[.5,1.58,.1],[.78,1.55,.28],[1.02,1.72,.34]]].forEach(b=>k.loft([[...b[0],.09,.09],[...b[1],.055,.055],[...b[2],0,0]],c,{s:6,sub:2,no:1}));
  k.gloss(.1,()=>{for(const s of [1,-1])k.ball([s*.075-.04,.98,.16],[.045,.065,.03],'#22142c',{no:1,s:6});k.ball([-.05,.78,.18],[.07,.045,.03],'#22142c',{no:1,s:7})})});
M.pumpkin=()=>prop(.75,k=>{k.gloss(.4,()=>{for(let i=0;i<8;i++){const a=TAU*(i+.5)/8;k.ball([Math.sin(a)*.2,.31,Math.cos(a)*.2],[.24,.31,.24],i%2?'#ff962e':'#f0801c',{s:9,no:i>0})}});k.loft([[0,.55,0,.07,.07],[.03,.7,0,.05,.05],[.12,.78,.03,.045,.045]],'#4a9a34',{s:6,no:1});k.loft([[.05,.62,0,.02,.02],[.32,.6,.2,.03,.03],[.5,.2,.35,.025,.025],[.75,.05,.4,.015,.015]],'#58b03e',{s:5,no:1});k.ball([.44,.36,.3],[.18,.03,.15],'#6cc44a',{r:[.3,0,-.5],no:1,s:8})});
M.jack=()=>prop(.8,k=>pumpkinHead(k,[0,.33,0],1.05,1));
M.tomb=()=>prop(.8,k=>{k.loft([[0,0,0,.4,.15],[0,.1,0,.4,.15],[0,.6,0,.37,.14],[0,.85,0,.26,.13],[0,.96,0,.0,.0]],'#b3aecb',{s:14,sub:2,side:[1,0,0]});k.box([0,.05,.02],[.52,.09,.26],'#938eae',{s:10});k.gloss(0,()=>{k.box([0,.62,.14],[.035,.14,.02],'#726c90',{no:1,s:6});k.box([0,.66,.14],[.11,.035,.02],'#726c90',{no:1,s:6})});for(const x of [-.35,.3])k.ball([x,.06,.2],[.16,.09,.12],'#7fae6a',{no:1,s:7})});
M.rock=()=>prop(.8,k=>{k.ball([0,.2,0],[.52,.36,.42],'#c2c0d2',{to:'#837f9c',s:9});k.ball([.42,.12,.18],[.26,.2,.24],'#b4b1c8',{to:'#7d7996',s:8});k.ball([-.2,.5,.05],[.2,.06,.16],'#9ccc6a',{no:1,s:7})});
M.hay=()=>prop(.9,k=>{k.push([0,.46,0],[0,0,PI/2]);k.loft([[0,-.42,0,.4,.4],[0,-.38,0,.46,.46],[0,.38,0,.46,.46],[0,.42,0,.4,.4]],'#f2cf62',{sub:1,s:16,side:[1,0,0]});for(const s of [1,-1])for(const r of [.12,.24,.35])k.loft(Array.from({length:9},(_,i)=>[Math.cos(i/8*TAU)*r,s*.425,Math.sin(i/8*TAU)*r,.016,.016]),'#c99a34',{sub:1,s:4,no:1});for(const y of [-.18,.18])k.disc([0,y,0],.468,.03,'#d85a3a',{no:1,s:16});k.pop();for(const x of [-.4,.1,.42])k.loft([[x,.05,.42,.05,.05],[x+.12,.03,.64,0,0]],'#f2cf62',{sub:1,s:4,no:1})});
M.sunflower=()=>prop(.7,k=>{k.loft([[0,0,0,.05,.05],[.04,.5,0,.045,.045],[0,1.02,.02,.045,.045]],'#4fa83a',{s:6,sub:2});for(const s of [1,-1])k.loft([[0,.42,0,.02,.02],[s*.2,.55,.05,.1,.03],[s*.36,.5,.1,0,0]],'#62bf46',{s:6,no:1});k.push([0,1.1,.06],[-.35,0,0]);for(let i=0;i<12;i++){const a=TAU*i/12;k.loft([[Math.cos(a)*.14,Math.sin(a)*.14,0,.05,.02],[Math.cos(a)*.28,Math.sin(a)*.28,.03,.07,.025],[Math.cos(a)*.42,Math.sin(a)*.42,0,0,0]],'#ffd22e',{sub:1,s:5,no:1,side:[-Math.sin(a),Math.cos(a),0]})}k.ball([0,0,.03],[.18,.18,.08],'#8a5524');k.pop()});
M.flower=()=>prop(.5,k=>{[[0,0,.26,'#ff7ab8'],[.22,.1,.2,'#ffffff'],[-.16,.18,.18,'#ffd84a']].forEach(([x,z,h,c])=>{k.tube([x,0,z],[x,h,z],.018,.015,'#58b947',{s:4,no:1});for(let i=0;i<5;i++){const a=TAU*i/5;k.ball([x+Math.cos(a)*.065,h+.02,z+Math.sin(a)*.065],[.05,.025,.05],c,{s:5,no:1})}k.ball([x,h+.04,z],.035,'#ffb81a',{s:5,no:1})})});
const tuft=(a,b,n)=>()=>prop(.5,k=>{for(let i=0;i<n;i++){const an=i*2.4,r=.05+.14*(i/n),h=.24+.16*((i*7)%5)/5,x=Math.cos(an)*r,z=Math.sin(an)*r;k.loft([[x,0,z,.045,.02,a],[x*1.6,h*.6,z*1.6,.032,.016,b],[x*2.6,h,z*2.6-.03,0,0,b]],a,{sub:1,s:4,no:1})}});
M.grass=tuft('#4c9c3c','#9ce056',7);M.grassd=tuft('#2c6a58','#5cba84',7);M.grassp=tuft('#54487e','#9a86cc',7);M.grasso=tuft('#96703a','#e6b24e',7);
M.mushroom=()=>prop(.75,k=>{[[0,0,1],[.36,.12,.58],[-.26,.2,.45]].forEach(([x,z,s])=>{k.push([x,0,z],[0,0,x*.3],s);k.loft([[0,0,0,.13,.13],[0,.25,0,.09,.09],[0,.42,0,.11,.11]],'#fff3e0',{s:8,sub:2,side:[1,0,0]});k.gloss(.6,()=>k.loft([[0,.34,0,.12,.12,'#ffd9c4'],[0,.36,0,.36,.36],[0,.5,0,.33,.33],[0,.66,0,.17,.17],[0,.7,0,0,0]],'#f2453c',{s:12,sub:2,side:[1,0,0]}));for(const p of [[.12,.62,.16],[-.2,.52,.18],[.24,.48,.2],[-.02,.54,.31]])k.ball(p,[.06,.045,.05],'#ffffff',{no:1,s:6});k.pop()})});
M.glowshroom=()=>prop(.75,k=>{[[0,0,1],[.32,.14,.62],[-.24,.2,.5]].forEach(([x,z,s])=>{k.push([x,0,z],[0,0,-x*.4],s);k.loft([[0,0,0,.1,.1],[0,.3,0,.07,.07],[0,.5,0,.09,.09]],'#c8f4e8',{s:7,sub:2,side:[1,0,0]});k.glow(.55,()=>k.loft([[0,.42,0,.1,.1,'#1f8a9a'],[0,.44,0,.34,.34,'#3fe8d0'],[0,.62,0,.24,.24,'#58f0ff'],[0,.76,0,0,0,'#c4fff4']],'#3fe8d0',{s:11,sub:2,side:[1,0,0]}));k.pop()})});
M.fence=()=>prop(.7,k=>{for(const x of [-.75,0,.75]){k.loft([[x,0,0,.09,.05],[x,.62,0,.09,.05],[x,.76,0,0,0]],'#fff1dc',{sub:1,s:8,side:[1,0,0]})}for(const y of [.24,.5])k.box([0,y,-.03],[1.0,.055,.035],'#f2dcb8',{s:8})});
M.ironfence=()=>prop(.7,k=>{k.gloss(.5,()=>{for(let i=-3;i<=3;i++){const x=i*.28;k.tube([x,0,0],[x,.8,0],.03,.03,'#4a4468',{s:5});k.loft([[x,.78,0,.0,.0],[x,.86,0,.055,.055],[x,1.0,0,0,0]],'#4a4468',{sub:1,s:5,no:1})}for(const y of [.2,.66])k.tube([-.98,y,0],[.98,y,0],.028,.028,'#5a5480',{s:5})})});
M.lamp=()=>prop(.8,k=>{k.gloss(.5,()=>{k.loft([[0,0,0,.2,.2],[0,.12,0,.12,.12],[0,.2,0,.06,.06],[0,1.6,0,.05,.05],[0,1.95,.12,.045,.045],[0,2.02,.38,.04,.04],[0,1.92,.5,.03,.03]],'#4e4672',{s:8,sub:2});k.loft([[0,1.92,.5,.05,.05],[0,1.84,.5,.17,.17],[0,1.8,.5,.17,.17]],'#4e4672',{sub:1,s:8,side:[1,0,0]});k.disc([0,1.46,.5],.13,.03,'#4e4672')});k.glow(1,()=>k.loft([[0,1.8,.5,.13,.13],[0,1.65,.5,.15,.15],[0,1.48,.5,.1,.1]],'#ffd86a',{s:10,sub:2,side:[1,0,0],no:1}))});
M.corn=()=>prop(.65,k=>{[[-.22,0,1],[.2,.12,.9],[0,-.2,1.08]].forEach(([x,z,s],j)=>{k.push([x,0,z],[0,j*1.9,(j-1)*.07],s);k.loft([[0,0,0,.055,.055],[0,1.5,0,.035,.035],[0,1.75,0,0,0]],'#8fae3e',{s:6,sub:1});for(let i=0;i<5;i++){const a=i*2.5,y=.25+i*.25;k.loft([[0,y,0,.03,.02],[Math.cos(a)*.3,y+.24,Math.sin(a)*.3,.075,.02],[Math.cos(a)*.56,y-.02,Math.sin(a)*.56,0,0]],i%2?'#a8c04a':'#c0a03e',{sub:2,s:5,no:1})}k.ball([.08,.95,.06],[.07,.17,.07],'#ffcf3a',{r:[0,0,-.3],s:7});k.pop()})});
M.scarecrow=()=>prop(.8,k=>{k.tube([0,0,0],[0,1.7,0],.06,.06,'#8a5e38',{s:6});k.tube([-.85,1.2,0],[.85,1.2,0],.05,.05,'#8a5e38',{s:6});k.loft([[0,.6,0,.34,.2],[0,.95,0,.3,.2],[0,1.3,0,.26,.18],[0,1.38,0,.1,.1]],'#d8483c',{s:12,sub:2,side:[1,0,0]});for(const s of [1,-1]){k.loft([[s*.2,1.24,0,.13,.13],[s*.7,1.2,0,.12,.12]],'#d8483c',{sub:1,s:8,side:[0,0,1]});for(let i=0;i<4;i++)k.loft([[s*.7,1.2,0,.04,.04],[s*.95,1.12+i*.06,(i-1.5)*.08,0,0]],'#f2cf62',{sub:1,s:4,no:1})}k.box([.1,.95,.19],[.09,.09,.02],'#4f8ae0',{no:1,s:6});k.ball([0,1.62,.02],[.24,.25,.23],'#f0d49a');for(const s of [1,-1])k.ball([s*.09,1.66,.23],.035,'#3a2414',{no:1,s:6});k.loft([[-.12,1.54,.21,.012,.012],[0,1.49,.24,.018,.018],[.12,1.54,.21,.012,.012]],'#3a2414',{s:5,no:1});k.ball([0,1.6,.25],[.035,.03,.06],'#ff8a2a',{no:1,s:6});k.push([0,1.8,0],[-.1,0,.1]);k.disc([0,0,0],.38,.03,'#b8803e',{s:14});k.loft([[0,0,0,.22,.22],[0,.2,0,.17,.17],[0,.36,-.04,.05,.05]],'#c89048',{s:11,sub:2,side:[1,0,0]});k.pop()});
M.goal=()=>prop(.9,k=>{k.gloss(.8,()=>{const c='#f0403c';for(const s of [1,-1]){k.tube([s*1.1,0,.3],[s*1.1,1.15,.3],.06,.06,c,{s:7});k.loft([[s*1.1,1.15,.3,.045,.045],[s*1.0,.95,-.3,.04,.04],[s*.95,0,-.6,.04,.04]],'#ffffff',{sub:2,s:6})}k.tube([-1.12,1.16,.3],[1.12,1.16,.3],.06,.06,c,{s:7});k.loft([[-1.0,.04,-.55,.04,.04],[0,.04,-.7,.04,.04],[1.0,.04,-.55,.04,.04]],'#ffffff',{sub:3,s:6})});k.gloss(0,()=>{for(let i=-5;i<=5;i++)k.loft([[i*.2,1.12,.26,.011,.011],[i*.185,.9,-.3,.011,.011],[i*.175,.04,-.62,.011,.011]],'#f4f8ff',{sub:2,s:3,no:1});for(const [y,z] of [[.95,-.2],[.7,-.39],[.45,-.47],[.2,-.55]])k.tube([-1.0,y,z],[1.0,y,z],.011,.011,'#f4f8ff',{s:3,no:1})})});
M.boards=()=>prop(.7,k=>{k.gloss(.7,()=>{k.box([0,.36,0],[1.1,.36,.07],'#ffffff',{e:.12});k.box([0,.72,0],[1.12,.045,.09],'#2f6ae0',{e:.2,no:1});k.box([0,.07,.02],[1.11,.07,.075],'#ffd23b',{e:.15,no:1})})});
M.snowman=()=>prop(.8,k=>{k.gl=.3;k.ball([0,.38,0],[.45,.42,.43],'#ffffff',{to:'#d4e4ff'});k.ball([0,.95,0],[.33,.31,.32],'#ffffff',{to:'#dce9ff'});k.ball([0,1.38,.02],[.25,.24,.24],'#ffffff');for(const s of [1,-1])k.ball([s*.085,1.44,.235],.034,'#22202c',{no:1,s:6});k.loft([[0,1.36,.24,.05,.05],[0,1.33,.52,0,0]],'#ff8a2a',{sub:1,s:7,no:1});k.gloss(.3,()=>{k.disc([0,1.17,0],.27,.055,'#f0403c',{no:1});k.loft([[.12,1.14,.24,.06,.03],[.17,.86,.32,.07,.03]],'#f0403c',{sub:1,s:6,no:1});k.loft([[0,1.5,0,.25,.25],[0,1.66,0,.2,.2],[0,1.75,0,0,0]],'#2f6ae0',{s:12,sub:2,side:[1,0,0]});k.ball([0,1.78,0],.075,'#ffffff',{s:7})});for(const s of [1,-1])k.loft([[s*.28,1.02,0,.03,.03],[s*.62,1.2,.06,.025,.025],[s*.75,1.42,.08,0,0]],'#7a5236',{sub:1,s:5,no:1})});
M.cauldron=()=>prop(.9,k=>{for(let i=0;i<5;i++){const a=TAU*i/5;k.tube([Math.cos(a)*.7,.05,Math.sin(a)*.7],[Math.cos(a+2.6)*.3,.12,Math.sin(a+2.6)*.3],.08,.07,'#7a5236',{s:6})}k.gloss(.7,()=>{k.loft([[0,.12,0,.2,.2],[0,.18,0,.42,.42],[0,.5,0,.58,.58],[0,.78,0,.46,.46],[0,.86,0,.52,.52],[0,.9,0,.44,.44]],'#3c3654',{s:18,sub:2,side:[1,0,0]})});k.glow(.85,()=>{k.disc([0,.86,0],.44,.02,'#8dff4a',{no:1,s:16});for(const p of [[.12,.92,.1,.12],[-.18,.9,.04,.09],[.02,.93,-.18,.08],[-.05,1.12,.05,.05],[.2,1.2,-.05,.04]])k.ball(p.slice(0,3),p[3],'#c8ff7a',{no:1,s:8})})});
M.coop=()=>prop(1,k=>{for(const [x,z] of [[-1,-.7],[1,-.7],[-1,.7],[1,.7]])k.tube([x,0,z],[x,.5,z],.09,.09,'#b9854e',{s:6});k.box([0,1.05,0],[1.15,.62,.85],'#ee5040',{e:.09,to:'#c93a30'});for(let i=-4;i<=4;i++)k.box([i*.25,1.05,.86],[.012,.58,.012],'#b83228',{no:1,s:6});
  // roof
  const roof=(s)=>{k.push([s*.66,1.98,0],[0,0,-s*.72]);k.box([0,0,0],[.86,.07,1.08],'#5d4a86',{e:.12,s:14});for(let i=-1;i<=1;i++)k.box([.02+i*.5,.07,0],[.03,.03,1.08],'#7a63aa',{no:1,s:8});k.pop()};k.loft([[0,1.6,.8,1.08,.06],[0,2.3,.8,.12,.06]],'#ee5040',{sub:1,s:8,side:[1,0,0]});roof(1);roof(-1);
  k.disc([0,1.0,.87],.33,.03,'#fff1dc',{r:[PI/2,0,0]});k.box([0,.72,.87],[.33,.28,.03],'#fff1dc',{e:.1});k.gloss(0,()=>{k.disc([0,1.0,.9],.25,.02,'#3a1e2a',{r:[PI/2,0,0],no:1});k.box([0,.74,.9],[.25,.27,.02],'#3a1e2a',{e:.1,no:1})});k.push([0,.25,1.35],[.52,0,0]);k.box([0,0,0],[.27,.03,.62],'#d8a060',{e:.12});for(let i=-2;i<=2;i++)k.box([0,.05,i*.22],[.26,.025,.03],'#b9854e',{no:1,s:6});k.pop();
  for(const s of [1,-1]){k.box([s*.75,1.15,.87],[.17,.17,.03],'#fff1dc',{e:.12});k.glow(.7,()=>k.box([s*.75,1.15,.89],[.12,.12,.02],'#ffe07a',{e:.12,no:1}))}k.gloss(.8,()=>{k.tube([0,2.55,.0],[0,3.0,0],.03,.03,'#5d4a86',{s:5});k.star([0,3.1,0],.2,'#ffd23b',{})})});
M.hut=()=>prop(1,k=>{k.loft([[0,0,0,1.05,.95],[0,.6,0,.9,.82],[.04,1.4,0,1.02,.95]],'#8a6aa8',{s:13,sub:2,side:[1,0,0]});k.gloss(.2,()=>{k.loft([[.04,1.25,0,1.0,.9,'#33264e'],[.04,1.3,0,1.5,1.4],[.0,1.75,0,1.0,.95],[-.08,2.5,0,.45,.45],[.1,3.1,-.05,.16,.16],[.42,3.4,-.05,0,0]],'#4c3a78',{s:16,sub:3,side:[1,0,0]});k.loft([[-.02,1.78,0,1.0,.95],[-.05,1.98,0,.83,.8]],'#b56ae8',{sub:1,s:16,no:1});k.gloss(1,()=>k.box([-.02,1.86,.92],[.2,.17,.04],'#ffd23b',{r:[-.6,0,0]}))});k.box([0,.5,.9],[.33,.5,.06],'#6b4226',{e:.3});k.gloss(1,()=>k.ball([.2,.5,.97],.05,'#ffd23b',{no:1,s:6}));for(const s of [1,-1])k.glow(.95,()=>k.disc([s*.62,.85,.72],.19,.03,'#c8ff5a',{r:[PI/2,0,0],no:1,s:12}));for(const [x,z] of [[1.05,.8],[-1.1,.75]]){k.push([x,0,z],[0,x*.3,0],.62);pumpkinHead(k,[0,.33,0],1,1);k.pop()}});
M.stump=()=>prop(.7,k=>{k.loft([[0,0,0,.46,.46],[0,.12,0,.34,.34],[0,.38,0,.32,.32]],'#8a5e3c',{s:11,sub:2,side:[1,0,0]});k.disc([0,.385,0],.3,.02,'#e8c48a',{no:1});k.disc([0,.392,0],.17,.02,'#c89a5c',{no:1})});
M.web=()=>prop(.7,k=>{for(const s of [1,-1]){k.loft([[s*.95,0,0,.13,.13],[s*.9,.8,0,.09,.09],[s*1.0,1.7,0,.07,.07],[s*.9,2.1,0,0,0]],'#5a4a68',{s:7,sub:2,side:[1,0,0]})}k.gloss(.6,()=>k.glow(.25,()=>{const c=[0,1.05,0];for(let i=0;i<8;i++){const a=TAU*i/8+.2,e=[Math.cos(a)*.88,1.05+Math.sin(a)*.78,0];k.tube(c,e,.014,.014,'#f4f0ff',{s:3,no:1})}for(const r of [.22,.42,.62,.8])k.loft(Array.from({length:9},(_,i)=>{const a=TAU*i/8+.2;return[Math.cos(a)*.88*r,1.05+Math.sin(a)*.78*r,0,.011,.011]}),'#f4f0ff',{sub:1,s:3,no:1,side:[0,0,1]})}))});
M.lily=()=>prop(.6,k=>{for(const [x,z,r] of [[0,0,.42],[.6,.25,.28],[-.4,.45,.24]]){k.disc([x,.02,z],r,.02,'#4cc46a',{s:12,no:1})}k.gloss(.5,()=>{for(let i=0;i<7;i++){const a=TAU*i/7;k.loft([[0,.05,0,.03,.03],[Math.cos(a)*.13,.14,Math.sin(a)*.13,.05,.025],[Math.cos(a)*.2,.26,Math.sin(a)*.2,0,0]],'#ff9ad0',{sub:1,s:5,no:1})}k.ball([0,.12,0],.06,'#ffe066',{no:1,s:6})})});
M.reeds=()=>prop(.6,k=>{for(let i=0;i<6;i++){const a=i*2.4,r=.08+i*.035,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.8+((i*5)%4)*.14;k.loft([[x,0,z,.025,.025],[x*1.4,h,z*1.4,.015,.015]],'#5aa858',{sub:1,s:4,no:1});if(i%2)k.ball([x*1.4,h,z*1.4],[.05,.15,.05],'#8a5a34',{s:6,no:1})}});
M.bones=()=>prop(.6,k=>{k.gl=.4;for(const [a,x] of [[.5,-.1],[-.6,.15]]){k.push([x,.07,0],[0,a,0]);k.tube([-.26,0,0],[.26,0,0],.045,.045,'#fff6e0',{s:6});for(const s of [1,-1])for(const t of [1,-1])k.ball([s*.29,0,t*.05],.062,'#fff6e0',{s:6,no:1});k.pop()}});
BT.models=M;
})();
