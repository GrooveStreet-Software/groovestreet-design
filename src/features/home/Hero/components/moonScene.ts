import * as THREE from "three";

const moonShaderGLSL = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}

float lunarMacroNoise(vec3 p) {
  float v = 0.0;
  float a = 0.55;
  for(int i = 0; i < 3; i++) {
    v += a * snoise(p);
    p = p * 2.1 + vec3(1.3, 0.7, 2.1);
    a *= 0.45;
  }
  return v;
}

float craterShape(vec3 p) {
  float n1 = snoise(p * 3.5);
  float craterRim = smoothstep(0.18, 0.28, abs(n1)) * -0.015;
  float craterDepression = smoothstep(0.35, 0.0, abs(n1)) * -0.022;
  return craterRim + craterDepression;
}
`;

export function mountMoon(container: HTMLElement): () => void {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.z = 4.8;

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x1a1a24, 0.9));

  const sunLight = new THREE.DirectionalLight(0xfffdf6, 3.6);
  sunLight.position.set(5.5, 3.2, 4.0);
  scene.add(sunLight);

  const earthshineLight = new THREE.DirectionalLight(0x283850, 1.2);
  earthshineLight.position.set(-5, -2, -2.5);
  scene.add(earthshineLight);

  const rimLight = new THREE.DirectionalLight(0x8ba6c6, 0.7);
  rimLight.position.set(-3.5, 4.0, -3.5);
  scene.add(rimLight);

  const customUniforms = {
    uTime: { value: 0.0 },
    uSpeed: { value: 0.2 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uHoverIntensity: { value: 0.0 },
  };

  const moonMaterial = new THREE.MeshStandardMaterial({
    color: 0x9899a0,
    roughness: 0.92,
    metalness: 0.0,
  });

  moonMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = customUniforms.uTime;
    shader.uniforms.uSpeed = customUniforms.uSpeed;
    shader.uniforms.uMouse = customUniforms.uMouse;
    shader.uniforms.uHoverIntensity = customUniforms.uHoverIntensity;

    shader.vertexShader = `
      uniform float uTime;
      uniform float uSpeed;
      uniform vec2 uMouse;
      uniform float uHoverIntensity;
      varying vec3 vSpherePosition;
      varying float vLunarElevation;
      ${moonShaderGLSL}
    ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
      #include <begin_vertex>
      vSpherePosition = position;
      float t = uTime * uSpeed;

      vec3 pMorph = position + vec3(sin(t * 0.15) * 0.05, cos(t * 0.12) * 0.05, 0.0);
      float macroGeography = lunarMacroNoise(pMorph * 1.2) * 0.028;
      float craters = craterShape(position) * 0.6;

      vec2 pos2D = position.xy;
      float distToMouse = length(pos2D - uMouse * 1.6);
      float mouseWave = sin(distToMouse * 3.5 - t * 2.5) * exp(-distToMouse * 1.5) * uHoverIntensity * 0.035;

      float totalDisplacement = macroGeography + craters + mouseWave;
      transformed += normal * totalDisplacement;
      vLunarElevation = totalDisplacement;
      `,
    );

    shader.fragmentShader = `
      varying vec3 vSpherePosition;
      varying float vLunarElevation;
      ${moonShaderGLSL}
    ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `
      #include <color_fragment>
      vec3 pTex = vSpherePosition * 1.4;
      float mariaPattern = lunarMacroNoise(pTex) * 0.5 + 0.5;
      float microDust = snoise(vSpherePosition * 9.0) * 0.06;
      float rays = pow(clamp(abs(snoise(vSpherePosition * 4.2)), 0.0, 1.0), 3.0) * 0.12;

      vec3 lunarBasalt = vec3(0.24, 0.25, 0.27);
      vec3 lunarHighland = vec3(0.72, 0.73, 0.76);

      float blend = smoothstep(0.38, 0.68, mariaPattern + microDust);
      vec3 authenticAlbedo = mix(lunarBasalt, lunarHighland, blend);
      authenticAlbedo += vec3(rays);
      authenticAlbedo *= 1.0 + clamp(vLunarElevation * 8.0, -0.35, 0.35);

      diffuseColor.rgb = authenticAlbedo;
      `,
    );
  };

  const segments = width >= 640 ? 160 : 128;
  const geometry = new THREE.SphereGeometry(1.68, segments, segments);
  const moonMesh = new THREE.Mesh(geometry, moonMaterial);
  scene.add(moonMesh);

  const starsGeometry = new THREE.BufferGeometry();
  const starsCount = 400;
  const starPositions = new Float32Array(starsCount * 3);
  for (let i = 0; i < starsCount * 3; i += 3) {
    starPositions[i] = (Math.random() - 0.5) * 25;
    starPositions[i + 1] = (Math.random() - 0.5) * 25;
    starPositions[i + 2] = -5 - Math.random() * 15;
  }
  starsGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(starPositions, 3),
  );
  const starsMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.04,
    transparent: true,
    opacity: 0.65,
  });
  const stars = new THREE.Points(starsGeometry, starsMaterial);
  scene.add(stars);

  const mouseTarget = new THREE.Vector2(0, 0);
  let targetHover = 0.0;

  const onPointerMove = (event: PointerEvent) => {
    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    mouseTarget.set(x, y);
    targetHover = 1.0;
  };

  const onPointerLeave = () => {
    mouseTarget.set(0, 0);
    targetHover = 0.0;
  };

  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerleave", onPointerLeave);

  const resize = () => {
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const clock = new THREE.Clock();
  let frame = 0;

  const animate = () => {
    frame = requestAnimationFrame(animate);
    const elapsedTime = clock.getElapsedTime();

    customUniforms.uTime.value = elapsedTime;
    customUniforms.uMouse.value.lerp(mouseTarget, 0.05);
    customUniforms.uHoverIntensity.value +=
      (targetHover - customUniforms.uHoverIntensity.value) * 0.04;

    moonMesh.rotation.x = 0.12 + customUniforms.uMouse.value.y * 0.22;
    moonMesh.rotation.y =
      elapsedTime * 0.12 + customUniforms.uMouse.value.x * 0.32;
    moonMesh.rotation.z = 0.05;

    stars.rotation.y = elapsedTime * 0.01;

    renderer.render(scene, camera);
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else if (frame === 0) {
      animate();
    }
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  animate();

  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    container.removeEventListener("pointermove", onPointerMove);
    container.removeEventListener("pointerleave", onPointerLeave);
    resizeObserver.disconnect();

    scene.remove(moonMesh, stars);
    geometry.dispose();
    moonMaterial.dispose();
    starsGeometry.dispose();
    starsMaterial.dispose();

    renderer.dispose();
    renderer.forceContextLoss();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };
}
