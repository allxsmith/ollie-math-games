/* Top-down 3D battle renderer. Simulation stays in index.html. */
(function(){
  const canvas=document.createElement('canvas');
  canvas.id='b3';
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;touch-action:none;display:none;z-index:1';
  document.body.appendChild(canvas);
  const overlay=document.createElement('canvas');
  overlay.id='b2d';
  overlay.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;display:none;z-index:1';
  document.body.appendChild(overlay);
  const octx=overlay.getContext('2d');

  let renderer, scene, camera, chicken, foePool=[], shotPool=[], gemPool=[], fxPool=[], ready=false;
  let moon, hemi, lanterns=[];
  const ray=new THREE.Raycaster();
  const ndc=new THREE.Vector2();
  const ground=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  const hit=new THREE.Vector3();

  function mat(color, extra){
    return new THREE.MeshStandardMaterial(Object.assign({color, roughness:.62, metalness:.08}, extra||{}));
  }
  function mesh(geo, material, cast){
    const m=new THREE.Mesh(geo, material);
    m.castShadow=cast!==false; m.receiveShadow=true;
    return m;
  }
  function groundTexture(){
    const c=document.createElement('canvas'); c.width=c.height=512;
    const g=c.getContext('2d');
    g.fillStyle='#4d7a45'; g.fillRect(0,0,512,512);
    for(let i=0;i<900;i++){
      g.fillStyle=i%3?'#5b8d4e':'#3f6a3c';
      g.fillRect(Math.random()*512, Math.random()*512, 3+Math.random()*8, 2+Math.random()*5);
    }
    const tex=new THREE.CanvasTexture(c);
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
    tex.repeat.set(3,3);
    tex.colorSpace=THREE.SRGBColorSpace;
    return tex;
  }
  function makeChicken(){
    const g=new THREE.Group();
    const body=mesh(new THREE.SphereGeometry(.42,.16,.12), mat('#fff6e4'));
    body.scale.set(1.05,.85,1.15); body.position.y=.48;
    const belly=mesh(new THREE.SphereGeometry(.28,.12,.10), mat('#ffe0a8'));
    belly.position.set(0,.38,.12);
    const head=mesh(new THREE.SphereGeometry(.26,.14,.12), mat('#fffaf0'));
    head.position.set(0,.92,.18);
    const comb=mesh(new THREE.SphereGeometry(.1,.8,.8), mat('#e23b4a'));
    comb.position.set(0,1.16,.12); comb.scale.set(.7,1.1,.8);
    const comb2=comb.clone(); comb2.position.x=.1; comb2.position.y=1.12;
    const beak=mesh(new THREE.ConeGeometry(.08,.22,8), mat('#f0a202'));
    beak.rotation.x=Math.PI/2; beak.position.set(0,.88,.46);
    const eyeL=mesh(new THREE.SphereGeometry(.045,8,8), mat('#1a1240'), false);
    eyeL.position.set(-.1,.98,.36);
    const eyeR=eyeL.clone(); eyeR.position.x=.1;
    const wingL=mesh(new THREE.SphereGeometry(.22,.10,.8), mat('#f3e2b8'));
    wingL.scale.set(.45,.7,1); wingL.position.set(-.4,.5,0);
    const wingR=wingL.clone(); wingR.position.x=.4;
    const legL=mesh(new THREE.CylinderGeometry(.035,.04,.28,6), mat('#f0a202'));
    legL.position.set(-.12,.16,.04);
    const legR=legL.clone(); legR.position.x=.12;
    const cannon=new THREE.Group();
    const barrel=mesh(new THREE.CylinderGeometry(.09,.11,.7,10), mat('#8ea0b0',{metalness:.45, roughness:.35}));
    barrel.rotation.x=Math.PI/2; barrel.position.z=.28;
    const muzzle=mesh(new THREE.CylinderGeometry(.13,.13,.12,10), mat('#f4f7fb',{metalness:.3}));
    muzzle.rotation.x=Math.PI/2; muzzle.position.z=.66;
    const grip=mesh(new THREE.BoxGeometry(.12,.22,.16), mat('#3a2a18'));
    grip.position.set(0,-.12,.02);
    cannon.add(barrel, muzzle, grip);
    cannon.position.set(.28,.62,.1);
    g.add(body, belly, head, comb, comb2, beak, eyeL, eyeR, wingL, wingR, legL, legR, cannon);
    g.userData={wingL, wingR, cannon, legL, legR};
    return g;
  }
  function makeFoe(kind){
    const g=new THREE.Group();
    const outline=mat('#120c1c');
    function add(m){g.add(m); return m}
    if(kind==='bat'){
      add(mesh(new THREE.SphereGeometry(.28,10,8), mat('#c9b6ff')));
      const w1=mesh(new THREE.BoxGeometry(.7,.06,.28), mat('#8d74c4')); w1.position.set(-.42,.05,0); w1.rotation.z=.4;
      const w2=w1.clone(); w2.position.x=.42; w2.rotation.z=-.4;
      g.add(w1,w2); g.userData.wings=[w1,w2];
      g.position.y=.7;
    }else if(kind==='cat'){
      const body=add(mesh(new THREE.SphereGeometry(.34,12,10), mat('#6d5a8c')));
      body.scale.set(1.15,.8,1.3); body.position.y=.32;
      const head=add(mesh(new THREE.SphereGeometry(.24,12,10), mat('#7a68a0'))); head.position.set(0,.62,.22);
      const ear=mesh(new THREE.ConeGeometry(.08,.2,6), mat('#7a68a0')); ear.position.set(-.12,.84,.18); g.add(ear);
      const ear2=ear.clone(); ear2.position.x=.12; g.add(ear2);
      const eye=mesh(new THREE.SphereGeometry(.045,8,8), mat('#f4e27a',{emissive:'#f4e27a', emissiveIntensity:.6}), false);
      eye.position.set(-.08,.66,.42); g.add(eye); const eye2=eye.clone(); eye2.position.x=.08; g.add(eye2);
    }else if(kind==='ghost'){
      const body=add(mesh(new THREE.SphereGeometry(.38,12,10), mat('#e7f0ff',{transparent:true, opacity:.88, emissive:'#9eb6ff', emissiveIntensity:.25})));
      body.position.y=.7; body.scale.set(1,1.15,1);
      const eye=mesh(new THREE.SphereGeometry(.05,8,8), mat('#2a2450'), false); eye.position.set(-.1,.78,.3); g.add(eye);
      const eye2=eye.clone(); eye2.position.x=.1; g.add(eye2);
    }else if(kind==='pumpkin'){
      const body=add(mesh(new THREE.SphereGeometry(.42,12,10), mat('#ff9a2a',{emissive:'#ff6a00', emissiveIntensity:.35})));
      body.scale.set(1.15,.9,1.15); body.position.y=.4;
      const stem=add(mesh(new THREE.CylinderGeometry(.05,.07,.18,6), mat('#2f7a34'))); stem.position.y=.82;
      const eye=mesh(new THREE.BoxGeometry(.12,.1,.05), mat('#2a1008'), false); eye.position.set(-.12,.62,.28); g.add(eye);
      const eye2=eye.clone(); eye2.position.x=.12; g.add(eye2);
      const mouth=mesh(new THREE.BoxGeometry(.22,.06,.05), mat('#2a1008'), false); mouth.position.set(0,.48,.36); g.add(mouth);
    }else if(kind==='bones'){
      const skull=add(mesh(new THREE.SphereGeometry(.22,10,8), mat('#f4f0e6'))); skull.position.y=.95;
      const rib=add(mesh(new THREE.CylinderGeometry(.16,.2,.55,8), mat('#efe8d8'))); rib.position.y=.5;
      const eye=mesh(new THREE.SphereGeometry(.04,8,8), mat('#1a1240'), false); eye.position.set(-.07,.98,.18); g.add(eye);
      const eye2=eye.clone(); eye2.position.x=.07; g.add(eye2);
    }else{
      const boss=kind==='boss';
      const robe=add(mesh(new THREE.ConeGeometry(boss?.7:.42, boss?1.3:.9, 8), mat(boss?'#8a4dff':'#7a4ad6')));
      robe.position.y=boss?.7:.48;
      const head=add(mesh(new THREE.SphereGeometry(boss?.28:.2, 10, 8), mat('#f0c7a0'))); head.position.y=boss?1.4:.98;
      const hat=add(mesh(new THREE.ConeGeometry(boss?.42:.28, boss?.7:.48, 8), mat('#2a1848'))); hat.position.y=boss?1.85:1.28;
      const brim=add(mesh(new THREE.CylinderGeometry(boss?.5:.34, boss?.5:.34, .05, 10), mat('#3a2460'))); brim.position.y=boss?1.5:1.08;
      const broom=add(mesh(new THREE.CylinderGeometry(.03,.03, boss?1.4:1, 6), mat('#8a5a32')));
      broom.rotation.z=Math.PI/2; broom.position.set(0, boss?.7:.45, 0);
    }
    g.userData.kind=kind;
    g.traverse(o=>{if(o.isMesh){o.castShadow=true; o.receiveShadow=true}});
    return g;
  }
  function makeProp(kind, x, z, s){
    const g=new THREE.Group();
    if(kind==='pumpkin'){
      const p=mesh(new THREE.SphereGeometry(.38*s,10,8), mat('#ff8a1f',{emissive:'#ff7a18', emissiveIntensity:.35}));
      p.scale.y=.8; p.position.y=.3*s; g.add(p);
      const light=new THREE.PointLight('#ffb15a', 1.1, 5.5, 2);
      light.position.set(0,.45*s,0); g.add(light); lanterns.push(light);
    }else if(kind==='stone'){
      const st=mesh(new THREE.BoxGeometry(.55*s,.7*s,.16*s), mat('#9aa0ae'));
      st.position.y=.35*s; g.add(st);
      const top=mesh(new THREE.SphereGeometry(.28*s,8,6), mat('#9aa0ae')); top.scale.y=.45; top.position.y=.7*s; g.add(top);
    }else{
      const trunk=mesh(new THREE.CylinderGeometry(.08,.12,1.1*s,6), mat('#3a2a22')); trunk.position.y=.55*s; g.add(trunk);
      const crown=mesh(new THREE.ConeGeometry(.55*s,1.3*s,7), mat('#1d3a2c')); crown.position.y=1.4*s; g.add(crown);
    }
    g.position.set(x,0,z);
    scene.add(g);
  }
  function init(){
    if(ready)return;
    renderer=new THREE.WebGLRenderer({canvas, antialias:true, alpha:false});
    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio||1));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    scene=new THREE.Scene();
    scene.background=new THREE.Color('#243524');
    scene.fog=new THREE.Fog('#2a4030', 22, 48);
    camera=new THREE.OrthographicCamera(-8,8,8,-8,.1,80);
    hemi=new THREE.HemisphereLight('#e7f0ff','#6d8a55', 1.15);
    scene.add(hemi);
    moon=new THREE.DirectionalLight('#fff4d2', 1.7);
    moon.position.set(-8,16,6);
    moon.castShadow=true;
    moon.shadow.mapSize.set(1024,1024);
    moon.shadow.camera.near=1; moon.shadow.camera.far=40;
    moon.shadow.camera.left=-16; moon.shadow.camera.right=16;
    moon.shadow.camera.top=16; moon.shadow.camera.bottom=-16;
    scene.add(moon);
    const groundMesh=new THREE.Mesh(new THREE.PlaneGeometry(80,80), new THREE.MeshStandardMaterial({map:groundTexture(), roughness:.95}));
    groundMesh.rotation.x=-Math.PI/2; groundMesh.receiveShadow=true;
    scene.add(groundMesh);
    for(let i=0;i<28;i++){
      const a=i*2.399, r=4+(i%7)*3.1;
      makeProp(i%3===0?'tree':i%3===1?'stone':'pumpkin', Math.cos(a)*r, Math.sin(a)*r, .8+(i%4)*.15);
    }
    chicken=makeChicken();
    scene.add(chicken);
    ready=true;
    resize();
  }
  function resize(){
    if(!ready)return;
    const w=innerWidth, h=innerHeight;
    renderer.setSize(w,h,false);
    overlay.width=w; overlay.height=h;
    const aspect=w/Math.max(1,h);
    const view=h<700?5.4:6.4;
    camera.left=-view*aspect; camera.right=view*aspect;
    camera.top=view; camera.bottom=-view;
    camera.updateProjectionMatrix();
  }
  function poolGet(pool, make){
    let item=pool.find(p=>!p.visible);
    if(!item){item=make(); pool.push(item); scene.add(item)}
    item.visible=true;
    return item;
  }
  function shotMesh(){
    const m=mesh(new THREE.SphereGeometry(.28,10,8), mat('#fff4c4',{emissive:'#ffe08a', emissiveIntensity:1.6}), false);
    return m;
  }
  function gemMesh(){
    const m=mesh(new THREE.OctahedronGeometry(.16), mat('#ffd36a',{emissive:'#ffb703', emissiveIntensity:.8}), false);
    return m;
  }
  function render(B, t, state){
    if(!B){return}
    init();
    canvas.style.display='block';
    const shake=B.shake||0;
    camera.position.set(B.x+(Math.random()-.5)*shake*.04, 11, B.y+9);
    camera.lookAt(B.x, .4, B.y);
    moon.position.set(B.x-8, 16, B.y+6);
    moon.target.position.set(B.x,0,B.y);
    moon.target.updateMatrixWorld();
    if(!moon.target.parent) scene.add(moon.target);

    const moving=Math.hypot(B.vx,B.vy)>.4;
    chicken.scale.setScalar(1.55);
    chicken.position.set(B.x, moving?Math.abs(Math.sin(t*12))*.1:0, B.y);
    chicken.rotation.y=Math.atan2(B.vx, B.vy||.001);
    const flap=Math.sin(t*14)*.45;
    chicken.userData.wingL.rotation.z=.4+flap;
    chicken.userData.wingR.rotation.z=-.4-flap;
    chicken.userData.legL.rotation.x=moving?Math.sin(t*14)*.5:0;
    chicken.userData.legR.rotation.x=moving?-Math.sin(t*14)*.5:0;
    chicken.userData.cannon.rotation.y=B.aim - chicken.rotation.y;
    chicken.userData.cannon.position.z=.1 - (B.fx&&B.fx.length?.08:0);
    chicken.visible=!(B.flash>0 && Math.floor(t*20)%2===0);

    foePool.forEach(f=>f.visible=false);
    B.foes.forEach((f,i)=>{
      let node=foePool[i];
      if(!node || node.userData.kind!==f.kind){
        if(node) scene.remove(node);
        node=makeFoe(f.kind);
        foePool[i]=node; scene.add(node);
      }
      node.visible=f.hp>0;
      const bob=f.kind==='bat'||f.kind==='ghost'?Math.sin(t*6+f.p)*.12:Math.abs(Math.sin(t*8+f.p))*.05;
      node.position.set(f.x, bob, f.y);
      node.rotation.y=Math.atan2(B.x-f.x, B.y-f.y);
      const s=(f.r||.5)/.42;
      node.scale.setScalar(f.kind==='boss'?1.7:s);
      if(node.userData.wings){
        node.userData.wings[0].rotation.z=.3+Math.sin(t*16+f.p)*.5;
        node.userData.wings[1].rotation.z=-.3-Math.sin(t*16+f.p)*.5;
      }
      node.traverse(o=>{
        if(o.isMesh && o.material && o.material.emissive){
          o.material.emissiveIntensity=f.flash>0?1.4:(o.userData.baseEmissive||o.material.emissiveIntensity||0);
        }
      });
    });

    shotPool.forEach(s=>s.visible=false);
    B.shots.forEach((s,i)=>{
      const node=poolGet(shotPool, shotMesh);
      node.position.set(s.x, s.kind==='grenade'?.7:.45, s.y);
      const col=s.foe?'#e08bff':s.kind==='grenade'?'#ffb347':s.kind==='boom'?'#ffe08a':'#fff6d0';
      node.material.color.set(col);
      node.material.emissive.set(col);
      node.scale.setScalar(s.kind==='grenade'?1.3:1);
      if(s.kind==='boom') node.rotation.y=t*10;
    });
    gemPool.forEach(s=>s.visible=false);
    B.gems.forEach(g=>{
      const node=poolGet(gemPool, gemMesh);
      node.position.set(g.x, .35+Math.sin(t*6+g.x)*.08, g.y);
      node.rotation.y=t*2;
      node.material.color.set(g.v>1?'#ff9bff':'#ffd36a');
    });

    fxPool.forEach(s=>s.visible=false);
    (B.arcs||[]).forEach(a=>{
      const node=poolGet(fxPool, ()=>mesh(new THREE.TorusGeometry(1,.08,6,18,Math.PI), mat('#ffe08a',{emissive:'#ffd36a', emissiveIntensity:1.2}), false));
      node.position.set(a.x,.45,a.y);
      node.rotation.set(Math.PI/2, 0, -a.a);
      node.scale.setScalar((a.r||2)*.55);
    });
    (B.beams||[]).forEach(bm=>{
      const node=poolGet(fxPool, ()=>mesh(new THREE.CylinderGeometry(.07,.07,1,6), mat('#9ef0ff',{emissive:'#9ef0ff', emissiveIntensity:1.6}), false));
      if(bm.kind==='bolt'){
        const dx=bm.x2-bm.x, dz=bm.y2-bm.y, len=Math.hypot(dx,dz)||.01;
        node.position.set((bm.x+bm.x2)/2, .7, (bm.y+bm.y2)/2);
        node.scale.set(1,len,1);
        node.rotation.set(Math.PI/2, Math.atan2(dx,dz), 0);
      }else{
        const len=bm.len||8;
        node.position.set(bm.x+Math.cos(bm.a)*len/2, .55, bm.y+Math.sin(bm.a)*len/2);
        node.scale.set(1.4,len,1.4);
        node.rotation.set(Math.PI/2, bm.a, 0);
      }
    });
    if(B.weapons&&B.weapons.orbit){
      const n=1+B.weapons.orbit, rad=1.5+B.weapons.orbit*.15;
      for(let i=0;i<n;i++){
        const a=t*2.4+i*Math.PI*2/n;
        const node=poolGet(fxPool, ()=>mesh(new THREE.SphereGeometry(.16,8,8), mat('#7dfff2',{emissive:'#7dfff2', emissiveIntensity:1.1}), false));
        node.position.set(B.x+Math.cos(a)*rad, .55, B.y+Math.sin(a)*rad);
      }
    }
    (B.fx||[]).forEach(fx=>{
      const node=poolGet(fxPool, ()=>mesh(new THREE.SphereGeometry(.22,8,8), mat('#fff4b0',{emissive:'#ffe08a', emissiveIntensity:2}), false));
      node.position.set(fx.x,.6,fx.y);
      node.scale.setScalar(1.4);
    });

    renderer.render(scene, camera);
    drawHudBits(B, state);
  }
  function drawHudBits(B, state){
    // damage numbers are projected onto a 2d overlay drawn by the caller via project()
  }
  function project(x,y,z){
    if(!ready)return null;
    const v=new THREE.Vector3(x,y,z).project(camera);
    return {x:(v.x*.5+.5)*innerWidth, y:(-v.y*.5+.5)*innerHeight};
  }
  function groundPoint(clientX, clientY){
    if(!ready)return null;
    ndc.x=(clientX/innerWidth)*2-1;
    ndc.y=-(clientY/innerHeight)*2+1;
    ray.setFromCamera(ndc, camera);
    if(!ray.ray.intersectPlane(ground, hit))return null;
    return {x:hit.x, y:hit.z};
  }
  function hide(){canvas.style.display='none'; overlay.style.display='none'}
  function show(){init(); canvas.style.display='block'; overlay.style.display='block'; resize()}
  addEventListener('resize', resize);
  window.Battle3D={show, hide, resize, render, project, groundPoint, canvas, overlay, octx};
})();
