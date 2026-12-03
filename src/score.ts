import { giftConfig, randomSequence } from './config';

const chords = [
  [40,52,55,59,66], [36,48,55,59,64], [47,55,59,62,67], [38,50,57,60,64],
  [45,52,57,60,67], [36,52,55,60,64], [43,50,55,59,66], [38,50,54,57,62],
  [40,52,55,59,67], [36,48,55,60,66], [43,55,59,62,69], [38,50,57,62,66],
  [36,48,55,59,64], [43,50,55,59,67], [40,52,55,59,66], [43,50,55,57,59],
];
const phrases = [
  [[.31,71],[2.0,67]], [[.67,64],[2.5,66]], [[.22,67],[1.28,71],[2.64,74]],
  [[.22,76],[1.2,74],[2.22,69]], [[.40,72],[1.88,71],[3.16,67]],
  [[.14,67],[1.13,64],[2.42,62]], [[.14,66],[1.05,67],[2.60,71]],
  [[.28,69],[1.18,66],[2.60,64]], [[.03,71],[.84,74],[1.72,79],[3.0,78]],
  [[.10,76],[1.04,74],[2.28,71]], [[0,74],[.8,79],[1.74,81],[2.78,78]],
  [[.20,76],[1.54,74],[2.63,69]], [[.28,71],[1.58,67],[2.62,64]], [[.11,67],[1.36,71],[2.8,67]],
  [[.32,71],[1.72,66]], [[.28,67],[2.74,71]],
];

