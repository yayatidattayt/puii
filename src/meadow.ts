import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { randomSequence, smooth } from './config';

const tau = Math.PI * 2;
const moonUrl = new URL('../public/art/moon.jpg', import.meta.url).href;

const skyFragment = /* glsl */ `
  varying vec2 uvScreen;
  uniform sampler2D moon;
  uniform float moonReady;
  uniform float aspect;
  uniform float revealed;
  uniform float pan;
  uniform float elevation;
  uniform float time;
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x),
      mix(hash(i+vec2(0.,1.)), hash(i+1.), f.x), f.y);
  }
  float ridge(float x, float layer) {
    float k = layer * 3.73;
    float base = noise(vec2(x * (1.28 + layer*.17),k));
    float middle = noise(vec2(x * 4.1,k + 7.)) - .5;
    float fine = noise(vec2(x * 13.5,k + 3.)) - .5;
    return base * .195 + middle * .044 + fine * .017;
  }
  void main() {
    vec2 uv = uvScreen;
    float portrait = 1.-step(1.25, aspect);
    vec2 moonCenter = vec2(mix(.254,.745,portrait) - pan*.018, .735 + elevation*.032);
    vec2 moonDelta = (uv - moonCenter) * vec2(aspect,1.);
    float d = length(moonDelta);
    float skyY = clamp((uv.y - .20) / .8, 0.,1.);
    vec3 color = mix(vec3(.111,.152,.198), vec3(.013,.023,.051), pow(skyY,.65));
    float glow = exp(-d * 8.6);
    color += vec3(.117,.148,.164) * glow * .41;
    float grain = noise(vec2(uv.x * aspect, uv.y) * 480.) - .5;
    float skyCloud = smoothstep(.53,.86,noise(vec2(uv.x*aspect*3.7, uv.y*14.)+vec2(time*.003,1.7)));
    color += vec3(.101,.131,.152) * skyCloud * (1.-skyY) * .18;
    vec2 st = (uv + vec2(pan*.009,elevation*.012)) * vec2(aspect,1.) * 105.;
    vec2 cell = floor(st);
    float rnd = hash(cell);
    vec2 pos = .23 + vec2(hash(cell+5.), hash(cell+11.))*.54;
    float star = (1.-smoothstep(.028,.125,distance(fract(st),pos))) * step(.969,rnd);
    color += vec3(.59,.69,.81) * star * (1.-.5*glow) * (.2+.8*hash(cell+8.)) * smoothstep(.42,.83,uv.y);
    float moonRadius = mix(.032,.030,portrait);
    float disk = 1. - smoothstep(moonRadius*.975, moonRadius, d);
    vec2 lunarUv = moonDelta / (moonRadius*2.) * .899 + .5;
    vec3 lunar = texture2D(moon,lunarUv).rgb;
    float maria = noise(lunarUv*4.)*.38+noise(lunarUv*11.)*.24;
    vec3 moonLight = mix(vec3(.92,.91,.85) * (.54 + maria), min(vec3(1.), lunar * 1.48 + .024), moonReady);
    color = mix(color, moonLight * vec3(.94,.97,1.), disk);
    float x = (uv.x - .5) * max(.94,aspect);
    float horizon = mix(.489,.476,portrait) + elevation*.047;
    for (int i = 0; i < 5; i++) {
      float layer = float(i);
      float n = (x + pan*(.054+layer*.028)) + layer*.51;
      float shape = horizon - layer*.043 + ridge(n,layer);
      float edge = 1.-smoothstep(shape-.0013,shape+.0013,uv.y);
      vec3 hill = mix(vec3(.098,.133,.169), vec3(.016,.034,.041), layer*.25);
      float mist = exp(-max(0.,shape-uv.y)*22.);
      hill += vec3(.029,.035,.043) * mist * (1.-layer*.11);
      hill += (noise(vec2(n*38.,uv.y*22.) + layer) - .5) * (.012+layer*.0014);
      color = mix(color,hill,edge);
    }
    float fogY = uv.y - mix(.488,.49,portrait) - elevation*.047;
    float mistNoise = noise(vec2(uv.x*aspect*5. + time*.017,uv.y*78.))*.8 + noise(vec2(uv.x*aspect*13.,uv.y*104.))*.2;
    float lowMist = exp(-fogY*fogY*480.) * (.19+.36*mistNoise);
    color = mix(color,vec3(.144,.176,.196),lowMist*.25);
    color += grain*.007;
    float vignette = 1.-smoothstep(.24,.85,length((uv-.5)*vec2(1.,.77)))*.55;
    gl_FragColor = vec4(color*vignette,revealed);
    #include <colorspace_fragment>
  }
`;

