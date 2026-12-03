export const mampuiEdition = import.meta.env.MODE === 'mampui';

export const giftConfig = {
  recipient: 'Mampuiiii',
  get dedication() { return `For ${this.recipient} ♡`; },
  // The excerpt starts at 3:31.72. The MP3 includes its own entrance and tail fades.
  soundtrack: {
    source: mampuiEdition ? 'audio/mampui.mp3' : 'audio/ka-lo-nghak-reng-ang-che.mp3',
    start: 0, end: 0, fadeIn: 0, fadeOut: 0, climax: 69.6, volume: .56,
  },
  palette: {
    midnight: '#101927',
    plum: '#21101f',
    blush: '#f4bccf',
    ivory: '#fff4ec',
    roseGold: '#c89486',
    petal: '#e875a5',
    sage: '#829d79',
  },
  // 1 plays at the original pace. Higher values make the normal sequence slower.
  pace: 1,
  particles: { formation: 2360, ambient: 115, falling: 21 },
  bouquet: {
    lilies: [
      { x: .13, y: 1.48, z: .06, size: 1.19, tilt: [-.29, -.16, -.12] },
      { x: -1.10, y: .29, z: .21, size: .92, tilt: [.1, -.38, -.49] },
      { x: 1.04, y: -.44, z: .32, size: .92, tilt: [.31, .43, .24] },
    ],
    buds: [
      { x: -1.31, y: 1.74, z: -.25, size: .65, tilt: [-.17, -.2, .61] },
      { x: 1.49, y: 1.20, z: -.37, size: .65, tilt: [-.14, .12, -.61] },
      { x: -.70, y: -.85, z: -.12, size: .49, tilt: [-.18, -.14, .6] },
    ],
  },
};

export const beats = {
  opening: 8, journey: 16, formation: 26, bloom: 39, garden: 54,
  lettering: 55.5, dedication: 69.6,
};

export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const smooth = (a: number, b: number, n: number) => {
  const x = clamp((n - a) / (b - a));
  return x * x * (3 - 2 * x);
};

export function randomSequence(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
