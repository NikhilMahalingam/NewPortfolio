import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Coordinates are relative to the center of the head, with +Z facing the camera.
function sculpt() {
  const parts = [];
  const skin = 0xbc7955, hair = 0x211c20;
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
    p.setXYZ(i,x*(1+.1*Math.min(y,0)),y*1.18,z*(.91+.07*cheek));
    if(z>0) {
      face.attributes.temp.setX(i,.71+.12*cheek+.07*y);
      face.attributes.tint.setY(i,.48-.09*cheek);
    }
  }
  face.computeVertexNormals();
  oval(0,-1.12,-.18,.43,.54,.44,skin,.56);
  oval(0,-2.42,-.25,1.59,1.13,.88,0x202128,.18);
  oval(0,-1.38,-.17,.58,.12,.57,0x111318,.25);
  for(const s of [-1,1]){
    oval(.964*s,-.18,-.025,.197,.31,.16,skin,.58,-s*.22);
    oval(1.02*s,-.18,.099,.091,.175,.041,0x934e3b,.48,-s*.22);
    oval(.397*s,-.124,.843,.132,.176,.091,0x261817,.36);
    oval(.39*s,-.103,.905,.096,.137,.041,0x140f12,.29);
    oval(.397*s-.032,-.051,.94,.033,.035,.011,0xfff9ee,.98);
    sweep([[.175*s,.167,.915],[.37*s,.234,.862],[.555*s,.235,.766],[.704*s,.159,.655]],.058,hair,.28);
    oval(s*.884,.38,.014,.168,.5,.47,hair,.17,s*.13);
  }
  oval(0,-.307,.889,.128,.145,.137,0xc57c57,.87);
  sweep([[-.272,-.557,.763],[-.12,-.602,.78],[.06,-.61,.785],[.205,-.572,.779],[.286,-.51,.779]],.027,0x5a2924,.48);
  oval(0,.69,-.19,1.074,.844,1.009,hair,.12);
  // Stagger the curls so the silhouette and fringe stay asymmetric.
  for(let row=0;row<3;row++){
    for(let i=-4;i<=4;i++){
      const x=i*.224+.043*Math.sin(i*8+row);
      const y=.66+row*.275-.27*x*x+.08*Math.cos(4*i+row);
      const z=.79-.46*x*x-.16*row;
      const a=.13*Math.sin(9*i+row);
      const direction=x<-.15 || i===2 ? 1 : -1;
      const tilt=.48*Math.sin(i*12.9+row*4.2);
      const curl = ([u,v,w])=>[x+(u-x)*direction+(v-y)*tilt,y+(v-y)*(1+.28*Math.sin(i*2+row)),w];
      sweep([[x-.22,y+.12,z-.18],[x-.05,y+.23,z],[x+.14,y+.11,z+.08],
        [x+.11+a,y-.08,z+.14],[x-.03+a,y-.165,z+.12],[x-.12+a,y-.14,z+.08]].map(curl),
        .153+.025*Math.cos(i*4+row),i%2?hair:0x292225,.17+.025*row,.94);
    }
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
  base+=.19*gloss+rim*vec3(.15,.16,.2);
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
  model.position.y=.19;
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