function moonlitSky(scene: T.Scene) {
  const moon = new T.TextureLoader().load(moonUrl, () => { material.uniforms.moonReady.value = 1; }, undefined, () => {});
  moon.colorSpace = T.SRGBColorSpace;
  const material = new T.ShaderMaterial({
    uniforms: {
      moon: { value: moon }, moonReady: { value: 0 }, aspect: { value: 1 },
      pan: { value: 0 }, elevation: { value: 0 }, revealed: { value: 0 }, time: { value: 0 },
    },
    depthTest: false, depthWrite: false, transparent: true,
    vertexShader: 'varying vec2 uvScreen; void main(){uvScreen=uv; gl_Position=vec4(position.xy, .99, 1.);}',
    fragmentShader: skyFragment,
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  sky.renderOrder = -20;
  sky.frustumCulled = false;
  // Opaque and transparent objects are sorted in separate queues, so render the sky first.
  material.transparent = false;
  material.blending = T.CustomBlending;
  material.blendSrc = T.SrcAlphaFactor;
  material.blendDst = T.OneMinusSrcAlphaFactor;
  material.blendSrcAlpha = T.OneFactor;
  material.blendDstAlpha = T.OneMinusSrcAlphaFactor;
  scene.add(sky);
  return (time: number, visibility: number, aspect: number, pan: number, elevation: number) => {
    sky.visible = visibility > .005;
    material.uniforms.revealed.value = visibility;
    material.uniforms.aspect.value = aspect;
    material.uniforms.pan.value = pan;
    material.uniforms.elevation.value = elevation;
    material.uniforms.time.value = time;
  };
}

export function landHeight(x: number, z: number) {
  const margin = 1 - Math.exp(-(x * x * .13 + z * z * .025));
  const roll = Math.sin(x * .23 + z * .139) * .54 + Math.cos(z * .23 - x * .11) * .27;
  const furrow = Math.sin(x * .61 + z * .067) * Math.sin(z * .35 - x * .11) * .16;
  return -2.7 + margin * (roll + furrow + Math.max(0, -z - 8) * .032);
}

function landscape() {
  const ground = new T.PlaneGeometry(100, 99, 88, 78);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, -23);
  const coords = ground.attributes.position;
  const colors = new Float32Array(coords.count * 3);
  const moss = new T.Color('#263d32');
  const shadow = new T.Color('#111e1d');
  const soil = new T.Color('#483832');
  const color = new T.Color();
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i);
    const z = coords.getZ(i);
    const height = landHeight(x, z);
    coords.setY(i, height);
    const variation = Math.sin(x * .34 + z * .59) * Math.sin(z * .42) * .21;
    const clearing = Math.exp(-((x + .8 - .21 * z) ** 2 * .48)) * .26;
    color.copy(shadow).lerp(moss, .51 + variation).lerp(soil, clearing);
    color.toArray(colors, i * 3);
  }
  ground.setAttribute('color', new T.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  return new T.Mesh(ground, new T.MeshLambertMaterial({ vertexColors: true, emissive: '#0c151a', emissiveIntensity: .26 }));
}

function groundMist(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, light: { value: 0 } },
    vertexShader: 'varying vec2 positionOnMist; void main(){ positionOnMist=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 positionOnMist;
      uniform float time;
      uniform float light;
      void main(){
        vec2 p=positionOnMist;
        float knots=sin(p.x*31.-time*.14)*.14+sin(p.x*81.+p.y*9.+time*.18)*.10;
        float center=.37+knots*.23;
        float height=(p.y-center)*6.2;
        float brush=exp(-height*height);
        float sides=smoothstep(0.,.31,p.x)*(1.-smoothstep(.64,1.,p.x));
        float broken=smoothstep(.14,.76,.46+sin(p.x*15.-time*.13)*.24+knots);
        gl_FragColor=vec4(.111,.156,.177,brush*sides*(.21+.63*broken)*light);
        #include <colorspace_fragment>
      }`,
  });
  const layers = new T.Group();
  for (const [x,z,w,h] of [[1.5,-16,40,1.65],[-5,-8,21,.96],[5,-33,75,2.8]]) {
    const sheet = new T.Mesh(new T.PlaneGeometry(w,h),material);
    sheet.position.set(x,landHeight(x,z)+h*.47,z);
    layers.add(sheet);
  }
  scene.add(layers);
  return (time: number, reduced: boolean) => {
    layers.visible = time > 12.4;
    material.uniforms.light.value = smooth(12.4,18.8,time) * (.14 + .13 * smooth(39,53,time));
    material.uniforms.time.value = reduced ? 0 : time;
  };
}

function grassBlade() {
  const geometry = new T.BufferGeometry();
  const positions: number[] = [];
  const uv: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const dark = new T.Color('#4b5f4b');
  const light = new T.Color('#aabc99');
  for (let j = 0; j < 3; j++) {
    const angle = j * tau / 3 + .33;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const height = [1, .7, .84][j];
    for (let i = 0; i <= 4; i++) {
      const u = i / 4;
      const bending = .44 * u * u;
      const width = .043 * (1 - u ** 1.16) + .0016;
      for (const sign of [-1, 1]) {
        positions.push(dx * bending - dz * width * sign, height * u, dz * bending + dx * width * sign);
        uv.push(sign > 0 ? 1 : 0, u);
        const color = dark.clone().lerp(light, u ** .55 * .81);
        colors.push(color.r, color.g, color.b);
      }
      const k = j * 10 + i * 2;
      if (i < 4) indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function windMaterial(time: { value: number }) {
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.uniforms.windTime = time;
    shader.vertexShader = 'uniform float windTime;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 root = instanceMatrix[3].xyz;
      transformed.x += sin(windTime * 1.17 + root.x * .73 + root.z * .28) * uv.y * uv.y * .162;
      transformed.z += sin(windTime * 1.43 + root.z * .51) * uv.y * uv.y * .12;`,
    );
  };
  return material;
}

