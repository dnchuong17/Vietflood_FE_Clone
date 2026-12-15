import {
  Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Texture, WebGLRenderer,
} from "three";

export function createPlayer(host: HTMLElement, images: HTMLImageElement[]) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: false });
  if (!context) return undefined;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, premultipliedAlpha: false });
  canvas.setAttribute("aria-hidden", "true");
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const textures = images.map(image => {
    const texture = new Texture(image);
    texture.needsUpdate = true;
    return texture;
  });
  // Blend the original sRGB texels directly. Identical frame pixels stay fixed.
  const uniforms = {
    currentSlide: { value: textures[0] },
    nextSlide: { value: textures[1] },
    progress: { value: 0 },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 coord;
      void main() { coord = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `varying vec2 coord;
      uniform sampler2D currentSlide, nextSlide;
      uniform float progress;
      void main() {
        gl_FragColor = mix(texture2D(currentSlide, coord), texture2D(nextSlide, coord),
                           smoothstep(0., 1., progress));
      }`,
  });
  const geometry = new PlaneGeometry(2, 2);
  scene.add(new Mesh(geometry, material));
  host.append(canvas);
  let index = 0;
  let frame = 0;
  let timer = 0;
  let playing = false;
  function draw() {
    if (!playing || context!.isContextLost()) return;
    renderer.render(scene, camera);
    host.dataset.ready = String(index);
  }
  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    renderer.setSize(Math.max(1, host.clientWidth * scale), Math.max(1, host.clientHeight * scale), false);
    draw();
  }
  function hold() {
    timer = window.setTimeout(() => {
      const start = performance.now();
      function fade(now: number) {
        if (!playing) return;
        uniforms.progress.value = Math.min(1, (now - start) / 650);
        if (uniforms.progress.value < 1) {
          frame = requestAnimationFrame(fade);
        } else {
          index = (index + 1) % textures.length;
          uniforms.currentSlide.value = textures[index];
          uniforms.nextSlide.value = textures[(index + 1) % textures.length];
          uniforms.progress.value = 0;
          hold();
        }
        draw();
      }
      frame = requestAnimationFrame(fade);
    }, 3200);
  }
  function pause() {
    playing = false;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    uniforms.progress.value = 0;
  }
  function lost() { delete host.dataset.ready; }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", resize);
  return {
    play() {
      if (playing) return;
      playing = true;
      resize();
      hold();
    },
    pause,
    dispose() {
      pause();
      lost();
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", resize);
      textures.forEach(texture => texture.dispose());
      material.dispose();
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
