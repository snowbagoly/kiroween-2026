// The open order's card on the desk [design 19, R18.3, R18.6]: it takes the telegram form's place once
// the sign has come. At the top, the order in Vane's dark ink; below it, a form in the operator's own ink
// that the advertisement fills letter by letter as the sounder taps it, a blank line for their question,
// and the line where it answers. When it fails, each love it gives back is written there in its sender's
// ink, breaks off, and has its signature struck through.
import { ORDER_TEXT, ADVERT } from '../director/order.js';

const orderEsc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The advertisement as letters, each hidden until it is tapped; spaces kept between words.
export function advertHtml(text = ADVERT) {
  let i = 0;
  return text.split(' ').map((w) => `<span class="oc-word">${[...w].map((c) => `<span class="oc-l" data-i="${i++}">${c}</span>`).join('')}</span>`).join(' ');
}

export function orderCardHtml() {
  return `<article class="order-card" aria-label="The order">
  <p class="oc-order"><span class="oc-text">${ORDER_TEXT}</span><span class="oc-sig">VN</span></p>
  <div class="oc-form">
    <p class="oc-advert" aria-hidden="true">${advertHtml()}</p>
    <p class="oc-ask"><span class="oc-label">Ask it</span><span class="oc-question" aria-live="polite"></span><button type="button" class="oc-send" disabled title="Send the question (Enter)">Send</button></p>
    <div class="oc-answers" aria-live="polite"></div>
  </div>
</article>`;
}

// Lays the card in `spot` (the desk's form spot) and returns its controls.
export function mountOrderCard(spot) {
  spot.insertAdjacentHTML('beforeend', orderCardHtml());
  const el = spot.lastElementChild;
  const $ = (s) => el.querySelector(s);
  const letters = [...el.querySelectorAll('.oc-l')];
  const answers = $('.oc-answers');
  return {
    el,
    // How much of the advertisement the sounder has tapped this time round.
    advert(n) { letters.forEach((l, i) => l.classList.toggle('on', i < n)); },
    get advertLength() { return letters.length; },
    // The question line, and its "Send" button, live only while there is something to send [R18.4].
    question(text) { $('.oc-question').textContent = text; $('.oc-send').disabled = !String(text ?? '').trim(); },
    // A new answer line, written letter by letter as it is tapped. `hand`: 'vane' for his ink, 'operator'
    // for the operator's own (its answers are in their hand), null for the ordinary form ink.
    line({ hand = 'operator', question = '' } = {}) {
      answers.querySelectorAll('.oc-line').forEach((x, i, all) => { if (i < all.length - 3) x.remove(); }); // the last few stay
      answers.insertAdjacentHTML('beforeend', `<p class="oc-line${hand ? ` hand-${hand}` : ''}">${question ? `<span class="oc-q">${orderEsc(question)}</span>` : ''}<span class="oc-a"></span></p>`);
      const line = answers.lastElementChild;
      const a = line.querySelector('.oc-a');
      return {
        el: line,
        write(text) { a.textContent = text; },
        // It breaks off: a dash, then its sender's signature, struck through [R18.6].
        breakOff(from) { a.insertAdjacentHTML('beforeend', `<span class="oc-cut">–</span> <s class="oc-from">${orderEsc(from)}</s>`); line.classList.add('broken'); },
      };
    },
    clearAnswers() { answers.replaceChildren(); },
    // It has stopped tapping the advertisement: that part folds away, leaving room for the loves [R18.6].
    failing() { el.classList.add('failing'); },
    remove() { el.remove(); },
  };
}
