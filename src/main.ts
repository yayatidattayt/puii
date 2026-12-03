import '@fontsource/great-vibes/latin-400.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import './style.css';
import { beats, giftConfig, mampuiEdition, randomSequence, smooth } from './config';
import { bouquetIllustration, moonlitIllustration } from './illustration';
import { createSoundtrack } from './score';
import type { createGarden } from './garden';

const gift = document.querySelector<HTMLElement>('.gift')!;
const invitation = document.querySelector<HTMLElement>('.invitation')!;
const button = document.querySelector<HTMLButtonElement>('.invite-button')!;
const canvas = document.querySelector<HTMLCanvasElement>('.garden')!;
const illustration = document.querySelector<HTMLElement>('.illustration')!;
const dedication = document.querySelector<HTMLElement>('.dedication')!;
const heading = dedication.querySelector('h1')!;
const controls = document.querySelector<HTMLElement>('.controls')!;
const replay = document.querySelector<HTMLButtonElement>('.replay')!;
const sound = document.querySelector<HTMLButtonElement>('.sound')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const pointerCapable = matchMedia('(hover: hover) and (pointer: fine)');

document.title = giftConfig.dedication;
document.querySelector<HTMLMetaElement>('meta[property="og:title"]')!.content = giftConfig.dedication;
document.querySelector('.address')!.textContent = `For ${giftConfig.recipient}`;
document.querySelector('.monogram')!.textContent = giftConfig.recipient[0] || '';
const heart = document.createElement('span');
heart.textContent = '♡';
heading.append(giftConfig.dedication.slice(0, -1), heart);
for (const [key, value] of Object.entries(giftConfig.palette)) gift.style.setProperty(`--${key}`, value);

const dust = document.querySelector('.dust')!;
const random = randomSequence(594);
for (let i = 0; i < 25; i++) {
  const mote = document.createElement('i');
  mote.style.setProperty('--x', `${random() * 96 + 2}%`);
  mote.style.setProperty('--y', `${random() * 94 + 3}%`);
  mote.style.setProperty('--size', `${random() * 2.4 + .9}px`);
  mote.style.setProperty('--duration', `${random() * 7 + 5}s`);
  mote.style.setProperty('--delay', `${random() * -11}s`);
  dust.append(mote);
}

let garden: ReturnType<typeof createGarden>;
let fallback = false;
let sceneReady = false;
let loading: Promise<void> | undefined;
let elapsed = 0;
let previous = 0;
let frameId = 0;
let running = false;
let resolved = false;
let focusFinal = false;
let pointerX = 0;
let pointerY = 0;
let targetX = 0;
let targetY = 0;
const soundtrack = createSoundtrack();
let playback = 0;

function useIllustration() {
  if (fallback) return;
  fallback = true;
  gift.dataset.fallback = '';
  illustration.insertAdjacentHTML('beforebegin',moonlitIllustration());
  illustration.innerHTML = bouquetIllustration();
}

function prepare() {
  loading ??= Promise.all([import('./garden'),document.fonts.load('600 142px "Cormorant Garamond"')]).then(([{ createGarden }]) => {
    if (fallback) return;
    garden = createGarden(canvas);
    if (!garden) return useIllustration();
    gift.dataset.renderer = 'webgl';
  }).catch(useIllustration).then(() => {
    sceneReady = true;
    schedule();
  });
  return loading;
}

if (typeof window.requestIdleCallback === 'function') {
  window.requestIdleCallback(() => { void prepare(); }, { timeout: 700 });
} else {
  setTimeout(() => { void prepare(); }, 100);
}

canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  garden?.dispose();
  garden = undefined;
  delete gift.dataset.renderer;
  useIllustration();
  schedule();
});

function style(t: number, reduced: boolean) {
  const style = gift.style;
  const opening = smooth(.14, .85, t);
  const flap = smooth(1.10, 3.27, t);
  const release = smooth(.40, 1.53, t);
  const approach = smooth(2.8, 7.62, t);
  const burn = smooth(5.35, 7.41, t);
  const backdrop = 1 - smooth(reduced ? 4.2 : 7.14, beats.opening, t);
  const ink = smooth(beats.dedication - .29, beats.dedication + .95, t);
  const aperture = smooth(4.04, 7.63, t);
  gift.toggleAttribute('data-passage', t >= 4.04 && t < beats.opening && !reduced);

  style.setProperty('--seal-y', `${reduced ? 0 : release * 28}px`);
  style.setProperty('--seal-tilt', `${reduced ? 0 : release * 14}deg`);
  style.setProperty('--seal-scale', String(1 - release * .23));
  style.setProperty('--seal-opacity', String(1 - release));
  style.setProperty('--flap', `${reduced ? 0 : flap * 153}deg`);
  style.setProperty('--flap-opacity', String(reduced ? 1 - flap : 1));
  style.setProperty('--letter-y', `${reduced ? 0 : -smooth(1.49, 4.1, t) * 15}%`);
  style.setProperty('--light', String(smooth(1.4, 3.98, t) * (1 - smooth(5.0, 7.4, t)) * (reduced ? .25 : 1)));
  style.setProperty('--ember', String(smooth(3.65, 6.0, t) * (1 - smooth(6.0, 10.8, t)) * (reduced ? .24 : .93)));
  style.setProperty('--portal-hole', `${(aperture * 76).toFixed(2)}vmax`);
  style.setProperty('--paper-y', `${reduced ? 0 : opening * 5 + approach * 28}px`);
  style.setProperty('--paper-tilt', `${reduced ? -3.5 : -3.5 + opening * 3.5}deg`);
  style.setProperty('--paper-scale', String(reduced ? 1 : 1 + approach * 3.95));
  style.setProperty('--paper-opacity', String(1 - burn));
  style.setProperty('--invitation', String(backdrop));
  style.setProperty('--dusk', String(smooth(7.1, 14.2, t)));
  style.setProperty('--illustration', String(smooth(9.2, 41.6, t)));
  style.setProperty('--ink', String(ink));
  style.setProperty('--ink-y', `${reduced ? 0 : (1 - ink) * 10}px`);

  gift.dataset.phase = t < beats.opening ? 'opening'
    : t < beats.journey ? 'journey'
      : t < beats.formation ? 'formation'
        : t < beats.bloom ? 'bloom' : t < beats.garden ? 'garden' : 'dedication';
  invitation.hidden = backdrop === 0;
  if (ink > .6 && dedication.inert) {
    dedication.inert = controls.inert = false;
    replay.hidden = false;
    if (focusFinal) heading.focus({ preventScroll: true });
  }
  if (ink === 1) resolved = true;
}