function roseTepal(tier: number, angle: number, variation: number) {
  const positions: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];
  const radial = Math.sin(angle);
  const forward = Math.cos(angle);
  for (let i = 0; i <= 7; i++) {
    const u = i / 7;
    const round = Math.pow(Math.sin(Math.PI * (.07 + u * .88)), .72);
    for (let j = 0; j < 7; j++) {
      const v = (j - 3) / 3;
      const reach = (.255 - tier * .049) * (u * .87 + .13 * u * u);
      const side = v * round * (.154 - tier * .020) * (1 + .04 * variation);
      const distance = .077 - tier * .016 + reach - Math.abs(v) ** 1.6 * .055 * u;
      const curve = (.114 + tier * .015) * u + .052 * v * v * round + .023 * Math.sin(u * 11 + variation) * round * v * v;
      positions.push(radial * distance + forward * side,.885 + tier * .035 + curve - (.06 - tier * .013) * u ** 7, forward * distance - radial * side);
      uv.push(j / 6,u);
      const q = i * 7 + j;
      if (i < 7 && j < 6) indices.push(q,q+7,q+1,q+1,q+7,q+8);
    }
  }
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  mesh.setIndex(indices);
  mesh.computeVertexNormals();
  return mesh;
}

function wildflowerShape(rose: boolean) {
  const geometry: T.BufferGeometry[] = [];
  const petal = new T.SphereGeometry(1, rose ? 9 : 6, rose ? 8 : 4);
  function paint(mesh: T.BufferGeometry, start: string, end = start) {
    const g = mesh.index ? mesh.toNonIndexed() : mesh.clone();
    const c = new T.Color(start);
    const l = new T.Color(end);
    const uv = g.attributes.uv;
    const tint: number[] = [];
    for (let i = 0; i < uv.count; i++) {
      const color = c.clone().lerp(l, Math.sin(uv.getY(i) * Math.PI) ** 2);
      tint.push(color.r,color.g,color.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3));
    geometry.push(g);
  }
  const stalk = new T.CylinderGeometry(.020, .031, .91, 5);
  stalk.translate(0,.45,0);
  paint(stalk, '#3e5e3f', '#58764c');
  if (rose) {
    for (let tier = 0; tier < 4; tier++) {
      const count = 8 - tier;
      for (let i = 0; i < count; i++) {
        const a = i / count * tau + tier * .7 + Math.sin(i * 65) * .16;
        const piece = roseTepal(tier,a,i * 4.3 + tier);
        paint(piece, tier < 2 ? '#c4858d' : '#ad6c7a', tier < 2 ? '#efc2b7' : '#d9989b');
        piece.dispose();
      }
    }
    for (let i = 0; i < 4; i++) {
      const piece = petal.clone();
      piece.scale(.075,.023,.16);
      piece.rotateX(-.46);
      piece.rotateY(i * tau / 4);
      piece.translate(Math.sin(i * tau / 4) * .11, .32 + i * .13, Math.cos(i * tau / 4) * .11);
      paint(piece, '#385c46', '#799471');
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = i * tau / 5;
      const piece = petal.clone();
      piece.scale(.089,.029,.127);
      piece.rotateX(-.24);
      piece.rotateY(a);
      piece.translate(Math.sin(a)*.113,.94,Math.cos(a)*.113);
      paint(piece, '#957292', '#e0c4cd');
    }
    const eye = petal.clone();
    eye.scale(.068,.041,.068);
    eye.translate(0,.959,0);
    paint(eye, '#ab9561', '#d6b98a');
  }
  const merged = mergeGeometries(geometry);
  for (const g of geometry) g.dispose();
  petal.dispose();
  stalk.dispose();
  return merged;
}

