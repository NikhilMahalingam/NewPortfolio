import * as T from "three";

// Cross sections measured in the 470px-wide reference drawing.
// Each row gives height, left and right contours, and front and back depth.
// Depth is estimated from the frontal portrait. The chin projects in front
// of the jaw hinge, so its cross sections recede toward the ears.
const skull = [
  [61,230,234,1,-1], [65,202,252,28,-34], [73,175,285,49,-62],
  [90,151,323,78,-89], [113,133,347,99,-108], [142,125,357,112,-117],
  [160,128,357,114,-118], [179,137,352,109,-117], [196,143,345,96,-113],
  [211,148,341,90,-108], [228,150,328,88,-102], [248,152,323,88,-95],
  [266,155,318,87,-84], [284,158,314,86,-67], [301,162,309,88,-39],
  [316,170,302,88,-15], [331,182,288,89,14], [343,196,269,90,40],
  [353,210,253,86,60], [358,222,241,81,72], [359,230,233,77,76],
];
const leftEar = [
  [210,137,139,6,5],[214,132,147,9,1],[226,132,153,14,-4],
  [246,138,157,17,-6],[263,141,161,19,-3],[275,144,162,16,3],[281,152,154,10,9],
];
const rightEar = [
  [221,340,342,4,3],[225,332,346,9,0],[235,320,347,13,-4],
  [254,314,342,16,-6],[275,308,334,18,-2],[286,311,331,17,3],[290,320,323,10,9],
];

function section(rows,y) {
  let i=0;
  while(i<rows.length-2 && y>rows[i+1][0]) i++;
  const a=rows[Math.max(i-1,0)], b=rows[i], c=rows[i+1], d=rows[Math.min(i+2,rows.length-1)];
  const span=c[0]-b[0], t=(y-b[0])/span;
  return [1,2,3,4].map(k=>{
    const m=span*(c[k]-a[k])/(c[0]-a[0]);
    const n=span*(d[k]-b[k])/(d[0]-b[0]);
    return b[k]+t*(m+t*(3*(c[k]-b[k])-2*m-n+t*(2*(b[k]-c[k])+m+n)));
  });
}

function anatomy(x,y) {
  // Tilt the local axes along the eye line and the bridge of the nose.
  const u=x-231+.05*(y-268), v=y-.055*(x-231);
  const d=Math.abs(u);
  const lobe=(a,b,w,h)=>Math.exp(-(((d-a)/w)**2+((v-b)/h)**2));
  const orbit=-10*lobe(40,224,27,17)+6*lobe(40,224,15,8)+6*lobe(42,205,32,10);
  const cheeks=8*lobe(52,253,24,19)-4*lobe(62,285,18,23);
  const nose=16*lobe(0,247,12,34)+19*lobe(0,267,13,11)
    +9*lobe(14,271,7,7)-4*lobe(11,276,4,3)-3*lobe(0,282,15,4);
  const mouth=5*lobe(0,300,32,20)+4*lobe(7,301,16,4)
    +5*lobe(0,311,19,5)-3*lobe(0,321,22,5)+6*lobe(0,340,25,13);
  return orbit+cheeks+nose+mouth;
}

