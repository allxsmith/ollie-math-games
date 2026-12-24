/* Battle mode, part 6: bars, buttons and cards, drawn on a canvas above the 3D view. */
(function(){
'use strict';
const BT=window.BT,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>1-Math.pow(1-clamp(t,0,1),3),back=t=>{t=clamp(t,0,1)-1;return t*t*(2.7*t+1.7)+1};
const FONT='"Baloo 2","Arial Rounded MT Bold",system-ui,sans-serif',INK='#2a1838',CREAM='#fff6e0';
const clock=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
class UI{
  constructor(b){this.b=b;this.cv=b.hudc;this.x=this.cv.getContext('2d');this.view=null;this.btn=[];this.f=-1;this.t=0;this.hp=1;this.xp=0;this.touch=matchMediaSafe('(pointer:coarse)');this.bind();this.layout()}
  layout(){this.stk=null;const w=this.b.W,h=this.b.H;this.W=w;this.H=h;this.p=h>w;this.k=this.p?clamp(w/500,.72,1.15):clamp(h/760,.66,1.15);this.dirty=1}
  // ---------- drawing helpers ----------
  rr(x,y,w,h,r){const c=this.x;r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
  box(x,y,w,h,r,fill,edge,drop){const c=this.x;if(drop){this.rr(x,y+drop,w,h,r);c.fillStyle=edge||INK;c.fill()}this.rr(x,y,w,h,r);c.fillStyle=fill;c.fill()}
  font(s,w){this.x.font=(w||800)+' '+Math.round(s)+'px '+FONT}
  text(t,x,y,s,col,o){o=o||{};if(o.line)return this.sticker(String(t),x,y,s,col,o);const c=this.x;this.font(s,o.w);c.textAlign=o.al||'center';c.textBaseline='middle';if(o.max){let q=s;while(c.measureText(t).width>o.max&&q>11){q-=1;this.font(q,o.w)}}if(o.line!==0&&o.line!=null){c.lineJoin='round';c.lineWidth=o.line;c.strokeStyle=o.lc||INK;c.strokeText(t,x,y)}c.fillStyle=col;c.fillText(t,x,y);return c.measureText(t).width}
  // outlined words are the slowest thing to draw, so each one is drawn once and then stamped
  sticker(t,x,y,s,col,o){
    const c=this.x,u=this.b.ud||1,S=this.stk||(this.stk=new Map()),key=[t,Math.round(s),col,Math.round(o.line*2),o.lc,o.w,o.max&&Math.round(o.max),u].join('|');let p=S.get(key);
    if(!p){this.font(s,o.w);let q=Math.round(s),w=c.measureText(t).width;while(o.max&&w>o.max&&q>11){q--;this.font(q,o.w);w=c.measureText(t).width}
      const m=o.line/2+3,cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil((w+m*2)*u));cv.height=Math.ceil((q*1.5+m*2)*u);const d=cv.getContext('2d');d.scale(u,u);d.font=c.font;d.textAlign='left';d.textBaseline='middle';d.lineJoin='round';d.lineWidth=o.line;d.strokeStyle=o.lc||INK;const h=q*.75+m;d.strokeText(t,m,h);d.fillStyle=col;d.fillText(t,m,h);
      p={cv,w,m,h};if(S.size>150)S.delete(S.keys().next().value)}else S.delete(key);
    S.set(key,p);const l=x-(o.al==='left'?0:o.al==='right'?p.w:p.w/2)-p.m;c.drawImage(p.cv,Math.round(l*u)/u,Math.round((y-p.h)*u)/u,p.cv.width/u,p.cv.height/u);return p.w}
  wrap(t,x,y,s,col,max,o){o=o||{};const c=this.x;this.font(s,o.w||700);const ws=String(t).split(' '),L=[];let l='';for(const w of ws){const n=l?l+' '+w:w;if(c.measureText(n).width>max&&l){L.push(l);l=w}else l=n}L.push(l);const lh=s*1.18;L.forEach((q,i)=>this.text(q,x,y+i*lh,s,col,Object.assign({w:700},o)));return L.length*lh}
  icon(n,x,y,s){const i=this.b.icon(n,s>150?256:s>60?160:96);this.x.drawImage(i,x-s/2,y-s/2,s,s)}
  star(x,y,r,col,rot){const c=this.x;c.beginPath();for(let i=0;i<10;i++){const a=(rot||0)-Math.PI/2+i*Math.PI/5,q=i%2?r*.5:r;c.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fillStyle=col;c.fill()}
  rays(x,y,r,col,n,sp){const c=this.x;c.save();c.translate(x,y);c.rotate(this.t*(sp||.3));c.fillStyle=col;for(let i=0;i<n;i++){c.rotate(TAU/n);c.beginPath();c.moveTo(0,0);c.lineTo(-r*Math.tan(Math.PI/n/2)*1.1,-r);c.lineTo(r*Math.tan(Math.PI/n/2)*1.1,-r);c.closePath();c.fill()}c.restore()}
  button(id,x,y,w,h,label,fn,o){o=o||{};const i=this.btn.length,f=this.f===i&&!this.touch,dn=this.down===id,c=this.x,k=this.k;const col=o.col||'#ffcf33',ed=o.edge||'#c98a10',d=Math.max(4,6*k);this.box(x,y+(dn?d*.6:0),w,h,o.r||h*.36,col,ed,dn?d*.4:d);if(f){this.rr(x-4,y-4,w+8,h+d+8,(o.r||h*.36)+4);c.lineWidth=4;c.strokeStyle='#ffffff';c.stroke()}if(label)this.text(label,x+w/2,y+h/2+1+(dn?d*.6:0),o.s||h*.46,o.ink||INK,{max:w-16});this.btn.push({id,x,y,w,h:h+d,fn});return i}
  dim(a){const c=this.x;c.fillStyle='rgba(24,12,48,'+a+')';c.fillRect(0,0,this.W,this.H)}
  // ---------- views ----------
  show(v,d){this.view=v;this.d=d||{};this.vt=0;this.f=0;this.down=null;this.armed=false;if(v==='heroes'){const s=this.b.o.lastHero;this.sel=s&&BT.HEROES[s]&&this.open(s)?s:'rooster'}if(v==='resume')this.sel=this.b.o.save.hero;this.b.hudRes()}
  hide(){this.view=null;this.btn=[];this.f=-1;this.b.hudRes()}
  open(h){return this.b.sandbox||(this.b.o.stars||0)>=BT.HEROES[h].stars}
  loading(p){const c=this.x,u=this.b.ud;c.setTransform(u,0,0,u,0,0);const g=c.createLinearGradient(0,0,0,this.H);g.addColorStop(0,'#5b3fa8');g.addColorStop(1,'#2a1a5e');c.fillStyle=g;c.fillRect(0,0,this.W,this.H);const w=Math.min(420,this.W*.7),y=this.H*.55,k=this.k;this.t+=.016;this.text('Chickens vs Witches',this.W/2,y-80*k,Math.min(64*k,this.W*.105),'#ffe14a',{line:10});this.text('Waking up the flock…',this.W/2,y-22*k,24*k,'#ffffff');this.box(this.W/2-w/2,y+12,w,24,12,'rgba(0,0,0,.35)');this.box(this.W/2-w/2+4,y+16,Math.max(16,(w-8)*p),16,8,'#8dff6a')}
  draw(dt){
    this.t+=dt;this.vt=(this.vt||0)+dt;const play=!this.view;if(play){this.hs=(this.hs||0)+dt;if(this.hs<(this.b.ptr?.03:.045)&&!this.dirty)return;dt=this.hs;this.hs=0;this.dirty=0}
    const c=this.x,u=this.b.ud;c.setTransform(u,0,0,u,0,0);c.clearRect(0,0,this.W,this.H);c.lineJoin='round';this.btn=[];
    if(this.b.g)this.hud(dt);if(this.view)this['v_'+this.view]();
  }
  hud(dt){
    const b=this.b,g=b.g,c=this.x,k=this.k,W=this.W,H=this.H,m=10*k,calm=!this.view;
    // level bar along the top
    const xh=16*k;this.xp+=(g.xp/g.need-this.xp)*Math.min(1,dt*12);c.fillStyle='rgba(24,12,48,.72)';c.fillRect(0,0,W,xh);const lg=c.createLinearGradient(0,0,W,0);lg.addColorStop(0,'#ffd83d');lg.addColorStop(.6,'#ff9a3d');lg.addColorStop(1,'#ff5fa2');c.fillStyle=lg;c.fillRect(0,2,W*clamp(this.xp,0,1),xh-4);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(0,3,W*clamp(this.xp,0,1),3*k);
    // portrait, health and stamina
    const R=36*k,px=m+R,py=xh+m+R,bw=Math.min(230*k,W*.34);c.beginPath();c.arc(px,py,R,0,TAU);c.fillStyle=g.hurtT>.1?'#ff6a6a':'#ffe9b0';c.fill();c.save();c.beginPath();c.arc(px,py,R-2,0,TAU);c.clip();this.icon('h_'+g.hero,px,py+R*.12,R*2.05);c.restore();c.beginPath();c.arc(px,py,R,0,TAU);c.lineWidth=4*k;c.strokeStyle=INK;c.stroke();
    const hx=px+R*.82,hy=py-R*.72,hh=25*k;this.hp+=(g.hp/g.maxHp-this.hp)*Math.min(1,dt*9);this.rr(hx,hy,bw,hh,hh/2);c.fillStyle=INK;c.fill();const p=clamp(g.hp/g.maxHp,0,1),q=clamp(Math.max(this.hp,p),0,1);const bar=(f,col)=>{if(f<=.01)return;this.rr(hx+3,hy+3,Math.max(hh-6,(bw-6)*f),hh-6,hh/2-3);c.fillStyle=col;c.fill()};bar(q,'#ffffff');bar(p,p>.5?'#5fdc5a':p>.25?'#ffc02e':'#ff4d5e');c.fillStyle='rgba(255,255,255,.3)';this.rr(hx+8*k,hy+5*k,Math.max(0,(bw-16*k)*p),4*k,2*k);c.fill();this.text(Math.ceil(g.hp)+'/'+Math.round(g.maxHp),hx+bw/2,hy+hh/2+1,16*k,'#fff',{line:3.5*k});
    const sy=hy+hh+4*k,sw=bw*.8,sh=13*k,f=clamp(g.sta/g.maxSta,0,1);this.rr(hx+2*k,sy,sw,sh,sh/2);c.fillStyle=INK;c.fill();if(f>.03){this.rr(hx+2*k+2.5,sy+2.5,Math.max(sh-5,(sw-5)*f),sh-5,sh/2-2.5);c.fillStyle=g.sta<30?'#8a94b8':'#4fc8ff';c.fill()}
    c.beginPath();c.arc(px+R*.66,py+R*.72,15*k,0,TAU);c.fillStyle='#ff5fa2';c.fill();c.lineWidth=3*k;c.strokeStyle=INK;c.stroke();this.text(String(g.lv),px+R*.66,py+R*.72+1,18*k,'#fff');
    // what he is carrying
    const is=30*k,iy=py+R+20*k;let ix=m+is/2;const chip=(id,lv,sup,w)=>{const d=(w?BT.WEPS:BT.PERKS)[id];this.rr(ix-is/2,iy-is/2,is,is,8*k);c.fillStyle=sup?'#ffd23b':w?'rgba(42,24,56,.78)':'rgba(42,24,56,.5)';c.fill();this.icon(d.icon,ix,iy,is*.94);const mx=w?BT.MAXW:d.max;for(let i=0;i<mx;i++){c.fillStyle=i<lv?(sup?'#ff5fa2':'#ffe14a'):'rgba(255,255,255,.3)';c.fillRect(ix-is/2+2+i*(is-4)/mx,iy+is/2+2*k,(is-4)/mx-1.4,3.2*k)}ix+=is+5*k};
    for(const id in g.weps)chip(id,g.weps[id],g.sup[id],1);if(this.p||W<700){ix=m+is/2;const y=iy;c.save();c.translate(0,is+10*k);for(const id in g.perks)chip(id,g.perks[id],0,0);c.restore()}else{ix+=8*k;for(const id in g.perks)chip(id,g.perks[id],0,0)}
    // clock in the middle
    const cx=this.p?W-m-150*k:W/2,cy=xh+m+22*k,left=g.left<1e8,low=left&&g.left<10&&b.mode==='play',cs=(low?44+4*Math.sin(this.t*9):40)*k;const cxx=this.p?W/2+30*k:cx;this.text(left?clock(g.left):clock(g.t),cxx,cy,cs,low?'#ff8a7a':'#ffffff',{line:8*k});this.text(left?'Night '+Math.floor(g.t/60)+':'+String(Math.floor(g.t%60)).padStart(2,'0'):b.sandbox?'Test drive':b.o.best?'Best '+clock(b.o.best):'Keep going!',cxx,cy+29*k,16*k,'#ffe9b0',{line:4*k});
    // baddies poofed, pause, sound
    const s=Math.max(44,46*k);let rx=W-m-s;const by=xh+m;if(b.mode==='play'&&calm){this.btn.length=0;this.button('pause',rx,by,s,s,'',()=>b.pause(),{r:14*k,col:CREAM,edge:'#c4a574'});c.fillStyle=INK;c.fillRect(rx+s*.32,by+s*.28,s*.12,s*.44);c.fillRect(rx+s*.56,by+s*.28,s*.12,s*.44);rx-=s+9*k}
    if(!this.p||W>520){this.icon('witch',W-m-s-16*k-(this.p?0:0)-14*k,by+s/2,42*k);this.text(String(g.kills),W-m-s-52*k,by+s/2+2,26*k,'#fff',{al:'right',line:6*k})}else{this.icon('witch',W-m-16*k,by+s+26*k,32*k);this.text(String(g.kills),W-m-34*k,by+s+27*k,21*k,'#fff',{al:'right',line:5*k})}
    // boss
    const e=g.foes.find(q=>q.boss&&q.hp>0);if(e){const w=Math.min(460*k,W*.8),x=W/2-w/2,y=this.p?iy+is*1.9+34*k:cy+62*k,h=24*k;this.rr(x,y,w,h,h/2);c.fillStyle=INK;c.fill();const f=clamp(e.hp/e.max,0,1);this.rr(x+3,y+3,Math.max(h-6,(w-6)*f),h-6,h/2-3);const lg=c.createLinearGradient(x,0,x+w,0);lg.addColorStop(0,'#c77dff');lg.addColorStop(1,'#ff5fa2');c.fillStyle=lg;c.fill();this.text('The Grand Witch',W/2,y+h/2+1,16*k,'#fff',{line:4*k});this.icon('grandwitch',x,y+h/2-4*k,50*k)}
    if(calm){this.arrows();this.touchUI(dt)}
    // big messages
    const M=b.msg;if(M&&calm){M.n+=dt;if(M.n>M.T)b.msg=null;else{const a=clamp((M.T-M.n)*4,0,1),sc=back(M.n*5),y=H*(this.p?.33:.27);c.save();c.globalAlpha=a;c.translate(W/2,y);c.scale(sc,sc);this.text(M.t,0,0,Math.min(50*k,W*.075),M.c,{line:11*k,max:W*.92});c.restore()}}
    const P=b.place;if(P&&calm){P[1]-=dt;if(P[1]<=0)b.place=null;else{c.save();c.globalAlpha=clamp(P[1]*3,0,1)*clamp((2.6-P[1])*5,0,1);this.font(24*k);const w=c.measureText(P[0]).width+46*k;this.box(W/2-w/2,H-78*k,w,42*k,21*k,'rgba(42,24,56,.8)');this.text(P[0],W/2,H-56*k,24*k,'#ffe9b0');c.restore()}}
    if(g.tutor>0&&calm){const T=['Drag anywhere to run','Your weapons fire on their own','Grab the magic potatoes to level up'];if(!this.touch)T[0]='Run with the arrow keys or WASD';const i=clamp(Math.floor((9-g.tutor)/3),0,2);c.save();c.globalAlpha=clamp(Math.min(g.tutor%3,3-g.tutor%3)*5,0,1);this.font(27*k);const w=Math.min(W-20,c.measureText(T[i]).width+56*k);this.box(W/2-w/2,H*.72,w,54*k,27*k,'rgba(42,24,56,.86)');this.text(T[i],W/2,H*.72+28*k,27*k,'#fff',{max:w-24});c.restore()}
    if(g.hurtT>.05||p<.25&&b.mode==='play'){const a=Math.max(g.hurtT*.45,p<.25?.16+.1*Math.sin(this.t*6):0),v=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.68);v.addColorStop(0,'rgba(255,60,80,0)');v.addColorStop(1,'rgba(255,50,80,'+a+')');c.fillStyle=v;c.fillRect(0,0,W,H)}
  }
  project(x,y,z){const m=this.b.R.vp;if(!m)return null;const w=m[3]*x+m[7]*y+m[11]*z+m[15];return [(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/w)/2*this.W,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2*this.H,w]}
  arrows(){const b=this.b,g=b.g,L=[];for(const d of g.drops)L.push([d,d.k==='goldegg'?'goldegg':d.k]);const e=g.foes.find(q=>q.boss&&q.hp>0);if(e)L.push([e,'grandwitch']);const k=this.k,W=this.W,H=this.H,c=this.x,m=46*k;for(const [o,i] of L.slice(0,6)){const p=this.project(o.x,.6,o.z);if(!p||p[2]<=0)continue;if(p[0]>m*.6&&p[0]<W-m*.6&&p[1]>m&&p[1]<H-m*.4)continue;const a=Math.atan2(p[1]-H/2,p[0]-W/2),x=clamp(p[0],m,W-m),y=clamp(p[1],m*3,H-m);c.save();c.translate(x,y);c.beginPath();c.arc(0,0,25*k,0,TAU);c.fillStyle='rgba(42,24,56,.82)';c.fill();c.rotate(a);c.beginPath();c.moveTo(39*k,0);c.lineTo(25*k,-11*k);c.lineTo(25*k,11*k);c.fillStyle='#ffe14a';c.fill();c.restore();this.icon(i,x,y,38*k)}}
  touchUI(dt){
    const b=this.b,g=b.g,c=this.x,k=this.k,W=this.W,H=this.H,p=b.ptr;
    if(p){const m=Math.min(64,Math.min(W,H)*.13),dx=p.x-p.ox,dy=p.y-p.oy,d=Math.hypot(dx,dy)||1,q=Math.min(d,m);c.beginPath();c.arc(p.ox,p.oy,m,0,TAU);c.fillStyle='rgba(255,255,255,.14)';c.fill();c.lineWidth=4;c.strokeStyle='rgba(255,255,255,.5)';c.stroke();c.beginPath();c.arc(p.ox+dx/d*q,p.oy+dy/d*q,m*.46,0,TAU);c.fillStyle='rgba(255,246,224,.85)';c.fill()}
    const r=Math.max(38,46*k),x=W-r-20*k,y=H-r-22*k,ok=g.sta>=30;c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=ok?'rgba(79,200,255,.92)':'rgba(120,130,160,.6)';c.fill();c.lineWidth=6*k;c.strokeStyle='rgba(42,24,56,.55)';c.stroke();c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+TAU*clamp(g.sta/g.maxSta,0,1));c.strokeStyle='#ffffff';c.stroke();this.text('Dash',x,y+(this.touch?1:-6*k),24*k,ok?INK:'#e4e6f2');if(!this.touch)this.text('Space',x,y+15*k,14*k,ok?INK:'#e4e6f2');this.dashBtn={x,y,r:r+10};
  }
  panel(w,h,o){o=o||{};const s=back(this.vt*4.2),x=(this.W-w)/2,y=(this.H-h)/2+(1-ease(this.vt*4.2))*60;this.box(x,y,w,h,26*this.k,o.fill||CREAM,'#b88a5a',8*this.k);return [x,y]}
  ribbon(t,cx,y,col,s){const k=this.k,c=this.x;this.font(s);const w=Math.min(this.W-16,c.measureText(t).width+70*k),h=s*1.5;c.fillStyle='#8a1f4a';c.beginPath();c.moveTo(cx-w/2-18*k,y+8*k);c.lineTo(cx-w/2+26*k,y+8*k);c.lineTo(cx-w/2+26*k,y+h+8*k);c.lineTo(cx-w/2-18*k,y+h+8*k);c.lineTo(cx-w/2-4*k,y+h/2+8*k);c.closePath();c.fill();c.beginPath();c.moveTo(cx+w/2+18*k,y+8*k);c.lineTo(cx+w/2-26*k,y+8*k);c.lineTo(cx+w/2-26*k,y+h+8*k);c.lineTo(cx+w/2+18*k,y+h+8*k);c.lineTo(cx+w/2+4*k,y+h/2+8*k);c.closePath();c.fill();this.box(cx-w/2,y,w,h,12*k,col||'#ff5fa2');this.text(t,cx,y+h/2+2,s,'#fff',{line:s*.16,max:w-30*k})}
  v_heroes(){
    const b=this.b,k=this.k,W=this.W,H=this.H,c=this.x,ids=Object.keys(BT.HEROES),P=this.p;const pw=P?W-20:Math.min(W*.56,680*k),ph=P?Math.min(H*.66,620*k):Math.min(H-24,660*k),x=P?10:W-pw-Math.max(14,(W*.52-pw*.86)*.3),y=P?H-ph-14:(H-ph)/2;
    this.stage=P?[.5,(y/H)*.62]:[x/2/W,.6];this.text('Who protects the coop?',P?W/2:(x)/2,P?H*.07:H*.12,Math.min(46*k,(P?W:x)*.092),'#ffe14a',{line:10*k,max:(P?W:x)-20});
    this.box(x,y,pw,ph,26*k,CREAM,'#b88a5a',8*k);const cols=3,gp=10*k,info=P?122*k:134*k,bh=62*k,cw=(pw-gp*4)/3,ch=(ph-info-bh-gp*6-6*k)/3;
    ids.forEach((id,i)=>{const h=BT.HEROES[id],op=this.open(id),q=x+gp+(i%cols)*(cw+gp),r=y+gp+Math.floor(i/cols)*(ch+gp),on=this.sel===id,fi=this.btn.length;c.save();this.rr(q,r,cw,ch,16*k);c.fillStyle=on?'#ffe08a':op?'#fffdf6':'#d9d0e4';c.fill();c.lineWidth=on?5*k:2.5*k;c.strokeStyle=on?'#ff8a1f':this.f===fi&&!this.touch?'#4fa8ff':'#e2cfa8';c.stroke();c.restore();const s=Math.min(ch*.82,cw*.72);c.save();if(!op){c.globalAlpha=.32}this.icon('h_'+id,q+cw/2,r+ch*.42,s);c.restore();
      if(op)this.text(h.name,q+cw/2,r+ch-14*k,18*k,INK,{max:cw-8});else{const w=78*k;this.box(q+cw/2-w/2,r+ch*.42-16*k,w,32*k,16*k,'#4b3a7a');this.star(q+cw/2-20*k,r+ch*.42,10*k,'#ffe14a');this.text(String(h.stars),q+cw/2+12*k,r+ch*.42+1,21*k,'#fff')}
      this.btn.push({id:'h'+id,x:q,y:r,w:cw,h:ch,fn:()=>{if(op){this.sel=id;BT.sound&&BT.sound.play('pick')}else{this.nope=[h.stars,2.4]}}})});
    const h=BT.HEROES[this.sel],iy=y+ph-bh-info-gp*1.6,w=BT.WEPS[h.wep];this.box(x+gp,iy,pw-gp*2,info,16*k,'#f3e2bd');this.icon(w.icon,x+gp+56*k,iy+info/2,94*k);const tx=x+gp+112*k,tw=pw-gp*2-124*k;this.text(h.name,tx,iy+25*k,27*k,INK,{al:'left',max:tw});this.text(w.name+': '+w.tip.charAt(0).toLowerCase()+w.tip.slice(1),tx,iy+58*k,18*k,'#5a4468',{al:'left',max:tw,w:700});this.text(h.perk,tx,iy+88*k,18*k,'#c2410c',{al:'left',max:tw,w:700});
    this.button('go',x+gp,y+ph-bh-gp-4*k,pw-gp*2,bh,'Let’s go!',()=>b.begin(this.sel),{col:'#6fdc4a',edge:'#3a9a26',s:32*k});
    if(this.nope){this.nope[1]-=.016;if(this.nope[1]<=0)this.nope=null;else{const t='Earn '+this.nope[0]+' stars on the fraction planets to unlock!';this.font(22*k);const w2=Math.min(W-16,c.measureText(t).width+40*k);this.box(W/2-w2/2,H*.46,w2,52*k,26*k,'#4b3a7a',INK,5*k);this.text(t,W/2,H*.46+27*k,22*k,'#ffe14a',{max:w2-24})}}
  }
  v_resume(){
    const b=this.b,k=this.k,s=b.o.save,w=Math.min(560*k,this.W-24),h=Math.min(430*k,this.H-20);this.dim(.25);this.stage=null;const [x,y]=this.panel(w,h),cx=this.W/2;this.ribbon(b.o.endless?'Your battle is waiting!':'The night goes on!',cx,y-24*k,'#ff5fa2',34*k);
    this.icon('h_'+s.hero,x+104*k,y+150*k,178*k);const tx=x+200*k,tw=w-220*k;this.text(BT.HEROES[s.hero].name,tx,y+76*k,30*k,INK,{al:'left',max:tw});this.text('Level '+s.lv+(b.o.endless?'  ·  ':'  ·  Night ')+Math.floor(s.t/60)+':'+String(Math.floor(s.t%60)).padStart(2,'0'),tx,y+110*k,21*k,'#5a4468',{al:'left',max:tw});
    const is=Math.min(46*k,tw/5.4);let ix=tx+is/2;for(const id in s.weps){this.rr(ix-is/2,y+134*k,is,is,10*k);this.x.fillStyle=s.sup[id]?'#ffd23b':'#4b3a7a';this.x.fill();this.icon(BT.WEPS[id].icon,ix,y+134*k+is/2,is*.92);ix+=is+6*k}ix=tx+is/2;for(const id in s.perks){this.rr(ix-is/2,y+134*k+is+8*k,is,is,10*k);this.x.fillStyle='#e6d3f2';this.x.fill();this.icon(BT.PERKS[id].icon,ix,y+142*k+is*1.5,is*.92);ix+=is+6*k}
    this.button('go',x+22*k,y+h-150*k,w-44*k,68*k,'Keep going!',()=>b.begin(s.hero,s),{col:'#6fdc4a',edge:'#3a9a26',s:34*k});this.button('new',x+22*k,y+h-66*k,w-44*k,46*k,b.o.endless?'Start a new battle':'Start a new night with another hero',()=>this.show('heroes'),{col:'#eadcf6',edge:'#b79ad0',s:20*k});
  }
  v_pick(){
    const b=this.b,k=this.k,C=this.d.cards,W=this.W,H=this.H,c=this.x,n=C.length,row=this.p||W/n<190;this.dim(.52*ease(this.vt*5));const live=this.vt>.32;const ty=row?H*.13:H*.15;this.rays(W/2,ty+6*k,Math.max(W,H)*.6,'rgba(255,225,74,.07)',14);this.text('LEVEL '+b.g.lv+'!',W/2,ty,Math.min(64*k,W*.13)*back(this.vt*4),'#ffe14a',{line:13*k});this.text('Pick one',W/2,ty+46*k,24*k,'#ffffff',{line:5*k});
    const gp=16*k,cw=row?Math.min(W-28,560*k):Math.min(290*k,(W-40-gp*(n-1))/n),ch=row?Math.min(148*k,(H*.76-gp*n)/n):Math.min(390*k,H*.62),x0=row?(W-cw)/2:(W-cw*n-gp*(n-1))/2,y0=row?H*.21+8*k:Math.max(ty+80*k,(H-ch)/2+34*k);
    C.forEach((q,i)=>{const f=b.info(q),a=ease((this.vt-.05*i)*5),x=row?x0:x0+i*(cw+gp),y=(row?y0+i*(ch+gp):y0)+(1-a)*70,on=this.f===i&&!this.touch,dn=this.down==='c'+i;c.save();c.globalAlpha=a;if(on||dn){this.rr(x-6,y-6,cw+12,ch+20*k,28*k);c.fillStyle='#ffffff';c.fill()}
      this.box(x,y,cw,ch,24*k,CREAM,'#b88a5a',8*k);
      const ih=row?ch:ch*.47,iw=row?ch*1.05:cw;c.save();this.rr(x,y,cw,ch,24*k);c.clip();c.fillStyle=f.col;c.fillRect(x,y,iw,ih);c.save();c.beginPath();c.rect(x,y,iw,ih);c.clip();this.rays(x+iw/2,y+ih/2,Math.max(iw,ih),'rgba(255,255,255,.22)',10,.5);c.restore();c.restore();this.icon(f.icon,x+iw/2,y+ih/2,Math.min(iw,ih)*(row?.86:.92)*(1+.04*Math.sin(this.t*4+i)));
      const tx=row?x+iw+14*k:x+cw/2,tw=row?cw-iw-26*k:cw-24*k,al=row?'left':'center';let yy=row?y+30*k:y+ih+30*k;this.text(f.name,tx,yy,Math.min(27*k,cw*.105+4),INK,{al,max:tw});yy+=28*k;if(f.lv){const m=f.max,pw=Math.min(18*k,tw/m-4*k),tot=m*(pw+4*k)-4*k;let px=row?tx:tx-tot/2;for(let j=0;j<m;j++){this.rr(px,yy-5*k,pw,10*k,4*k);c.fillStyle=j<f.lv-1?'#ff9a2e':j===f.lv-1?(Math.sin(this.t*8)>0?'#5fdc5a':'#b6f5a6'):'#e2cfa8';c.fill();px+=pw+4*k}yy+=26*k}
      const used=this.wrap(f.tip,tx,yy+2*k,19*k,'#5a4468',tw,{al});if(f.mate&&!row&&yy+used+30*k<y+ch-8*k){this.icon(f.mate.icon,x+34*k,y+ch-29*k,36*k);this.text('goes with '+f.mate.name,x+56*k,y+ch-28*k,14.5*k,'#a0601a',{al:'left',max:cw-66*k,w:700})}
      if(f.isNew){c.save();c.translate(x+(row?iw-32*k:cw-34*k),y+(row?ch-20*k:20*k));c.rotate(.14);this.box(-32*k,-15*k,64*k,30*k,10*k,'#ff4d5e',INK,3*k);this.text('NEW!',0,1,19*k,'#fff');c.restore()}if(!this.touch){c.beginPath();c.arc(x+22*k,y+22*k,15*k,0,TAU);c.fillStyle='rgba(42,24,56,.7)';c.fill();this.text(String(i+1),x+22*k,y+23*k,18*k,'#fff')}
      c.restore();this.btn.push({id:'c'+i,x,y,w:cw,h:ch,fn:()=>{if(live)b.choose(q)}})});
  }
  v_egg(){
    const b=this.b,k=this.k,W=this.W,H=this.H,c=this.x,C=this.d.cards,t=this.vt,open=t>1,cy=H*.46;this.dim(.6*ease(t*5));this.rays(W/2,cy,Math.max(W,H)*.75,open?'rgba(255,225,74,.2)':'rgba(255,225,74,.08)',16,.4);
    this.text(open&&this.d.sup?'SUPER WEAPON!':'GOLDEN EGG!',W/2,H*.14,Math.min(64*k,W*.105),open&&this.d.sup?'#ff8ae0':'#ffe14a',{line:13*k});
    if(!open){const s=250*k*(1+t*.12);c.save();c.translate(W/2,cy);c.rotate(Math.sin(t*34)*.09*t);this.icon('goldegg',0,0,s);c.restore();this.btn.push({id:'skip',x:0,y:0,w:W,h:H,fn:()=>{this.vt=Math.max(this.vt,1)}});return}
    const n=C.length,row=this.p,a=back((t-1)*3.4),cw=row?Math.min(W-30,500*k):Math.min(n>3?200*k:270*k,(W-30)/n-12*k),ch=row?Math.min(110*k,H*.62/n-10*k):n>3?250*k:290*k,tot=n*(cw+12*k)-12*k;c.save();c.translate(W/2,cy);c.scale(a,a);C.forEach((q,i)=>{const f=b.info(q),x=row?-cw/2:-tot/2+i*(cw+12*k),y=row?-(n*(ch+10*k))/2+i*(ch+10*k):-ch/2;this.box(x,y,cw,ch,22*k,CREAM,'#b88a5a',7*k);const is=row?ch*.86:Math.min(cw*.72,ch*.5);this.rr(x,y,row?ch:cw,row?ch:ch*.54,22*k);c.fillStyle=f.col;c.fill();this.icon(f.icon,row?x+ch/2:x+cw/2,row?y+ch/2:y+ch*.27,is);const tx=row?x+ch+14*k:x+cw/2,tw=row?cw-ch-24*k:cw-18*k,al=row?'left':'center';this.text(f.name,tx,row?y+ch*.3:y+ch*.65,24*k,INK,{al,max:tw});this.wrap(f.tip,tx,row?y+ch*.6:y+ch*.77,17*k,'#5a4468',tw,{al})});c.restore();
    const bw=Math.min(300*k,W-40);this.button('ok',W/2-bw/2,H*.84-10*k,bw,66*k,'Yes!',()=>{if(this.vt>1.5){this.hide();b.mode=b.back;b.g.inv=Math.max(b.g.inv,.9);BT.sound&&BT.sound.play('pick')}},{col:'#6fdc4a',edge:'#3a9a26',s:34*k});
  }
  v_pause(){const b=this.b,k=this.k,g=b.g,w=Math.min(470*k,this.W-24),h=390*k;this.dim(.55);const [x,y]=this.panel(w,h),cx=this.W/2;this.ribbon('Paused',cx,y-24*k,'#4fa8ff',36*k);let r=y+58*k;this.text('Level '+g.lv+'  ·  '+g.kills+' baddies poofed',cx,r+10*k,21*k,'#5a4468');r+=44*k;this.button('go',x+24*k,r,w-48*k,70*k,'Keep playing',()=>b.unpause(),{col:'#6fdc4a',edge:'#3a9a26',s:32*k});r+=94*k;this.button('snd',x+24*k,r,w-48*k,54*k,b.o.muted&&b.o.muted()?'Sound is off':'Sound is on',()=>b.o.toggleMute&&b.o.toggleMute(),{col:'#cdeaff',edge:'#7fb4dc',s:24*k});r+=76*k;this.button('q',x+24*k,r,w-48*k,54*k,b.o.quitLabel||'Stop and go to the map',()=>b.quit(),{col:'#ffd2d8',edge:'#d88a98',s:22*k})}
  tally(r,x,y,w){const k=this.k,c=this.x,q=[[Math.floor(r.time/60)+':'+String(Math.floor(r.time%60)).padStart(2,'0'),this.b.o.endless?'you lasted':'night so far'],[String(this.b.o.endless?r.totalKills:r.kills),this.b.o.endless?'baddies poofed':'poofed this time'],['Lv '+r.level,r.levels>0&&!this.b.o.endless?'+'+r.levels+' this time':'level']],cw=(w-20*k)/3;q.forEach((a,i)=>{const px=x+i*(cw+10*k);this.box(px,y,cw,84*k,16*k,'#f3e2bd');this.text(a[0],px+cw/2,y+34*k,33*k,'#c2410c',{max:cw-10});this.text(a[1],px+cw/2,y+64*k,15.5*k,'#5a4468',{max:cw-8,w:700})})}
  v_done(){this.end('You protected the coop!','#6fbf3a',false)}
  v_ko(){this.end('Tuckered out!','#8a7ae0',true)}
  end(t,col,ko){const b=this.b,k=this.k,r=this.d,g=b.g,w=Math.min(580*k,this.W-24),h=Math.min(440*k,this.H-70*k);this.dim(.42*ease(this.vt*3));const [x,y]=this.panel(w,h),cx=this.W/2;this.ribbon(t,cx,y-26*k,col,36*k);const T=Object.assign({},b.o.text,r.text);
    this.icon('h_'+g.hero,x+82*k,y+112*k,134*k);const tx=x+160*k,tw=w-184*k;const u=this.wrap(ko?(T.ko||'Your flock needs a nap. They wake up strong again next time.'):(T.done||'Your weapons and levels are safe for next time.'),tx,y+74*k,22*k,INK,tw,{al:'left',w:800});if(T.wait)this.wrap(T.wait,tx,y+82*k+u,19*k,'#7a3aa0',tw,{al:'left'});
    this.tally(r,x+22*k,y+h-212*k,w-44*k);const by=y+h-98*k,bw=w-44*k,fin=again=>()=>{if(this.vt>.5){r.again=again;b.finish()}};if(b.o.endless){const q=(bw-14*k)*.56;this.button('again',x+22*k,by,q,70*k,'Play again',fin(true),{col:'#6fdc4a',edge:'#3a9a26',s:30*k});this.button('go',x+36*k+q,by,bw-14*k-q,70*k,T.btn||'Back to the map',fin(false),{col:'#ffcf33',edge:'#c98a10',s:24*k})}else this.button('go',x+22*k,by,bw,70*k,T.btn||'Back to fractions',fin(false),{col:'#ffcf33',edge:'#c98a10',s:32*k})}
  // ---------- input ----------
  hit(x,y){for(let i=this.btn.length-1;i>=0;i--){const q=this.btn[i];if(x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h)return i}return -1}
  bind(){
    const b=this.b,cv=this.cv;
    cv.addEventListener('pointerdown',e=>{if(!b.on)return;e.preventDefault();if(e.pointerType&&e.pointerType!=='mouse')this.touch=true;const x=e.clientX,y=e.clientY,i=this.hit(x,y);if(i>=0){this.down=this.btn[i].id;this.dpid=e.pointerId;return}
      if(this.view||b.mode!=='play')return;const d=this.dashBtn;if(d&&Math.hypot(x-d.x,y-d.y)<d.r){b.dash();return}if(b.ptr){b.dash();return}b.ptr={id:e.pointerId,ox:x,oy:y,x,y};try{cv.setPointerCapture(e.pointerId)}catch(q){}});
    cv.addEventListener('pointermove',e=>{const p=b.ptr;if(p&&e.pointerId===p.id){p.x=e.clientX;p.y=e.clientY;const m=Math.min(64,Math.min(this.W,this.H)*.13)*1.35,dx=p.x-p.ox,dy=p.y-p.oy,d=Math.hypot(dx,dy);if(d>m){p.ox=p.x-dx/d*m;p.oy=p.y-dy/d*m}}else if(this.view&&e.pointerType==='mouse'){this.touch=false;const i=this.hit(e.clientX,e.clientY);if(i>=0)this.f=i;cv.style.cursor=i>=0?'pointer':''}});
    const up=e=>{if(b.ptr&&e.pointerId===b.ptr.id)b.ptr=null;if(this.down!=null&&e.pointerId===this.dpid){const id=this.down;this.down=null;if(e.type==='pointercancel')return;const i=this.hit(e.clientX,e.clientY);if(i>=0&&this.btn[i].id===id)this.btn[i].fn()}};
    cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  }
  key(e){ // returns true when the key was used
    const b=this.b,k=e.key;this.touch=false;
    if(!this.view){if(k==='Escape'||k==='p'||k==='P'){b.pause();return true}if(k===' '||k==='Shift'){if(!e.repeat)b.dash();return true}b.keys[k]=true;return /^Arrow|^[wasdWASD]$/.test(k)}
    if(this.view==='pause'&&(k==='Escape'||k==='p'||k==='P')){b.unpause();return true}
    if(this.view==='pick'&&/^[1-4]$/.test(k)){const q=this.btn[+k-1];if(q)q.fn();return true}
    const n=this.btn.length;if(!n)return false;const hero=this.view==='heroes';
    if(/^Arrow(Right|Down)$|^[dDsS]$/.test(k)){const s=hero&&/Down|s|S/.test(k)?3:1;this.f=hero?Math.min(n-1,this.f+s):(this.f+1)%n}else if(/^Arrow(Left|Up)$|^[aAwW]$/.test(k)){const s=hero&&/Up|w|W/.test(k)?3:1;this.f=hero?Math.max(0,this.f-s):(this.f-1+n)%n}else if(k==='Enter'||k===' '){if(!e.repeat){if(hero&&this.f<9&&this.btn[this.f].id==='h'+this.sel)this.btn[n-1].fn();else this.btn[clamp(this.f,0,n-1)].fn()}}else return false;return true;
  }
}
function matchMediaSafe(q){try{return matchMedia(q).matches}catch(e){return false}}
BT.UI=UI;
})();
