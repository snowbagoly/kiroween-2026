// The office by day, for Day Shift [design 8, R7.2, R19]. The window shows the marsh in daylight with
// clouds drifting and wild flowers (drawWindow and office.css); this file flies the bird past it, and
// now and then lets a rainbow come and go.
// Now and then a small bird crosses the window, from one side to the other. Never while a letter is
// being keyed or sounding, and never when the player asked for less motion.

export const BIRD_GAP_S = [25, 70]; // seconds between two birds
export const BIRD_FLIGHT_MS = 4200; // one crossing (office.css, bird-fly)
export const BIRD_RETRY_MS = 3000; // busy when one was due: look again a little later

// Seconds until the next bird, for a random number r from 0 to 1.
export const nextBirdGap = (r) => BIRD_GAP_S[0] + r * (BIRD_GAP_S[1] - BIRD_GAP_S[0]);

// Which way it flies and how high it crosses, in the window's own units (200 by 240, sky above 150).
export function birdPath(r1, r2) {
  const leftToRight = r1 < 0.5;
  const y = 40 + r2 * 70;
  return { leftToRight, from: leftToRight ? -16 : 216, to: leftToRight ? 216 : -16, y, dip: 6 + r2 * 10 };
}

// Starts the birds on the office window (an <svg> drawn by drawWindow). `busy()` says the player is
// keying or a letter is sounding; `still()` says motion is to be kept down. Returns { fly, stop }.
export function mountBird(windowSvg, {
  busy = () => false, still = () => false, rng = Math.random, setTimer = setTimeout, clearTimer = clearTimeout,
} = {}) {
  const bird = windowSvg?.querySelector('.window-bird');
  let timer = null;
  let stopped = false;
  const later = (ms) => { if (!stopped) timer = setTimer(tick, ms); };

  function fly() {
    if (!bird) return false;
    const p = birdPath(rng(), rng());
    bird.style.setProperty('--from', `${p.from}px`);
    bird.style.setProperty('--to', `${p.to}px`);
    bird.style.setProperty('--y', `${p.y}px`);
    bird.style.setProperty('--dip', `${p.dip}px`);
    bird.style.setProperty('--face', p.leftToRight ? '1' : '-1');
    bird.classList.remove('flying');
    void bird.getBBox?.(); // restart the flight
    bird.classList.add('flying');
    setTimer(() => bird.classList.remove('flying'), BIRD_FLIGHT_MS + 100);
    return true;
  }

  function tick() {
    if (stopped) return;
    if (still()) { later(nextBirdGap(rng()) * 1000); return; }
    if (busy()) { later(BIRD_RETRY_MS); return; }
    fly();
    later(nextBirdGap(rng()) * 1000);
  }

  later(nextBirdGap(rng()) * 1000);
  return {
    fly,
    stop() { stopped = true; clearTimer(timer); bird?.classList.remove('flying'); },
  };
}

// Now and then a rainbow in the window [R19]: it fades in, stays a while and fades out again. Never
// when the player asked for less motion. Its fades are in office.css (window-rainbow).
export const RAINBOW_GAP_S = [120, 300]; // seconds between two rainbows
export const RAINBOW_IN_S = 4;
export const RAINBOW_STAY_S = 20;
export const RAINBOW_OUT_S = 6;
export const RAINBOW_MS = (RAINBOW_IN_S + RAINBOW_STAY_S) * 1000; // how long it is lit before it fades

// Seconds until the next rainbow, for a random number r from 0 to 1.
export const nextRainbowGap = (r) => RAINBOW_GAP_S[0] + r * (RAINBOW_GAP_S[1] - RAINBOW_GAP_S[0]);

// Starts the rainbows on the office window. `still()` says motion is to be kept down. Returns { show, stop }.
export function mountRainbow(windowSvg, { still = () => false, rng = Math.random, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const bow = windowSvg?.querySelector('.window-rainbow');
  let timer = null;
  let stopped = false;
  const later = (ms) => { if (!stopped) timer = setTimer(tick, ms); };

  function show() {
    if (!bow) return false;
    bow.classList.add('shining');
    setTimer(() => bow.classList.remove('shining'), RAINBOW_MS);
    return true;
  }

  function tick() {
    if (stopped) return;
    if (!still()) show();
    later(nextRainbowGap(rng()) * 1000);
  }

  later(nextRainbowGap(rng()) * 1000);
  return {
    show,
    stop() { stopped = true; clearTimer(timer); bow?.classList.remove('shining'); },
  };
}
