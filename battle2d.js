/* Vampire Survivors-style 2D battle art. Sprites are baked pixel maps. */
(function(){
  const SCALE_BASE=3;
  function bake(rows, pal){
    const h=rows.length, w=rows[0].length;
    const c=document.createElement('canvas');
    c.width=w+2; c.height=h+2;
    const g=c.getContext('2d');
    const put=(x,y,col)=>{g.fillStyle=col; g.fillRect(x,y,1,1)};
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const ch=rows[y][x];
      if(ch==='.'||ch===' ')continue;
      put(x+1,y+1,pal[ch]||'#f0f');
    }
    const img=g.getImageData(0,0,c.width,c.height);
    const out=g.createImageData(c.width,c.height);
    const solid=(x,y)=>{
      if(x<0||y<0||x>=c.width||y>=c.height)return false;
      return img.data[(y*c.width+x)*4+3]>0;
    };
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const i=(y*c.width+x)*4;
      if(img.data[i+3]){
        out.data[i]=img.data[i]; out.data[i+1]=img.data[i+1]; out.data[i+2]=img.data[i+2]; out.data[i+3]=255;
      }else if(solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)){
        out.data[i]=18; out.data[i+1]=12; out.data[i+2]=28; out.data[i+3]=255;
      }
    }
    g.putImageData(out,0,0);
    return c;
  }
  const P={
    chicken:{
      '.':'',
      k:'#1a1428', w:'#fff6e8', c:'#f0d7a4', r:'#e23b4a', y:'#f0a202', b:'#3a2a18', g:'#d7b56a', p:'#c45a78'
    }
  };
  const chickenPal={k:'#1a1428',w:'#fff8ee',s:'#f3e2bc',r:'#ef4454',y:'#f0a202',o:'#c47a12',b:'#2a2030',c:'#3d6ad6',h:'#ffe08a'};
  function chickenFrame(step){
    const leg=step%2?1:0;
    const bob=step%4===1||step%4===2?1:0;
    const rows=[
      '................',
      '......rrrr......',
      '.....rrrrrr.....',
      '....wwwwwwww....',
      '...wwkwwwwkww...',
      '...wwwwyywwww...',
      '....wwwwwwww....',
      '...sswwwwwwss...',
      '..ccsssssssscc..',
      '.cccwwwwwwwwccc.',
      '..ccwwwwwwwwcc..',
      '...wwwwwwwwww...',
      '....yy....yy....',
      '....yy....yy....',
      '...ooo....ooo...',
      '................'
    ];
    if(bob){
      rows[12]='................';
      rows[13]='....yy....yy....';
      rows[14]='....yy....yy....';
      rows[15]='...ooo....ooo...';
    }
    if(leg){
      rows[13]='...yy......yy...';
      rows[14]='...yy......yy...';
    }
    return rows;
  }
  const foes={
    bat:{pal:{k:'#1a1428',p:'#c9b6ff',d:'#7a62b0',e:'#ffe08a',w:'#efe6ff'}, frames:[
      ['................','................','..dd........dd..','.dppd......dppd.','.dppppppppppppd.','..dppkppppkppd..','...dppepppeppd..','....dppppppd....','.....dppppd.....','......dddd......','................','................'],
      ['................','.dd..........dd.','dppd........dppd','dppppppppppppppd','.dppkppppppkppd.','..dppeppppeppd..','...dppppppppd...','....dppppppd....','.....dddddd.....','................','................','................']
    ]},
    cat:{pal:{k:'#120e18',p:'#6a5a88',d:'#3d3358',e:'#ffe566',w:'#f4f0e6'}, frames:[
      ['................','..dd......dd....','.dppd....dppd...','.dppppppppppd...','dppkppppppkppd..','dppppppppppppd..','.dppepppppepd...','..dppppppppd....','.dppppppppppd...','.dppd....dppd...','..dd......dd....','................'],
      ['................','..dd......dd....','.dppd....dppd...','.dppppppppppd...','dppkppppppkppd..','dppppppppppppd..','.dppepppppepd...','..dppppppppd....','.dppppppppppd...','dppd......dppd..','.dd........dd...','................']
    ]},
    ghost:{pal:{k:'#1a1428',p:'#e7f0ff',d:'#b7c6e6',e:'#2a2450'}, frames:[
      ['................','.....pppppp.....','...pppppppppp...','..pppppppppppp..','.pppkppppppkppp.','.pppppppppppppp.','.ppppepppeppepp.','.pppppppppppppp.','.pppppppppppppp.','.ppp.ppp.ppp.pp.','..p...pp..pp..p.','................'],
      ['................','.....pppppp.....','...pppppppppp...','..pppppppppppp..','.pppkppppppkppp.','.pppppppppppppp.','.ppppepppeppepp.','.pppppppppppppp.','.pppppppppppppp.','..pp.ppp.ppp.p..','.p...pp...pp..p.','................']
    ]},
    pumpkin:{pal:{k:'#1a1428',p:'#ff9a2a',d:'#d56a12',e:'#2a1008',g:'#2f7a34',h:'#ffd27a',f:'#6b3a12'}, frames:[
      ['................','.......gg.......','......gggg......','....pppppppp....','...pphpppppphp..','..pppppppppppp..','.pppeeppppeepp..','.pppppppppppppp.','.ppppddddddpppp.','.pppppppppppppp.','..pppppppppppp..','...ff......ff...','...ff......ff...'],
      ['................','.......gg.......','......gggg......','....pppppppp....','...pphpppppphp..','..pppppppppppp..','.pppeeppppeepp..','.pppppppppppppp.','.ppppddddddpppp.','.pppppppppppppp.','..pppppppppppp..','..ff........ff..','..ff........ff..']
    ]},
    bones:{pal:{k:'#1a1428',p:'#f4f0e6',d:'#cfc6b4',e:'#1a1240'}, frames:[
      ['................','.....pppppp.....','....pppppppp....','....pkppppkp....','....pppppppp....','.....pppppp.....','......dppd......','....pppppppp....','...p.pppppp.p...','.....pppppp.....','.....p....p.....','....dd....dd....'],
      ['................','.....pppppp.....','....pppppppp....','....pkppppkp....','....pppppppp....','.....pppppp.....','......dppd......','....pppppppp....','..p..pppppp..p..','.....pppppp.....','....p......p....','...dd......dd...']
    ]},
    witch:{pal:{k:'#1a1428',p:'#7a4ad6',d:'#4a2a88',e:'#f0c7a0',h:'#2a1848',b:'#8a5a32',y:'#f0a202'}, frames:[
      ['................','.......hh.......','......hhhh......','.....hhhhhh.....','....hhhhhhhh....','......eeee......','.....ekeeeke....','......eeee......','.....pppppp.....','....pppppppp....','.bbbbbbbbbbbbbb.','......pppp......'],
      ['................','.......hh.......','......hhhh......','.....hhhhhh.....','....hhhhhhhh....','......eeee......','.....ekeeeke....','......eeee......','.....pppppp.....','....pppppppp....','bbbbbbbbbbbbbb..','......pppp......']
    ]},
    zombie:{pal:{k:'#1a1428',p:'#7d9a62',d:'#4e6a3c',e:'#f4e27a',c:'#5a4638'}, frames:[
      ['................','.....pppppp.....','....pppppppp....','....pkppppkp....','....ppeeeepp....','.....pppppp.....','....cccccccc....','...ccppppppcc...','...c.pppppp.c...','.....pppppp.....','.....pp..pp.....','....dd....dd....'],
      ['................','.....pppppp.....','....pppppppp....','....pkppppkp....','....ppeeeepp....','.....pppppp.....','....cccccccc....','...ccppppppcc...','..c..pppppp..c..','.....pppppp.....','....pp....pp....','...dd......dd...']
    ]},
    boss:{pal:{k:'#1a1428',p:'#9a5cff',d:'#5a2ea8',e:'#f0c7a0',h:'#2a1848',b:'#8a5a32',y:'#ffe08a'}, frames:[
      ['................','.......hh.......','......hhhh......','.....hhhhhh.....','....hhhhhhhh....','...hhhhhhhhhh...','......eeee......','.....ekeeeke....','......eeee......','.....pppppp.....','....pppppppp....','...pppppppppp...','.bbbbbbbbbbbbbb.','......pppp......','.....pp..pp.....','................'],
      ['................','.......hh.......','......hhhh......','.....hhhhhh.....','....hhhhhhhh....','...hhhhhhhhhh...','......eeee......','.....ekeeeke....','......eeee......','.....pppppp.....','....pppppppp....','...pppppppppp...','bbbbbbbbbbbbbb..','......pppp......','....pp....pp....','................']
    ]}
  };
  const decor={
    grave:{pal:{k:'#1a1428',p:'#b7c0cc',d:'#7d8796'}, rows:['................','.....pppppp.....','....pppppppp....','....pppppppp....','....ppddddpp....','....pppppppp....','....pppppppp....','....pppppppp....','...dddddddddd...','................']},
    pumpkin:{pal:{k:'#1a1428',p:'#ff9a2a',d:'#d56a12',g:'#2f7a34',e:'#2a1008'}, rows:['................','.......gg.......','......gggg......','....pppppppp....','...pppppppppp...','..pppeeppppeepp.','.pppppppppppppp.','.ppppddddddpppp.','..pppppppppppp..','...pppppppppp...']},
    tree:{pal:{k:'#1a1428',p:'#5c4030',d:'#2e2018',b:'#3f2c22',h:'#6a4e3a'}, rows:['h..............h','hh............hh','.hh..........hh.','.bhh........hhb.','..bhh......hhb..','...bbhhhhhhbb...','.....bbbbbb.....','......pppp......','......pppp......','......pppp......','......pppp......','......pppp......','.....dddddd.....','................']}
  };

  const baked={chicken:[], foe:{}, decor:{}};
  let tile=null, ready=false;
  function makeTile(seed){
    const c=document.createElement('canvas'); c.width=64; c.height=64;
    const g=c.getContext('2d');
    g.fillStyle='#1c3124'; g.fillRect(0,0,64,64);
    let n=seed*97+13;
    const rnd=()=>{n=(n*1103515245+12345)&0x7fffffff; return n};
    for(let i=0;i<90;i++){
      const x=rnd()%64, y=rnd()%64;
      g.fillStyle=(rnd()%5===0)?'#2a4632':(rnd()%3?'#243c2c':'#16281c');
      g.fillRect(x,y,rnd()%3===0?2:1,1);
    }
    if(seed%3===0){
      g.fillStyle='#3a3224';
      g.fillRect(8,28,18,6); g.fillRect(14,26,10,10);
      g.fillStyle='#4a4030'; g.fillRect(12,29,8,3);
    }
    return c;
  }
  function init(){
    if(ready)return;
    for(let i=0;i<4;i++) baked.chicken.push(bake(chickenFrame(i), chickenPal));
    Object.keys(foes).forEach(k=>{
      baked.foe[k]=foes[k].frames.map(rows=>bake(rows, foes[k].pal));
    });
    Object.keys(decor).forEach(k=>{ baked.decor[k]=bake(decor[k].rows, decor[k].pal); });
    tile=[makeTile(1),makeTile(2),makeTile(3),makeTile(4)];
    ready=true;
  }
  function blit(ctx, img, x, y, scale, flip, flash){
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if(flip) ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    if(flash){
      ctx.drawImage(img, -img.width*scale/2, -img.height*scale, img.width*scale, img.height*scale);
      ctx.globalCompositeOperation='source-atop';
    }
    ctx.drawImage(img, -img.width*scale/2, -img.height*scale, img.width*scale, img.height*scale);
    ctx.restore();
  }
  function shadow(ctx, x, y, rx){
    ctx.fillStyle='rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(x, y+2, rx, rx*.38, 0, 0, Math.PI*2); ctx.fill();
  }
  function draw(ctx, B, t, W, H, pops, state){
    init();
    ctx.imageSmoothingEnabled=false;
    const scale=W<520?4:5;
    const shake=B.shake||0;
    const camX=B.x-W/(2*scale)+(shake?((Math.sin(t*70)*shake)):0), camY=B.y-H/(2*scale)+(shake?((Math.cos(t*63)*shake)):0);
    const sx=x=>(x-camX)*scale, sy=y=>(y-camY)*scale;
    ctx.fillStyle='#142018'; ctx.fillRect(0,0,W,H);
    const tw=64;
    const x0=Math.floor(camX/tw)-1, y0=Math.floor(camY/tw)-1;
    const x1=x0+Math.ceil(W/(tw*scale))+3, y1=y0+Math.ceil(H/(tw*scale))+3;
    for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
      const img=tile[Math.abs(tx*3+ty*7)%tile.length];
      ctx.drawImage(img, Math.round(sx(tx*tw)), Math.round(sy(ty*tw)), tw*scale, tw*scale);
    }
    const props=B.props||[];
    const list=[];
    props.forEach(p=>{
      if(p.x<camX-40||p.y<camY-40||p.x>camX+W/scale+40||p.y>camY+H/scale+40)return;
      list.push({y:p.y, kind:'prop', p});
    });
    B.foes.forEach(f=>{ if(f.hp>0) list.push({y:f.y, kind:'foe', f}); });
    list.push({y:B.y, kind:'hero'});
    list.sort((a,b)=>a.y-b.y);
    list.forEach(item=>{
      if(item.kind==='prop'){
        const img=baked.decor[item.p.kind];
        shadow(ctx, sx(item.p.x), sy(item.p.y), 10*scale/3);
        blit(ctx, img, sx(item.p.x), sy(item.p.y), scale, false, false);
        if(item.p.kind==='pumpkin'){
          const gx=sx(item.p.x), gy=sy(item.p.y)-10*scale;
          const grd=ctx.createRadialGradient(gx,gy,2,gx,gy,28*scale/2);
          grd.addColorStop(0,'rgba(255,170,60,.28)'); grd.addColorStop(1,'rgba(255,170,60,0)');
          ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(gx,gy,22*scale/2,0,Math.PI*2); ctx.fill();
        }
      }else if(item.kind==='foe'){
        const f=item.f;
        const frames=baked.foe[f.kind]||baked.foe.bat;
        const img=frames[Math.floor(t*8+f.p)%frames.length];
        const sc=scale*(f.kind==='boss'?1.7:f.elite?1.25:1);
        shadow(ctx, sx(f.x), sy(f.y), 8*sc/3);
        blit(ctx, img, sx(f.x), sy(f.y), sc, f.x<B.x, f.flash>0);
        if(f.flash>0){
          ctx.globalAlpha=.65; ctx.fillStyle='#fff';
          ctx.beginPath(); ctx.ellipse(sx(f.x), sy(f.y)-10*sc/2, 8*sc/2, 10*sc/2, 0, 0, Math.PI*2); ctx.fill();
          ctx.globalAlpha=1;
        }
      }else{
        const frame=baked.chicken[Math.floor(B.walk)%4];
        shadow(ctx, sx(B.x), sy(B.y), 12*scale/3);
        ctx.strokeStyle='rgba(255,224,120,.85)'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.ellipse(sx(B.x), sy(B.y)+2, 16*scale/3, 7*scale/3, 0, 0, Math.PI*2); ctx.stroke();
        blit(ctx, frame, sx(B.x), sy(B.y), scale, B.face<0, B.flash>0);
      }
    });
    (B.puffs||[]).forEach(p=>{
      ctx.globalAlpha=Math.max(0,p.life*3);
      ctx.fillStyle='#f4e7ff';
      ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y)-8, 10+ (0.28-p.life)*40, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha=1;
    });
    B.gems.forEach(g=>{
      const x=sx(g.x), y=sy(g.y);
      ctx.fillStyle=g.v>1?'#ff9bff':'#5ce1ff';
      ctx.beginPath(); ctx.moveTo(x,y-7); ctx.lineTo(x+5,y); ctx.lineTo(x,y+7); ctx.lineTo(x-5,y); ctx.fill();
      ctx.fillStyle='#fff'; ctx.fillRect(x-1,y-3,2,2);
    });
    (B.shots||[]).forEach(s=>{
      const x=sx(s.x), y=sy(s.y);
      const rad=s.kind==='nade'?18:s.kind==='axe'?16:s.kind==='ball'?16:12;
      ctx.fillStyle=s.foe?'#e08bff':s.kind==='axe'?'#ffe08a':s.kind==='nade'?'#ffb347':s.kind==='ball'?'#ffd36a':'#fff6d0';
      ctx.beginPath(); ctx.arc(x,y,rad,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle='#1a1428'; ctx.lineWidth=3; ctx.stroke();
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(x-3,y-3,4,0,Math.PI*2); ctx.fill();
    });
    (B.arcs||[]).forEach(a=>{
      ctx.save(); ctx.translate(sx(a.x), sy(a.y)-8); ctx.rotate(a.a);
      ctx.strokeStyle='rgba(255,220,90,.35)'; ctx.lineWidth=22;
      ctx.beginPath(); ctx.arc(0,0,a.r*scale, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle='rgba(255,248,220,.98)'; ctx.lineWidth=12;
      ctx.beginPath(); ctx.arc(0,0,a.r*scale, -1.2, 1.2); ctx.stroke();
      ctx.strokeStyle='#fff'; ctx.lineWidth=4; ctx.stroke();
      ctx.restore();
    });
    if(B.weapons&&B.weapons.aura){
      ctx.strokeStyle='rgba(180,255,170,.55)'; ctx.lineWidth=6;
      ctx.beginPath(); ctx.arc(sx(B.x), sy(B.y)-8, (28+B.weapons.aura*6)*scale/3, 0, Math.PI*2); ctx.stroke();
    }
    if(B.weapons&&B.weapons.orbit){
      const n=1+B.weapons.orbit, rad=22+B.weapons.orbit*3;
      for(let i=0;i<n;i++){
        const a=t*2.6+i*Math.PI*2/n;
        const ex=sx(B.x+Math.cos(a)*rad), ey=sy(B.y+Math.sin(a)*rad)-6;
        ctx.fillStyle='#fff6d8';
        ctx.beginPath(); ctx.ellipse(ex, ey, 8, 11, a, 0, Math.PI*2); ctx.fill();
        ctx.strokeStyle='#1a1428'; ctx.lineWidth=2; ctx.stroke();
        ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(ex-2, ey-3, 2.5, 0, Math.PI*2); ctx.fill();
      }
    }
    (B.beams||[]).forEach(bm=>{
      ctx.strokeStyle='rgba(180,230,255,.45)'; ctx.lineWidth=10;
      ctx.beginPath(); ctx.moveTo(sx(bm.x), sy(bm.y)-10); ctx.lineTo(sx(bm.x2), sy(bm.y2)-10); ctx.stroke();
      ctx.strokeStyle='#f4fdff'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(sx(bm.x), sy(bm.y)-10); ctx.lineTo(sx(bm.x2), sy(bm.y2)-10); ctx.stroke();
    });
    pops.forEach(p=>{
      ctx.globalAlpha=Math.min(1,p.life*2);
      ctx.font='800 18px "Baloo 2",system-ui'; ctx.textAlign='center';
      ctx.lineWidth=4; ctx.strokeStyle='#1a1030'; ctx.strokeText(p.txt, sx(p.x), sy(p.y)-18);
      ctx.fillStyle=p.col; ctx.fillText(p.txt, sx(p.x), sy(p.y)-18);
      ctx.globalAlpha=1;
    });
    const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.72);
    vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(6,8,16,.55)');
    ctx.fillStyle=vg; ctx.fillRect(0,0,W,H);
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
  window.Battle2D={draw, init};
})();
