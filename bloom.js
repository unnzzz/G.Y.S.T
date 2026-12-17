import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  Group,
  Mesh,
  PlaneGeometry,
  DoubleSide,
  ShaderMaterial,
  SphereGeometry,
  MeshBasicMaterial,
  CylinderGeometry,
} from "three";

// Each petal curves from its base as the bloom opens. UV coordinates keep the color attached to the moving surface.
const vertexShader = `
uniform float curl;
uniform float seed;
varying vec2 st;
void main(){
 st=uv;
 float u=uv.x*2.-1.,t=uv.y;
 float width=pow(max(.0,sin(t*3.141593)),.62)*(.54+.37*t);
 float a=curl*(1.-.46*t)+.07*sin(seed*3.+t*5.);
 float x=width*u;
 float y=t*2.19*cos(a);
 float z=t*2.19*sin(a)+.32*x*x+.12*sin(t*6.+seed)*x+.3*pow(t,6.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
}`;
const fragmentShader = `
varying vec2 st;
uniform float seed;
uniform float layer;
void main(){
 float u=abs(st.x*2.-1.);
 float t=st.y+.055*sin(seed+st.x*4.)-.07*u*u;
 vec3 c=mix(vec3(.16,.04,.58),vec3(.82,.35,.98),smoothstep(.06,.4,t));
 c=mix(c,vec3(1.,.78,.87),smoothstep(.27,.57,t));
 c=mix(c,mix(vec3(1.,.91,.6),vec3(.46,.82,1.),layer),smoothstep(.4,.74,t));
 c=mix(c,mix(vec3(.29,.62,1.),vec3(1.,.35,.26),layer),smoothstep(.69,1.,t+u*.11));
 c=mix(c,vec3(1.,.24,.67),.3*pow(u,4.));
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 gl_FragColor=vec4(c+.045*(grain-.5),.71+.18*u*u);
}`;
export function bloom(el) {
  const canvas = el.querySelector("canvas"),
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) {
    let a = 0;
    const turn = () => {
      canvas.style.transform = "rotate(" + (a += 45) + "deg)";
    };
    el.querySelector("button").onclick = turn;
    canvas.onclick = turn;
    canvas.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) turn();
    };
    return () => {};
  }
  const renderer = new WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  const scene = new Scene(),
    cam = new OrthographicCamera(-2.85, 2.85, 2.38, -2.38, 0.1, 30);
  cam.position.z = 10;
  const flower = new Group(),
    geo = new PlaneGeometry(1, 1, 40, 72);
  const petals = [];
  scene.add(flower);
  for (let layer = 0; layer < 3; layer++) {
    const count = layer === 2 ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const mat = new ShaderMaterial({
        vertexShader,
        fragmentShader,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        uniforms: {
          curl: { value: 0 },
          seed: { value: i + layer },
          layer: { value: layer % 2 },
        },
      });
      const leaf = new Mesh(geo, mat);
      leaf.frustumCulled = false;
      leaf.renderOrder = layer * 10 + i;
      leaf.scale.setScalar([1, 0.81, 0.49][layer]);
      leaf.rotation.z = (i * Math.PI * 2) / count + layer * 0.46;
      petals.push({ leaf, layer, i });
      flower.add(leaf);
    }
  }
  const stem = new Mesh(
    new CylinderGeometry(0.056, 0.034, 4, 16),
    new MeshBasicMaterial({ color: 0x64832b }),
  );
  stem.position.set(-0.09, -2, -0.09);
  stem.rotation.z = -0.045;
  scene.add(stem);
  const orb = new SphereGeometry(0.054, 16, 12),
    pollen = new MeshBasicMaterial({ color: 0xff722c });
  for (let i = 0; i < 9; i++) {
    const dot = new Mesh(orb, pollen);
    dot.position.set(
      0.16 * Math.cos(i * 2.4),
      0.16 * Math.sin(i * 2.4),
      0.37 + 0.1 * Math.sin(i),
    );
    dot.renderOrder = 45;
    pollen.transparent = true;
    flower.add(dot);
  }
  let drag,
    angle = 0,
    rotation = 0,
    tilt = 0,
    visible = true,
    frame,
    t = 0,
    last = 0;
  const resize = new ResizeObserver(() => {
    const w = Math.min(el.clientWidth * Math.min(devicePixelRatio, 2), 1400);
    renderer.setSize(w, (w * 4.76) / 5.7, false);
    request();
  });
  function request() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(40, now - last);
    last = now;
    if (!reduce.matches && !drag) t += dt * 0.00065;
    rotation +=
      (angle - rotation) * (reduce.matches ? 1 : 1 - Math.exp(-dt * 0.012));
    const phase = 0.5 - 0.5 * Math.cos(t);
    flower.rotation.set(
      -0.24 - 1.06 * phase + tilt,
      0.17 * Math.cos(t),
      rotation + 0.2 * t,
    );
    flower.position.y = -0.45 * phase;
    stem.position.y = flower.position.y - 2;
    for (const { leaf, layer, i } of petals) {
      leaf.material.uniforms.curl.value =
        0.06 + layer * 0.32 + phase * 0.68 + 0.085 * Math.sin(t * 2 + i);
    }
    renderer.render(scene, cam);
    canvas.classList.add("loaded");
    if (!reduce.matches || Math.abs(rotation - angle) > 0.001) request();
  }
  resize.observe(el);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    request();
  });
  observer.observe(el);
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = [e.clientX, e.clientY, angle];
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    angle = drag[2] + ((e.clientX - drag[0]) * 6) / el.clientWidth;
    tilt = ((e.clientY - drag[1]) * 2) / el.clientHeight;
    request();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    tilt = 0;
    request();
  };
  canvas.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      angle += e.key === "ArrowLeft" ? -1 : 1;
      request();
    }
  };
  el.querySelector("button").onclick = () => {
    angle += 2.15;
    request();
  };
  return () => {
    observer.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    geo.dispose();
    orb.dispose();
    petals.forEach(({ leaf }) => leaf.material.dispose());
    pollen.dispose();
    stem.geometry.dispose();
    stem.material.dispose();
    renderer.dispose();
  };
}
