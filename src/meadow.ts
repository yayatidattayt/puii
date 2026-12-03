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
    float base = noise(vec2(x * (1.38 + layer*.14),k));
    float middle = noise(vec2(x * 4.7,k + 7.)) - .5;
    float fine = noise(vec2(x * 21.5,k + 3.)) - .5;
    return base * .157 + middle * .057 + fine * .012;
  }
  void main() {
    vec2 uv = uvScreen;
    float portrait = 1.-step(1.25, aspect);
    vec2 moonCenter = vec2(mix(.251,.789,portrait) - pan*.018, mix(.751,.806,portrait) + elevation*.028);
    vec2 moonDelta = (uv - moonCenter) * vec2(aspect,1.);
    float d = length(moonDelta);
    float skyY = clamp((uv.y - .20) / .8, 0.,1.);
    vec3 color = mix(vec3(.062,.102,.166), vec3(.007,.012,.036), pow(skyY,.72));
    float glow = exp(-d * 10.1);
    color += vec3(.104,.133,.174) * glow * .34;
    float grain = noise(vec2(uv.x * aspect, uv.y) * 480.) - .5;
    float skyCloud = smoothstep(.53,.86,noise(vec2(uv.x*aspect*3.7, uv.y*14.)+vec2(time*.003,1.7)));
    color += vec3(.101,.131,.152) * skyCloud * (1.-skyY) * .18;
    vec2 st = (uv + vec2(pan*.009,elevation*.012)) * vec2(aspect,1.) * 105.;
    vec2 cell = floor(st);
    float rnd = hash(cell);
    vec2 pos = .23 + vec2(hash(cell+5.), hash(cell+11.))*.54;
    float star = (1.-smoothstep(.023,.117,distance(fract(st),pos))) * step(.973,rnd);
    color += vec3(.49,.61,.79) * star * (1.-.66*glow) * (.2+.8*hash(cell+8.)) * smoothstep(.44,.86,uv.y);
    float moonRadius = mix(.030,.0265,portrait);
    if (d < moonRadius) {
      float disk = 1. - smoothstep(moonRadius*.968, moonRadius, d);
      vec2 lunarUv = moonDelta / (moonRadius*2.) * .899 + .5;
      vec3 lunar = texture2D(moon,lunarUv).rgb;
      float maria = noise(lunarUv*4.)*.38+noise(lunarUv*11.)*.24;
      vec3 moonLight = mix(vec3(.92,.91,.85) * (.54 + maria), min(vec3(1.), lunar * 1.40 + .021), moonReady);
      color = mix(color, moonLight * vec3(.95,.98,1.), disk);
    }
    float x = (uv.x - .5) * max(.94,aspect);
    float horizon = mix(.525,.488,portrait) + elevation*.041;
    for (int i = 0; i < 5 && uv.y < .72; i++) {
      float layer = float(i);
      float n = (x + pan*(.061+layer*.029)) + layer*.64;
      float spur = (.014+.006*layer)*sin(n*7.6+layer*.92)*sin(n*2.9+layer);
      float shape = horizon - layer*.041 + ridge(n,layer) + spur;
      if (uv.y > shape + .002) continue;
      float edge = 1.-smoothstep(shape-.0011,shape+.0014,uv.y);
      vec3 hill = mix(vec3(.058,.094,.143), vec3(.013,.034,.045), layer*.25);
      float valley = exp(-abs(uv.y - shape + .072) * 16.5);
      float folds = noise(vec2(n*9.5 + (uv.y-shape)*4., layer+2.5));
      hill += vec3(.032,.044,.053) * valley * (.48 + .51*folds) * (1.-layer*.12);
      hill += (noise(vec2(n*38.+uv.y*12.,uv.y*24.) + layer) - .5) * (.012+layer*.0018);
      color = mix(color,hill,edge);
    }
    float fogY = uv.y - mix(.494,.50,portrait) - elevation*.047;
    float mistNoise = noise(vec2(uv.x*aspect*5. + time*.017,uv.y*78.))*.8 + noise(vec2(uv.x*aspect*13.,uv.y*104.))*.2;
    float lowMist = exp(-fogY*fogY*480.) * (.19+.36*mistNoise);
    color = mix(color,vec3(.129,.178,.214),lowMist*.32);
    color += grain*.0052;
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
  const bank = .48 * Math.exp(-((x + 5.3) ** 2) * .068 - ((z - 3.8) ** 2) * .044)
    + .35 * Math.exp(-((x - 4.4) ** 2) * .091 - ((z + 1.8) ** 2) * .061);
  return -2.7 + margin * (roll + furrow + bank + Math.max(0, -z - 8) * .032);
}

