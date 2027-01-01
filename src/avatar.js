import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Coordinates are relative to the center of the head, with +Z facing the camera.
function sculpt() {
  const parts = [];
  const skin = 0xbf805f, hair = 0x17151a;
  function paint(g, hex, temp) {
    const n = g.attributes.position.count;
    const tint = new T.Color(hex).convertLinearToSRGB();
    const colors = new Float32Array(3*n);
    for (let i=0; i<n; i++) tint.toArray(colors,3*i);
    g.setAttribute("tint",new T.BufferAttribute(colors,3));
    g.setAttribute("temp",new T.BufferAttribute(new Float32Array(n).fill(temp),1));
    g.deleteAttribute("uv");
    parts.push(g);
    return g;
  }
  function oval(x,y,z,w,h,d,color,heat,angle=0) {
    const g = new T.SphereGeometry(1,32,24);
    return paint(g.scale(w,h,d).rotateZ(angle).translate(x,y,z),color,heat);
  }
  // Sweep a tapered lock, brow or crease along a curved centerline.
  function sweep(points,r,color,heat,taper=.85) {
    const path = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const g = new T.TubeGeometry(path,24, r,12,false);
    const pos = g.attributes.position;
    for(let i=0;i<=24;i++) {
      const center = path.getPointAt(i/24);
      const scale = 1-taper*Math.pow(Math.cos(Math.PI*i/24),4);
      for(let j=0;j<=12;j++){
        const k=i*13+j;
        const v=new T.Vector3().fromBufferAttribute(pos,k).lerp(center,1-scale);
        pos.setXYZ(k,v.x,v.y,v.z);
      }
    }
    g.computeVertexNormals();
    paint(g,color,heat);
  }

  const face=paint(new T.SphereGeometry(1,96,80),skin,.69);
  const p=face.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const cheek=Math.exp(-18*((Math.abs(x)-.48)**2+(y+.26)**2));
    p.setXYZ(i,x*(1+.09*Math.min(y,0)),y*1.28,z*(.91+.07*cheek));
    if(z>0) {
      face.attributes.temp.setX(i,.71+.12*cheek+.07*y);
      face.attributes.tint.setY(i,.48-.09*cheek);
    }
  }
  face.computeVertexNormals();
  for(const s of [-1,1]){
    oval(.964*s,-.18,-.025,.197,.31,.16,skin,.58,-s*.22);
    oval(1.02*s,-.18,.099,.091,.175,.041,0x934e3b,.48,-s*.22);
    oval(.416*s,-.093,.83,.196,.128,.069,0xffeee0,.58);
    oval(.41*s,-.09,.875,.122,.13,.054,0x40251f,.32);
    oval(.41*s,-.083,.914,.09,.096,.03,0x120f12,.26);
    oval(.41*s-.034,-.038,.943,.028,.028,.01,0xfff9ee,.98);
    sweep([[.224*s,-.098,.871],[.34*s,.023,.905],[.489*s,.031,.88],[.632*s,-.073,.79]],.019,hair,.29);
    sweep([[.155*s,.134,.914],[.35*s,.216,.863],[.546*s,.227,.766],[.703*s,.145,.65]],.063,hair,.28);
    oval(s*.89,.36,.014,.161,.5,.47,hair,.17,s*.13);
  }
  oval(0,-.335,.866,.133,.149,.115,0xc98360,.87);
  sweep([[-.28,-.609,.769],[-.116,-.645,.784],[.055,-.646,.789],[.21,-.619,.779],[.283,-.579,.775]],.044,0xac5948,.64);
  sweep([[-.28,-.609,.784],[-.107,-.628,.825],[.06,-.623,.833],[.19,-.615,.823],[.283,-.579,.785]],.015,0x592a27,.49);

  // Dense rounded crown with swept waves and finer, loose strands at the hairline.
  oval(0,.699,-.125,1.113,.838,1.05,hair,.12);
  oval(0,.79,.394,1.056,.62,.53,hair,.16);
  for(let row=0;row<4;row++){
    for(let i=-6;i<=6;i++){
      const seed=17.42*i+52.63*row;
      const x=i*.151+.045*Math.sin(seed);
      const y=.631+row*.238-.31*x*x+.084*Math.cos(seed*7);
      const z=.965-.44*x*x-.045*row*row;
      const dir=x+.17*Math.sin(seed)<-.19 ? -1 : 1;
      const width=.14+.068*Math.cos(seed*3);
      const wave=.111*Math.sin(seed*13);
      const points=[[x-dir*.24,y+.17,z-.205],[x-dir*.09,y+.177,z-.021],
        [x+dir*.068,y+.084,z+.046],[x+dir*width,y-.033,z+.055],
        [x+dir*width*.69+wave,y-.153,z+.03],[x+wave,y-.225,z-.035]];
      sweep(points,.111+.025*Math.sin(seed*5),i%2?hair:0x1c191d,.16+.025*row,.99);
      if(row<2){
        sweep(points.map(([u,v,w],j)=>[u+.04*Math.cos(seed+j),v-.04-j*.011,w+.078]),
          .021,0x242025,.18,.99);
      }
    }
  }
  // A few longer wisps fall across the brow.
  for(const x of [-.62,-.18,.08,.21,.71]){
    const z=.99-.42*x*x;
    sweep([[x-.19,.74,z],[x-.056,.53,z+.087],[x+.094,.366,z+.05],
      [x+.115,.263,z],[x+.055,.18+.06*Math.sin(11*x),z-.022]],.037,hair,.21,.99);
  }
  const model=mergeGeometries(parts);
  parts.forEach(g=>g.dispose());
  return model;
}

