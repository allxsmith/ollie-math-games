/* Battle mode, part 1: a small WebGL renderer.
   - every creature and prop is a mesh built in code (models.js) and drawn with instancing
   - legs, wings and arms move in the vertex shader, so a big crowd costs very little
   - one soft shadow map, a dark coloured outline, and one batch of flat sprites for effects */
(function(){
'use strict';
const BT=window.BT=window.BT||{};

// ---------- matrices (column-major) ----------
const M4={
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
  persp(fov,asp,n,f){const t=1/Math.tan(fov/2),o=new Float32Array(16);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
  ortho(l,r,b,t,n,f){const o=new Float32Array(16);o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  look(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=1/Math.hypot(zx,zy,zz);zx*=l;zy*=l;zz*=l;
    let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=1/Math.hypot(xx,xy,xz);xx*=l;xy*=l;xz*=l;
    const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1])}
};
BT.M4=M4;

// ---------- shaders ----------
const ANIM=`
attribute vec3 aPos;attribute vec4 aNor;attribute vec4 aCol;attribute vec4 aMat;
attribute vec4 i0;attribute vec4 i1;attribute vec4 i2;
uniform mat4 uVP;uniform vec4 uLimb[12];uniform float uTime;
vec2 rot(vec2 v,float a){float s=sin(a),c=cos(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
// i0: x y z yaw   i1: size, stride phase, white flash, how fast it walks 0..1   i2: squash, attack 0..1, lean, tint(+blue wet, -dark)
void pose(inout vec3 p,inout vec3 n){
  float k=floor(aMat.z*255.+.5),w=i1.w,s=sin(i1.y),at=i2.y;
  if(k>.5){
    vec4 L=uLimb[int(k)];vec3 q=p-L.xyz;float t=L.w,a=0.;
    if(t<1.5){a=s*.85*w;q.yz=rot(q.yz,a);n.yz=rot(n.yz,a);}
    else if(t<2.5){a=-s*.85*w;q.yz=rot(q.yz,a);n.yz=rot(n.yz,a);}
    else if(t<3.5){a=-s*.6*w-at*1.9;q.yz=rot(q.yz,a);n.yz=rot(n.yz,a);}
    else if(t<4.5){a=s*.6*w-at*1.9;q.yz=rot(q.yz,a);n.yz=rot(n.yz,a);}
    else if(t<5.5){a=.12+.16*sin(i1.y*2.)*w+at*1.25;q.xy=rot(q.xy,a);n.xy=rot(n.xy,a);}
    else if(t<6.5){a=-.12-.16*sin(i1.y*2.)*w-at*1.25;q.xy=rot(q.xy,a);n.xy=rot(n.xy,a);}
    else if(t<7.5){a=.07*sin(i1.y*2.+.8)*(.35+w)-at*.18;q.yz=rot(q.yz,a);n.yz=rot(n.yz,a);q.xy=rot(q.xy,.06*s*w);}
    else if(t<8.5){a=.16*sin(i1.y+1.2)*(.3+w);q.xz=rot(q.xz,a);n.xz=rot(n.xz,a);}
    else if(t<9.5){a=.1*sin(i1.y*2.+p.x)*(.5+w)-at*.5;q.yz=rot(q.yz,a);n.yz=rot(n.yz,a);}
    else if(t<10.5){a=.3*s*w*sign(p.x);q.xz=rot(q.xz,a);n.xz=rot(n.xz,a);q.y+=max(0.,cos(i1.y))*.2*w*length(q.xz);}
    else if(t<11.5){a=uTime*7.;q.xz=rot(q.xz,a);n.xz=rot(n.xz,a);}
    else if(t<12.5){a=sin(uTime*19.+i1.y)*.75;q.xy=rot(q.xy,a);n.xy=rot(n.xy,a);}
    else if(t<13.5){a=-sin(uTime*19.+i1.y)*.75;q.xy=rot(q.xy,a);n.xy=rot(n.xy,a);}
    else {a=-.3*s*w*sign(p.x);q.xz=rot(q.xz,a);n.xz=rot(n.xz,a);q.y+=max(0.,-cos(i1.y))*.2*w*length(q.xz);}
    p=q+L.xyz;
  }
  float sq=i2.x;p.y*=1.-sq*.4;p.xz*=1.+sq*.24;
  float roll=i2.z+s*.055*w;p.xy=rot(p.xy,roll);n.xy=rot(n.xy,roll);
  p.y+=abs(s)*.09*w;
  float c=cos(i0.w),d=sin(i0.w);
  p.xz=vec2(c*p.x+d*p.z,-d*p.x+c*p.z);n.xz=vec2(c*n.x+d*n.z,-d*n.x+c*n.z);
  p*=i1.x;p.y*=1.14;p.z-=p.y*uLimb[0].x;p+=i0.xyz;
}`;
const LIGHT=`
precision highp float;
uniform vec3 uSun,uSunCol,uSky,uGnd,uFog,uCam,uHero;uniform vec4 uLamp;uniform vec2 uFogR;uniform sampler2D uSh;uniform float uShOn;
varying vec4 vSh;
float unpack(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float tap(vec2 u,float z){return step(z,unpack(texture2D(uSh,u)));}
float shadow(float bias){
  if(uShOn<.5)return 1.;
  vec3 s=vSh.xyz*.5+.5;if(s.x<.01||s.x>.99||s.y<.01||s.y>.99)return 1.;
  float z=s.z-bias,e=1./uShOn;vec2 f=fract(s.xy*uShOn-.5),b=(floor(s.xy*uShOn-.5)+.5)*e;
  float a0=tap(b,z),a1=tap(b+vec2(e,0.),z),a2=tap(b+vec2(0.,e),z),a3=tap(b+vec2(e,e),z);
  float r=mix(mix(a0,a1,f.x),mix(a2,a3,f.x),f.y);
  r+=tap(b+vec2(-1.2*e,.5*e),z)+tap(b+vec2(2.2*e,.5*e),z)+tap(b+vec2(.5*e,-1.2*e),z)+tap(b+vec2(.5*e,2.2*e),z);
  vec2 g=abs(vSh.xy);float edge=smoothstep(.85,.98,max(g.x,g.y));
  return mix(r*.2,1.,edge);
}
vec3 fog(vec3 c,vec3 w){float d=length((w-uHero)*vec3(1.,0.,1.15));return mix(c,uFog,smoothstep(uFogR.x,uFogR.y,d)*.92);}
vec3 lamp(vec3 w,vec3 n){vec3 d=uHero+vec3(0.,2.2,.6)-w;float l=length(d);return uLamp.rgb*max(0.,dot(n,d/l)*.6+.4)/(1.+l*l*uLamp.w);}
vec3 tone(vec3 c){c=c/(1.+max(max(c.r,c.g),c.b)*.12);return pow(clamp(c,0.,1.),vec3(.4545));}
`;
const VS_SOLID=ANIM+`
uniform mat4 uSM;varying vec4 vSh;varying vec3 vN,vC,vW;varying vec4 vM;
void main(){
  vec3 p=aPos,n=aNor.xyz;pose(p,n);n=normalize(n*vec3(1.,.88,1.));
  vN=n;vW=p;vC=aCol.rgb*aCol.rgb;vC=mix(vC,vC*vec3(.45,.75,1.5)+vec3(0.,.05,.16),max(0.,i2.w));vC*=1.-.75*max(0.,-i2.w);
  vM=vec4(aMat.xy,aCol.a,i1.z);
  vSh=uSM*vec4(p+n*.05,1.);gl_Position=uVP*vec4(p,1.);
}`;
const FS_SOLID=LIGHT+`
varying vec3 vN,vC,vW;varying vec4 vM;
void main(){
  vec3 n=normalize(vN),v=normalize(uCam-vW);float ao=vM.z;
  float nl=dot(n,uSun),sh=shadow(.004);
  float lit=smoothstep(-.12,.38,nl)*(.72+.28*smoothstep(.3,.95,nl))*sh;
  vec3 amb=mix(uGnd,uSky,n.y*.5+.5)*mix(.35,1.,ao);
  vec3 c=vC*(amb+uSunCol*lit*mix(.75,1.,ao)+lamp(vW,n));
  vec3 h=normalize(uSun+v);float sp=pow(max(0.,dot(n,h)),mix(14.,70.,vM.y))*vM.y;
  c+=uSunCol*smoothstep(.18,.5,sp)*.42*vM.y*(.35+.65*sh);
  float rim=pow(1.-max(0.,dot(n,v)),3.);c+=(uSky*1.1+uSunCol*.25*sh)*rim*(.35+.65*max(0.,n.y))*.55*ao;
  c=mix(c,vC*2.4,vM.x);
  c=mix(c,vec3(1.6,1.5,1.35),vM.w*.8);
  gl_FragColor=vec4(tone(fog(c,vW)),1.);
}`;
const VS_OUT=ANIM+`
uniform vec2 uPx;uniform vec3 uHero;uniform float uBack;varying vec3 vC,vW;
void main(){
  vec3 p=aPos,n=aNor.xyz;pose(p,n);vW=p;vC=aCol.rgb*aCol.rgb*.10+vec3(.006,.003,.01);vC=mix(vC,vec3(1.),i1.z*.5);
  vec4 c=uVP*vec4(p,1.),e=uVP*vec4(p+n*.05,1.);
  vec2 d=(e.xy/e.w-c.xy/c.w)*uPx;d=d/max(length(d),.0001);
  c.xy+=d/uPx*uPx.y*.0042*c.w;c.z+=(.0006-uBack)*c.w;gl_Position=c;
}`;
const FS_OUT=`precision highp float;uniform vec3 uFog;uniform vec2 uFogR;uniform vec3 uHero;varying vec3 vC,vW;
void main(){float d=length((vW-uHero)*vec3(1.,0.,1.15));gl_FragColor=vec4(pow(mix(vC,uFog,smoothstep(uFogR.x,uFogR.y,d)*.92),vec3(.4545)),1.);}`;
const VS_DEP=ANIM+`varying float vZ;void main(){vec3 p=aPos,n=aNor.xyz;pose(p,n);gl_Position=uVP*vec4(p,1.);vZ=gl_Position.z*.5+.5;}`;
const FS_DEP=`precision highp float;varying float vZ;
void main(){vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
const FS_GHOST=`precision highp float;varying vec3 vC,vW;uniform vec4 uGhost;void main(){float s=step(.5,fract((gl_FragCoord.x+gl_FragCoord.y)*.125));gl_FragColor=vec4(uGhost.rgb,uGhost.a*(.65+.35*s));}`;
// ground: colour per vertex, painted detail texture, a second colour (path, ice, soil) with crisp hand-cut edges
const VS_GRD=`
attribute vec3 aPos;attribute vec4 aCol;attribute vec4 aCo2;attribute vec4 aMix;uniform mat4 uVP,uSM;varying vec4 vSh;varying vec3 vW,vA,vB;varying vec4 vX;
void main(){vW=aPos;vA=aCol.rgb*aCol.rgb;vB=aCo2.rgb*aCo2.rgb;vX=aMix;vSh=uSM*vec4(aPos,1.);gl_Position=uVP*vec4(aPos,1.);}`;
const FS_GRD=LIGHT+`
uniform sampler2D uDet;uniform float uTime;varying vec3 vW,vA,vB;varying vec4 vX;
void main(){
  vec2 u=vW.xz;vec4 d=texture2D(uDet,u*.105),e=texture2D(uDet,u*.031+.37);
  float edge=vX.x+(e.a-.5)*.34+(d.a-.5)*.16,k=smoothstep(.47,.53,edge),rimk=smoothstep(.36,.47,edge)*(1.-k);
  float ice=vX.y;
  vec3 g=vA*(.74+.42*d.r+.26*(e.a-.5));
  vec3 q=vB*(.80+.34*d.g+.24*(e.a-.5));
  vec2 w=u*.105+vec2(0.,.0);float scr=texture2D(uDet,w*1.7).b;
  q=mix(q,vB*(.92+.2*e.b)+vec3(.35)*smoothstep(.72,.8,scr)*.45,ice);
  vec3 c=mix(g,q,k);c*=1.-.30*rimk*(1.-ice*.4);
  c=mix(c,c*1.18,smoothstep(.53,.60,edge)*(1.-smoothstep(.60,.70,edge))*(1.-ice));
  float sh=shadow(.0022);vec3 n=vec3(0.,1.,0.);
  vec3 l=uSky*.98+uSunCol*(.80*sh)+lamp(vW,n)*1.15;
  c*=l;
  vec3 v=normalize(uCam-vW),h=normalize(uSun+v);
  float gl=pow(max(0.,dot(normalize(n+vec3(d.r-.5,0.,d.g-.5)*.22),h)),60.);
  c+=uSunCol*gl*(.7*ice*k+vX.z*.5)*(.4+.6*sh);
  float wat=vX.z*k;c+=uSky*wat*.12*(.5+.5*sin(u.x*2.1+u.y*1.3+uTime*1.4+e.a*9.));
  gl_FragColor=vec4(tone(fog(c,vW)),1.);
}`;
const VS_SPR=`
attribute vec2 aPos;attribute vec4 s0,s1,s2;uniform mat4 uVP;uniform vec3 uUp;varying vec2 vU;varying vec4 vC;varying float vAdd;
void main(){
  vec2 q=aPos*vec2(s1.w,1.);float c=cos(s1.y),s=sin(s1.y);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y)*s0.w;
  float f=s1.z;vAdd=step(1.5,f);f-=vAdd*2.;
  vec3 p=s0.xyz+(f>.5?vec3(q.x,0.,-q.y):vec3(q.x,0.,0.)+uUp*q.y);
  gl_Position=uVP*vec4(p,1.);if(f<.5)gl_Position.z-=(.0012+vAdd*.03)*gl_Position.w;
  vec2 cell=vec2(mod(s1.x,8.),floor(s1.x/8.));vU=(cell+vec2(aPos.x,-aPos.y)*.97*.5+.5)/8.;vC=s2;
}`;
const FS_SPR=`precision highp float;uniform sampler2D uTex;varying vec2 vU;varying vec4 vC;varying float vAdd;
void main(){vec4 t=texture2D(uTex,vU);float a=t.a*vC.a;gl_FragColor=vec4(t.rgb*vC.rgb*vC.a,a*(1.-vAdd));}`;

const ATTR=['aPos','aNor','aCol','aMat','i0','i1','i2'];
const IF=12;                       // floats per instance
class Renderer{
  constructor(canvas){
    this.cv=canvas;this.meshes=[];this.ok=false;
    const o={antialias:true,alpha:false,depth:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false};
    const gl=this.gl=canvas.getContext('webgl',o)||canvas.getContext('experimental-webgl',o);
    if(!gl)return;
    this.shadowSize=1024;this.outline=true;this.shadows=true;this.crowdOutline=true;
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false});
    canvas.addEventListener('webglcontextrestored',()=>{this.setup();this.meshes.forEach(m=>this.upload(m));if(this.onrestore)this.onrestore()});
    this.setup();
  }
  setup(){
    const gl=this.gl;this.ia=gl.getExtension('ANGLE_instanced_arrays');gl.getExtension('OES_element_index_uint');
    if(!this.ia){this.ok=false;return}
    const mk=(v,f,at)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,'precision highp float;'+v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('battle shader: '+gl.getShaderInfoLog(h));gl.attachShader(p,h)}
      at.forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error('battle link: '+gl.getProgramInfoLog(p));
      const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n)}return {p,u}};
    this.P={solid:mk(VS_SOLID,FS_SOLID,ATTR),out:mk(VS_OUT,FS_OUT,ATTR),dep:mk(VS_DEP,FS_DEP,ATTR),ghost:mk(VS_OUT,FS_GHOST,ATTR),
      grd:mk(VS_GRD,FS_GRD,['aPos','aCol','aCo2','aMix']),spr:mk(VS_SPR,FS_SPR,['aPos','s0','s1','s2'])};
    const S=this.shadowSize;this.shTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,a[0],a[1]));
    const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,S,S);
    this.shFb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.shTex,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    this.ib=gl.createBuffer();this.sb=gl.createBuffer();
    this.quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);
    this.ok=true;
  }
  tex(canvas,repeat){
    const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,repeat?false:true);
    if(canvas.data&&canvas.w)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.w,canvas.h,0,gl.RGBA,gl.UNSIGNED_BYTE,canvas.data);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const w=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w);
    const an=repeat&&gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameteri(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
    return t;
  }
  // geo comes from models.js: {pos,nor,col,mat,idx,limbs}
  mesh(geo,o){const m=Object.assign({geo,n:0,inst:new Float32Array(IF*64),shadow:true,outline:true},o);this.meshes.push(m);if(this.ok)this.upload(m);return m}
  upload(m){
    const gl=this.gl,g=m.geo,nv=g.pos.length/3,buf=new ArrayBuffer(nv*24),f=new Float32Array(buf),b=new Uint8Array(buf),s=new Int8Array(buf);
    for(let i=0;i<nv;i++){f[i*6]=g.pos[i*3];f[i*6+1]=g.pos[i*3+1];f[i*6+2]=g.pos[i*3+2];for(let k=0;k<3;k++)s[i*24+12+k]=Math.round(g.nor[i*3+k]*127);for(let k=0;k<4;k++){b[i*24+16+k]=g.col[i*4+k];b[i*24+20+k]=g.mat[i*4+k]}}
    m.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
    m.eb=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(g.idx),gl.STATIC_DRAW);
    m.count=g.idx.length;m.limb=new Float32Array(48);m.limb[0]=m.face?.2:0;(g.limbs||[]).forEach((l,i)=>m.limb.set(l,(i+1)*4));
  }
  // queue one copy of a mesh for this frame
  put(m,x,y,z,yaw,size,phase,flash,walk,squash,attack,lean,tint){
    let a=m.inst,i=m.n*IF;if(i+IF>a.length){const b=new Float32Array(a.length*2);b.set(a);a=m.inst=b}
    a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=yaw||0;a[i+4]=size==null?1:size;a[i+5]=phase||0;a[i+6]=flash||0;a[i+7]=walk||0;a[i+8]=squash||0;a[i+9]=attack||0;a[i+10]=lean||0;a[i+11]=tint||0;m.n++;
  }
  begin(){for(const m of this.meshes)m.n=0;this.sn=0;this.dn=0}
  // sprites: kind 0 = on the ground (drawn under creatures), 1 = in the air
  spr(ground,x,y,z,size,cell,rot,flat,add,asp,r,g,b,a){
    const key=ground?'dec':'air',cnt=ground?'dn':'sn';let q=this[key]||(this[key]=new Float32Array(12*512)),i=this[cnt]*12;
    if(i+12>q.length){const n=new Float32Array(q.length*2);n.set(q);q=this[key]=n}
    q[i]=x;q[i+1]=y;q[i+2]=z;q[i+3]=size;q[i+4]=cell;q[i+5]=rot;q[i+6]=(flat?1:0)+(add?2:0);q[i+7]=asp||1;q[i+8]=r;q[i+9]=g;q[i+10]=b;q[i+11]=a;this[cnt]++;
  }
  bindMesh(m,off){
    const gl=this.gl,ia=this.ia;gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,4,gl.BYTE,true,24,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,24,16);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,24,20);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);for(let k=0;k<3;k++)gl.vertexAttribPointer(4+k,4,gl.FLOAT,false,48,off+k*16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.eb);
  }
  drawAll(P,filter){
    const gl=this.gl;
    for(const m of this.meshes){if(!m.n||!m.vb||(filter&&!filter(m)))continue;
      this.bindMesh(m,m.off);gl.uniform4fv(P.u.uLimb,m.limb);
      this.ia.drawElementsInstancedANGLE(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,m.n);this.calls++;this.tris+=m.count/3*m.n}
  }
  attribs(n,div){const gl=this.gl;for(let i=0;i<7;i++){if(i<n)gl.enableVertexAttribArray(i);else gl.disableVertexAttribArray(i);this.ia.vertexAttribDivisorANGLE(i,div[i]||0)}}
  light(P,L){const gl=this.gl,u=P.u;gl.uniform3fv(u.uSun,L.sun);gl.uniform3fv(u.uSunCol,L.sunCol);gl.uniform3fv(u.uSky,L.sky);if(u.uGnd)gl.uniform3fv(u.uGnd,L.gnd);gl.uniform3fv(u.uCam,this.eye);gl.uniform4fv(u.uLamp,L.lamp);
    gl.uniform1i(u.uSh,0);gl.uniform1f(u.uShOn,this.shadows?this.shadowSize:0);gl.uniformMatrix4fv(u.uSM,false,this.sm);if(u.uTime)gl.uniform1f(u.uTime,this.time)}
  fogU(P,L){const gl=this.gl,u=P.u;gl.uniform3fv(u.uFog,L.fog);gl.uniform2fv(u.uFogR,L.fogR);gl.uniform3fv(u.uHero,this.hero)}
  // V: {x,z,dist,tilt,fov,w,h,shake,hero:[x,y,z],ground:[{vb,eb,count}],time}
  render(V,L){
    const gl=this.gl;if(!this.ok||gl.isContextLost())return;
    this.calls=0;this.tris=0;this.time=V.time;this.hero=V.hero;
    const c=Math.cos(V.tilt),s=Math.sin(V.tilt),tx=V.x+(V.sx||0),tz=V.z+(V.sz||0);
    this.eye=[tx,s*V.dist+.6,tz+c*V.dist];
    const vp=this.vp=M4.mul(M4.persp(V.fov,V.w/V.h,V.dist*.35,V.dist*2.4),M4.look(this.eye,[tx,.6,tz],[0,1,0]));
    this.up=[0,c,-s];
    // shadow camera follows the view, snapped to whole shadow pixels so edges don't crawl
    const R=V.shR||17,q=2*R/this.shadowSize,sx=Math.round(tx/q)*q,sz=Math.round((tz-1)/q)*q,d=L.sun;
    this.sm=M4.mul(M4.ortho(-R,R,-R,R,1,70),M4.look([sx+d[0]*35,d[1]*35,sz+d[2]*35],[sx,0,sz],[0,0,-1]));
    let n=0;for(const m of this.meshes){m.off=n*48;n+=m.n}
    if(!this.all||this.all.length<n*IF)this.all=new Float32Array(Math.ceil(n*1.3+64)*IF);
    let o=0;for(const m of this.meshes)if(m.n){this.all.set(m.inst.subarray(0,m.n*IF),o);o+=m.n*IF}
    gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);gl.bufferData(gl.ARRAY_BUFFER,this.all.subarray(0,o),gl.DYNAMIC_DRAW);
    const I=[0,0,0,0,1,1,1];
    gl.disable(gl.BLEND);gl.depthMask(true);gl.activeTexture(gl.TEXTURE0);
    if(this.shadows){
      gl.bindFramebuffer(gl.FRAMEBUFFER,this.shFb);gl.viewport(0,0,this.shadowSize,this.shadowSize);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const P=this.P.dep;gl.useProgram(P.p);this.attribs(7,I);gl.uniformMatrix4fv(P.u.uVP,false,this.sm);gl.uniform1f(P.u.uTime,V.time);gl.cullFace(gl.BACK);this.drawAll(P,m=>m.shadow);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    }
    gl.viewport(0,0,V.w,V.h);gl.clearColor(Math.pow(L.fog[0],.4545),Math.pow(L.fog[1],.4545),Math.pow(L.fog[2],.4545),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D,this.shTex);
    // creatures and props first, so the ground behind them is skipped
    let P=this.P.solid;gl.useProgram(P.p);this.attribs(7,I);gl.cullFace(gl.BACK);gl.uniformMatrix4fv(P.u.uVP,false,vp);this.light(P,L);this.fogU(P,L);this.drawAll(P);
    if(this.outline){P=this.P.out;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform1f(P.u.uTime,V.time);gl.uniform2f(P.u.uPx,V.w/2,V.h/2);this.fogU(P,L);gl.cullFace(gl.FRONT);this.drawAll(P,m=>m.outline&&(this.crowdOutline||!m.crowd));gl.cullFace(gl.BACK)}
    if(V.ground){
      P=this.P.grd;gl.useProgram(P.p);this.attribs(4,[]);gl.uniformMatrix4fv(P.u.uVP,false,vp);this.light(P,L);this.fogU(P,L);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.detail);gl.uniform1i(P.u.uDet,1);gl.activeTexture(gl.TEXTURE0);
      for(const g of V.ground){gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,24,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,24,16);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,24,20);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.eb);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,0);this.calls++;this.tris+=g.count/3}
    }
    // the hero shows through trees as a soft shape
    if(V.ghost&&V.ghost.n){P=this.P.ghost;gl.useProgram(P.p);this.attribs(7,I);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthFunc(gl.GREATER);gl.depthMask(false);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform1f(P.u.uTime,V.time);gl.uniform2f(P.u.uPx,V.w/2,V.h/2);gl.uniform4f(P.u.uGhost,1,.93,.6,.5);gl.uniform1f(P.u.uBack,.055);this.drawAll(P,m=>m===V.ghost);gl.depthFunc(gl.LEQUAL)}
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);
    P=this.P.spr;gl.useProgram(P.p);this.attribs(4,[0,1,1,1]);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform3fv(P.u.uUp,this.up);gl.bindTexture(gl.TEXTURE_2D,this.atlas);
    for(const [arr,cnt] of [[this.dec,this.dn],[this.air,this.sn]]){if(!cnt)continue;gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,this.sb);gl.bufferData(gl.ARRAY_BUFFER,arr.subarray(0,cnt*12),gl.DYNAMIC_DRAW);for(let k=0;k<3;k++)gl.vertexAttribPointer(1+k,4,gl.FLOAT,false,48,k*16);this.ia.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP,0,4,cnt);this.calls++}
    gl.enable(gl.CULL_FACE);gl.depthMask(true);gl.disable(gl.BLEND);
  }
  // a picture of one model on a clear background, for cards and menus
  icon(m,size,o){
    o=o||{};const gl=this.gl,S=size*2,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,S,S,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,S,S);
    const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);
    // fit the camera to the model
    const g=m.geo.pos;let lo=[9,9,9],hi=[-9,-9,-9];const yaw=o.yaw==null?.5:o.yaw,cy=Math.cos(yaw),sy=Math.sin(yaw);
    const el=o.tilt==null?.35:o.tilt,ce=Math.cos(el),se=Math.sin(el);
    for(let i=0;i<g.length;i+=3){const x=cy*g[i]+sy*g[i+2],z=-sy*g[i]+cy*g[i+2],y=g[i+1]*1.14,v=[x,y*ce-z*se,0];for(let k=0;k<2;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k])}}
    const r=Math.max(hi[0]-lo[0],hi[1]-lo[1])/2*1.1,mx=(lo[0]+hi[0])/2,my=(lo[1]+hi[1])/2;
    const view=M4.look([0,se*20,ce*20],[0,0,0],[0,1,0]),vp=M4.mul(M4.ortho(mx-r,mx+r,my-r,my+r,1,60),view);
    this.eye=[0,se*20,ce*20];this.hero=[0,0,0];this.sm=vp;this.time=o.time||0;const keep=this.shadows;this.shadows=false;
    const L={sun:[-.45,.72,.53],sunCol:[1.0,.92,.76],sky:[.42,.45,.6],gnd:[.24,.18,.2],lamp:[0,0,0,1],fog:[0,0,0],fogR:[900,999]};
    const one=new Float32Array([0,0,0,yaw,1,o.phase||0,0,0,0,o.attack||0,0,0]);gl.bindBuffer(gl.ARRAY_BUFFER,this.ib);gl.bufferData(gl.ARRAY_BUFFER,one,gl.DYNAMIC_DRAW);
    gl.viewport(0,0,S,S);gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);this.attribs(7,[0,0,0,0,1,1,1]);
    // the picture must not still be plugged in as the shadow map while it is drawn, or browsers refuse the draw
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.shTex);
    let P=this.P.solid;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);this.light(P,L);this.fogU(P,L);this.bindMesh(m,0);gl.uniform4fv(P.u.uLimb,m.limb);gl.cullFace(gl.BACK);this.ia.drawElementsInstancedANGLE(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,1);
    P=this.P.out;gl.useProgram(P.p);gl.uniformMatrix4fv(P.u.uVP,false,vp);gl.uniform1f(P.u.uTime,this.time);gl.uniform2f(P.u.uPx,S/2,S/2*3.2);this.fogU(P,L);gl.uniform4fv(P.u.uLimb,m.limb);gl.cullFace(gl.FRONT);this.ia.drawElementsInstancedANGLE(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0,1);gl.cullFace(gl.BACK);
    const px=new Uint8Array(S*S*4);gl.readPixels(0,0,S,S,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(rb);gl.deleteTexture(t);this.shadows=keep;
    const a=document.createElement('canvas');a.width=a.height=S;const ax=a.getContext('2d'),im=ax.createImageData(S,S);for(let y=0;y<S;y++)im.data.set(px.subarray((S-1-y)*S*4,(S-y)*S*4),y*S*4);ax.putImageData(im,0,0);
    const b=document.createElement('canvas');b.width=b.height=size;const bx=b.getContext('2d');bx.imageSmoothingQuality='high';bx.drawImage(a,0,0,size,size);return b;
  }
}
BT.Renderer=Renderer;
})();
