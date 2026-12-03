import * as T from 'three';
import { giftConfig, randomSequence, smooth } from './config';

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
  const pitch = compact ? 6.5 : 5.65;
  const width = line.width + 96;
  const points = [];
  for (let y = 0; y < canvas.height; y += pitch) {
    for (let x = left-12; x < canvas.width; x += pitch) {
      const px = Math.round(x + (random() - .5) * pitch * .53);
      const py = Math.round(y + (random() - .5) * pitch * .53);
      if (data[(py * canvas.width + px) * 4 + 3] < 130 || !data[(py * canvas.width + px) * 4 + 3]) continue;
      const dx = (px - canvas.width / 2) / width;
      points.push({
        x: dx, y: (canvas.height / 2 - py) / width, z: (random() - .5) * .018,
        seed: random() * tau, origin: random() - .5, descent: random(),
        size: (pitch / width) * (.86 + random() * .33 + (random() > .93 ? .21 : 0)),
        at: 53.55 + (dx + .50) * 3.7 + random() * 1.1,
        heart: px > hx - 32,
      });
    }
  }
  return points;
}

export function createLettering(scene: T.Scene, compact: boolean) {
  const points = flowerPositions(compact);
  const material = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .88, side: T.DoubleSide, emissive: '#edbfae',
    emissiveIntensity: .44, fog: false,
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
    tint.setHSL(point.heart ? .976 : .96 + point.descent * .045, .15 + point.descent * .20, .74 + point.descent * .23);
    mesh.setColorAt(i,tint);
  }
  let last = -10;
  return (time: number, camera: T.PerspectiveCamera, reduced: boolean) => {
    root.visible = time >= 52.9;
    if (!root.visible) return;
    const portrait = camera.aspect <= 1.25;
    const tablet = portrait && camera.aspect > .64;
    // Keep the blossoms ahead of the nearest meadow plants as the camera settles.
    const depth = 4.5;
    const height = 2 * Math.tan(T.MathUtils.degToRad(camera.fov/2)) * depth;
    const width = height * camera.aspect;
    const line = width * (portrait ? tablet ? .82 : .86 : .40);
    center.set(width * (portrait ? 0 : -.219), height * (portrait ? tablet ? -.346 : -.281 : -.045), -depth);
    center.applyMatrix4(camera.matrixWorld);
    root.position.copy(center);
    root.quaternion.copy(camera.quaternion);
    root.scale.setScalar(line);
    if (Math.abs(time - last) < .045) return;
    last = time;
    for (const [i, point] of points.entries()) {
      const join = reduced ? 1 : smooth(point.at - .82, point.at + 2.4, time);
      const pop = reduced ? 1 : smooth(point.at - 1,point.at + .53,time);
      const bow = (1 - join) * Math.sin(point.seed + time * .65);
      const drift = reduced ? 0 : Math.sin(time * .61 + point.seed) * .0012;
      rosette.position.set(point.x + (1 - join) * (point.origin * .66 + bow * .19),
        point.y - (1 - join) * (.21 + point.descent * .38) + drift, point.z - .38 * (1 - join));
      rosette.rotation.set(.18 * Math.sin(point.seed) + bow, .18 * Math.cos(point.seed) + (1 - join) * .92, point.seed + bow);
      rosette.scale.setScalar(point.size * pop);
      rosette.updateMatrix();
      mesh.setMatrixAt(i,rosette.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