// Closed elliptical rings give the temples and back of the skull real
// volume. The UVs wrap back into the silhouette on the unseen side.
function portraitSurface(rows,segments,levels) {
  const head=rows===skull;
  const positions=[], uv=[], indices=[], regions=[];
  for(let j=0;j<=levels;j++){
    const y=T.MathUtils.lerp(rows[0][0],rows.at(-1)[0],j/levels);
    const [left,right,front,back]=section(rows,y);
    const mid=(left+right)/2, width=(right-left)/2;
    for(let i=0;i<segments;i++){
      const angle=2*Math.PI*i/segments;
      const f=Math.cos(angle), side=Math.sin(angle);
      const x=mid+width*side;
      const mask=T.MathUtils.smoothstep(f,0,.65);
      const hair=head?1-T.MathUtils.smoothstep(y,154,200):0;
      let z=(front+back)/2+f*(front-back)/2;
      if(head){
        z+=mask*anatomy(x,y);
        z+=hair*mask*(2.2*Math.sin(x*.128+y*.06)*Math.cos(y*.16)+1.2*Math.cos(x*.21-y*.09));
      }else{
        z+=mask*(4*Math.exp(-((Math.abs(side)-.72)**2)/.06)-3);
      }
      positions.push(x-235,210-y,z);
      // Keep grazing angles inside the ink instead of sampling the paper.
      const edge=Math.pow(Math.abs(side),6);
      const inset=(head?1.7+9*hair:1)*edge;
      const crown=head ? 9*(1-T.MathUtils.smoothstep(y,61,100)) : 0;
      uv.push((x-side*inset)/470,1-(y+crown)/(470*1402/1122));
      regions.push(head?1:0);
      if(j>0){
        const k=j*segments+i, next=j*segments+(i+1)%segments;
        indices.push(k,next,k-segments,next,next-segments,k-segments);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setAttribute("face",new T.Float32BufferAttribute(regions,1));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// Trace fine, curling flyaways around the crown in a single line buffer.
// Each strand starts and ends inside the volume. Its depth varies separately
// from the arc so the silhouette changes as the viewer moves.
function flyaways() {
  const vertices=[];
  const outline=new T.CatmullRomCurve3([
    [142,194],[126,153],[131,119],[151,90],[176,74],[206,65],
    [233,61],[258,67],[287,74],[324,91],[347,115],[357,145],[355,167],[342,202],
  ].map(([x,y])=>new T.Vector3(x-235,210-y,0)));
  let seed=42;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<166;i++){
    const t=random();
    const root=outline.getPointAt(t);
    const axis=outline.getTangentAt(t);
    const out=new T.Vector3(-axis.y,axis.x,0);
    const width=5+random()*15, height=2+random()**3*9;
    const skew=(random()-.5)*18;
    const phase=random()*2*Math.PI;
    const depth=(random()-.45)*62;
    let previous;
    for(let j=0;j<=16;j++){
      const u=j/16, arc=Math.sin(Math.PI*u);
      const v=root.clone().addScaledVector(axis,(u-.5)*width*2+skew*arc)
        .addScaledVector(out,(height+9)*arc-10+1.7*Math.sin(8*u+phase));
      v.z=depth+12*Math.cos(Math.PI*u);
      if(previous) vertices.push(...previous.toArray(),...v.toArray());
      previous=v;
    }
  }
  return new T.BufferGeometry().setAttribute("position",new T.Float32BufferAttribute(vertices,3));
}

const vertexShader = `
attribute float face;
varying vec3 n, point;
varying vec2 tex;
varying float skin;
void main(){
  n=normalMatrix*normal;
  point=position;
  tex=uv;
  skin=face;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const fragmentShader = `
varying vec3 n, point;
varying vec2 tex;
varying float skin;
uniform sampler2D drawing;
uniform vec2 cursor;
uniform float size, radius;
vec3 palette(float t){
  vec3 c=mix(vec3(.02,.015,.16),vec3(.09,.12,1.),smoothstep(.02,.30,t));
  c=mix(c,vec3(.78,.005,.77),smoothstep(.29,.48,t));
  c=mix(c,vec3(1.,.08,.10),smoothstep(.45,.65,t));
  c=mix(c,vec3(1.,.56,.01),smoothstep(.63,.82,t));
  return mix(c,vec3(1.,1.,.66),smoothstep(.80,1.,t));
}
void main(){
  vec3 N=normalize(n);
  vec3 L=normalize(vec3(.54,.72,.78));
  float light=dot(N,L);
  float rim=pow(1.-clamp(N.z,0.,1.),3.);
  float ink=texture2D(drawing,tex).r;
  float value=pow(ink,.87);
  float hair=smoothstep(12.,47.,point.y)*skin;
  float edge=1.-smoothstep(0.,60.,point.z);
  value*=1.-.77*edge*hair;
  float diffuse=.74+.25*light+.07*N.z;
  float gloss=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),30.);
  vec3 base=mix(vec3(.048,.044,.05),vec3(1.,.98,.94),value)*diffuse;
  base+=vec3(.045,.058,.08)*rim+.035*gloss;
  float dist=length(gl_FragCoord.xy/size-cursor);
  float warmth=.16+.44*value+.16*light+.12*N.z-.08*rim;
  warmth-=.07*hair;
  warmth+=.02*cos(point.y*.18+point.x*.073)*sin(point.z*.19);
  warmth+=skin*(.12*smoothstep(55.,100.,point.z)-.11*smoothstep(20.,65.,point.y));
  vec3 infrared=palette(warmth)*(.96+.04*cos(warmth*92.));
  float scan=1.-smoothstep(radius-.027,radius,dist);
  gl_FragColor=vec4(mix(base,infrared,scan),1.);
}`;

export function mountAvatar(canvas,button,fail,ready) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-178,178,222.5,-222.5,1,1000);
  camera.position.z=500;
  let loaded=false, painted=false;
  const texture=new T.TextureLoader().load("/portrait-sketch.webp",()=>{
    loaded=true;
    if (!disposed) schedule();
  },undefined,fail);
  texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const uniforms={drawing:{value:texture},cursor:{value:new T.Vector2(.5,.625)},radius:{value:0},size:{value:1}};
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms});
  const model=new T.Group();
  const surfaces=[portraitSurface(skull,256,224),portraitSurface(leftEar,56,64),portraitSurface(rightEar,56,64)];
  for(const surface of surfaces) model.add(new T.Mesh(surface,material));
  const strands=new T.LineSegments(flyaways(),new T.LineBasicMaterial({
    color:0x17161a,transparent:true,opacity:.19,depthWrite:false,
  }));
  model.add(strands);
  model.position.y=9;
  scene.add(model);
  let disposed=false;
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  let frame=0, yaw=0, pitch=0, inside=false, pinned=false;
  function draw(){
    frame=0;
    if (!loaded || uniforms.size.value===1) return;
    const target=pinned ? 2 : inside ? .31 : 0;
    const step=motion.matches?1:.24;
    model.rotation.y+=(yaw-model.rotation.y)*step;
    model.rotation.x+=(pitch-model.rotation.x)*step;
    uniforms.radius.value+=(target-uniforms.radius.value)*step;
    renderer.render(scene,camera);
    if (!painted) { painted=true; ready(); }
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
      yaw=T.MathUtils.clamp((x-.5)*.43,-.23,.23);
      pitch=T.MathUtils.clamp((y-.5)*.29,-.14,.14);
    }
    if(inside || (!pinned && uniforms.radius.value>0) || Math.abs(yaw-model.rotation.y)+Math.abs(pitch-model.rotation.x)>.001) schedule();
  }
  function reset(){inside=false;yaw=0;pitch=0;schedule();}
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
    disposed=true;
    strands.geometry.dispose();
    strands.material.dispose();
    surfaces.forEach(g=>g.dispose());
    material.dispose();
    texture.dispose();
    renderer.dispose();
  };
}
