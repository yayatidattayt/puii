import * as T from 'three';
import { smooth } from './config';

export function createDirector(camera: T.PerspectiveCamera) {
  const target = new T.Vector3();
  return (time: number, aspect: number, reduced: boolean, pointerX: number, pointerY: number) => {
    const portrait = aspect <= 1.25;
    const phone = aspect < .63;
    const journey = smooth(5, 16.8, time);
    const find = smooth(15.3, 24.8, time);
    const macro = smooth(23, 35.8, time);
    const wide = smooth(38.6, 56.1, time);
    const settle = smooth(52.4, 65.6, time);
    const dedication = reduced ? 0 : smooth(63, 71, time);
    const seek = reduced ? 1 : find;
    const retreat = reduced ? 1 : wide;
    const field = 38 + 7 * (1 - seek) - 1.5 * macro + 3.2 * retreat;
    const nearHeight = portrait ? Math.max(3.3, (phone ? 3.24 : 3.19) / aspect) : 3.13;
    const finalHeight = portrait ? Math.max(8.55, (phone ? 5.04 : 5.34) / aspect) : Math.max(7.43, 11.65 / aspect);
    const view = T.MathUtils.lerp(T.MathUtils.lerp(19.5 - journey * 6, nearHeight, macro * .82 + seek * .18), finalHeight, retreat);
    const distance = view / (2 * Math.tan(T.MathUtils.degToRad(field / 2)));
    const finalOffset = portrait ? -.01 : -view * aspect * .184;
    const x = T.MathUtils.lerp(-.61 + .79 * seek - (phone ? .095 * macro : 0), finalOffset, retreat);
    const macroY = phone ? 1.38 : 1.55;
    const finalY = phone ? -.24 : portrait ? .31 : .59;
    const focusY = T.MathUtils.lerp(T.MathUtils.lerp(-.85 + .96 * find, macroY, macro), finalY, retreat);
    const lateral = reduced ? 0 : -.82 * journey * (1 - seek) + (phone ? .53 : .93) * macro * (1 - wide) - .54 * wide * (1 - settle);
    const lift = reduced ? 0 : -.70 * journey * (1 - find) + .32 * macro + .17 * wide;
    camera.fov = field;
    camera.position.set(
      x + lateral + pointerX * .068,
      focusY + lift + dedication * .10 - pointerY * .045,
      distance * (1 - dedication * (phone ? .013 : .023)),
    );
    target.set(x, focusY, 0);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return { pan: lateral, elevation: lift };
  };
}
