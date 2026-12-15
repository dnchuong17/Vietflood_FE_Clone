import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, HemisphereLight,
  IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D, OrthographicCamera,
  Scene, WebGLRenderer, type BufferGeometry,
} from 'three';

export function createTown(host: HTMLElement) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 90);
  const sky = new HemisphereLight(0xeaffff, 0xffd9be, 1.9);
  const sun = new DirectionalLight(0xffedcd, 2.1);
  sun.position.set(-6, 12, 6);
  scene.add(sky, sun);
  const material = new MeshStandardMaterial({ flatShading: true, roughness: 0.89 });
  const batches: InstancedMesh[] = [];
  const transform = new Object3D();
  function batch(geometry: BufferGeometry, capacity: number) {
    const mesh = new InstancedMesh(geometry, material, capacity);
    batches.push(mesh);
    scene.add(mesh);
    mesh.count = 0;
    return (x: number, y: number, z: number, w: number, h: number, d: number, color: string, tilt = 0) => {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.rotation.z = tilt;
      transform.updateMatrix();
      mesh.setMatrixAt(mesh.count, transform.matrix);
      mesh.setColorAt(mesh.count++, new Color(color));
    };
  }
  const box = batch(new BoxGeometry(), 320);
  const round = batch(new IcosahedronGeometry(0.5, 1), 100);
  const cylinder = batch(new CylinderGeometry(0.5, 0.5, 1, 20), 100);
  const peak = batch(new ConeGeometry(0.5, 1, 7), 30);
  const ripple = batch(new BoxGeometry(), 64);
  const current = batches[batches.length - 1];
  const cream = '#fff2cd', red = '#db5039', pine = '#087963';
  // The canal runs along Z. Separate strata leave a visible cut edge on the island.
  box(0,-0.69,0,12,0.72,8,'#1d5066');
  box(0,-0.28,0,12.04,0.16,8.04,'#39bbcc');
  box(0,-0.13,0,12,0.16,8,'#189ab9');
  for (let i = 0; i < 54; i++) {
    ripple(Math.sin(i * 13.3) * 1.38,-0.04,(i * 3.37 % 7.4)-3.7,0.036,0.018,0.12 + i % 4 * 0.08,i % 3 ? '#65d3d5' : '#d4ffff');
  }
  for (const side of [-1, 1]) {
    box(side*3.86,0,0,4.28,0.64,8,'#d69860');
    box(side*3.86,0.37,0,4.3,0.16,8,'#93c86e');
    box(side*2.04,0.46,0,0.68,0.04,8,cream);
    box(side*3.9,0.46,0.3,4.2,0.04,0.86,cream);
    for (let i = 0; i < 14; i++) box(side*1.74,0.25,i*0.57-3.7,0.14,0.54,0.5,'#f5cd93');
    for (const z of [-0.23,0.83]) cylinder(side*1.24,0.32,z,0.22,1.02,0.22,'#94483b');
  }
  // Lacquered footbridge with individual planks, posts and arched rails.
  for (let i = -10; i <= 10; i++) {
    const x = i * 0.2, y = 0.93 - x*x*0.105, angle = -x*0.21;
    box(x,y,0.3,0.215,0.16,1.16,'#ed8051',angle);
    for (const z of [-0.25,0.85]) {
      box(x,y+0.45,z,0.225,0.085,0.09,'#bc3324',angle);
      if (i%2===0) box(x,y+0.24,z,0.09,0.56,0.09,red);
    }
  }
  function house(x: number,z: number,h: number,roof: string) {
    box(x,0.46,z,1.65,0.03,1.57,'#6da46a');
    box(x,0.47+h/2,z,1.4,h,1.28,cream);
    box(x,0.8,z+0.65,0.32,0.67,0.04,'#804836');
    for (const side of [-1,1]) {
      box(x+side*0.45,0.96,z+0.65,0.27,0.32,0.04,'#206073');
      box(x+0.71,0.99,z+side*0.29,0.03,0.4,0.28,'#395973');
      box(x+side*0.39,h+0.59,z,0.99,0.15,1.61,roof,-side*0.5);
    }
    box(x,h+0.83,z,0.12,0.12,1.7,roof);
  }
  house(-3.3,-1.2,1.2,red); house(-4.95,-1.65,1.62,'#245676');
  house(3.34,-1.38,1.48,'#087777'); house(4.96,-1.32,1.06,red);
  house(-3.56,1.91,0.94,'#d47824'); house(3.54,2,1.08,red);
  for (let i = 0; i < 8; i++) {
    const x = (i%4)*0.92+2.36, height = 1.5+Math.sin(i*4)*0.88;
    peak(i<4 ? x : -x,0.45+height/2,-3.1,1.75,height,1.76,i%2 ? '#479c7c' : '#257676');
  }
  for (const side of [-1,1]) {
    for (const [x,z,s] of [[5.4,1.3,1.15],[4.9,2.55,0.89],[2.8,3.29,0.6],[5.45,3.31,0.65],[4.25,3.5,0.51],[2.62,-2.54,0.71],[5.61,-2.84,1.25],[2.68,1.14,0.46]]) {
      cylinder(side*x,0.47,z,s,0.03,s,'#5d9e60');
      cylinder(side*x,0.48+s*0.4,z,0.14,s*0.8,0.14,'#73452e');
      round(side*x,0.47+s,z,s,s*1.36,s,s>0.8 ? pine : '#429e55');
    }
  }
  for (const [x,z,color] of [[-2.75,0, '#ed621d'],[3.45,1.12,'#00877b']] as const) {
    cylinder(x,1.52,z,0.05,2.1,0.05,cream);
    // Camera-facing location badges remain distinct against matching roofs.
    round(x,2.66,z,0.89,0.89,0.89,'#ffffff');
    round(x+0.112,2.86,z+0.252,0.68,0.68,0.68,color);
  }
  for (const z of [-2.42,2.64]) {
    const x = z/4;
    box(x,0.08,z,0.55,0.22,1.32,'#174260');
    box(x,0.22,z,0.57,0.09,1.28,cream);
    box(x,0.38,z-0.1,0.4,0.28,0.61,'#268aa2');
    box(x,0.55,z-0.1,0.51,0.08,0.77,'#ffad33');
  }
  canvas.className = 'block size-full';
  host.append(canvas);
  const link = host.closest('a')!;
  let active = false;
  let frame = 0, last = 0, px = 0, py = 0, yaw = 0, pitch = 0;
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(w,h,false);
    // Fit the whole island at either extreme of the camera orbit.
    const half = Math.max(5.65 * h / Math.max(100, h - (w < 500 ? 62 : 138)), 7.8*h/w);
    camera.top = half; camera.bottom = -half;
    camera.right = half*w/h; camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  function move(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return;
    const rect = host.getBoundingClientRect();
    px = (event.clientX-rect.left)/rect.width-0.5;
    py = (event.clientY-rect.top)/rect.height-0.5;
  }
  function reset() { px = py = 0; }
  function draw(time: number) {
    frame = requestAnimationFrame(draw);
    if (time-last < 32) return;
    last = time;
    yaw += (px*0.32-yaw)*0.16;
    pitch += (py*0.16+Math.min(1,scrollY/innerHeight)*0.38-pitch)*0.16;
    const angle = 0.42+yaw;
    camera.position.set(Math.sin(angle)*20,16+pitch*17,Math.cos(angle)*20);
    camera.lookAt(0,0.47,0);
    sky.intensity = document.documentElement.classList.contains('dark') ? 1.1 : 1.9;
    current.position.z = Math.sin(time*0.0016)*0.21;
    renderer.render(scene,camera);
    if (!host.hasAttribute('data-ready')) host.dataset.ready = '';
    canvas.dataset.orbit = `${yaw.toFixed(3)},${pitch.toFixed(3)}`;
  }
  function pause() { active = false; cancelAnimationFrame(frame); frame = 0; }
  function lost() { cancelAnimationFrame(frame); frame = 0; delete host.dataset.ready; }
  function restored() { if (active) resume(); }
  function resume() {
    active = true;
    if (frame || context!.isContextLost()) return;
    resize(); frame = requestAnimationFrame(draw);
  }
  link.addEventListener('pointermove',move);
  link.addEventListener('pointerleave',reset);
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',restored);
  return { pause, resume, dispose() {
    lost(); observer.disconnect();
    link.removeEventListener('pointermove',move);
    link.removeEventListener('pointerleave',reset);
    canvas.removeEventListener('webglcontextlost',lost);
    canvas.removeEventListener('webglcontextrestored',restored);
    batches.forEach(mesh => { mesh.geometry.dispose(); mesh.dispose(); });
    material.dispose(); renderer.dispose(); renderer.forceContextLoss(); canvas.remove();
  } };
}