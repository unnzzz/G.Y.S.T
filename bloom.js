import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  ShaderMaterial,
  SphereGeometry,
  Group,
  Mesh,
} from "three";

// Sculpt each lobe from a sphere. The longitudinal crease softens towards the base.
function petal() {
  const geo = new SphereGeometry(1, 144, 96),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const split = Math.exp(-20 * x * x) * Math.pow(Math.max(0, y), 3);
    p.setXYZ(
      i,
      x * (0.91 + 0.34 * y),
      1.12 + y * 1.14 - 0.29 * split,
      0.56 * z * (1 + 0.25 * y) + 0.19 * y * y - 0.14 * split,
    );
  }
  geo.computeVertexNormals();
  return geo;
}
const vertexShader = `
 varying vec3 n;
 void main(){
 n=normalMatrix*normal;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader = `
 varying vec3 n;
 uniform float shift;
 void main(){
 vec3 v=normalize(n);
 vec3 r=reflect(vec3(0.,0.,-1.),v);
 float h=r.y+.33*sin(3.*r.x+shift)+.25*r.z;
 vec3 col=mix(vec3(1.,.17,.48),vec3(1.,.015,.37),smoothstep(-1.4,-.3,h));
 col=mix(col,vec3(1.,.35,.81),smoothstep(-.18,.58,h));
 col=mix(col,vec3(1.,.47,.86),smoothstep(.6,1.46,h));
 float b=abs(h+.53+.36*r.x);
 col=mix(col,vec3(1.,.47,.15),1.-smoothstep(.16,.46,b));
 col=mix(col,vec3(.56,1.,.55),1.-smoothstep(.11,.32,b));
 col=mix(col,vec3(.16,.95,1.),1.-smoothstep(.08,.23,b));
 col=mix(col,vec3(.51,.64,1.),1.-smoothstep(.03,.17,b));
 float rim=pow(1.-abs(v.z),2.);
 col=mix(col,vec3(1.,.62,.12),rim*.94);
 col+=.12*pow(max(0.,dot(r,normalize(vec3(-.55,.72,.38)))),14.);
 col+=.09*pow(max(0.,dot(r,normalize(vec3(.7,.38,-.52)))),30.);
 col+=.18*pow(1.-abs(v.z),9.);
 gl_FragColor=vec4(col,1.);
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
    geo = petal(),
    orb = new SphereGeometry(1, 48, 32);
  const mat = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: { shift: { value: 0 } },
  });
  for (let i = 0; i < 4; i++) {
    const leaf = new Mesh(geo, mat);
    leaf.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
    flower.add(leaf);
  }
  scene.add(flower);
  const core = new Mesh(orb, mat);
  core.scale.setScalar(0.45);
  core.position.z = 0.44;
  flower.add(core);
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
    flower.rotation.set(
      0.23 + tilt + 0.13 * Math.sin(t),
      -0.36 + 0.22 * Math.cos(t * 0.75) + 0.32 * Math.sin(rotation),
      -0.29 + rotation + 0.08 * Math.sin(0.8 * t),
    );
    flower.position.y = 0.065 * Math.sin(t);
    mat.uniforms.shift.value = 0.35 * Math.sin(t) + rotation * 0.55;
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
    mat.dispose();
    renderer.dispose();
  };
}