function landscape() {
  const ground = new T.PlaneGeometry(100, 99, 88, 78);
  ground.rotateX(-Math.PI / 2);
  ground.translate(0, 0, -23);
  const coords = ground.attributes.position;
  const colors = new Float32Array(coords.count * 3);
  const moss = new T.Color('#354d3e');
  const shadow = new T.Color('#142426');
  const soil = new T.Color('#3c3a31');
  const color = new T.Color();
  for (let i = 0; i < coords.count; i++) {
    const x = coords.getX(i);
    const z = coords.getZ(i);
    const height = landHeight(x, z);
    coords.setY(i, height);
    const variation = Math.sin(x * .48 + z * .69) * Math.sin(z * .52) * .22;
    const clearing = Math.exp(-((x + .61 - .21 * z - .41 * Math.sin(z * .21)) ** 2 * .36)) * .32;
    const cover = Math.sin(x * 1.38 - z * .73) * Math.sin(z * 1.2 + x * .34) * .071;
    color.copy(shadow).lerp(moss, .57 + variation + cover).lerp(soil, clearing);
    color.toArray(colors, i * 3);
  }
  ground.setAttribute('color', new T.BufferAttribute(colors, 3));
  ground.computeVertexNormals();
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ctx = tile.getContext('2d')!;
  const patches = randomSequence(193);
  ctx.fillStyle = '#dce3d7';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = i % 3 === 0 ? '#eff5e838' : '#465a4c30';
    const size = .42 + patches() ** 2 * 2.35;
    ctx.fillRect(patches() * 128, patches() * 128, size * 1.42, size);
  }
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(45, 45);
  map.anisotropy = 2;
  return new T.Mesh(ground, new T.MeshLambertMaterial({ map, vertexColors: true, emissive: '#101c20', emissiveIntensity: .32 }));
}

function groundMist(scene: T.Scene) {
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, light: { value: 0 } },
    vertexShader: `
      varying vec2 positionOnMist;
      varying vec2 mistWorld;
      void main(){
        positionOnMist=uv;
        mistWorld=(modelMatrix*vec4(position,1.)).xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 positionOnMist;
      varying vec2 mistWorld;
      uniform float time;
      uniform float light;
      void main(){
        vec2 p=positionOnMist;
        float knots=sin(mistWorld.x*.65+mistWorld.y*.23-time*.11)*.21+sin(p.x*57.+p.y*9.+time*.17)*.09;
        float center=.39+knots*.31;
        float height=(p.y-center)*5.45;
        float brush=exp(-height*height);
        float sides=smoothstep(0.,.31,p.x)*(1.-smoothstep(.64,1.,p.x));
        float broken=smoothstep(.14,.76,.46+sin(mistWorld.x*.36-mistWorld.y*.10-time*.105)*.24+knots);
        gl_FragColor=vec4(.108,.158,.197,brush*sides*(.16+.61*broken)*light);
        #include <colorspace_fragment>
      }`,
  });
  const layers = new T.Group();
  for (const [x,z,w,h,angle] of [[2,-17,44,1.78,.06],[-5,-7,23,.92,-.12],[5,-31,70,2.7,.03],[-1.6,-3,13,.55,.20]]) {
    const sheet = new T.Mesh(new T.PlaneGeometry(w,h),material);
    sheet.position.set(x,landHeight(x,z)+h*.47,z);
    sheet.rotation.y = angle;
    layers.add(sheet);
  }
  scene.add(layers);
  return (time: number, reduced: boolean) => {
    layers.visible = time > 12.4;
    material.uniforms.light.value = smooth(12.4,18.8,time) * (.12 + .14 * smooth(39,55,time));
    material.uniforms.time.value = reduced ? 0 : time;
  };
}

