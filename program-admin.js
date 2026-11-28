/* RARE Academy – İstiqamət kartları: admin idarəsi + ziyarətçi üçün ətraflı pəncərə.
   Admin kartın üstünə toxunanda seçimlər açılır:
   Redaktə et · Məlumat əlavə et · Poster əlavə et · Qapaq şəkli əlavə et · Dərs cədvəli əlavə et
   Məlumat Supabase "site" cədvəlində doc='programs' sətrində saxlanılır (admin.js ilə eyni cədvəl). */
import { SUPABASE_URL, SUPABASE_ANON_KEY, CEO_EMAIL } from './supabase-config.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (tag, a = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) {
    if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const c of kids.flat()) n.append(c instanceof Node ? c : document.createTextNode(c == null ? '' : c));
  return n;
};
const note = m => { const t = $('#toast'); if (!t) return alert(m); t.textContent = m; t.classList.add('show'); clearTimeout(note.t); note.t = setTimeout(() => t.classList.remove('show'), 3200); };

const cards = $$('.cards .card[data-program]');
if (cards.length && SUPABASE_URL && SUPABASE_ANON_KEY) init().catch(e => console.error('program-admin', e));

async function init() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
  const storage = {   // sayt və admin panellə eyni sessiya
    getItem: k => { try { const v = sessionStorage.getItem(k); return v !== null ? v : localStorage.getItem(k); } catch (e) { return null; } },
    setItem: (k, v) => { try { (sessionStorage.getItem(k) !== null ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} },
    removeItem: k => { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch (e) {} }
  };
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false } });

  let D = {};           // { "İstiqamət adı": { title, sub, info, cover, poster, schedule:[{day,time,subject}] } }
  let isAdmin = false;

  injectCss();
  try { const r = await sb.from('site').select('data').eq('doc', 'programs').maybeSingle(); D = (r.data && r.data.data) || {}; } catch (e) {}
  apply();

  try {
    const { data } = await sb.auth.getSession();
    const u = data && data.session && data.session.user;
    if (u) {
      if ((u.email || '').toLowerCase() === String(CEO_EMAIL || '').toLowerCase() && u.email_confirmed_at) isAdmin = true;
      else { const r = await sb.from('admins').select('user_id').eq('user_id', u.id).maybeSingle(); isAdmin = !!r.data; }
    }
  } catch (e) {}
  document.documentElement.classList.toggle('pa-admin', isAdmin);

  /* ---------- kartlara tətbiq ---------- */
  function apply() {
    cards.forEach(b => {
      const k = b.dataset.program, d = D[k] || {}, tb = $('b', b), sm = $('small', b);
      if (!b._o) b._o = { t: tb.textContent, s: sm ? sm.textContent : '' };
      tb.textContent = d.title || b._o.t;
      if (sm) sm.textContent = d.sub || b._o.s;
      let img = $('img.pa-cv', b);
      if (d.cover) { if (!img) { img = h('img', { class: 'pa-cv', alt: '', loading: 'lazy' }); b.prepend(img); } img.src = d.cover; }
      else if (img) img.remove();
    });
  }

  /* ---------- kartın kliki ---------- */
  document.addEventListener('click', e => {
    const b = e.target.closest('.cards .card[data-program]');
    if (!b) return;
    const k = b.dataset.program, d = D[k] || {};
    if (isAdmin) { e.preventDefault(); e.stopImmediatePropagation(); return adminMenu(k, b); }
    if (d.info || d.poster || (d.schedule && d.schedule.length)) { e.preventDefault(); e.stopImmediatePropagation(); viewer(k, b); }
  }, true);

  /* ---------- ümumi pəncərə ---------- */
  function modal(title, body, foot) {
    closeModal();
    const box = h('div', { class: 'pa-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('div', { class: 'pa-head' }, h('b', {}, title), h('button', { type: 'button', class: 'pa-x', 'aria-label': 'Bağla', onclick: closeModal }, '×')),
      h('div', { class: 'pa-body' }, body), foot ? h('div', { class: 'pa-foot' }, foot) : '');
    const ov = h('div', { class: 'pa-ov', id: 'paOv', onclick: e => { if (e.target === ov) closeModal(); } }, box);
    document.body.append(ov); document.body.classList.add('pa-lock');
    requestAnimationFrame(() => ov.classList.add('on'));
    return box;
  }
  function closeModal() { const o = $('#paOv'); if (o) o.remove(); document.body.classList.remove('pa-lock'); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  /* ---------- admin menyusu ---------- */
  function adminMenu(k, card) {
    const d = D[k] || {};
    const opt = (ic, t, s, fn) => h('button', { type: 'button', class: 'pa-opt', onclick: fn }, h('span', { class: 'pa-ic' }, ic), h('span', {}, h('b', {}, t), h('small', {}, s)));
    modal(d.title || card._o.t, [
      opt('✎', 'Redaktə et', 'Ad və qısa təsviri dəyiş', () => editForm(k)),
      opt('ⓘ', 'Məlumat əlavə et', d.info ? 'Əlavə olunub – dəyiş' : 'İstiqamət haqqında ətraflı mətn', () => infoForm(k)),
      opt('▣', 'Poster əlavə et', d.poster ? 'Əlavə olunub – dəyiş' : 'Elan / afişa şəkli', () => imageForm(k, 'poster', 'Poster')),
      opt('◩', 'Qapaq şəkli əlavə et', d.cover ? 'Əlavə olunub – dəyiş' : 'Kartın üst şəkli', () => imageForm(k, 'cover', 'Qapaq şəkli')),
      opt('▦', 'Dərs cədvəli əlavə et', (d.schedule && d.schedule.length) ? d.schedule.length + ' sətir – dəyiş' : 'Gün, saat və fənn', () => scheduleForm(k)),
      opt('◉', 'Ziyarətçi görünüşünə bax', 'Tələbə bu kartı necə görür', () => viewer(k, card, true))
    ]);
  }

  async function saveKey(k, patch, okMsg) {
    const prev = D[k]; D[k] = { ...(D[k] || {}), ...patch };
    try {
      const r = await sb.from('site').upsert({ doc: 'programs', data: D, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
      if (r.error) throw r.error;
      apply(); closeModal(); note(okMsg || 'Saxlanıldı.');
    } catch (e) { if (prev) D[k] = prev; else delete D[k]; note('Saxlamaq alınmadı' + (e && e.code ? ' (' + e.code + ')' : '') + '. Admin icazəsini yoxlayın.'); }
  }
  const actions = (k, fn, extra) => [
    extra || '',
    h('button', { type: 'button', class: 'pa-btn ghost', onclick: () => adminMenu(k, cards.find(c => c.dataset.program === k)) }, 'Geri'),
    h('button', { type: 'button', class: 'pa-btn', onclick: e => { e.target.disabled = true; Promise.resolve(fn()).finally(() => { e.target.disabled = false; }); } }, 'Saxla')
  ];

  /* ---------- Redaktə ---------- */
  function editForm(k) {
    const d = D[k] || {}, c = cards.find(x => x.dataset.program === k);
    const t = h('input', { type: 'text', maxlength: 60, value: d.title || c._o.t }), s = h('input', { type: 'text', maxlength: 100, value: d.sub || c._o.s });
    modal('Redaktə et', [h('label', { class: 'pa-f' }, 'Ad', t), h('label', { class: 'pa-f' }, 'Qısa təsvir', s)],
      actions(k, () => saveKey(k, { title: t.value.trim() || '', sub: s.value.trim() || '' }, 'Dəyişikliklər saxlanıldı.'),
        h('button', { type: 'button', class: 'pa-btn ghost', onclick: () => { t.value = c._o.t; s.value = c._o.s; } }, 'Standarta qaytar')));
  }

  /* ---------- Məlumat ---------- */
  function infoForm(k) {
    const d = D[k] || {};
    const ta = h('textarea', { rows: 8, maxlength: 4000, placeholder: 'İstiqamət haqqında ətraflı məlumat: kimlər üçündür, müddət, qiymət, əlaqə…' }); ta.value = d.info || '';
    modal('Məlumat əlavə et', [h('label', { class: 'pa-f' }, 'Ətraflı məlumat', ta)], actions(k, () => saveKey(k, { info: ta.value.trim() }, 'Məlumat saxlanıldı.')));
  }

  /* ---------- Şəkil (poster / qapaq) ---------- */
  function imageForm(k, field, label) {
    const d = D[k] || {}; let data = d[field] || '';
    const prev = h('div', { class: 'pa-prev' + (field === 'cover' ? ' wide' : '') });
    const show = () => { prev.replaceChildren(data ? h('img', { src: data, alt: '' }) : h('span', {}, 'Şəkil seçilməyib')); };
    const file = h('input', { type: 'file', accept: 'image/*', class: 'pa-file', onchange: async () => {
      const f = file.files[0]; if (!f) return;
      try { data = await shrink(f, field === 'cover' ? 900 : 1300, field === 'cover' ? .74 : .8); show(); } catch (e) { note('Şəkil oxunmadı.'); }
    } });
    show();
    modal(label + ' əlavə et', [prev, h('label', { class: 'pa-pick' }, '📷 Şəkil seç', file),
      h('p', { class: 'pa-hint' }, 'Şəkil avtomatik kiçildilir, sayt yavaşlamır.')],
      actions(k, () => saveKey(k, { [field]: data }, label + ' saxlanıldı.'),
        h('button', { type: 'button', class: 'pa-btn ghost danger', onclick: () => { data = ''; show(); } }, 'Sil')));
  }
  function shrink(file, max, q) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        const r = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
      };
      im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
      im.src = url;
    });
  }

  /* ---------- Dərs cədvəli ---------- */
  const DAYS = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
  function scheduleForm(k) {
    const d = D[k] || {}, rows = h('div', { class: 'pa-rows' });
    const addRow = (v = {}) => {
      const sel = h('select', {}, DAYS.map(x => h('option', { value: x }, x))); sel.value = v.day || DAYS[0];
      const row = h('div', { class: 'pa-row' }, sel,
        h('input', { type: 'text', class: 'tm', placeholder: '10:00–11:30', maxlength: 20, value: v.time || '' }),
        h('input', { type: 'text', class: 'sb', placeholder: 'Fənn / mövzu', maxlength: 80, value: v.subject || '' }),
        h('button', { type: 'button', class: 'pa-del', 'aria-label': 'Sətri sil', onclick: () => row.remove() }, '×'));
      rows.append(row);
    };
    (d.schedule && d.schedule.length ? d.schedule : [{}]).forEach(addRow);
    const collect = () => $$('.pa-row', rows).map(r => ({ day: $('select', r).value, time: $('.tm', r).value.trim(), subject: $('.sb', r).value.trim() })).filter(x => x.time || x.subject);
    modal('Dərs cədvəli', [rows, h('button', { type: 'button', class: 'pa-btn ghost add', onclick: () => addRow() }, '+ Sətir əlavə et')],
      actions(k, () => saveKey(k, { schedule: collect() }, 'Dərs cədvəli saxlanıldı.')));
  }

  /* ---------- Ziyarətçi görünüşü ---------- */
  function viewer(k, card, preview) {
    const d = D[k] || {}, body = [];
    if (d.poster) body.push(h('img', { class: 'pa-poster', src: d.poster, alt: (d.title || card._o.t) + ' poster' }));
    body.push(h('p', { class: 'pa-sub' }, d.sub || card._o.s));
    if (d.info) body.push(h('p', { class: 'pa-info' }, d.info));
    if (d.schedule && d.schedule.length) {
      body.push(h('h4', { class: 'pa-h' }, 'Dərs cədvəli'),
        h('div', { class: 'pa-tw' }, h('table', {}, h('tbody', {}, d.schedule.map(r => h('tr', {}, h('td', {}, r.day), h('td', {}, r.time), h('td', {}, r.subject)))))));
    }
    if (!d.info && !d.poster && !(d.schedule && d.schedule.length)) body.push(h('p', { class: 'pa-hint' }, 'Hələ məlumat əlavə olunmayıb.'));
    modal(d.title || card._o.t, body, [
      h('button', { type: 'button', class: 'pa-btn ghost', onclick: () => preview ? adminMenu(k, card) : closeModal() }, preview ? 'Geri' : 'Bağla'),
      preview ? '' : h('button', { type: 'button', class: 'pa-btn', onclick: () => {
        closeModal(); const sel = $('#program'), dlg = $('#register'); if (sel) sel.value = k; if (dlg && dlg.showModal) dlg.showModal();
      } }, 'Qeydiyyatdan keç')
    ]);
  }
}

