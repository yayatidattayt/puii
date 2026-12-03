import * as T from 'three';
import { beats, giftConfig, randomSequence, smooth } from './config';

const tau = Math.PI * 2;

function cherryBlossom() {
  const p: number[] = [];
  const c: number[] = [];
  const index: number[] = [];
  const base = new T.Color('#9b475f');
  const tip = new T.Color('#ffe9df');
  const gold = new T.Color('#ffe4aa');
  const color = new T.Color();
  function vertex(x: number, y: number, z: number, tint: T.Color) {
    p.push(x, y, z);
    c.push(tint.r, tint.g, tint.b);
  }
  for (let i = 0; i < 5; i++) {
    const theta = i * tau / 5;
    const start = p.length / 3;
    const segments = 10;
    vertex(.07 * Math.cos(theta), .07 * Math.sin(theta), .01, base);
    for (let j = 0; j <= segments; j++) {
      const a = j * tau / segments;
      const end = Math.max(0, Math.cos(a));
      const notch = .09 * Math.exp(-(Math.sin(a) ** 2) * 50) * end ** 8;
      const length = .57 + .37 * Math.cos(a) - notch;
      const cross = Math.sin(a) * .285;
      color.copy(base).lerp(tip, .53 + .47 * end);
      vertex(Math.cos(theta) * length - Math.sin(theta) * cross,
        Math.sin(theta) * length + Math.cos(theta) * cross, .06 + .13 * end + .035 * Math.sin(a * 2), color);
      if (j > 0) index.push(start,start+j,start+j+1);
    }
  }
  const eye = p.length / 3;
  vertex(0,0,.22,gold);
  for (let j = 0; j <= 7; j++) {
    vertex(Math.cos(j*tau/7)*.146, Math.sin(j*tau/7)*.146, .15, gold);
    if (j > 0) index.push(eye,eye+j,eye+j+1);
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(index);
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geometry.computeVertexNormals();
  return geometry;
}

function flowerPositions(compact: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1330;
  canvas.height = 232;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const random = randomSequence(1402);
  pen.font = '600 142px "Cormorant Garamond", Georgia, serif';
  const letters = giftConfig.dedication.slice(0,-2);
  const line = pen.measureText(letters);
  const height = line.actualBoundingBoxAscent + line.actualBoundingBoxDescent;
  const left = (canvas.width - line.width - 91) / 2;
  const baseline = (canvas.height - height) / 2 + line.actualBoundingBoxAscent;
  pen.fillStyle = '#fff';
  pen.strokeStyle = '#fff';
  pen.lineJoin = 'round';
  pen.lineWidth = 3.2;
  pen.fillText(letters,left,baseline);
  pen.strokeText(letters,left,baseline);
  const hx = left + line.width + 63;
  const hy = baseline - 39;
  pen.save();
  pen.translate(hx,hy);
  pen.beginPath();
  pen.moveTo(0, 22);
  pen.bezierCurveTo(-14,8,-38,-10,-27,-24);
  pen.bezierCurveTo(-19,-34,-7,-28,0,-18);
  pen.bezierCurveTo(7,-28,19,-34,27,-24);
  pen.bezierCurveTo(38,-10,14,8,0,22);
  pen.closePath();
  pen.lineWidth = 5.9;
  pen.stroke();
  pen.restore();
  const data = pen.getImageData(0,0,canvas.width,canvas.height).data;
  const pitch = compact ? 5.72 : 5.29;
  const width = line.width + 96;
  const points = [];
  for (let y = 0; y < canvas.height; y += pitch) {
    for (let x = left-12; x < canvas.width; x += pitch) {
      const px = Math.round(x + (random() - .5) * pitch * .46);
      const py = Math.round(y + (random() - .5) * pitch * .46);
      const coverage = data[(py * canvas.width + px) * 4 + 3] || 0;
      if (coverage < 145) continue;
      const dx = (px - canvas.width / 2) / width;
      const heart = px > hx - 32;
      const first = !heart && random() < .21;
      const order = dx + .50;
      const arrival = heart ? beats.dedication - 3.72 + (py - hy + 31) / 23
        : beats.lettering + (first ? 2.40 : 4.47) + order * (first ? 4.15 : 6.10);
      points.push({
        x: dx, y: (canvas.height / 2 - py) / width, z: (random() - .5) * .018,
        seed: random() * tau, origin: random() - .5, descent: random(),
        size: (pitch / width) * (.88 + random() * .28 + (random() > .94 ? .14 : 0)) * (.85 + coverage / 1583),
        at: arrival + random() * (heart ? .62 : .94),
        flight: first ? 3.15 : 3.86,
        heart,
      });
    }
  }
  return points;
}

export function createLettering(scene: T.Scene, compact: boolean) {
  const points = flowerPositions(compact);
  const material = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .88, side: T.DoubleSide, emissive: '#edbfae',
    emissiveIntensity: .40, fog: false,
  });
  const mesh = new T.InstancedMesh(cherryBlossom(),material,points.length);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.renderOrder = 18;
  const rosette = new T.Object3D();
  const center = new T.Vector3();
  const tint = new T.Color();
  const gardenLight = new T.PointLight('#ffdac3', 8, 7, 2);
  const root = new T.Group();
  root.add(mesh, gardenLight);
  gardenLight.position.set(-1,.7,2.7);
  scene.add(root);
  for (const [i, point] of points.entries()) {
    tint.setHSL(point.heart ? .976 : .938 + point.descent * .061, .10 + point.descent * .24, .71 + point.descent * .27);
    mesh.setColorAt(i,tint);
  }
  let last = -10;
  return (time: number, camera: T.PerspectiveCamera, reduced: boolean) => {
    root.visible = time >= beats.lettering - .4;
    if (!root.visible) return;
    const portrait = camera.aspect <= 1.25;
    const tablet = portrait && camera.aspect > .64;
    // Keep the blossoms ahead of the nearest meadow plants as the camera settles.
    const depth = portrait ? 3.6 : 4.5;
    const height = 2 * Math.tan(T.MathUtils.degToRad(camera.fov/2)) * depth;
    const width = height * camera.aspect;
    const line = width * (portrait ? tablet ? .82 : .87 : .41);
    center.set(width * (portrait ? 0 : -.222), height * (portrait ? tablet ? -.348 : -.278 : -.056), -depth);
    center.applyMatrix4(camera.matrixWorld);
    root.position.copy(center);
    root.quaternion.copy(camera.quaternion);
    root.scale.setScalar(line);
    const moonlight = smooth(beats.dedication - 3.4, beats.dedication + 1.8, time);
    material.emissiveIntensity = .34 + moonlight * (.12 - .027 * smooth(beats.dedication + 2.5, beats.dedication + 6.6, time));
    gardenLight.intensity = 5.3 + moonlight * 2.4;
    if (Math.abs(time - last) < .045) return;
    last = time;
    for (const [i, point] of points.entries()) {
      const departure = point.at - point.flight;
      const join = reduced ? 1 : smooth(departure, point.at, time);
      const bloom = reduced ? 1 : smooth(departure + .3, point.at + .69, time);
      const remaining = 1 - join;
      const arc = Math.sin(join * Math.PI);
      const bow = remaining * Math.sin(point.seed + time * .61);
      const drift = reduced ? 0 : Math.sin(time * .62 + point.seed) * .0009;
      rosette.position.set(point.x + remaining * point.origin * .46 + arc * (.039 + .11 * point.origin),
        point.y - remaining * (.145 + point.descent * .27) + arc * (.055 + point.descent * .041) + drift,
        point.z - .38 * remaining + arc * .032);
      rosette.rotation.set(.18 * Math.sin(point.seed) + bow, .18 * Math.cos(point.seed) + remaining * .92, point.seed + .67 * bow);
      rosette.scale.setScalar(point.size * bloom);
      rosette.updateMatrix();
      mesh.setMatrixAt(i,rosette.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