type Graph = { output: GainNode; nodes: AudioScheduledSourceNode[] };
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function createSoundtrack() {
  const settings = giftConfig.soundtrack;
  const localRecording = import.meta.env.DEV && new URLSearchParams(location.search).get('soundtrack') === 'local';
  const source = localRecording ? '/.qa/local-track.mp3' : settings.source;
  const start = localRecording ? 211.5 : settings.start;
  const fadeIn = localRecording ? 1.35 : settings.fadeIn;
  let context: AudioContext | undefined;
  let graph: Graph | undefined;
  let recording: HTMLAudioElement | undefined;
  let recordingGain: GainNode | undefined;
  let muted = false;
  let enabled = false;
  let generation = 0;
  let resuming = false;
  let offsetEnd = false;

  function synthesize(ctx: AudioContext): Graph {
    const nodes: AudioScheduledSourceNode[] = [];
    const output = ctx.createGain();
    const wet = ctx.createGain();
    const reverb = ctx.createConvolver();
    const filter = ctx.createBiquadFilter();
    const room = ctx.createBuffer(2, Math.round(ctx.sampleRate * 2.4), ctx.sampleRate);
    const random = randomSequence(355);
    for (let i = 0; i < room.numberOfChannels; i++) {
      const data = room.getChannelData(i);
      for (let n = 0; n < data.length; n++) data[n] = (random() * 2 - 1) * (1 - n/data.length) ** 3.1;
    }
    reverb.buffer = room;
    wet.gain.value = .25;
    filter.type = 'lowpass';
    filter.frequency.value = 4450;
    filter.Q.value = .28;
    filter.connect(output);
    filter.connect(reverb).connect(wet).connect(output);
    output.connect(ctx.destination);
    output.gain.setValueAtTime(0,ctx.currentTime);
    output.gain.linearRampToValueAtTime(muted ? 0 : settings.volume,ctx.currentTime + settings.fadeIn);
    const zero = ctx.currentTime + .075;

    function voice(pitch: number, at: number, hold: number, volume: number, pan: number, felt: boolean) {
      const silent = .0001;
      const amp = ctx.createGain();
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      amp.connect(stereo).connect(filter);
      amp.gain.setValueAtTime(silent,at);
      const rise = felt ? .022 : 1.12;
      const peak = Math.max(silent,volume);
      amp.gain.exponentialRampToValueAtTime(peak,at + rise);
      const release = felt ? 1.25 : 2.6;
      if (felt) amp.gain.exponentialRampToValueAtTime(Math.max(silent,peak*.28),at+.48);
      else amp.gain.setValueAtTime(peak*.91,at + hold);
      const end = at + hold + release;
      amp.gain.exponentialRampToValueAtTime(silent,end);
      const root = frequency(pitch);
      for (const [ratio, level] of (felt ? [[1,.81],[2.002,.135],[3.009,.044]] : [[1,.74],[1.003,.22],[2.001,.04]])) {
        const oscillator = ctx.createOscillator();
        oscillator.frequency.value = root * ratio;
        const partial = ctx.createGain();
        partial.gain.value = level;
        oscillator.connect(partial).connect(amp);
        oscillator.start(at);
        oscillator.stop(end+.04);
        nodes.push(oscillator);
      }
    }

    const entrance = 8.4;
    const pacing = (settings.climax - entrance) / 11;
    voice(64, zero + 3.88, 1.6, .041, -.22, true);
    voice(71, zero + 6.23, 1.2, .035, .19, true);
    for (const [i, chord] of chords.entries()) {
      const time = zero + entrance + i * pacing;
      const swell = i < 7 ? .43 + i*.043 : [.72,.78,.83,.90,1,.69,.52,.39,.27][i-7];
      voice(chord[0],time,2.14,.17*swell,-.28,true);
      chord.slice(1).forEach((note,j) => {
        voice(note,time+.38+j*.58,1.06,.065*swell,(j-1.5)*.24,true);
        if (i >= 2) voice(note,time+.18+j*.07,pacing*.83,.024*swell,(j-1.5)*.37,false);
      });
      for (const [delay,note] of phrases[i]) {
        voice(note,time+delay*(pacing/4.1),.99,.117*swell,.14,true);
      }
      if (i === 10 || i === 11) {
        voice(chord[0]+12,time+1.75,.92,.11,.32,true);
        voice(chord[4]+12,time+.24,1.23,.041,.59,true);
      }
      if (i === 11) voice(79, time + .15, 4.3, .024, -.35, false);
    }
    const release = zero + 96.2;
    voice(55, release, 3.1, .042, -.21, true);
    voice(67, release + .7, 2.6, .025, .22, true);
    output.gain.setTargetAtTime(0, zero + 100.5, .23);
    return { output,nodes };
  }

  function stopScore() {
    if (!graph) return;
    for (const node of graph.nodes) {
      try { node.stop(); } catch { /* The voice has already ended. */ }
      node.disconnect();
    }
    graph.output.disconnect();
    graph = undefined;
  }

  async function beginScore(currentGeneration: number) {
    const SupportedContext = window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!SupportedContext) return false;
    context ??= new SupportedContext();
    await context.resume();
    if (currentGeneration !== generation) return false;
    graph = synthesize(context);
    return true;
  }

  async function play() {
    const currentGeneration = ++generation;
    enabled = false;
    offsetEnd = false;
    stopScore();
    if (recording) {
      recording.pause();
      recording = undefined;
    }
    recordingGain?.disconnect();
    recordingGain = undefined;
    if (source) {
      const next = new Audio(localRecording ? source : import.meta.env.BASE_URL + source);
      recording = next;
      next.preload = 'metadata';
      next.volume = 0;
      next.muted = muted;
      next.currentTime = start;
      let timeout: number | undefined;
      try {
        const Context = window.AudioContext;
        if (Context) {
          context ??= new Context();
          const gain = context.createGain();
          gain.gain.value = 0;
          context.createMediaElementSource(next).connect(gain).connect(context.destination);
          recordingGain = gain;
          next.volume = 1;
          void context.resume().catch(() => {});
        }
        await Promise.race([
          next.play(),
          new Promise<never>((_, reject) => {
            timeout = window.setTimeout(() => reject(new Error('Soundtrack did not start')), 4500);
          }),
        ]);
        if (currentGeneration !== generation) return false;
        enabled = true;
        next.addEventListener('error', () => {
          if (recording !== next || currentGeneration !== generation) return;
          next.pause();
          recordingGain?.disconnect();
          recordingGain = undefined;
          recording = undefined;
          void beginScore(currentGeneration).catch(() => {});
        }, { once: true });
        return true;
      } catch {
        next.pause();
        if (currentGeneration !== generation) return false;
        recording = undefined;
        recordingGain?.disconnect();
        recordingGain = undefined;
      } finally {
        if (timeout !== undefined) window.clearTimeout(timeout);
      }
    }
    try {
      enabled = await beginScore(currentGeneration);
      return enabled;
    } catch {
      return false;
    }
  }

  function update() {
    if (!recording || recording.paused) return;
    const end = settings.end > settings.start ? settings.end : recording.duration;
    if (recording.currentTime >= end) {
      offsetEnd = true;
      recording.pause();
      return;
    }
    const comingIn = fadeIn > 0 ? (recording.currentTime - start) / fadeIn : 1;
    const goingOut = !localRecording && settings.fadeOut > 0 && Number.isFinite(end) ? (end-recording.currentTime)/settings.fadeOut : 1;
    const fade = Math.max(0,Math.min(1,comingIn,goingOut));
    const volume = settings.volume * fade;
    if (recordingGain && context) recordingGain.gain.setTargetAtTime(volume, context.currentTime, .035);
    else recording.volume = volume;
  }

  return {
    play, update,
    get muted() { return muted; },
    mute() {
      muted = !muted;
      if (recording) recording.muted = muted;
      if (graph && context) {
        const now = context.currentTime;
        graph.output.gain.cancelScheduledValues(now);
        graph.output.gain.setTargetAtTime(muted ? 0 : settings.volume, now, .09);
      }
      return muted;
    },
    visibility(visible: boolean) {
      if (!enabled || resuming) return;
      if (!visible) {
        recording?.pause();
        if (!recording && context?.state === 'running') void context.suspend().catch(() => {});
      } else {
        resuming = true;
        const resume = recording && !offsetEnd && !recording.ended ? recording.play()
          : context?.state === 'suspended' ? context.resume() : Promise.resolve();
        void resume.catch(() => {}).finally(() => { resuming = false; });
      }
    },
  };
}