function injectCss() {
  const s = document.createElement('style');
  s.textContent = `
.card img.pa-cv{display:block;width:100%;object-fit:cover;flex:none}
html.pa-admin .cards .card:after{content:"✎";position:absolute;left:10px;top:10px;z-index:3;width:30px;height:30px;border-radius:9px;background:#0A1A3Acc;color:#fff;display:grid;place-items:center;font-size:15px;pointer-events:none}
body.pa-lock{overflow:hidden}
.pa-ov{position:fixed;inset:0;z-index:10000;background:#0a1a3a99;display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .2s;-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
.pa-ov.on{opacity:1}
.pa-box{background:#fff;color:#0A1A3A;width:100%;max-width:520px;max-height:92vh;max-height:92dvh;border-radius:22px 22px 0 0;display:flex;flex-direction:column;box-shadow:0 -10px 50px #0006;font-family:inherit}
@media(min-width:640px){.pa-ov{align-items:center}.pa-box{border-radius:22px;max-height:88vh}}
.pa-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 18px 12px;border-bottom:1px solid #e3e9f5}
.pa-head b{font-size:18px}
.pa-x{border:0;background:#EAF2FF;color:#0042AC;width:34px;height:34px;border-radius:10px;font-size:22px;line-height:1;cursor:pointer}
.pa-body{padding:14px 18px;overflow:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:10px}
.pa-foot{padding:12px 18px calc(14px + env(safe-area-inset-bottom,0px));border-top:1px solid #e3e9f5;display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
.pa-opt{display:flex;align-items:center;gap:14px;text-align:left;width:100%;padding:12px 14px;border:1px solid #e3e9f5;border-radius:14px;background:#fff;cursor:pointer;font:inherit;color:inherit;transition:.2s}
.pa-opt:active,.pa-opt:hover{background:#F2F7FF;border-color:#0042AC55}
.pa-opt b{display:block;font-size:15.5px}.pa-opt small{display:block;color:#5a6c92;font-size:12.5px;margin-top:2px}
.pa-ic{flex:none;width:40px;height:40px;border-radius:12px;background:#EAF2FF;color:#0042AC;display:grid;place-items:center;font-size:19px}
.pa-f{display:flex;flex-direction:column;gap:6px;font-size:13.5px;font-weight:600;color:#33456b}
.pa-f input,.pa-f textarea,.pa-row input,.pa-row select{font:inherit;font-weight:400;font-size:15px;padding:11px 12px;border:1px solid #cfd9ee;border-radius:11px;background:#fff;color:#0A1A3A;width:100%;box-sizing:border-box}
.pa-f textarea{resize:vertical}
.pa-btn{border:0;border-radius:12px;padding:12px 20px;background:linear-gradient(90deg,#0042AC,#0070E0);color:#fff;font:inherit;font-weight:600;font-size:15px;cursor:pointer}
.pa-btn[disabled]{opacity:.6}
.pa-btn.ghost{background:#EAF2FF;color:#0042AC}.pa-btn.danger{background:#FDECEC;color:#C62828}
.pa-btn.add{align-self:flex-start}
.pa-prev{border:2px dashed #cfd9ee;border-radius:14px;min-height:150px;display:grid;place-items:center;background:#F7FAFF;overflow:hidden;color:#5a6c92;font-size:14px}
.pa-prev img{width:100%;max-height:50vh;object-fit:contain;display:block}.pa-prev.wide img{height:160px;object-fit:cover}
.pa-pick{display:block;text-align:center;padding:12px;border-radius:12px;background:#EAF2FF;color:#0042AC;font-weight:600;cursor:pointer}
.pa-file{display:none}
.pa-hint{margin:0;color:#5a6c92;font-size:12.5px}
.pa-rows{display:flex;flex-direction:column;gap:10px}
.pa-row{display:grid;grid-template-columns:1fr 1fr 34px;gap:6px;padding:10px;border:1px solid #e3e9f5;border-radius:12px;background:#F7FAFF}
.pa-row select{grid-column:1/3}.pa-row .sb{grid-column:1/3}
.pa-del{grid-column:3;grid-row:1;border:0;background:#FDECEC;color:#C62828;border-radius:10px;font-size:20px;cursor:pointer}
.pa-poster{width:100%;border-radius:14px;display:block}
.pa-sub{margin:0;color:#5a6c92;font-size:14.5px}.pa-info{margin:0;white-space:pre-wrap;line-height:1.55;font-size:15px}
.pa-h{margin:6px 0 0;font-size:15px}
.pa-tw{overflow-x:auto;border:1px solid #e3e9f5;border-radius:12px}
.pa-tw table{width:100%;border-collapse:collapse;font-size:14px}.pa-tw td{padding:10px 12px;border-bottom:1px solid #eef2fa}.pa-tw tr:last-child td{border-bottom:0}.pa-tw td:first-child{font-weight:600;white-space:nowrap}
`;
  document.head.append(s);
}
