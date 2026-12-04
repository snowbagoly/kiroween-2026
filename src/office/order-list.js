// The list and the confirm card of the order on Day 3 [design 19, R18.4b, R18.4c]. The list: the words
// the player found and the question each one suggests, one button per row. Nothing marks a row as
// different from another, or as asked before. The confirm card asks once more, with "No" as the default.

const olEsc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const ORDER_CONFIRM_LEAD = 'Ask it:';
export const ORDER_CONFIRM_WARNING = 'This might be the last question you ever ask.';

// `closable: false` (an upright phone): no "Put them back" and no Esc; the way on is to pick a question.
export function orderListHtml(rows, { closable = true } = {}) {
  const items = (rows ?? []).map((r) => `<li><button type="button" class="ol-row" data-word="${olEsc(r.word)}"><span class="ol-word">${olEsc(r.word)}</span><span class="ol-q">${olEsc(r.question)}</span></button></li>`).join('');
  return `<div class="ol-overlay"><section class="ol-card" role="dialog" aria-modal="true" aria-label="What shall I ask it?" tabindex="-1">
  <p class="ol-co">Marsh &amp; Western Telegraph Co.</p>
  <h2 class="ol-title">What shall I ask it?</h2>
  <p class="ol-head" aria-hidden="true"><span>Word</span><span>The question</span></p>
  <ul class="ol-rows">${items}</ul>
  ${closable ? '<p class="ol-actions"><button type="button" class="ol-back">Put them back</button></p>' : ''}
</section></div>`;
}

export function orderConfirmHtml({ word, question }) {
  return `<div class="ol-overlay ol-confirm-overlay"><section class="ol-confirm" role="dialog" aria-modal="true" aria-label="Ask it" data-word="${olEsc(word)}" tabindex="-1">
  <p class="ol-lead">${ORDER_CONFIRM_LEAD}</p>
  <p class="ol-question">"${olEsc(question)}"</p>
  <p class="ol-warning">${ORDER_CONFIRM_WARNING}</p>
  <p class="ol-actions"><button type="button" class="ol-yes">Yes</button><button type="button" class="ol-no">No</button></p>
</section></div>`;
}

// Shared by both cards: Esc, a Tab that stays inside, and the clean-up.
function olMount(host, html, { focus, onEsc, selector }) {
  host.insertAdjacentHTML('beforeend', html);
  const el = host.lastElementChild;
  const doc = el.ownerDocument;
  const panel = el.querySelector(selector);
  const before = doc.activeElement;
  let open = true;
  function onKey(e) {
    if (e.key === 'Escape') {
      // The confirm card sits over the list: only the top one hears Esc.
      if (el.classList.contains('ol-overlay') && !el.classList.contains('ol-confirm-overlay') && doc.querySelector('.ol-confirm-overlay')) return;
      e.preventDefault(); onEsc(); return;
    }
    if (e.key !== 'Tab') return;
    if (!el.classList.contains('ol-confirm-overlay') && doc.querySelector('.ol-confirm-overlay')) return;
    const items = [...panel.querySelectorAll('button')];
    if (!items.length) return;
    const first = items[0]; const last = items[items.length - 1];
    if (!panel.contains(doc.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  doc.addEventListener('keydown', onKey, true);
  const remove = () => {
    if (!open) return;
    open = false;
    doc.removeEventListener('keydown', onKey, true);
    el.remove();
    if (before && before.isConnected && before.focus) before.focus();
  };
  (focus ? panel.querySelector(focus) : panel).focus({ preventScroll: true });
  return { el, panel, remove, isOpen: () => open };
}

export function mountOrderList(host, rows, { closable = true, onPick, onClose } = {}) {
  const m = olMount(host, orderListHtml(rows, { closable }), { selector: '.ol-card', onEsc: () => { if (closable && m.isOpen()) { m.remove(); onClose?.(); } } });
  m.el.addEventListener('click', (e) => {
    const row = e.target.closest?.('.ol-row');
    if (row) { onPick?.(row.dataset.word); return; }
    if (e.target.closest?.('.ol-back') && m.isOpen()) { m.remove(); onClose?.(); }
  });
  return { el: m.el, remove: m.remove };
}

export function mountOrderConfirm(host, { word, question }, { onYes, onNo } = {}) {
  const no = () => { if (m.isOpen()) { m.remove(); onNo?.(); } };
  const m = olMount(host, orderConfirmHtml({ word, question }), { selector: '.ol-confirm', focus: '.ol-no', onEsc: no });
  m.el.addEventListener('click', (e) => {
    if (e.target.closest?.('.ol-no')) no();
    else if (e.target.closest?.('.ol-yes') && m.isOpen()) { m.remove(); onYes?.(); }
  });
  return { el: m.el, remove: m.remove };
}
