/* NovaDock — Spotlight */
const api = window.nova;
const q = document.getElementById('q');
const box = document.getElementById('results');
let items = [], sel = 0, seq = 0;

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const GLYPH = {
  setting: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  cmd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7l5 5-5 5M12 17h7"/></svg>',
  calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/></svg>',
  web: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>'
};
const KIND = { app: 'Uygulama', uwp: 'Uygulama', file: 'Dosya', folder: 'Klasör', setting: 'Ayar', cmd: 'Komut', calc: 'Hesap', web: 'Web' };

function iconHtml(it) {
  if (it.icon) return `<div class="ic"><img src="${it.icon}" alt=""></div>`;
  if (GLYPH[it.kind]) return `<div class="ic glyph">${GLYPH[it.kind]}</div>`;
  return `<div class="ic letter">${esc((it.title || '?')[0].toUpperCase())}</div>`;
}

function render() {
  box.innerHTML = items.map((it, i) => `<div class="r ${it.kind} ${i === sel ? 'on' : ''}" data-i="${i}">
      ${iconHtml(it)}
      <div class="txt"><div class="title">${esc(it.title)}</div>${it.sub ? `<div class="sub">${esc(it.sub)}</div>` : ''}</div>
      <div class="kind">${KIND[it.kind] || ''}</div>
    </div>`).join('');
  box.querySelectorAll('.r').forEach(r => {
    r.onmousemove = () => { if (sel !== +r.dataset.i) { sel = +r.dataset.i; mark(); } };
    r.onclick = e => run(+r.dataset.i, e.ctrlKey);
  });
}

function mark() {
  box.querySelectorAll('.r').forEach(r => r.classList.toggle('on', +r.dataset.i === sel));
  const el = box.querySelector('.r.on');
  if (el) el.scrollIntoView({ block: 'nearest' });
}

async function search() {
  const my = ++seq;
  const res = await api.spot.query(q.value);
  if (my !== seq) return; // eski sonuç
  items = res || [];
  sel = 0;
  render();
}

function run(i, reveal) {
  const it = items[i];
  if (!it) return;
  api.spot.run(it.id, reveal);
}

let t = null;
q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 60); });
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); if (items.length) { sel = (sel + 1) % items.length; mark(); } }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (items.length) { sel = (sel - 1 + items.length) % items.length; mark(); } }
  else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); run(sel, e.ctrlKey); }
  else if (e.key === 'Escape') { e.preventDefault(); if (q.value) { q.value = ''; search(); } else api.spot.hide(); }
});

// Panelin dışındaki şeffaf alana tıklayınca kapat
document.addEventListener('mousedown', e => { if (!e.target.closest('.panel')) api.spot.hide(); });

api.spot.onOpen(cfg => {
  document.body.dataset.style = (cfg && cfg.style) || 'glass';
  q.value = '';
  q.focus();
  search();
  // Pencere yeniden gösterilince animasyonu tekrar oynat
  const p = document.getElementById('panel');
  p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
});