const vertexShader = `
attribute vec3 tint;
attribute float temp;
varying vec3 color, n, point;
varying float heat;
void main(){
  color=tint;
  n=normalMatrix*normal;
  point=position;
  heat=temp;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragmentShader = `
varying vec3 color, n, point;
varying float heat;
uniform vec2 cursor;
uniform float size, radius;
vec3 palette(float t){
  vec3 c=mix(vec3(.02,.025,.2),vec3(.12,.1,1.),smoothstep(.04,.32,t));
  c=mix(c,vec3(.95,.01,.55),smoothstep(.31,.57,t));
  c=mix(c,vec3(1.,.32,.015),smoothstep(.55,.76,t));
  return mix(c,vec3(1.,.99,.48),smoothstep(.74,.98,t));
}
void main(){
  vec3 N=normalize(n);
  vec3 L=normalize(vec3(-.52,.75,.68));
  float light=dot(N,L);
  float rim=pow(1.-clamp(N.z,0.,1.),3.);
  float gloss=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),28.);
  float shadow=(1.-smoothstep(.16,.55,point.y))*.22+.78;
  vec3 base=color*(.77+.32*light)*vec3(1.05,1.,.99);
  if(heat>.6 && point.y>0.) base*=shadow;
  base+=(heat<.26 ? .088 : .19)*gloss+rim*vec3(.085,.085,.1);
  float dist=length(gl_FragCoord.xy/size-cursor);
  float t=heat+.12*light+.105*N.z-.11*rim;
  t+=.044*sin(9.*point.x+sin(point.y*6.))*cos(8.*point.y)+.02*sin(15.*point.z);
  if(heat>.6) t-=.13*abs(point.x);
  vec3 infrared=palette(t)*(.95+.05*cos(t*105.));
  gl_FragColor=vec4(mix(base,infrared,1.-smoothstep(radius-.012,radius,dist)),1.);
}`;

export function mountAvatar(canvas,button,fail) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-1.8,1.8,2.25,-2.25,.1,20);
  camera.position.z=6;
  const uniforms={cursor:{value:new T.Vector2(.5,.625)},radius:{value:0},size:{value:1}};
  const model=new T.Mesh(sculpt(),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms}));
  model.position.y=.015;
  scene.add(model);
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let frame=0, yaw=-.13, pitch=.015, inside=false, pinned=false;
  function draw(){
    frame=0;
    const target=pinned ? 2 : inside ? .31 : 0;
    const step=motion.matches?1:.24;
    model.rotation.y+=(yaw-model.rotation.y)*step;
    model.rotation.x+=(pitch-model.rotation.x)*step;
    uniforms.radius.value+=(target-uniforms.radius.value)*step;
    renderer.render(scene,camera);
    if(Math.abs(target-uniforms.radius.value)+Math.abs(yaw-model.rotation.y)+Math.abs(pitch-model.rotation.x)>.001) schedule();
  }
  function schedule(){ if(!frame) frame=requestAnimationFrame(draw); }
  const resize=new ResizeObserver(()=>{
    const width=Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2));
    if(!width)return;
    renderer.setSize(width,Math.round(width*1.25),false);
    uniforms.size.value=width;
    schedule();
  });
  resize.observe(canvas);
  function move(e){
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
    inside=x>=0&&x<=1&&y>=0&&y<=1 && e.pointerType!=="touch";
    if(inside) uniforms.cursor.value.set(x,(1-y)*1.25);
    if(!motion.matches){
      yaw=T.MathUtils.clamp((x-.5)*.82,-.49,.49);
      pitch=T.MathUtils.clamp((y-.5)*.62,-.28,.28);
    }
    if(inside || (!pinned && uniforms.radius.value>0) || Math.abs(yaw-model.rotation.y)+Math.abs(pitch-model.rotation.x)>.001) schedule();
  }
  function reset(){inside=false;yaw=-.13;pitch=.015;schedule();}
  function toggle(){
    pinned=!pinned;
    button.setAttribute("aria-pressed",String(pinned));
    schedule();
  }
  window.addEventListener("pointermove",move);
  document.addEventListener("pointerleave",reset);
  window.addEventListener("scroll",reset,{passive:true});
  button.addEventListener("click",toggle);
  canvas.addEventListener("webglcontextlost",fail);
  return ()=>{
    resize.disconnect();
    window.removeEventListener("pointermove",move);
    document.removeEventListener("pointerleave",reset);
    window.removeEventListener("scroll",reset);
    button.removeEventListener("click",toggle);
    canvas.removeEventListener("webglcontextlost",fail);
    cancelAnimationFrame(frame);
    model.geometry.dispose();
    model.material.dispose();
    renderer.dispose();
  };
}
