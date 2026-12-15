import {
  BoxGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Scene, Shape,
  MeshPhysicalMaterial, PMREMGenerator, WebGLRenderer, type BufferGeometry, type Material,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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

export function createPhone(host: HTMLElement) {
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
  for (const [x,y] of [[21,66],[21,46],[3,56]]) {
    for (const [radius,z,finish] of [[9,-7.5,edge],[8.3,-8,black],[6.4,-8.3,lens]] as const) {
      part(new CylinderGeometry(radius,radius,1.2,40),finish,x,y,z).rotation.x=Math.PI/2;
    }
  }
  // Real-time studio reflections from a local strip-light environment.
  const studio = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const lighting = pmrem.fromScene(studio, .04);
  scene.environment = lighting.texture;
  studio.dispose(); pmrem.dispose();
  metal.metalness = .88; metal.roughness = .31;
  edge.metalness = .95; edge.roughness = .15;
  const glass = new MeshPhysicalMaterial({color: 0x0d1525, clearcoat: 1, roughness: .12});
  const flash = new MeshStandardMaterial({color: 0xffeccb});
  function disc(x:number, y:number, z:number, r:number, finish:Material) {
    part(new CylinderGeometry(r,r,.24,48),finish,x,y,z).rotation.x=Math.PI/2;
  }
  for (const [x,y] of [[21,66],[21,46],[3,56]]) {
    disc(x,y,-9.05,5.8,glass);
    disc(x,y,-9.2,3.8,black);
    disc(x,y,-9.36,2.6,lens);
    disc(x+.9,y+1,-9.5,.58,edge);
  }
  disc(-23,67,-7.65,3.6,edge);
  disc(-23,67,-7.84,3.15,flash);
  disc(-23,46,-7.65,3.7,glass);
  disc(-27,56,-7.65,.8,black);
  part(slab(70,107,10,.24,.32),metal,0,-22,-4.62);
  part(slab(12,.64,.31,.16,.08),black,0,79.9,5.44);
  // The DOM screen and orthographic camera share the same mm-to-pixel scale.
  canvas.className='block size-full';
  host.append(canvas);
  let active=false, angle=0;
  function draw() {
    if (!active || context!.isContextLost()) return;
    phone.rotation.y=angle;
    renderer.render(scene,camera);
    host.dataset.ready='';
  }
  function resize() {
    const w=host.clientWidth,h=host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setSize(w,h,false);
    const half=Math.max(86,49*h/w);
    camera.top=half; camera.bottom=-half;
    camera.right=half*w/h; camera.left=-camera.right;
    camera.updateProjectionMatrix();
    draw();
  }
  function lost() { delete host.dataset.ready; }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',resize);
  return {
    rotate(value:number) { angle=value; draw(); },
    resume() { active=true; resize(); },
    pause() { active=false; },
    dispose() {
      active=false; lost(); observer.disconnect();
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',resize);
      phone.children.forEach(mesh => { if (mesh instanceof Mesh) mesh.geometry.dispose(); });
      [metal,edge,black,lens,glass,flash,lighting].forEach(resource => resource.dispose());
      renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
    }
  };
}
