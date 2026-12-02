// Night Shift one-shot sounds [design 9 Voices, R6.1]: thunder, a barn owl and knocking.
// (The distant scream was dropped on 02.12.2026: it sounded bad and broke into listening [R6.1].)
// All synthesized. Each is one voice of the engine (so the 8-voice budget holds) and frees its nodes.

function noise(ctx, seconds, shape = () => 1) {
  const len = Math.ceil(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * shape(i / len, i);
  return buf;
}

// Thunder: long noise through a falling low-pass with a slow swell, and a few cracks at the start.
export function playThunder(engine, { level = 0.55, seconds = 5 } = {}) {
  return engine.voice((ctx, out) => {
    const t = ctx.currentTime;
    const crackAt = [0.05 + Math.random() * 0.2, 0.35 + Math.random() * 0.3];
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx, seconds, (x) => {
      const crack = crackAt.some((c) => Math.abs(x * seconds - c) < 0.04) ? 2.2 : 1;
      return crack * (0.6 + 0.4 * Math.random());
    });
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(1400, t);
    lp.frequency.exponentialRampToValueAtTime(320, t + 0.8);
    lp.frequency.exponentialRampToValueAtTime(90, t + seconds);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.35);
    g.gain.setValueAtTime(level, t + 0.9);
    g.gain.exponentialRampToValueAtTime(level * 0.5, t + 2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(lp); lp.connect(g); g.connect(out);
    src.start(t);
    return { source: src, nodes: [lp, g] };
  });
}

// Barn owl: a long, hissing screech from out over the marsh, the night bird of the reed beds (crows roost
// and keep quiet after dark). It is mostly breath: noise through three formant bands that rise a little
// and then droop, with a rough flutter in it, a faint voiced edge, and the open marsh's echo. One or two.
export function playOwl(engine, { level = 0.16, calls = 1 + Math.round(Math.random() * 0.7) } = {}) {
  return engine.voice((ctx, out) => {
    const t = ctx.currentTime;
    const sr = ctx.sampleRate;
    const length = 1.1 + Math.random() * 0.4; // one screech
    const gap = 1.6 + Math.random() * 0.8;
    const starts = Array.from({ length: calls }, (_, i) => i * gap);
    const flutter = 28 + Math.random() * 10; // the rasp, in Hz
    const span = starts.at(-1) + length;
    // The breath of each screech: a quick swell, a long hold that thins, a falling tail, all fluttering.
    const env = (s) => {
      const at = starts.find((x) => s >= x && s < x + length);
      if (at === undefined) return 0;
      const x = (s - at) / length;
      const shape = x < 0.07 ? x / 0.07 : x < 0.6 ? 1 - (x - 0.07) * 0.35 : 0.81 * (1 - (x - 0.6) / 0.4) ** 1.6;
      return shape * (0.62 + 0.38 * Math.sin(2 * Math.PI * flutter * s));
    };
    const src = ctx.createBufferSource();
    src.buffer = noise(ctx, span + 1.8, (_, i) => env(i / sr)); // and silence for the echo to die in
    const mix = ctx.createGain();
    const bands = [[2900, 3.2, 1], [4800, 4, 0.45], [1700, 3, 0.4]].map(([f, q, gain]) => {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = q;
      for (const at of starts) {
        bp.frequency.setValueAtTime(f * 0.94, t + at);
        bp.frequency.linearRampToValueAtTime(f * 1.06, t + at + length * 0.2);
        bp.frequency.linearRampToValueAtTime(f * 0.8, t + at + length);
      }
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(bp); bp.connect(g); g.connect(mix);
      return [bp, g];
    }).flat();
    // The voiced edge: a faint saw through the first band's pitch, drooping with it.
    const edge = ctx.createOscillator();
    edge.type = 'sawtooth';
    const edgeBand = ctx.createBiquadFilter();
    edgeBand.type = 'bandpass';
    edgeBand.frequency.value = 2900;
    edgeBand.Q.value = 2;
    const edgeGain = ctx.createGain();
    edgeGain.gain.setValueAtTime(0, t);
    for (const at of starts) {
      edge.frequency.setValueAtTime(980, t + at);
      edge.frequency.linearRampToValueAtTime(1060, t + at + length * 0.2);
      edge.frequency.linearRampToValueAtTime(760, t + at + length);
      edgeGain.gain.setValueAtTime(0, t + at);
      edgeGain.gain.linearRampToValueAtTime(0.12, t + at + 0.08);
      edgeGain.gain.linearRampToValueAtTime(0.06, t + at + length * 0.6);
      edgeGain.gain.linearRampToValueAtTime(0, t + at + length);
    }
    edge.connect(edgeBand); edgeBand.connect(edgeGain); edgeGain.connect(mix);
    // Far off: the top dulled, and the marsh sending it back.
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 4200;
    const g = ctx.createGain();
    g.gain.value = level;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.36;
    const fb = ctx.createGain();
    fb.gain.value = 0.3;
    const wet = ctx.createGain();
    wet.gain.value = 0.45;
    mix.connect(lp); lp.connect(g); g.connect(out);
    g.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(out);
    src.start(t);
    edge.start(t);
    edge.stop(t + span + 0.05);
    return { source: src, nodes: [...bands, mix, edge, edgeBand, edgeGain, lp, g, delay, fb, wet] };
  });
}