type Plant = { x: number; y: number; z: number; angle: number; size: number; at: number };
export function createMeadow(scene: T.Scene, compact: boolean) {
  const random = randomSequence(86201);
  const wind = { value: 0 };
  const sky = moonlitSky(scene);
  const mist = groundMist(scene);
  const group = new T.Group();
  const soil = landscape();
  group.add(soil);
  scene.add(group);
  const count = compact ? 4800 : 11000;
  const meadow = new T.InstancedMesh(grassBlade(), windMaterial(wind), count);
  const dummy = new T.Object3D();
  const color = new T.Color();
  for (let i = 0; i < count; i++) {
    const near = i < count * .59;
    const z = near ? 12 - random() * 28 : 5 - random() * 62;
    const x = (random() - .5) * (near ? 30 : 80);
    const clumps = .67 + Math.sin(x * 1.31 + z * 1.12) * Math.cos(z * .79) * .33;
    const meadowPath = 1 - Math.exp(-((x + .56 - z * .18) ** 2) * .44);
    const height = (.16 + .76 * random() ** 2) * (.68 + clumps * .58) * (.25 + meadowPath * .75);
    dummy.position.set(x, landHeight(x,z) - .025, z);
    dummy.rotation.set(0, random() * tau, 0);
    dummy.scale.set(height * (.63 + random() * .46), height, height);
    dummy.updateMatrix();
    meadow.setMatrixAt(i, dummy.matrix);
    color.setHSL(.26 + random() * .07, .19 + random() * .14, .39 + random() * .27);
    meadow.setColorAt(i,color);
  }
  group.add(meadow);

  const flowerMaterial = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .89, emissive: '#362135', emissiveIntensity: .13 });
  const wild = new T.InstancedMesh(wildflowerShape(false), flowerMaterial, compact ? 310 : 660);
  const roses = new T.InstancedMesh(wildflowerShape(true), flowerMaterial, compact ? 21 : 38);
  group.add(wild, roses);
  const patches = Array.from({ length: 31 }, () => ({ x: (random() - .5) * 48, z: 9 - random() * 55 }));
  const plantList = (mesh: T.InstancedMesh, isRose: boolean) => Array.from({ length: mesh.count }, (_, i) => {
    const patch = patches[i % patches.length];
    const z = isRose ? 5.8 - random() * 17.6 : patch.z + (random() - .5) * 4.6;
    const wide = isRose ? 15 : 5.5;
    let x = (isRose ? 0 : patch.x) + (random() - .5) * wide;
    if (isRose && Math.abs(x) < 1.65) x += x < 0 ? -1.7 : 1.7;
    const y = landHeight(x,z);
    color.setHSL(isRose ? .95 + random() * .045 : .80 + random() * .19, .20 + random() * .27, .62 + random() * .33);
    mesh.setColorAt(i,color);
    return { x, y, z, angle: random() * tau, size: (isRose ? .60 : .29) + random() * (isRose ? .46 : .53), at: 37.8 + Math.min(12.3,Math.hypot(x * .69,z * .47) * .61) + random() * 1.9 };
  });
  const wildPlants = plantList(wild, false);
  const rosePlants = plantList(roses, true);
  for (const mesh of [wild,roses]) {
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled = false;
  }

  function plant(mesh: T.InstancedMesh, points: Plant[], time: number) {
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const bloom = smooth(p.at, p.at + 5.3, time);
      dummy.position.set(p.x,p.y,p.z);
      dummy.rotation.set(Math.sin(p.angle + time*.34) * .051,p.angle,Math.sin(p.angle - time*.51) * .075);
      dummy.scale.set(p.size * bloom,p.size * bloom,p.size * bloom);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  let lastPlants = -1;
  return (time: number, visibility: number, aspect: number, pan: number, elevation: number, reduced: boolean) => {
    sky(time, visibility, aspect, pan, elevation);
    mist(time,reduced);
    group.visible = time > 13.1;
    if (!group.visible) return;
    wind.value = reduced ? 0 : time;
    wild.visible = roses.visible = time > 37.8;
    if (wild.visible && (Math.abs(time - lastPlants) > .092 || lastPlants < 0)) {
      const plantTime = reduced ? 61 : time;
      plant(wild, wildPlants, plantTime);
      plant(roses, rosePlants, plantTime);
      lastPlants = time;
    }
  };
}
