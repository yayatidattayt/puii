import * as T from 'three';
import { createBouquet } from './botany';
import { beats, giftConfig, randomSequence, smooth } from './config';
import { createDirector } from './director';
import { createLettering } from './lettering';
import { createMeadow } from './meadow';

const vertex = /* glsl */ `
attribute vec3 origin;
attribute vec3 tint;
attribute float arrive;
attribute float seed;
uniform float time;
uniform float dpr;
uniform float mode;
varying vec3 vTint;
varying float vAlpha;
void main() {
  vec3 p = position;
  float fuzz = seed * 6.28319;
  float size = 2.1 + 2.7 * seed * seed;
  float shimmer = .72 + .28 * sin(time * (1.2 + seed) + fuzz * 6.);
  if (mode < .5) {
    float t = smoothstep(15.45 + seed * 1.14, arrive, time);
    vec3 cloud = origin * vec3(.56,.46,.80) + vec3(-.24,-1.31,.25);
    vec3 spin = vec3(sin(time * .88 + fuzz), cos(time * .7 + fuzz * 2.), sin(time * .4 + fuzz * 3.));
    p = mix(cloud + spin * (.32 + .46 * seed), position, t);
    vTint = mix(vec3(.87,.53,.32 + .2 * seed), tint, smoothstep(16.3, 24., time));
    vAlpha = smoothstep(14.2 + seed, 16.8 + seed * 1.3, time)
      * (1. - smoothstep(arrive+.42, arrive+4.6, time)) * (.24 + .60 * t) * shimmer;
  } else if (mode > 1.5) {
    float passage = smoothstep(3.6,10.7,time);
    float local = passage * (1.2 + .32*seed) + fuzz;
    p.xy *= .24 + passage * .81;
    p.xy += vec2(sin(local),cos(local*1.17)) * (.16 + passage * .34);
    p.z += passage * (1.3 + seed * 7.);
    vTint = mix(vec3(.91,.58,.38),vec3(.37,.53,.68),smoothstep(6.,12.,time));
    vAlpha = smoothstep(3.+seed*.8,6.+seed*1.4,time)
      * (1.-smoothstep(10.7,15.8,time)) * (.42+seed*.42) * shimmer;
    size = 1.8 + 3.2 * seed * seed;
  } else {
    p += vec3(sin(time * .13 + fuzz) * .52, sin(time * .23 + 2. * fuzz) * .39, cos(time * .09 + fuzz) * .55);
    size = 1.1 + pow(seed, 3.) * 6.4;
    vTint = tint;
    vAlpha = smoothstep(11.2, 16.2, time) * (.12 + .38 * seed * seed) * shimmer;
  }
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(1., dpr * size * clamp(9. / -mv.z, .5, 2.));
}
`;

const fragment = /* glsl */ `
varying vec3 vTint;
varying float vAlpha;
void main() {
  float r = length(gl_PointCoord - .5);
  float halo = (1. - smoothstep(.025, .49, r)) * .58;
  float core = 1. - smoothstep(.022, .22, r);
  gl_FragColor = vec4(vTint + core * .22, vAlpha * (halo + core * .42));
  #include <colorspace_fragment>
}
`;

function pointCloud(samples: { point: T.Vector3; at: number; isPink: boolean }[], mode: number, dpr: number) {
  const random = randomSequence(mode ? 1601 : 4903);
  const positions: number[] = [];
  const origins: number[] = [];
  const colors: number[] = [];
  const timing: number[] = [];
  const seeds: number[] = [];
  const rose = new T.Color(giftConfig.palette.blush);
  const gold = new T.Color(giftConfig.palette.roseGold).lerp(new T.Color(giftConfig.palette.ivory), .52);
  const green = new T.Color(giftConfig.palette.sage).lerp(new T.Color('#d6dcc1'), .52);
  for (const { point, at, isPink } of samples) {
    const angle = random() * Math.PI * 2;
    const spread = Math.sqrt(random());
    positions.push(point.x, point.y, point.z);
    origins.push(Math.cos(angle) * 4.2 * spread, Math.sin(angle) * 3.5 * spread, (random() - .5) * 3.5);
    const color = (isPink ? rose : green).clone().lerp(gold, random() * .47);
    colors.push(color.r, color.g, color.b);
    timing.push(at + random() * .86);
    seeds.push(random());
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('origin', new T.Float32BufferAttribute(origins, 3));
  geometry.setAttribute('tint', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('arrive', new T.Float32BufferAttribute(timing, 1));
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seeds, 1));
  const material = new T.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, mode: { value: mode }, dpr: { value: dpr } },
  });
  const cloud = new T.Points(geometry, material);
  cloud.frustumCulled = false;
  return cloud;
}