function grassBlade(detailed: boolean) {
  const geometry = new T.BufferGeometry();
  const positions: number[] = [];
  const uv: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const dark = new T.Color('#536a4b');
  const light = new T.Color('#a0b598');
  const bladeCount = detailed ? 3 : 2;
  const segments = detailed ? 6 : 3;
  const tint = new T.Color();
  for (let j = 0; j < bladeCount; j++) {
    const angle = j * tau / bladeCount + .33 + .42 * Math.sin(j * 2.7);
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const height = [.96, .60, .80][j];
    for (let i = 0; i <= segments; i++) {
      const u = i / segments;
      const bending = (.39 + j * .19) * u ** 1.76;
      const width = (detailed ? .026 + j * .006 : .042) * Math.sin(Math.PI * (.17 + .83 * u)) ** .73 + .0011;
      for (const sign of [-1, 1]) {
        const twist = sign * width * Math.cos(u * 1.3 + j * .48);
        positions.push(dx * bending - dz * twist, height * u - (.13 + j * .048) * u ** 4 + sign * width * u * .47, dz * bending + dx * twist);
        uv.push(sign > 0 ? 1 : 0, u);
        tint.copy(dark).lerp(light, u ** .61 * (.70 + j * .066));
        colors.push(tint.r, tint.g, tint.b);
      }
      const k = (j * (segments + 1) + i) * 2;
      if (i < segments) indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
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
      float breeze = .086 + .054 * sin(windTime * .48 - root.z * .43 + root.x * .17);
      transformed.x += sin(windTime * .80 + root.x * .74 + root.z * .25) * uv.y * uv.y * breeze;
      transformed.z += sin(windTime * .72 + root.z * .48) * uv.y * uv.y * (breeze * .82);`,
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
        paint(piece, tier < 2 ? '#bf8389' : '#aa6a78', tier < 2 ? '#f5d2c4' : '#dfaaa9');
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
      paint(piece, '#a685a4', '#f1e2db');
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

function distantBloom() {
  const positions: number[] = [];
  const colors: number[] = [];
  const triangles: number[] = [];
  const petal = new T.Color('#ddd3df');
  const eye = new T.Color('#d7bc89');
  const stalk = new T.Color('#688057');
  function put(x: number, y: number, z: number, c: T.Color) {
    positions.push(x, y, z);
    colors.push(c.r, c.g, c.b);
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * tau / 5;
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const vertex = positions.length / 3;
    put(dx * .034, .79, dz * .034, eye);
    put(dx * .134 - dz * .096, .84, dz * .134 + dx * .096, petal);
    put(dx * .219, .89, dz * .219, petal);
    put(dx * .134 + dz * .096, .84, dz * .134 - dx * .096, petal);
    triangles.push(vertex, vertex + 1, vertex + 2, vertex, vertex + 2, vertex + 3);
  }
  const start = positions.length / 3;
  put(-.021, 0, 0, stalk);
  put(.021, 0, 0, stalk);
  put(0, .82, 0, stalk);
  put(0, 0, -.021, stalk);
  put(0, 0, .021, stalk);
  triangles.push(start, start + 1, start + 2, start + 3, start + 4, start + 2);
  const geometry = new T.BufferGeometry();
  geometry.setIndex(triangles);
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function openingBloom(time: { value: number }, still: { value: number }) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true, side: T.DoubleSide, emissive: '#392638', emissiveIntensity: .22,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.meadowTime = time;
    shader.uniforms.stillMeadow = still;
    shader.vertexShader = 'attribute float opensAt; uniform float meadowTime; uniform float stillMeadow;\n'
      + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 stemRoot = instanceMatrix[3].xyz;
        float opens = mix(smoothstep(opensAt, opensAt + 4.55, meadowTime), 1., stillMeadow);
        float stemTop = transformed.y * transformed.y;
        transformed.xz += vec2(sin(meadowTime * 1.05 + stemRoot.x * .64 + stemRoot.z * .23),
          cos(meadowTime * 1.33 - stemRoot.z * .41)) * stemTop * .075 * (1. - stillMeadow);
        transformed *= opens;`);
  };
  return material;
}

