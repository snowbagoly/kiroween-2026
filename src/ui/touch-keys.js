// The on-screen typewriter keys for phones: A to Z only, no space, delete or send [R15.2, design 14].
// A key press is handed to the page as a typed letter, so receiving and the tutorial read it the same
// way as a real keyboard. The phone's own keyboard never opens: these are buttons, not a text field.
export const TOUCH_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

export function touchKeysHtml() {
  const row = (r) => `<div class="tk-row">${[...r].map((c) => `<button type="button" class="tk-key" data-letter="${c}" tabindex="-1">${c}</button>`).join('')}</div>`;
  return `<div class="touch-keys" aria-hidden="true">${TOUCH_ROWS.map(row).join('')}</div>`;
}

// `send(letter)` gets the letter of each key pressed.
export function mountTouchKeys(parent, send) {
  parent.insertAdjacentHTML('beforeend', touchKeysHtml());
  const keys = parent.lastElementChild;
  keys.addEventListener('pointerdown', (e) => {
    const key = e.target.closest?.('.tk-key');
    if (!key) return;
    e.stopPropagation(); // never a press of the Morse key under it
    e.preventDefault(); // no focus, no zoom, no text select [R15.4]
    key.classList.add('struck');
    setTimeout(() => key.classList.remove('struck'), 140);
    send(key.dataset.letter);
  });
  keys.addEventListener('contextmenu', (e) => e.preventDefault());
  // Safari on iPhone: quick taps on the keys must not zoom or select (see input/pointer.js).
  keys.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  return keys;
}
