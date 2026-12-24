/* Vampire Survivors-style 2D battle art. Sprites are shaded pixel maps. */
(function(){
  function bake(rows, pal){
    const h=rows.length, w=rows[0].length;
    const c=document.createElement('canvas');
    c.width=w; c.height=h;
    const g=c.getContext('2d');
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const ch=rows[y][x];
      if(ch==='.'||ch===' ')continue;
      g.fillStyle=pal[ch]||'#f0f';
      g.fillRect(x,y,1,1);
    }
    const flash=document.createElement('canvas');
    flash.width=w; flash.height=h;
    const fg=flash.getContext('2d');
    fg.drawImage(c,0,0);
    fg.globalCompositeOperation='source-in';
    fg.fillStyle='#fff';
    fg.fillRect(0,0,w,h);
    c.flash=flash;
    return c;
  }
  const baked={chicken:[], foe:{}, decor:{}, shot:{}};
  let tiles=null, ready=false;
  function makeTile(seed){
    const c=document.createElement('canvas'); c.width=64; c.height=64;
    const g=c.getContext('2d');
    g.fillStyle='#162a20';
    g.fillRect(0,0,64,64);
    let n=seed*131+17;
    const rnd=()=>{n=(n*1103515245+12345)&0x7fffffff; return n};
    for(let i=0;i<70;i++){
      const x=rnd()%64, y=rnd()%64;
      g.fillStyle=(rnd()%4===0)?'#234433':'#1b3828';
      g.fillRect(x,y,1,2+(rnd()%2));
      if(rnd()%3===0){ g.fillStyle='#2c5340'; g.fillRect(x+1,y,1,1); }
    }
    for(let i=0;i<8;i++){
      const x=rnd()%60, y=rnd()%60;
      g.fillStyle=i%2?'#6a4a78':'#c9a24a';
      g.fillRect(x,y,1,1);
      g.fillStyle='#3d6a48'; g.fillRect(x,y+1,1,1);
    }
    return c;
  }
  function init(){
    if(ready||!window.BATTLE_SPRITES)return;
    const S=window.BATTLE_SPRITES;
    const frames=(name)=>S[name].map(f=>bake(f.rows, f.pal));
    baked.chicken=frames('chicken');
    ['bat','zombie','ghost','cat','bones','pumpkin','witch','boss'].forEach(k=>{ baked.foe[k]=frames(k); });
    baked.decor.grave=frames('grave')[0];
    baked.decor.tree=frames('tree')[0];
    baked.decor.pumpkin=frames('jack')[0];
    baked.shot.ball=frames('ball')[0];
    baked.shot.nade=frames('egg')[0];
    baked.shot.wand=frames('feather')[0];
    baked.shot.axe=frames('axe')[0];
    baked.shot.egg=frames('egg')[0];
    tiles=[makeTile(1),makeTile(2),makeTile(3),makeTile(4)];
    ready=true;
  }
  function blit(ctx, img, x, y, scale, flip, flash){
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if(flip) ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img, -img.width*scale/2, -img.height*scale, img.width*scale, img.height*scale);
    if(flash&&img.flash){
      ctx.globalAlpha=.55;
      ctx.drawImage(img.flash, -img.width*scale/2, -img.height*scale, img.width*scale, img.height*scale);
    }
    ctx.restore();
  }
  function shadow(ctx, x, y, rx){
    ctx.fillStyle='rgba(0,0,0,.38)';
    ctx.beginPath(); ctx.ellipse(x, y+2, rx, rx*.36, 0, 0, Math.PI*2); ctx.fill();
  }
  function drawShot(ctx, s, x, y, t){
    const img=baked.shot[s.kind]||baked.shot.ball;
    const sc=s.kind==='ball'?5:4;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(s.kind==='axe'?t*10:Math.atan2(s.vy||0,s.vx||1));
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img, -img.width*sc/2, -img.height*sc/2, img.width*sc, img.height*sc);
    ctx.restore();
  }
  function draw(ctx, B, t, W, H, pops, state){
    init();
    ctx.imageSmoothingEnabled=false;
    const scale=W<520?3:4;
    const heroScale=W<520?3:3;
    const foeScale=W<520?2:3;
    const shake=B.shake||0;
    const camX=B.x-W/(2*scale)+(shake?Math.sin(t*70)*shake:0);
    const camY=B.y-H/(2*scale)+(shake?Math.cos(t*63)*shake:0);
    const sx=x=>(x-camX)*scale, sy=y=>(y-camY)*scale;
    ctx.fillStyle='#101c16'; ctx.fillRect(0,0,W,H);
    const tw=64;
    const x0=Math.floor(camX/tw)-1, y0=Math.floor(camY/tw)-1;
    const x1=x0+Math.ceil(W/(tw*scale))+3, y1=y0+Math.ceil(H/(tw*scale))+3;
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
      const img=tiles[Math.abs(tx*3+ty*5)%tiles.length];
      ctx.drawImage(img, Math.round(sx(tx*tw)), Math.round(sy(ty*tw)), tw*scale, tw*scale);
    }
    const props=B.props||[];
    const list=[];
    props.forEach(p=>{
      if(p.x<camX-40||p.y<camY-40||p.x>camX+W/scale+40||p.y>camY+H/scale+40)return;
      list.push({y:p.y, kind:'prop', p});
    });
    B.foes.forEach(f=>{ if(f.hp>0) list.push({y:f.y, kind:'foe', f}); });
    list.sort((a,b)=>a.y-b.y);
    list.forEach(item=>{
      if(item.kind==='prop'){
        const img=baked.decor[item.p.kind];
        const sc=item.p.kind==='tree'?3:2;
        shadow(ctx, sx(item.p.x), sy(item.p.y), item.p.kind==='tree'?16:12);
        blit(ctx, img, sx(item.p.x), sy(item.p.y), sc, false, false);
        if(item.p.kind==='pumpkin'){
          const gx=sx(item.p.x), gy=sy(item.p.y)-18;
          const grd=ctx.createRadialGradient(gx,gy,2,gx,gy,36);
          grd.addColorStop(0,'rgba(255,170,60,.32)'); grd.addColorStop(1,'rgba(255,170,60,0)');
          ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(gx,gy,36,0,Math.PI*2); ctx.fill();
        }
      }else{
        const f=item.f;
        const frames=baked.foe[f.kind]||baked.foe.bat;
        const img=frames[Math.floor(t*8+f.p)%frames.length];
        const sc=foeScale*(f.kind==='boss'?1.35:f.elite?1.15:1);
        if(f.kind==='ghost') ctx.globalAlpha=.82;
        shadow(ctx, sx(f.x), sy(f.y), 10*sc/2);
        blit(ctx, img, sx(f.x), sy(f.y), sc, f.x<B.x, f.flash>0);
        ctx.globalAlpha=1;
      }
    });
    (B.sparks||[]).forEach(p=>{
      ctx.globalAlpha=Math.max(0,p.life*4);
      ctx.fillStyle=p.col;
      const s=Math.max(2, Math.round(3*p.life*8));
      ctx.fillRect(Math.round(sx(p.x)), Math.round(sy(p.y)), s, s);
      ctx.globalAlpha=1;
    });
    B.gems.forEach(g=>{
      const x=sx(g.x), y=sy(g.y);
      ctx.fillStyle=g.v>1?'#ff9bff':'#5ce1ff';
      ctx.beginPath(); ctx.moveTo(x,y-8); ctx.lineTo(x+6,y); ctx.lineTo(x,y+8); ctx.lineTo(x-6,y); ctx.fill();
      ctx.fillStyle='#fff'; ctx.fillRect(x-1,y-3,2,3);
    });
    (B.shots||[]).forEach(s=>drawShot(ctx, s, sx(s.x), sy(s.y), t));
    (B.booms||[]).forEach(b=>{
      ctx.globalAlpha=Math.max(0,b.life*3);
      ctx.strokeStyle='#ffb347'; ctx.lineWidth=8;
      ctx.beginPath(); ctx.arc(sx(b.x), sy(b.y), (0.35-b.life)*90+16, 0, Math.PI*2); ctx.stroke();
      ctx.strokeStyle='#fff3c4'; ctx.lineWidth=3; ctx.stroke();
      ctx.globalAlpha=1;
    });
    (B.arcs||[]).forEach(a=>{
      ctx.save(); ctx.translate(sx(a.x), sy(a.y)-10); ctx.rotate(a.a);
      ctx.strokeStyle='rgba(255,220,90,.4)'; ctx.lineWidth=24;
      ctx.beginPath(); ctx.arc(0,0,a.r*scale, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle='rgba(255,248,220,.98)'; ctx.lineWidth=12;
      ctx.beginPath(); ctx.arc(0,0,a.r*scale, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle='#fff'; ctx.lineWidth=4; ctx.stroke();
      ctx.restore();
    });
    if(B.weapons&&B.weapons.aura){
      const rad=(34+B.weapons.aura*7)*scale/3;
      ctx.strokeStyle='rgba(170,255,160,.28)'; ctx.lineWidth=14;
      ctx.beginPath(); ctx.arc(sx(B.x), sy(B.y)-8, rad, 0, Math.PI*2); ctx.stroke();
      ctx.strokeStyle='rgba(220,255,200,.9)'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.arc(sx(B.x), sy(B.y)-8, rad, 0, Math.PI*2); ctx.stroke();
    }
    if(B.weapons&&B.weapons.orbit){
      const n=1+B.weapons.orbit, rad=26+B.weapons.orbit*3;
      for(let i=0;i<n;i++){
        const a=t*2.6+i*Math.PI*2/n;
        const img=baked.shot.egg;
        const ex=sx(B.x+Math.cos(a)*rad), ey=sy(B.y+Math.sin(a)*rad)-8;
        ctx.save(); ctx.translate(ex,ey); ctx.rotate(a);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(img, -img.width*2, -img.height*2, img.width*4, img.height*4);
        ctx.restore();
      }
    }
    (B.beams||[]).forEach(bm=>{
      const x1=sx(bm.x), y1=sy(bm.y)-12, x2=sx(bm.x2), y2=sy(bm.y2)-12;
      ctx.strokeStyle='rgba(160,220,255,.45)'; ctx.lineWidth=12;
      ctx.beginPath(); ctx.moveTo(x1,y1);
      const mx=(x1+x2)/2+((bm.x2>bm.x)?18:-18), my=(y1+y2)/2-16;
      ctx.lineTo(mx,my); ctx.lineTo(x2,y2); ctx.stroke();
      ctx.strokeStyle='#f4fdff'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(mx,my); ctx.lineTo(x2,y2); ctx.stroke();
    });
    // hero always on top so the chicken stays readable in the pile
    const frame=baked.chicken[Math.floor(B.walk)%4];
    const bob=Math.sin(B.walk)*2;
    shadow(ctx, sx(B.x), sy(B.y), 18);
    ctx.strokeStyle='rgba(255,224,120,.95)'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.ellipse(sx(B.x), sy(B.y)+3, 22, 9, 0, 0, Math.PI*2); ctx.stroke();
    blit(ctx, frame, sx(B.x), sy(B.y)-bob, heroScale, B.face<0, B.flash>0);
    pops.forEach(p=>{
      ctx.globalAlpha=Math.min(1,p.life*3);
      ctx.font='800 13px "Baloo 2",system-ui'; ctx.textAlign='center';
      ctx.lineWidth=3; ctx.strokeStyle='#1a1030'; ctx.strokeText(p.txt, sx(p.x), sy(p.y)-22);
      ctx.fillStyle=p.col; ctx.fillText(p.txt, sx(p.x), sy(p.y)-22);
      ctx.globalAlpha=1;
    });
    const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.22,W/2,H/2,Math.max(W,H)*.74);
    vg.addColorStop(0,'rgba(8,12,20,0)'); vg.addColorStop(1,'rgba(4,6,14,.62)');
    ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
    ctx.fillStyle='rgba(10,16,28,.12)'; ctx.fillRect(0,0,W,H);
    if(B.touch){
      ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(B.touch.ox, B.touch.oy, 46, 0, Math.PI*2); ctx.stroke();
      ctx.fillStyle='rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.arc(B.touch.ox+B.touch.dx, B.touch.oy+B.touch.dy, 18, 0, Math.PI*2); ctx.fill();
    }
    if(state==='battle'&&B.t>B.len-4){
      const msg=W<520?'Drag to move. Weapons fire by themselves!':'Drag or use WASD. Weapons fire by themselves!';
      ctx.font='800 '+(W<520?16:22)+'px "Baloo 2",system-ui'; ctx.textAlign='center';
      const textW=Math.min(W-24, ctx.measureText(msg).width+28);
      ctx.fillStyle='rgba(16,12,28,.78)'; ctx.fillRect(W/2-textW/2, H-52, textW, 32);
      ctx.fillStyle='#fff6d8'; ctx.fillText(msg, W/2, H-30);
    }
  }
  window.Battle2D={draw, init, camScale:W=>W<520?3:4};
})();
