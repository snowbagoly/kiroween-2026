// Touch (and mouse) on the Morse key: a press on the key's area is a press of Space [R15.1, R15.4, design 14].
// The same press reader as the keyboard, so a touch is read with the player's hand (R3.3).
// Returns a function that removes the listeners.
export function attachPointer(target, reader, { enabled = () => true } = {}) {
  let id = null; // the one finger that holds the key; a second finger is ignored

  const down = (e) => {
    if (e.button > 0 || id !== null || !enabled()) return;
    e.preventDefault?.(); // no text select, no zoom, no scroll while pressing [R15.4]
    id = e.pointerId;
    try { target.setPointerCapture?.(id); } catch { /* a box-less target: the up still bubbles */ } // the press ends even when the finger slides off the key
    reader.pressStart(e.timeStamp);
  };
  const up = (e) => {
    if (e.pointerId !== id) return;
    e.preventDefault?.();
    id = null;
    reader.pressEnd(e.timeStamp);
  };
  // The browser took the touch away (a call, a system gesture): drop the press so the key never sticks.
  const cancel = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    reader.cancel();
  };
  const menu = (e) => e.preventDefault?.(); // a long hold is a dash, never the context menu [R15.4]

  // Safari on iPhone starts its selection, magnifier and double-tap zoom from the touch itself, which a
  // cancelled pointerdown does not stop: the touch must be cancelled too. Pointer events still come.
  const touch = (e) => { if (e.cancelable) e.preventDefault(); };
  target.addEventListener('touchstart', touch, { passive: false });
  target.addEventListener('pointerdown', down);
  target.addEventListener('pointerup', up);
  target.addEventListener('pointercancel', cancel);
  target.addEventListener('lostpointercapture', cancel);
  target.addEventListener('contextmenu', menu);
  return () => {
    target.removeEventListener('touchstart', touch, { passive: false });
    target.removeEventListener('pointerdown', down);
    target.removeEventListener('pointerup', up);
    target.removeEventListener('pointercancel', cancel);
    target.removeEventListener('lostpointercapture', cancel);
    target.removeEventListener('contextmenu', menu);
  };
}