function timeline(seconds: number, reduced: boolean) {
  if (!reduced) {
    const base = seconds / Math.max(.2, giftConfig.pace);
    const time = mampuiEdition
      ? base - 12 * smooth(10, 38, base) - 7 * smooth(39, 58, base)
        + 2.5 * smooth(58, 72, base) + 8 * smooth(72, 79, base)
      : base - 7 * smooth(8, 26, base) + 7 * smooth(41, beats.dedication, base);
    if (!fallback || time < beats.opening) return time;
    return beats.opening + (time - beats.opening) * 5.3;
  }
  if (seconds < .48) return seconds / .48 * 7.9;
  if (seconds < 1.25) return 7.9 + ((seconds - .48) / .77) * (beats.dedication - 7.9);
  return beats.dedication + (seconds - 1.25) * 3.2;
}

function schedule() {
  if (!frameId && running && !document.hidden) frameId = requestAnimationFrame(frame);
}

function frame(now: number) {
  frameId = 0;
  const delta = previous ? (now - previous) / 1000 : 0;
  previous = now;
  const reduced = reducedMotion.matches;
  elapsed += delta;
  if (!sceneReady) elapsed = Math.min(elapsed, reduced ? .26 : 2.25 * Math.max(.2, giftConfig.pace));
  const time = timeline(elapsed, reduced);
  const wasResolved = resolved;
  if (!resolved) style(time, reduced);
  soundtrack.update();
  const ease = Math.min(.2, delta * 3);
  pointerX += (targetX - pointerX) * ease;
  pointerY += (targetY - pointerY) * ease;
  if (garden && (!wasResolved || !reduced)) garden.render(time, delta, reduced, pointerX, pointerY);
  if ((garden && !reduced) || !resolved) schedule();
}

function play(event: MouseEvent) {
  if (running && !resolved && dedication.inert) return;
  if (frameId) cancelAnimationFrame(frameId);
  frameId = 0;
  const fromKeyboard = event.detail === 0;
  if (fromKeyboard) (event.currentTarget as HTMLElement).blur();
  focusFinal = fromKeyboard;
  elapsed = previous = 0;
  running = true;
  resolved = false;
  gift.dataset.phase = 'opening';
  invitation.hidden = false;
  button.disabled = true;
  dedication.inert = controls.inert = true;
  replay.hidden = sound.hidden = true;
  delete gift.dataset.audio;
  style(0, reducedMotion.matches);
  const id = ++playback;
  void soundtrack.play().then(success => {
    if (id !== playback || !success) return;
    gift.dataset.audio = '';
    controls.inert = sound.hidden = false;
  });
  void prepare();
  schedule();
}

button.addEventListener('click', play);
replay.addEventListener('click', play);
sound.addEventListener('click', () => {
  const muted = soundtrack.mute();
  sound.toggleAttribute('data-muted', muted);
  sound.setAttribute('aria-label', muted ? 'Unmute soundtrack' : 'Mute soundtrack');
});

if (import.meta.env.DEV) {
  Object.assign(window, {
    everbloomDirector: {
      async seek(time: number) {
        if (frameId) cancelAnimationFrame(frameId);
        frameId = 0;
        running = false;
        elapsed = time;
        await prepare();
        style(time,false);
        garden?.render(time,0,false,0,0);
      },
    },
  });
}
gift.addEventListener('pointermove', event => {
  if (!resolved || !pointerCapable.matches || reducedMotion.matches) return;
  targetX = event.clientX / innerWidth * 2 - 1;
  targetY = event.clientY / innerHeight * 2 - 1;
});
gift.addEventListener('pointerleave', () => { targetX = targetY = 0; });
const resize = () => {
  garden?.resize();
  if (garden && resolved && reducedMotion.matches) garden.render(beats.dedication + 2, 0, true, 0, 0);
};
new ResizeObserver(resize).observe(gift);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && running) {
    elapsed = Math.min(elapsed, 1.8);
    if (resolved) resize();
  } else if (resolved) {
    elapsed = Math.max(elapsed, (beats.dedication + 2) * Math.max(.2, giftConfig.pace));
  }
  previous = 0;
  schedule();
});
document.addEventListener('visibilitychange', () => {
  previous = 0;
  if (document.hidden) {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  } else {
    schedule();
  }
  soundtrack.visibility(!document.hidden);
});
