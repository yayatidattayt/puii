import * as T from 'three';
import { giftConfig, randomSequence, smooth } from './config';

const tau = 2 * Math.PI;
type Surface = (u: number, v: number, p: T.Vector3) => T.Vector3;
type Detail = { shape: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>; wire?: T.LineSegments<T.BufferGeometry, T.LineBasicMaterial>; at: number; flower: number };

function grid(surface: Surface, along: number, across: number) {
  const positions: number[] = [];
  const uv: number[] = [];
  const triangles: number[] = [];
  const lines: number[] = [];
  const point = new T.Vector3();
  const row = across + 1;
  for (let u = 0; u <= along; u++) {
    for (let v = 0; v <= across; v++) {
      surface(u / along, v / across * 2 - 1, point);
      positions.push(point.x, point.y, point.z);
      uv.push(v / across, u / along);
      const i = u * row + v;
      if (u < along && v < across) triangles.push(i, i + row, i + 1, i + row, i + row + 1, i + 1);
      if (u < along && v % 3 === 0) lines.push(i, i + row);
      if (v < across && u % 4 === 0) lines.push(i, i + 1);
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geom.setIndex(triangles);
  geom.computeVertexNormals();
  return { geom, lines };
}

function petalTexture(variant: number) {
  const canvas = document.createElement('canvas');
  const width = 384;
  const height = 768;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const pixels = ctx.createImageData(width, height);
  const random = randomSequence(1307 + variant);
  const ivory = new T.Color(giftConfig.palette.ivory).getRGB(new T.Color(), T.SRGBColorSpace);
  const rose = new T.Color(giftConfig.palette.petal).getRGB(new T.Color(), T.SRGBColorSpace);
  const margin = [ivory.r * 255, ivory.g * 255 - 14, ivory.b * 255 - 13];
  const pigment = [rose.r * 255 - 26 - variant * 7, rose.g * 255 - 23 + variant * 7, rose.b * 255 - 27 + variant * 2];
  const throat = [187, 181, 95];
  for (let y = 0; y < height; y++) {
    const u = 1 - y / (height - 1);
    for (let x = 0; x < width; x++) {
      const v = (x / (width - 1)) * 2 - 1;
      const marbling = Math.sin(44 * v + 5.2 * u) * Math.sin(10 * u + v * 10) * .027;
      const vein = 3.2 * Math.cos(v * 36 + Math.sin(u * 7 + v * 4) * .64)
        + 1.7 * Math.cos(v * 96 + Math.sin(u * 10) * 1.35)
        + 10 * Math.exp(-v * v * 680);
      const edge = smooth(.37, .94, Math.abs(v + marbling) + (u - .45) * .13);
      const pink = (1 - edge) * (.94 - .37 * smooth(.61, 1, u)) * (.58 + .42 * smooth(.07, .35, u));
      const green = (1 - smooth(.015, .29, u)) * (1 - .75 * edge);
      const noise = (random() - .5) * 7 + 1.6 * Math.sin(x * .42 + y * .037) + vein * (.72 - edge * .42);
      const i = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const base = margin[channel] * (1 - pink) + pigment[channel] * pink;
        pixels.data[i + channel] = base * (1 - green) + throat[channel] * green + noise;
      }
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  for (let i = -10; i <= 10; i++) {
    const x = width / 2;
    const bend = i * (11 + random() * 5);
    ctx.beginPath();
    ctx.moveTo(x + bend * .12, height * .97);
    ctx.bezierCurveTo(x + bend * .66, height * .73, x + bend * 1.06, height * .34, x + bend * .77, height * .04);
    ctx.strokeStyle = i % 3 === 0 ? '#f7c5ce35' : '#9a3f6824';
    ctx.lineWidth = i === 0 ? 1.4 : .65 + random() * .71;
    ctx.stroke();
  }
  for (let i = 0; i < 171; i++) {
    const u = .15 + Math.pow(random(), 1.47) * .63;
    const v = (random() * 2 - 1) * (.68 - u * .25);
    const x = (v + 1) * width / 2;
    const y = (1 - u) * height;
    const size = .78 + Math.pow(random(), 1.7) * 4.4;
    const angle = v * .43 + (random() - .5) * .35;
    ctx.fillStyle = `rgba(103,16,49,${(.26 + random() * .57) * (1 - .50 * u)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, size * .69, size * (1.35 + random() * .7), angle, 0, tau);
    ctx.fill();
    ctx.fillStyle = '#fad0cb55';
    ctx.beginPath();
    ctx.ellipse(x - size * .34, y - size * .43, size * .25, size * .50, angle, 0, tau);
    ctx.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function colorGradient(geometry: T.BufferGeometry, color: (u: number, v: number) => T.Color) {
  const uv = geometry.attributes.uv;
  const rgb: number[] = [];
  for (let i = 0; i < uv.count; i++) {
    const c = color(uv.getY(i), uv.getX(i));
    rgb.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
}

const material = (options: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({
  side: T.DoubleSide, roughness: .8, transparent: true, ...options,
});
const leafBase = new T.Color('#233c2a');
const leafRim = new T.Color(giftConfig.palette.sage);
const midrib = new T.Color('#a1b07b');
const budBase = new T.Color('#526c40');
const budTip = new T.Color('#c68085');

function lilyPetal(length: number, width: number, angle: number, variation: number, outer: boolean, folded: boolean): Surface {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  return (u, v, p) => {
    const body = Math.pow(Math.sin(Math.PI * u ** 1.16), 1.02);
    const bow = Math.sin(Math.PI * u * .95);
    const ripple = Math.sin(u * 30 + v * .86 + variation) + .36 * Math.sin(u * 57 + variation);
    const radius = folded
      ? .042 + .25 * body + .045 * u
      : .027 + length * (u * (.86 + .14 * u) - .113 * u ** 8);
    const cross = (folded ? .139 * body : width * (body * (1.12 - .44 * u) + .025)) * v
      + (folded ? .025 : .078) * body * Math.sin(u * 3.7 + variation);
    const depth = folded
      ? .032 + length * u * .87 - .085 * v * v * body
      : length * (.37 * bow + .095 * u - .37 * u ** 6)
        + (.16 * v * v + .032 * v * Math.sin(u * 7 + variation)) * body
        + .025 * ripple * Math.abs(v) ** 2.3 * body
        - (outer ? .216 * body : 0);
    return p.set(ca * radius - sa * cross, sa * radius + ca * cross, depth);
  };
}

const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

export function createBouquet(compact: boolean) {
  const group = new T.Group();
  const details: Detail[] = [];
  const random = randomSequence(19);
  const foliage = material({ vertexColors: true, emissive: '#111b13', emissiveIntensity: .35 });
  const veinMaterial = material({ color: '#9caa72', emissive: '#263716', emissiveIntensity: .23 });
  const stemMaterials = ['#506b42', '#61794a', '#425937'].map(color => material({ color, roughness: .71 }));
  for (const stem of stemMaterials) {
    stem.onBeforeCompile = shader => {
      shader.vertexShader = 'varying float stemHeight;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nstemHeight = position.y;',
      );
      shader.fragmentShader = 'varying float stemHeight;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(-2.70, -2.38, stemHeight);\n#include <opaque_fragment>',
      );
    };
  }
  const petalMaterials = giftConfig.bouquet.lilies.map((_, i) => {
    const map = petalTexture(i);
    return material({ map, bumpMap: map, bumpScale: .012, emissive: '#4b1933', emissiveIntensity: .24, roughness: .84 });
  });
  const filaments = material({ color: '#eccf99', emissive: '#593d28', emissiveIntensity: .24 });
  const pollen = material({ color: '#9b4b2e', emissive: '#57201a', emissiveIntensity: .25, roughness: .68 });
  const stigma = material({ color: '#b9ab66', roughness: .74 });
  const wireSage = new T.Color(giftConfig.palette.sage).lerp(new T.Color('#d3e5ac'), .29);
  const wirePink = new T.Color(giftConfig.palette.petal).lerp(new T.Color(giftConfig.palette.ivory), .29);

  function add(parent: T.Group, geometry: T.BufferGeometry, m: T.MeshStandardMaterial, at: number, flower = -1, lines?: number[]) {
    const shape = new T.Mesh(geometry, m);
    shape.visible = false;
    parent.add(shape);
    let wire: Detail['wire'];
    if (lines) {
      const contour = new T.BufferGeometry();
      contour.setAttribute('position', geometry.attributes.position);
      contour.morphAttributes.position = geometry.morphAttributes.position;
      contour.setIndex(lines);
      const ink = new T.LineBasicMaterial({
        color: flower < 0 ? wireSage : wirePink, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      });
      wire = new T.LineSegments(contour, ink);
      wire.visible = false;
      parent.add(wire);
    }
    details.push({ shape, wire, at, flower });
    return shape;
  }

  function tube(parent: T.Group, curve: T.Curve<T.Vector3>, radius: number, m: T.MeshStandardMaterial, at: number, flower = -1, outlined = true) {
    const along = outlined ? 27 : 14;
    const across = outlined ? 7 : 5;
    const geom = new T.TubeGeometry(curve, along, radius, across, false);
    const lines: number[] = [];
    const row = across + 1;
    for (let u = 0; u <= along && outlined; u++) {
      for (let v = 0; v < across; v++) {
        const i = u * row + v;
        if (u < along && v % 2 === 0) lines.push(i, i + row);
        if (u % 3 === 0) lines.push(i, i + 1);
      }
    }
    return add(parent, geom, m, at, flower, outlined ? lines : undefined);
  }

  const root = vec(-.15, -2.69, -.12);
  const stems = [...giftConfig.bouquet.lilies, ...giftConfig.bouquet.buds].map((item, i) => {
    const start = root.clone().add(vec((i % 3 - 1) * .09, random() * .17, -.05 * i));
    const end = vec(item.x, item.y, item.z - .04);
    const curve = new T.CubicBezierCurve3(
      start, vec(start.x + .24 - i * .06, -1.44 + random() * .44, start.z - .2),
      vec(item.x * .81, item.y - .98, item.z - .22), end,
    );
    tube(group, curve, (.046 - i * .004), stemMaterials[i % 3], 15.9 + i * .43);
    return curve;
  });

  const leafArrangement = [
    [0,.34,-1,.96,.90], [0,.48,1,1.22,.69], [0,.72,-1,.97,.47],
    [0,.85,1,.74,.79], [1,.38,-1,1.35,.43], [1,.62,-1,.94,.58],
    [1,.76,1,.80,.65], [2,.40,1,1.06,.34], [2,.66,1,.91,.59],
    [3,.71,-1,.86,.83], [3,.88,-1,.66,.40], [4,.71,1,.83,.63],
    [4,.89,1,.62,.36], [5,.64,-1,.93,.46], [5,.81,1,.62,.30],
    [0,.22,1,.70,.39],
  ];
  leafArrangement.forEach(([stem, offset, direction, length, rise], i) => {
    const origin = stems[stem].getPoint(offset);
    const twist = (random() - .5) * 1.45;
    const width = .12 + length * .066;
    const surface: Surface = (u, v, p) => {
      const body = Math.sin(Math.PI * u) ** .91;
      const spread = width * body * (1.28 - u * .61) * v;
      const cup = body * (.10 * Math.abs(v) + .023 * Math.sin(u * 24 + i) * v * v);
      return p.set(
        origin.x + direction * length * (u * .68 + .32 * u * u) + .12 * spread,
        origin.y + rise * Math.sin(u * 1.7) - .23 * u ** 4 + Math.cos(twist) * spread,
        origin.z + .19 * Math.sin(u * Math.PI) + (i % 3 - 1) * .28 * u + Math.sin(twist) * spread - cup,
      );
    };
    const { geom, lines } = grid(surface, 16, 9);
    colorGradient(geom, (u, v) => {
      const edge = Math.abs(v * 2 - 1);
      const amount = .22 + .21 * u + .16 * (v < .5 ? 0 : 1) + .12 * smooth(.75, 1, edge);
      return leafBase.clone().lerp(leafRim, amount).lerp(midrib, .35 * (1 - smooth(0, .2, edge)));
    });
    const at = 18 + i * .105;
    add(group, geom, foliage, at, -1, lines);
    const ridge = Array.from({ length: 12 }, (_, n) => {
      const point = surface(n / 11, 0, new T.Vector3());
      point.z += .014;
      return point;
    });
    tube(group, new T.CatmullRomCurve3(ridge), .004, veinMaterial, at + .35, -1, false);
  });

  giftConfig.bouquet.buds.forEach((bud, i) => {
    const base = new T.Group();
    base.position.set(bud.x, bud.y, bud.z);
    base.rotation.set(bud.tilt[0], bud.tilt[1], bud.tilt[2]);
    group.add(base);
    const surface: Surface = (u, v, p) => {
      const angle = (v + 1) * Math.PI;
      const radius = bud.size * (.028 + .228 * Math.sin(Math.PI * u) ** .72) * (1 + .095 * Math.cos(angle * 6));
      return p.set(radius * Math.cos(angle), u * bud.size, radius * Math.sin(angle));
    };
    const { geom, lines } = grid(surface, 20, 18);
    colorGradient(geom, (u, v) => {
      const tint = budBase.clone().lerp(budTip, smooth(.15, .88, u) * (.73 + .20 * Math.cos(v * tau * 6)));
      return tint.lerp(new T.Color('#f3c6b2'), .37 * smooth(.76, 1, u));
    });
    add(base, geom, foliage, 19.7 + i * .48, -1, lines);
  });

  const ellipsoid = new T.SphereGeometry(1, 12, 8);
  let droplets: T.InstancedMesh | undefined;
  const dropletPaths: { open: T.Vector3; folded: T.Vector3; size: number; phase: number }[] = [];
  giftConfig.bouquet.lilies.forEach((flower, i) => {
    const base = new T.Group();
    base.position.set(flower.x, flower.y, flower.z);
    base.rotation.set(flower.tilt[0], flower.tilt[1], flower.tilt[2]);
    base.scale.setScalar(flower.size);
    group.add(base);
    const throat = add(base, ellipsoid, foliage, 21.28 + i * .37, i);
    // The small green receptacle encloses the junction of the stem and tepals.
    throat.material = stemMaterials[i];
    throat.scale.set(.117, .117, .12);
    throat.position.z = .01;
    for (let j = 0; j < 6; j++) {
      const outer = j < 3;
      const angle = Math.PI / 2 + (j % 3) * tau / 3 + (outer ? 0 : tau / 6)
        + .21 * i + (random() - .5) * .16;
      const length = (outer ? 1.29 : 1.13) + (random() - .5) * .23;
      const width = (outer ? .303 : .357) + (random() - .5) * .075;
      const variance = random() * tau;
      const along = compact ? 36 : 50;
      const across = compact ? 15 : 21;
      const openSurface = lilyPetal(length,width,angle,variance,outer,false);
      const foldedSurface = lilyPetal(length,width,angle,variance,outer,true);
      const { geom, lines } = grid(openSurface, along, across);
      const folded = grid(foldedSurface, along, across).geom;
      geom.morphAttributes.position = [folded.attributes.position];
      geom.morphAttributes.normal = [folded.attributes.normal];
      add(base, geom, petalMaterials[i], 20.6 + i * .8 + j * .19, i, lines);
      if (i === 0) {
        const dropletRandom = randomSequence(960 + j);
        for (let n = 0; n < 2; n++) {
          const u = .31 + dropletRandom() * .36;
          const v = (dropletRandom() - .5) * 1.13;
          const open = openSurface(u,v,new T.Vector3());
          const folded = foldedSurface(u,v,new T.Vector3());
          open.z += .004;
          folded.z += .004;
          dropletPaths.push({ open,folded,size:.00675 + dropletRandom() * .010,phase:j * .19 });
        }
      }
    }
    if (i === 0) {
      const water = new T.MeshPhysicalMaterial({
        color: '#e4cbd4', roughness: .12, clearcoat: 1, clearcoatRoughness: .07,
        transparent: true, opacity: .62, depthWrite: false,
      });
      droplets = new T.InstancedMesh(ellipsoid,water,dropletPaths.length);
      droplets.frustumCulled = false;
      droplets.visible = false;
      base.add(droplets);
    }
    for (let j = 0; j < 6; j++) {
      const angle = .14 + j * tau / 6 + i * .27;
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      const distance = .29 + random() * .12;
      const tip = vec(distance * c, distance * s, .52 + random() * .21);
      const curve = new T.QuadraticBezierCurve3(vec(.03 * c, .03 * s, .015), vec(.12 * c, .12 * s, .54), tip);
      tube(base, curve, .014, filaments, 23.5 + i * .43 + j * .063, i);
      const anther = add(base, ellipsoid, pollen, 23.65 + i * .43 + j * .063, i);
      anther.scale.set(.083, .022, .026);
      anther.position.copy(tip);
      anther.rotation.set(j * .42, -.27, angle + Math.PI / 2.7);
    }
    const tip = vec(.09, .05, .83);
    const style = new T.QuadraticBezierCurve3(vec(0, 0, .025), vec(.02, -.07, .59), tip);
    tube(base, style, .021, stigma, 23.82 + i * .42, i);
    for (let j = 0; j < 3; j++) {
      const knot = add(base, ellipsoid, stigma, 24.16 + i * .42, i);
      knot.scale.set(.028, .024, .025);
      knot.position.copy(tip).add(vec(Math.cos(j * tau / 3) * .024, Math.sin(j * tau / 3) * .024, 0));
    }
  });
  group.updateMatrixWorld(true);
  const drop = new T.Object3D();

  // Take points from the same surfaces and transforms used by the visible bouquet.
  function samples(count: number) {
    const pool = details.filter(detail => detail.wire);
    const point = new T.Vector3();
    return Array.from({ length: count }, (_, index) => {
      const part = pool[(index * 23) % pool.length];
      const position = part.shape.geometry.attributes.position;
      const i = Math.floor(random() * position.count);
      const closed = part.flower >= 0 && part.shape.geometry.morphAttributes.position;
      point.fromBufferAttribute(closed ? closed[0] : position, i).applyMatrix4(part.shape.matrixWorld);
      return { point: point.clone(), at: part.at + 1.25, isPink: part.flower >= 0 };
    });
  }

  function update(time: number) {
    group.visible = time > 15.6;
    if (!group.visible) return;
    const leafShade = smooth(24.8, 31.45, time);
    if (droplets) {
      droplets.visible = time > 31.5;
      if (droplets.visible) {
        for (const [i,p] of dropletPaths.entries()) {
          const open = smooth(26.2 + p.phase * 1.08,34.2 + p.phase * 1.4,time);
          const size = p.size * smooth(31.5,35.6,time);
          drop.position.copy(p.folded).lerp(p.open,open);
          drop.scale.set(size,size*.89,size*.62);
          drop.updateMatrix();
          droplets.setMatrixAt(i,drop.matrix);
        }
        droplets.instanceMatrix.needsUpdate = true;
      }
    }
    for (const m of [foliage, veinMaterial, ...stemMaterials]) m.opacity = leafShade;
    for (const [i, m] of petalMaterials.entries()) {
      const start = i === 0 ? 26 : 29.4 + i * 1.11;
      m.opacity = smooth(start,start + 5.8,time);
    }
    for (const m of [filaments, pollen, stigma]) m.opacity = smooth(28.7, 34.5, time);
    for (const { shape, wire, at, flower } of details) {
      const built = smooth(at, at + 1.78, time);
      const flowerStarts = flower <= 0 ? 26.2 : 38 + flower * 1.9;
      const offset = (at - 20.6 - Math.max(flower,0) * .80) * 1.08;
      const bloom = flower >= 0 ? smooth(flowerStarts + offset, flowerStarts + 8.0 + offset * 1.4, time) : leafShade;
      const sideBud = Boolean(shape.morphTargetInfluences);
      shape.visible = shape.material.opacity > .015 && (flower <= 0 || sideBud || time > flowerStarts + .09);
      if (shape.morphTargetInfluences) shape.morphTargetInfluences[0] = 1 - bloom;
      if (wire) {
        const cyanToGold = smooth(24, 26.5, time) * (1 - smooth(27.3, 31.6, time));
        wire.material.color.copy(flower >= 0 ? wirePink : wireSage).lerp(warmTrace, cyanToGold * .29);
        wire.material.opacity = smooth(at - .05, at + .74, time) * (1 - smooth(25.1, 31.5 + (flower + 1) * .34, time)) * .48;
        wire.visible = wire.material.opacity > .015;
        const max = wire.geometry.index!.count;
        wire.geometry.setDrawRange(0, Math.floor(built * max * .5) * 2);
        if (wire.morphTargetInfluences) wire.morphTargetInfluences[0] = 1 - bloom;
      }
    }
  }
  return { group, samples, update };
}

const warmTrace = new T.Color(giftConfig.palette.roseGold).lerp(new T.Color('#ffedb3'), .55);