function floatingPetal() {
  const contour = new T.Shape();
  contour.moveTo(0, -.065);
  contour.bezierCurveTo(-.11, -.01, -.12, .105, -.05, .13);
  contour.bezierCurveTo(-.025, .145, -.009, .128, .003, .108);
  contour.bezierCurveTo(.028, .148, .063, .138, .077, .106);
  contour.bezierCurveTo(.105, .047, .063, -.026, 0, -.065);
  const geometry = new T.ShapeGeometry(contour, 6);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    positions.setZ(i, 3.1 * x * x - 1.8 * y * y);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function createGarden(canvas: HTMLCanvasElement) {
  const compact = matchMedia('(pointer: coarse)').matches || innerWidth < 680;
  const antialias = true;
  const context = canvas.getContext('webgl2', { alpha: true, antialias, powerPreference: 'low-power' });
  if (!context) return;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.075;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 1, .10, 130);
  scene.fog = new T.FogExp2('#243747', .023);
  const director = createDirector(camera);
  const meadow = createMeadow(scene,compact);
  const lettering = createLettering(scene,compact);
  const { group, samples, update } = createBouquet(compact);
  scene.add(group);
  const sky = new T.HemisphereLight('#b1c9ed', '#362637', .92);
  const key = new T.DirectionalLight('#e1eaff', 1.47);
  const rim = new T.DirectionalLight('#ccd7f4', 1.52);
  const bounce = new T.SpotLight('#ffdbbe', 34, 16, .60, .93, 2);
  key.position.set(-5, 6, 3.1);
  rim.position.set(-4.8, 6.1, -6.2);
  bounce.position.set(3.8, 3.5, 5.5);
  bounce.target.position.set(.1, 1.25, 0);
  scene.add(sky, key, rim, bounce, bounce.target);

  const { formation, ambient, falling } = giftConfig.particles;
  const pixelRatio = Math.min(devicePixelRatio || 1, compact ? 1.45 : 1.8);
  let ratio = pixelRatio;
  const seeds = randomSequence(452);
  const builders = pointCloud(samples(Math.round(formation * (compact ? .68 : 1))), 0, ratio);
  const haze = pointCloud(Array.from({ length: Math.round(ambient * (compact ? .7 : 1)) }, () => ({
    point: new T.Vector3((seeds() - .5) * 17, seeds() ** 1.8 * 6 - 2, seeds() * 14 - 9),
    at: 0, isPink: true,
  })), 1, ratio);
  const portal = pointCloud(Array.from({ length: compact ? 185 : 345 }, () => ({
    point: new T.Vector3((seeds() - .5) * 18, (seeds() - .5) * 10, seeds() * 23 + 2),
    at: 0, isPink: true,
  })), 2, ratio);
  scene.add(builders, haze, portal);
  const floatMaterial = new T.MeshStandardMaterial({
    color: '#dbaeba', emissive: '#4d2e3d', emissiveIntensity: .30, roughness: .82,
    side: T.DoubleSide, transparent: true, depthWrite: false,
  });
  const geometry = floatingPetal();
  const drift = new T.InstancedMesh(geometry, floatMaterial, compact ? Math.ceil(falling * .68) : falling);
  drift.frustumCulled = false;
  drift.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const tint = new T.Color();
  const paths = Array.from({ length: drift.count }, (_, i) => {
    drift.setColorAt(i, tint.setHSL(.92 + seeds() * .057, .40 + seeds() * .18, .60 + seeds() * .34));
    return { x: seeds() * 15 - 7.5, y: seeds() * 8, z: i < 5 ? 14 - seeds() * 5 : seeds() * 9 - 6, phase: seeds() * 6.28, speed: .11 + seeds() * .32, size: .39 + seeds() * .71 };
  });
  scene.add(drift);
  const dummy = new T.Object3D();
  let bufferWidth = 0;
  let bufferHeight = 0;
  let bufferRatio = 0;
  let aspect = 1;
  let measured = 0;
  let slow = 0;
  let adjusted = false;
  let bouquetSettled = false;

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height || (width === bufferWidth && height === bufferHeight && ratio === bufferRatio)) return;
    bufferWidth = width;
    bufferHeight = height;
    bufferRatio = ratio;
    aspect = width / height;
    renderer.setDrawingBufferSize(width, height, ratio);
    builders.material.uniforms.dpr.value = ratio;
    haze.material.uniforms.dpr.value = ratio;
    portal.material.uniforms.dpr.value = ratio;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  resize();

  function render(time: number, delta: number, reduced: boolean, pointerX: number, pointerY: number) {
    if (time < 2.7) {
      renderer.clear();
      return;
    }
    if (time > 13.2 && delta > 0 && delta < .5 && !adjusted && !reduced) {
      measured += delta;
      slow += delta > .036 ? delta : 0;
      if (measured > 1.5) {
        adjusted = true;
        if (slow / measured > .57) {
          ratio = Math.max(.9, ratio * .82);
          meadow.reduceDetail();
          builders.geometry.setDrawRange(0, Math.floor(builders.geometry.attributes.position.count * .72));
          haze.geometry.setDrawRange(0, Math.floor(haze.geometry.attributes.position.count * .8));
          resize();
        }
      }
    }
    const { pan, elevation } = director(time, aspect, reduced, pointerX, pointerY);
    meadow.update(time, smooth(7.1, 13.2, time), aspect, pan, elevation, reduced);
    lettering(time, camera, reduced);

    const spring = reduced ? 0 : smooth(26, 35.5, time);
    group.rotation.set(Math.sin(time * .44) * .015 * spring, Math.sin(time * .29) * .027 * spring, Math.sin(time * .59) * .009 * spring);
    group.position.x = Math.sin(time * .59) * .021 * spring;
    if (time < beats.garden || !bouquetSettled) {
      update(time);
      bouquetSettled = time >= beats.garden;
    }
    const swell = smooth(42, 51, time) * (1 - .56 * smooth(55, 62, time));
    const dedicationLight = smooth(beats.dedication - 5, beats.dedication + 1.8, time);
    bounce.intensity = 23 + 33 * smooth(25, 33, time) - 16 * smooth(41, 56, time) + 10 * swell + 6 * dedicationLight;
    const dedicationGlow = smooth(beats.dedication - 4.8, beats.dedication, time)
      * (1 - .62 * smooth(beats.dedication + 1.2, beats.dedication + 9, time));
    rim.intensity = 1.46 + .28 * smooth(30, 54, time) + .26 * dedicationGlow;

    builders.visible = !reduced && time > 14.1 && time < 30.8;
    haze.visible = !reduced;
    portal.visible = !reduced && time < 16.2;
    builders.material.uniforms.time.value = time;
    haze.material.uniforms.time.value = time;
    portal.material.uniforms.time.value = time;
    drift.visible = time > 7.1 && !reduced;
    if (drift.visible) {
      floatMaterial.opacity = smooth(7.1, 14.8, time) * .58;
      for (const [i, p] of paths.entries()) {
        const elapsed = time - 7.1;
        const phase = elapsed * .52 + p.phase;
        let y = p.y - elapsed * p.speed;
        y = ((y % 8) + 8) % 8 - 4;
        dummy.position.set(p.x + Math.sin(phase) * .58 + Math.sin(elapsed * .18 + p.phase) * .39, y, p.z);
        dummy.rotation.set(phase * 1.46, Math.sin(phase * .91) * 1.15, phase * .82);
        dummy.scale.setScalar(p.size * smooth(-4, -3, y) * (1 - smooth(3, 4, y)));
        dummy.updateMatrix();
        drift.setMatrixAt(i, dummy.matrix);
      }
      drift.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  // Compile while the envelope is still on screen so the first visible frame can render immediately.
  const completed = beats.dedication + 2;
  update(completed);
  meadow.update(completed, 1, aspect, 0, 0, false);
  lettering(completed, camera, false);
  builders.visible = haze.visible = drift.visible = portal.visible = true;
  renderer.compile(scene, camera);
  update(23.6);
  renderer.compile(scene, camera);
  group.visible = false;
  return { resize, render, dispose: () => renderer.dispose() };
}
