import {
  BoxGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Scene, Shape,
  ShapeGeometry, SRGBColorSpace, Texture, WebGLRenderer, type BufferGeometry, type Material,
} from 'three';

// Pro Max concept, in millimetres. Use the native display aspect for the glass.
function outline(w: number, h: number, r: number) {
  const path = new Shape();
  const x = w / 2 - r, y = h / 2 - r;
  path.absarc(x, y, r, 0, Math.PI / 2);
  path.absarc(-x, y, r, Math.PI / 2, Math.PI);
  path.absarc(-x, -y, r, Math.PI, Math.PI * 1.5);
  path.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  path.closePath();
  return path;
}

export function createPhone(host: HTMLElement, image: HTMLImageElement) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1,1,1,-1,1,800);
  camera.position.z = 400;
  const phone = new Group();
  scene.add(phone, new HemisphereLight(0xf3fbff, 0x658096, 2));
  for (const [x,y,z] of [[-4,6,4],[5,1,-3],[-3,-5,1]]) {
    const light = new DirectionalLight(0xe4f6ff, 2.4);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const metal = new MeshStandardMaterial({ color: 0x93abc2, metalness: .52, roughness: .29 });
  const edge = new MeshStandardMaterial({ color: 0xdce7f4, metalness: .35, roughness: .17 });
  const black = new MeshBasicMaterial({color: 0x05080d});
  const lens = new MeshStandardMaterial({color: 0x19315e, metalness: .45, roughness: .14});
  function part(geometry: BufferGeometry, material: Material, x=0, y=0, z=0) {
    const mesh = new Mesh(geometry,material);
    mesh.position.set(x,y,z);
    phone.add(mesh);
    return mesh;
  }
  function slab(w:number,h:number,r:number,d:number,bevel:number) {
    return new ExtrudeGeometry(outline(w,h,r), {depth:d, bevelSize:bevel, bevelThickness:bevel, bevelSegments:5, curveSegments:12});
  }
  part(slab(75.5,160.9,13,6.25,1.25),metal,0,0,-3);
  part(slab(77,162,13.5,.3,.4),edge,0,0,4);
  part(slab(76,161,13,.35,.45),black,0,0,4.7);
  for (const side of [-1,1]) {
    for (const y of [-59,59]) part(new BoxGeometry(.24,1.2,6.2),edge,side*38.95,y);
    for (const [y,h] of side < 0 ? [[47,7],[29,14],[11,14]] : [[20,21],[-48,15]]) {
      part(slab(3,h,1.45,.9,.32),edge,side*39,y).rotation.y = side*Math.PI/2;
    }
  }
  for (let i=-6;i<=6;i++) {
    if (Math.abs(i)>2) part(new CylinderGeometry(.72,.72,.4,14),black,i*3,-81.7);
  }
  part(slab(9,2.7,1.3,.2,.1),black,0,-81.76).rotation.x=Math.PI/2;
  // Raised camera platform and concentric machined lens rings.
  part(slab(71,42,10,2.3,.75),metal,0,56,-6.7);
  for (const [x,y] of [[-21,66],[-21,46],[-3,56]]) {
    for (const [radius,z,finish] of [[9,-7.5,edge],[8.3,-8,black],[6.4,-8.3,lens]] as const) {
      part(new CylinderGeometry(radius,radius,1.2,40),finish,x,y,z).rotation.x=Math.PI/2;
    }
  }
  const width = 72.9, height = width * image.naturalHeight / image.naturalWidth;
  const screen = new ShapeGeometry(outline(width,height,11.5),20);
  const {position,uv} = screen.attributes;
  for (let i=0;i<position.count;i++) uv.setXY(i,position.getX(i)/width+.5,position.getY(i)/height+.5);
  const texture = new Texture(image);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  const display = new MeshBasicMaterial({map:texture});
  part(screen,display,0,0,5.6);
  // The simulator capture already includes the sensor island.
  part(new CylinderGeometry(1.24,1.24,.15,32),lens,7,height/2-6,5.9).rotation.x=Math.PI/2;
  canvas.className='block size-full';
  host.append(canvas);
  const link = host.closest('a')!;
  let frame=0, active=false, x=0, y=0, yaw=0, pitch=0;
  function schedule() {
    if (active && !frame && !context!.isContextLost()) frame=requestAnimationFrame(draw);
  }
  function resize() {
    const w=host.clientWidth, h=host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(w,h,false);
    const half=Math.max(91,56*h/w);
    camera.top=half; camera.bottom=-half;
    camera.right=half*w/h; camera.left=-camera.right;
    camera.updateProjectionMatrix();
    schedule();
  }
  function draw() {
    frame=0;
    const dx=x*.52-yaw, dy=y*.22+Math.min(1,scrollY/innerHeight)*.38-pitch;
    yaw+=dx*.14; pitch+=dy*.14;
    phone.rotation.set(.04+pitch,-.24+yaw,-.105+yaw*.19);
    renderer.render(scene,camera);
    host.dataset.ready='';
    canvas.dataset.orbit=`${yaw.toFixed(3)},${pitch.toFixed(3)}`;
    if (Math.abs(dx)+Math.abs(dy)>.0005) schedule();
  }
  function move(event:PointerEvent) {
    if (event.pointerType!=='mouse') return;
    const box=host.getBoundingClientRect();
    x=(event.clientX-box.left)/box.width-.5;
    y=(event.clientY-box.top)/box.height-.5;
    schedule();
  }
  function reset() { x=y=0; schedule(); }
  function pause() { active=false; cancelAnimationFrame(frame); frame=0; }
  function lost() { cancelAnimationFrame(frame); frame=0; delete host.dataset.ready; }
  function resume() { active=true; resize(); }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  link.addEventListener('pointermove',move);
  link.addEventListener('pointerleave',reset);
  window.addEventListener('scroll',schedule,{passive:true});
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',resize);
  return {pause,resume,dispose() {
    pause(); lost(); observer.disconnect();
    window.removeEventListener('scroll',schedule);
    link.removeEventListener('pointermove',move);
    link.removeEventListener('pointerleave',reset);
    canvas.removeEventListener('webglcontextlost',lost);
    canvas.removeEventListener('webglcontextrestored',resize);
    phone.children.forEach(mesh => { if (mesh instanceof Mesh) mesh.geometry.dispose(); });
    [metal,edge,black,lens,display,texture].forEach(resource => resource.dispose());
    renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  }};
}