// The ringing of a wooden door's panel when it is struck: [Hz, Q, gain]. Wood damps fast, so each mode
// is gone in a few hundredths of a second; there is no deep boom under it [design 9].
export const DOOR_MODES = [[210, 7, 1], [360, 9, 0.8], [560, 10, 0.6], [880, 11, 0.42], [1350, 10, 0.28]];
export const DOOR_KNOCK_GAP_S = 0.22; // a firm knock-knock-knock
const DOOR_KNOCK_GAIN = 1.7; // about the old knock's peak; brighter, so it carries as well

// A knock on a wooden door, every knock in the game sounds like this [design 9]: for each blow the
// knuckle's hard crack (a few ms of bright noise) and the panel's short ring (DOOR_MODES), a little of
// the panel's weight, and one dark echo off the passage. `times`: seconds from now; `levels`: each
// blow's force. Plays into `out` (a panner may sit there); returns { source, nodes } for the caller to
// free. The blows come from one buffer, so the source ends when they do.
export function doorKnockInto(ctx, out, { times, levels = times.map(() => 1), level = 0.6 } = {}) {
  const t = ctx.currentTime;
  const sr = ctx.sampleRate;
  const span = times[times.length - 1] + 0.45;
  const buf = ctx.createBuffer(1, Math.ceil(sr * span), sr);
  const d = buf.getChannelData(0);
  times.forEach((at, k) => {
    const from = Math.floor(at * sr);
    for (let i = 0; i < 0.012 * sr && from + i < d.length; i++) d[from + i] += (Math.random() * 2 - 1) * levels[k] * Math.exp(-i / (0.0018 * sr));
  });
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const sum = ctx.createGain();
  sum.gain.value = level * DOOR_KNOCK_GAIN;
  sum.connect(out);
  const nodes = [sum];
  // The knuckle's crack: the bright top of the blow.
  const crack = ctx.createBiquadFilter();
  crack.type = 'bandpass';
  crack.frequency.value = 2400;
  crack.Q.value = 0.8;
  const crackGain = ctx.createGain();
  crackGain.gain.value = 1.1;
  src.connect(crack).connect(crackGain).connect(sum);
  nodes.push(crack, crackGain);
  // The panel ringing.
  for (const [f, q, g] of DOOR_MODES) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * (0.97 + Math.random() * 0.06);
    bp.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = g * q * 0.9; // a narrow band passes little of a click: make up for it
    src.connect(bp).connect(gain).connect(sum);
    nodes.push(bp, gain);
  }
  // The panel's weight: a short, small thump, never a boom.
  const body = ctx.createOscillator();
  body.type = 'sine';
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0, t);
  times.forEach((at, k) => {
    body.frequency.setValueAtTime(165, t + at);
    body.frequency.exponentialRampToValueAtTime(125, t + at + 0.05);
    bodyGain.gain.setValueAtTime(0, t + at);
    bodyGain.gain.linearRampToValueAtTime(0.32 * levels[k], t + at + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, t + at + 0.07);
  });
  body.connect(bodyGain).connect(sum);
  body.start(t);
  body.stop(t + span);
  nodes.push(body, bodyGain);
  // The passage: one early echo, darker and softer.
  const echo = ctx.createDelay(0.2);
  echo.delayTime.value = 0.034;
  const dark = ctx.createBiquadFilter();
  dark.type = 'lowpass';
  dark.frequency.value = 2200;
  const fb = ctx.createGain();
  fb.gain.value = 0.22;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  sum.connect(echo).connect(dark).connect(wet).connect(out);
  dark.connect(fb).connect(echo);
  nodes.push(echo, dark, fb, wet);
  src.start(t);
  return { source: src, nodes };
}

// The knocking at the door [R6.1]: two or three firm blows, the middle one a touch softer.
export function playKnock(engine, { level = 0.6, knocks = 2 + Math.round(Math.random()) } = {}) {
  return engine.voice((ctx, out) => {
    const times = Array.from({ length: knocks }, (_, i) => 0.03 + i * (DOOR_KNOCK_GAP_S + Math.random() * 0.04));
    const levels = times.map((_, i) => (i === 1 ? 0.82 : 1) * (0.92 + Math.random() * 0.16));
    let into = out;
    const pan = ctx.createStereoPanner?.();
    if (pan) { pan.pan.value = 0.35; pan.connect(out); into = pan; }
    const v = doorKnockInto(ctx, into, { times, levels, level });
    if (pan) v.nodes.push(pan);
    return v;
  });
}

export const HORROR_SOUNDS = { thunder: playThunder, owl: playOwl, knock: playKnock };