export function createMeadow(scene: T.Scene, compact: boolean) {
  const random = randomSequence(86201);
  const wind = { value: 0 };
  const bloomTime = { value: 0 };
  const still = { value: 0 };
  const sky = moonlitSky(scene);
  const mist = groundMist(scene);
  const group = new T.Group();
  const soil = landscape();
  group.add(soil);
  scene.add(group);
  const dummy = new T.Object3D();
  const color = new T.Color();
  const grass = windMaterial(wind);
  function sowGrass(detailed: boolean, count: number) {
    const batch = new T.InstancedMesh(grassBlade(detailed), grass, count);
    for (let i = 0; i < count; i++) {
      const z = detailed ? 11.4 - random() ** 1.27 * 25 : 4.8 - random() * 63;
      const corridor = detailed ? 23 + Math.max(0, -z) * .72 : 66 + Math.max(0, -z) * .23;
      const x = (random() - .5) * corridor - 1.2;
      const broad = Math.sin(x * .53 + z * .59) * Math.cos(z * .46 - x * .26);
      const fine = Math.sin(x * 1.77 - z * 1.4) * Math.sin(z * 1.14 + x * .39);
      const clump = smooth(-.6, .67, broad * .77 + fine * .23);
      const clear = 1 - Math.exp(-((x + .61 - z * .18 - .44 * Math.sin(z * .24)) ** 2) * .48);
      const height = (.21 + .67 * random() ** 1.38) * (.48 + clump * .76) * (.48 + clear * .52);
      dummy.position.set(x, landHeight(x, z) - .019, z);
      dummy.rotation.set(0, random() * tau, 0);
      dummy.scale.set(height * (.66 + random() * .57), height, height);
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
      color.setHSL(.211 + random() * .117 + clump * .017, .22 + random() * .21, .39 + random() * .16 + clump * .09);
      batch.setColorAt(i, color);
    }
    group.add(batch);
    return batch;
  }
  const foreground = sowGrass(true, compact ? 7270 : 12300);
  const pasture = sowGrass(false, compact ? 7260 : 12000);

  const flowerMaterial = openingBloom(bloomTime, still);
  const nearPatches = [
    [-1.21,8.24,.65], [1.62,8.0,.49], [-2.27,5.01,.77], [2.37,4.23,.87],
    [-3.97,1.73,1.1], [.31,-2.26,1.35], [3.7,-2.1,1.56], [-4.58,4.8,1.14],
    [-5.8,5.4,1.43], [-7.3,-3.68,1.54], [5.64,-5.8,1.96], [-2.62,-7.92,1.65],
    [-8.5,4.1,1.52], [5.32,1.13,1.16], [-.76,-12.5,1.4], [6.2,-8.5,1.82],
    [-.72,8.9,.31], [.82,9.0,.29],
  ];
  const rosePatches = [[-2.39,5.48,.43], [2.56,5.4,.48], [-3.43,3.8,.92], [2.9,1.3,1.18], [-3.55,7.3,.85],
    [-5.29,3.9,1.21], [5.6,.6,1.44], [-2.8,-4.3,1.0], [3.8,-7.1,1.41], [-8.1,3.2,1.06], [-1.61,6.48,.28], [1.74,6.52,.34]];
  const farPatches = Array.from({ length: 37 }, () => [random() * 58 - 30, -6 - random() * 41, 1 + random() * 3]);
  const whites = new T.Color('#f3dfd2');
  const mauve = new T.Color('#aa8fbf');
  const rose = new T.Color('#ebb3b1');
  const ivory = new T.Color('#e7d3af');
  const swatches = [mauve, whites, rose, ivory];
  function sowFlowers(geometry: T.BufferGeometry, patches: number[][], count: number, isRose = false) {
    const bed = new T.InstancedMesh(geometry, flowerMaterial, count);
    const bloomStarts = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const patchIndex = i % patches.length;
      const [px, pz, spread] = patches[patchIndex];
      const angle = random() * tau;
      const radius = (random() + random()) * .67 * spread;
      const x = px + Math.cos(angle) * radius;
      const z = pz + Math.sin(angle) * radius * 1.28;
      const size = isRose ? .56 + random() * .48 : z > 8.35 ? .19 + random() * .16
        : .32 + random() ** 1.7 * (z > 6.9 ? .30 : .60);
      dummy.position.set(x, landHeight(x, z), z);
      dummy.rotation.set((random() - .5) * .32, random() * tau, (random() - .5) * .29);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      bed.setMatrixAt(i, dummy.matrix);
      const swatch = isRose ? rose : swatches[patchIndex % swatches.length];
      color.copy(swatch).lerp(whites, random() * .52).multiplyScalar(.66 + random() * .34);
      bed.setColorAt(i, color);
      bloomStarts[i] = 39.0 + Math.min(12.9, Math.hypot(x * .86, z * .79) ** .77 * 1.42) + random() * 2.35;
    }
    geometry.setAttribute('opensAt', new T.InstancedBufferAttribute(bloomStarts, 1));
    group.add(bed);
    return bed;
  }
  const wild = sowFlowers(wildflowerShape(false), nearPatches, compact ? 355 : 540);
  const distant = sowFlowers(distantBloom(), farPatches, compact ? 815 : 1370);
  const roses = sowFlowers(wildflowerShape(true), rosePatches, compact ? 48 : 76, true);
  return {
    update(time: number, visibility: number, aspect: number, pan: number, elevation: number, reduced: boolean) {
      sky(time, visibility, aspect, pan, elevation);
      mist(time, reduced);
      group.visible = time > 13.1;
      if (!group.visible) return;
      wind.value = reduced ? 0 : time;
      bloomTime.value = time;
      still.value = Number(reduced);
      wild.visible = roses.visible = distant.visible = time > 38.95;
    },
    reduceDetail() {
      foreground.count = Math.floor(foreground.count * .58);
      pasture.count = Math.floor(pasture.count * .51);
      wild.count = Math.floor(wild.count * .66);
      distant.count = Math.floor(distant.count * .55);
      roses.count = Math.floor(roses.count * .75);
    },
  };
}
