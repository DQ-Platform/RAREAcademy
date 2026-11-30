/* RARE Academy – admin redaktoru: saytın üzərində iki dəfə toxunub (klik) redaktə, şəkil dəyişmə,
   istiqamət əlavə et / sil / məlumat əlavə et. Yalnız admin rejimində yüklənir (auth.js). */
import { collect, sanitize, setImage, EDITS_VERSION } from './edits.js';
import * as P from './programs.js';

const $ = (s, r = document) => r.querySelector(s);
const say = m => (typeof toast === 'function' ? toast(m) : console.log(m));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let sb = null, ED = { t: {}, h: {}, i: {}, x: {} }, started = false, editing = true, cur = null, lastAct = 0, bar = null;

/* ---------- Yadda saxlama ---------- */
async function put(doc, data) {
  const { error } = await sb.from('site').upsert({ doc, data, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
  if (error) { console.error('[RARE editor]', error); say('Saxlamaq alınmadı (' + (error.code || 'xəta') + '). supabase-editor.sql işə salınıb?'); return false; }
  (window.RARE_DOCS = window.RARE_DOCS || {})[doc] = data; return true;
}
const saveEdits = async () => { ED.v = EDITS_VERSION; const ok = await put('edits', ED); if (ok) say('Saxlanıldı ✓'); return ok; };
const savePrograms = async () => { const ok = await put('programs', { list: P.state.list }); if (ok) say('Saxlanıldı ✓'); return ok; };
function refresh() { P.renderAll(); decorateCards(); }

/* ---------- Yerində mətn redaktəsi ---------- */
function ensureBar() {
  if (bar) return bar;
  bar = document.createElement('div'); bar.className = 'ed-mini'; bar.setAttribute('data-ui', '');
  bar.innerHTML = '<button type="button" data-a="ok">✓ Saxla</button><button type="button" data-a="esc">Ləğv</button><button type="button" data-a="reset" title="Standart mətnə qayıt">↺</button><button type="button" data-a="del" title="Elementi sil">🗑</button>';
  bar.addEventListener('mousedown', e => e.preventDefault());
  bar.addEventListener('click', e => {
    const a = e.target.closest('button'); if (!a || !cur) return;
    const c = cur; if (a.dataset.a === 'ok') finish(true); else if (a.dataset.a === 'esc') finish(false);
    else if (a.dataset.a === 'reset' && c.opts.onReset) { finish(false); c.opts.onReset(); }
    else if (a.dataset.a === 'del' && c.opts.onDelete && confirm('Bu element silinsin?')) { finish(false); c.opts.onDelete(); }
  });
  document.body.append(bar); return bar;
}
function placeBar(el) {
  const b = ensureBar(), r = el.getBoundingClientRect();
  b.style.display = 'flex';
  b.querySelector('[data-a=reset]').style.display = cur.opts.onReset ? '' : 'none';
  b.querySelector('[data-a=del]').style.display = cur.opts.onDelete ? '' : 'none';
  const top = r.top + scrollY - b.offsetHeight - 8;
  b.style.top = Math.max(scrollY + 70, top) + 'px';
  b.style.left = Math.max(8, Math.min(r.left + scrollX, innerWidth - b.offsetWidth - 8)) + 'px';
}
function inlineEdit(el, opts) {
  if (cur) finish(true);
  lastAct = Date.now();
  cur = { el, opts, orig: el.innerHTML };
  try { el.contentEditable = opts.rich ? 'true' : 'plaintext-only'; if (el.contentEditable !== 'true' && el.contentEditable !== 'plaintext-only') el.contentEditable = 'true'; } catch (e) { el.contentEditable = 'true'; }
  el.classList.add('ed-editing'); el.spellcheck = false; el.focus();
  const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  el.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    else if (e.key === 'Enter' && !e.shiftKey && !opts.multi) { e.preventDefault(); finish(true); }
  };
  el.onblur = () => setTimeout(() => { if (cur && cur.el === el) finish(true); }, 150);
  placeBar(el);
}
async function finish(save) {
  const c = cur; if (!c) return; cur = null;
  const { el, opts } = c; el.onkeydown = el.onblur = null; el.removeAttribute('contenteditable'); el.classList.remove('ed-editing');
  if (bar) bar.style.display = 'none';
  if (!save) { el.innerHTML = c.orig; return; }
  if (el.innerHTML === c.orig) return;
  const ok = await opts.onSave(el);
  if (ok === false) el.innerHTML = c.orig;
}

/* ---------- Ümumi mətn elementləri ---------- */
function snapshot(el) {
  const nodes = [...el.childNodes], fi = nodes.findIndex(n => n.nodeType === 3 && n.textContent.trim());
  const isSvg = n => n.nodeType === 1 && n.tagName.toLowerCase() === 'svg';
  return { lead: nodes.slice(0, Math.max(fi, 0)).filter(isSvg), trail: nodes.slice(fi + 1).filter(isSvg) };
}
function editElement(el) {
  const key = el.dataset.ek, snap = snapshot(el), hasSvg = !!el.querySelector('svg');
  const rich = !hasSvg && !!el.querySelector('em,br,b,strong,i');
  inlineEdit(el, {
    rich, multi: rich || el.tagName === 'P',
    onSave: async node => {
      if (rich) { const h = sanitize(node.innerHTML); node.innerHTML = h; ED.h[key] = h; delete ED.t[key]; }
      else {
        const txt = node.textContent.replace(/\s+/g, ' ').trim(); if (!txt) return false;
        node.replaceChildren(...snap.lead, txt, ...snap.trail); ED.t[key] = txt; delete ED.h[key];
        if (node.dataset.n !== undefined) { const m = txt.match(/^([\d.\s]+)(\D*)$/); if (m) { node.dataset.n = m[1].replace(/\D/g, ''); node.dataset.s = m[2].trim(); } }
      }
      return saveEdits();
    },
    onReset: async () => { delete ED.t[key]; delete ED.h[key]; if (await saveEdits()) location.reload(); },
    onDelete: async () => { ED.x[key] = 1; el.remove(); await saveEdits(); }
  });
}

/* ---------- Slayder mətni ---------- */
function slideMarkup(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll('br').forEach(b => b.replaceWith('\n')); c.querySelectorAll('em').forEach(e => e.replaceWith('*' + e.textContent + '*'));
  return c.textContent.replace(/\n+$/, '').trim();
}
function editSlide(el) {
  inlineEdit(el, {
    rich: el.id === 'slideTitle', multi: true,
    onSave: async () => {
      const st = JSON.parse(JSON.stringify((window.RARE_DOCS && window.RARE_DOCS.settings) || {})); st.slides = Array.isArray(st.slides) ? st.slides : [];
      const i = typeof si === 'number' ? si : 0; st.slides[i] = st.slides[i] || {};
      st.slides[i].t = slideMarkup($('#slideTitle')); st.slides[i].s = $('#slideText').textContent.trim();
      try { slides[i][0] = $('#slideTitle').innerHTML; slides[i][1] = st.slides[i].s; } catch (e) {}
      const ok = await put('settings', st); if (ok) say('Saxlanıldı ✓'); return ok;
    }
  });
}

/* ---------- Şəkillər ---------- */
async function shrink(file, maxW, type) {
  const bmp = await createImageBitmap(file), k = Math.min(1, maxW / bmp.width);
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, type, 0.85));
}
function chooseImage() {
  return new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => res(inp.files[0] || null); inp.oncancel = () => res(null); inp.click();
  });
}
async function uploadImage(f, maxW, key, keepPng) {
  const type = f.type === 'image/png' && keepPng ? 'image/png' : 'image/jpeg';
  let blob = await shrink(f, maxW, type), url = '';
  const path = key + '-' + Date.now() + (type === 'image/png' ? '.png' : '.jpg');
  const up = await sb.storage.from('site-media').upload(path, blob, { contentType: type, upsert: true });
  if (!up.error) return sb.storage.from('site-media').getPublicUrl(path).data.publicUrl;
  if (blob.size > 350e3) blob = await shrink(f, Math.round(maxW * 0.6), 'image/jpeg');   // qovluq yoxdursa: kiçik şəkli birbaşa saxla
  url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  return url;
}
async function pickImage(el) {
  const key = el.dataset.ei, hero = el.tagName !== 'IMG', f = await chooseImage(); if (!f) return;
  say('Şəkil yüklənir…');
  try { const url = await uploadImage(f, hero ? 1800 : 700, key, !hero); setImage(el, url); ED.i[key] = url; await saveEdits(); }
  catch (e) { console.error(e); say('Şəkil yüklənmədi.'); }
}

/* ---------- İstiqamət kartları ---------- */
function decorateCards() {
  const ul = $('.cards'); if (!ul) return;
  ul.querySelectorAll('li').forEach(li => {
    if (li.querySelector('.ed-ctl')) return; li.classList.add('ed-li');
    const d = document.createElement('div'); d.className = 'ed-ctl'; d.setAttribute('data-ui', '');
    d.innerHTML = '<button type="button" data-act="left" title="Əvvələ">◀</button><button type="button" data-act="right" title="Sonraya">▶</button><button type="button" data-act="edit" title="Məlumatı redaktə et">✎</button><button type="button" data-act="del" title="Sil">✕</button>';
    li.append(d);
  });
  if (!ul.querySelector('.ed-add')) {
    const li = document.createElement('li'); li.className = 'ed-add'; li.setAttribute('data-ui', '');
    li.innerHTML = '<button type="button" data-act="add">＋ İstiqamət əlavə et</button>'; ul.append(li);
  }
}
function cardAction(btn) {
  const act = btn.dataset.act, li = btn.closest('li'), id = li && li.querySelector('.card') && li.querySelector('.card').dataset.pid;
  const L = P.state.list, i = L.findIndex(p => p.id === id);
  if (act === 'add') {
    const p = { id: P.newId(), title: 'Yeni istiqamət', sub: 'Qısa təsvir yazın', icon: 'book', info: [] };
    L.push(p); refresh(); savePrograms(); P.openProgram(p.id); return;
  }
  if (i < 0) return;
  if (act === 'edit') P.openProgram(id);
  else if (act === 'del') { if (confirm('“' + L[i].title + '” istiqaməti silinsin?')) { L.splice(i, 1); refresh(); savePrograms(); } }
  else { const j = act === 'left' ? i - 1 : i + 1; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; refresh(); savePrograms(); }
}
function editCardText(el) {
  const pid = el.closest('.card').dataset.pid, p = P.find(pid), f = el.tagName === 'B' ? 'title' : 'sub';
  inlineEdit(el, { onSave: async node => {
    const t = node.textContent.replace(/\s+/g, ' ').trim(); if (!t) return false;
    p[f] = t; const ok = await savePrograms(); P.renderMenu(); P.syncSelects(); return ok;
  } });
}
function iconPicker(ct) {
  const p = P.find(ct.closest('.card').dataset.pid), old = $('#edIcons'); if (old) old.remove();
  const box = document.createElement('div'); box.id = 'edIcons'; box.className = 'ed-icons'; box.setAttribute('data-ui', '');
  box.innerHTML = '<p>İkon seçin</p><div>' + Object.entries(P.ICONS).map(([k, n]) => `<button type="button" data-ic="${k}" title="${n}"><svg><use href="#i-${k}"/></svg></button>`).join('') + '</div>';
  box.addEventListener('click', e => { const b = e.target.closest('[data-ic]'); if (!b) return; p.icon = b.dataset.ic; box.remove(); refresh(); savePrograms(); });
  document.body.append(box);
  const r = ct.getBoundingClientRect(); box.style.top = r.bottom + scrollY + 6 + 'px'; box.style.left = Math.max(8, Math.min(r.left + scrollX, innerWidth - 280)) + 'px';
  setTimeout(() => document.addEventListener('click', function f(e) { if (!box.contains(e.target)) { box.remove(); document.removeEventListener('click', f, true); } }, true), 0);
}

/* Məlumat pəncərəsində redaktə: Redaktə et / Məlumat / Poster / Qapaq şəkli / Dərs cədvəli */
const CHIPS = ['Müddət', 'Qiymət', 'Başlama tarixi', 'Dərs günləri', 'Müəllim', 'Proqram'];
const TABS = [['edit', '✎ Redaktə et'], ['info', '＋ Məlumat əlavə et'], ['poster', '🖼 Poster əlavə et'], ['cover', '🏞 Qapaq şəkli əlavə et'], ['sched', '🗓 Dərs cədvəli əlavə et'], ['new', '➕ Yeni istiqamət əlavə et']];
let curTab = 'edit';
function blockRow(b = {}) {
  const d = document.createElement('div'); d.className = 'pe-b';
  d.innerHTML = `<input class="pe-h" placeholder="Başlıq (məs: Müddət)" value="${esc(b.h)}"><textarea class="pe-t" rows="3" placeholder="Məlumat">${esc(b.t)}</textarea><button type="button" class="pe-x" title="Sil">✕</button>`;
  d.querySelector('.pe-x').onclick = () => d.remove(); return d;
}
function schedRow(r = {}) {
  const d = document.createElement('div'); d.className = 'ps-r';
  d.innerHTML = `<select class="ps-d">${P.DAYS.map(x => `<option${x === r.d ? ' selected' : ''}>${x}</option>`).join('')}</select><input class="ps-t" placeholder="18:00–20:00" value="${esc(r.t)}"><input class="ps-n" placeholder="Mövzu / müəllim" value="${esc(r.n)}"><button type="button" class="pe-x" title="Sil">✕</button>`;
  d.querySelector('.pe-x').onclick = () => d.remove(); return d;
}
function imagePanel(p, field, maxW, hint) {
  const box = document.createElement('div'); box.className = 'pe-img';
  const draw = () => { box.innerHTML = `<p class="pe-note">${hint}</p><div class="pe-prev">${P.okImg(p[field]) ? `<img src="${esc(p[field])}" alt="">` : '<span>Şəkil əlavə olunmayıb</span>'}</div><div class="pe-imgact"><button type="button" data-a="up" class="pe-save">${p[field] ? 'Şəkli dəyiş' : 'Şəkil yüklə'}</button>${p[field] ? '<button type="button" data-a="rm" class="pe-del">Sil</button>' : ''}</div>`; };
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.a === 'rm') { p[field] = ''; draw(); if (await savePrograms()) refresh(); return; }
    const f = await chooseImage(); if (!f) return; say('Şəkil yüklənir…');
    try { p[field] = await uploadImage(f, maxW, 'prog-' + field, false); draw(); if (await savePrograms()) refresh(); }
    catch (x) { console.error(x); say('Şəkil yüklənmədi.'); }
  };
  draw(); return box;
}
function decorateDetail(body, p) {
  const wrap = body.querySelector('.pd-blocks'); wrap.style.maxHeight = 'none';
  wrap.innerHTML = `<div class="pe" data-ui>
    <div class="pe-tabs">${TABS.map(([k, l]) => `<button type="button" data-tab="${k}">${l}</button>`).join('')}</div>
    <div class="pp" data-p="edit">
      <label>Ad<input id="pe_t" value="${esc(p.title)}"></label>
      <label>Qısa təsvir<input id="pe_s" value="${esc(p.sub)}"></label>
      <label>İkon<select id="pe_i">${Object.entries(P.ICONS).map(([k, n]) => `<option value="${k}"${k === p.icon ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <button type="button" class="pe-del" id="pe_del">İstiqaməti sil</button></div>
    <div class="pp" data-p="info"><div class="pe-hd">Əlavə məlumatlar <small>(tələbələr bunu görəcək)</small></div><div id="pe_blocks"></div>
      <div class="pe-chips">${CHIPS.map(c => `<button type="button" data-chip="${c}">+ ${c}</button>`).join('')}<button type="button" data-chip="">+ Boş blok</button></div></div>
    <div class="pp" data-p="poster"></div><div class="pp" data-p="cover"></div>
    <div class="pp" data-p="sched"><div class="pe-hd">Dərs cədvəli <small>(gün, saat, mövzu / müəllim)</small></div><div id="ps_rows"></div>
      <div class="pe-chips"><button type="button" id="ps_add">+ Sətir əlavə et</button></div></div>
    <div class="pp" data-p="new"><p class="pe-note">Yeni boş istiqamət yaradılır və dərhal redaktə üçün açılır. Mövcud istiqamətin dəyişiklikləri əvvəlcə saxlanılır.</p>
      <button type="button" class="pe-save" id="pe_new">＋ Yeni istiqamət yarat</button></div>
    <div class="pe-act"><span></span><button type="button" class="pe-save" id="pe_save">Yadda saxla</button></div></div>`;
  wrap.querySelector('[data-p=poster]').append(imagePanel(p, 'poster', 1400, 'İstiqamət pəncərəsində görünən poster / afişa.'));
  wrap.querySelector('[data-p=cover]').append(imagePanel(p, 'cover', 900, 'Ana səhifədəki kartın və pəncərənin başlığının arxa fon şəkli.'));
  const list = wrap.querySelector('#pe_blocks'); (p.info || []).forEach(b => list.append(blockRow(b)));
  const rows = wrap.querySelector('#ps_rows'); (p.schedule || []).forEach(r => rows.append(schedRow(r)));
  const show = k => { curTab = k; wrap.querySelectorAll('.pp').forEach(x => { x.hidden = x.dataset.p !== k; }); wrap.querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x.dataset.tab === k)); };
  wrap.querySelector('.pe-tabs').onclick = e => { const t = e.target.closest('[data-tab]'); if (t) show(t.dataset.tab); };
  wrap.querySelector('.pe-chips').onclick = e => { const c = e.target.closest('[data-chip]'); if (!c) return; const r = blockRow({ h: c.dataset.chip }); list.append(r); r.querySelector(c.dataset.chip ? '.pe-t' : '.pe-h').focus(); };
  wrap.querySelector('#ps_add').onclick = () => { const r = schedRow(); rows.append(r); r.querySelector('.ps-t').focus(); };
  const collect = () => {
    p.title = wrap.querySelector('#pe_t').value.trim() || p.title; p.sub = wrap.querySelector('#pe_s').value.trim(); p.icon = wrap.querySelector('#pe_i').value;
    p.info = [...list.children].map(r => ({ h: r.querySelector('.pe-h').value.trim(), t: r.querySelector('.pe-t').value.trim() })).filter(b => b.h || b.t);
    p.schedule = [...rows.children].map(r => ({ d: r.querySelector('.ps-d').value, t: r.querySelector('.ps-t').value.trim(), n: r.querySelector('.ps-n').value.trim() })).filter(x => x.t || x.n);
  };
  wrap.querySelector('#pe_save').onclick = async () => { collect(); if (await savePrograms()) { refresh(); P.renderDetail(p); } };
  wrap.querySelector('#pe_new').onclick = async () => {
    collect();
    const n = { id: P.newId(), title: 'Yeni istiqamət', sub: 'Qısa təsvir yazın', icon: 'book', info: [], schedule: [] };
    P.state.list.push(n); curTab = 'edit'; refresh();
    if (await savePrograms()) P.renderDetail(n);
  };
  wrap.querySelector('#pe_del').onclick = () => {
    if (!confirm('“' + p.title + '” istiqaməti silinsin?')) return;
    P.state.list = P.state.list.filter(x => x !== p); $('#pdlg').close(); refresh(); savePrograms();
  };
  show(curTab);
}

/* ---------- İki dəfə toxunma / klik ---------- */
function activate(e) {
  if (!editing || Date.now() - lastAct < 450) return;
  const t = e.target; if (!t.closest || t.closest('[data-ui], dialog')) return;
  if (t.closest('#slideTitle, #slideText')) return void editSlide(t.closest('#slideTitle, #slideText'));
  const cardTxt = t.closest('.card[data-pid] b, .card[data-pid] small'); if (cardTxt) return void editCardText(cardTxt);
  const ct = t.closest('.card[data-pid] .ct'); if (ct) return void iconPicker(ct);
  const el = t.closest('[data-ek]'); if (el) return void editElement(el);
  const img = t.closest('[data-ei]'); if (img) return void pickImage(img);
  if (t.closest('.hero') && !t.closest('a, button, svg')) { const bg = $('.hero-bg'); if (bg) return void pickImage(bg); }
}
let lt = 0, lx = 0, ly = 0;
function onDbl(e) { if (!editing) return; if (e.target.closest && !e.target.closest('[data-ui], dialog')) e.preventDefault(); activate(e); }
function onTap(e) {
  if (!editing || e.pointerType !== 'touch') return;
  const now = Date.now(); if (now - lt < 380 && Math.hypot(e.clientX - lx, e.clientY - ly) < 36) { lt = 0; activate(e); } else { lt = now; lx = e.clientX; ly = e.clientY; }
}
function onClickCapture(e) {
  const ctl = e.target.closest('.ed-ctl button, .ed-add button');
  if (ctl) { e.preventDefault(); e.stopImmediatePropagation(); return cardAction(ctl); }
  if (!editing) return;
  const t = e.target;
  if (t.closest('[data-ui], dialog, .burger, .dd > button, .ed-editing')) return;
  if (t.closest('a, button, [data-open], [data-link], [data-auth], .card')) { e.preventDefault(); e.stopImmediatePropagation(); }
}

/* ---------- Alətlər paneli ---------- */
function toolbar() {
  if ($('#edTb')) return;
  const tb = document.createElement('div'); tb.id = 'edTb'; tb.className = 'ed-tb'; tb.setAttribute('data-ui', '');
  tb.innerHTML = `<span class="ed-dot"></span><b>Admin</b><span class="ed-hint">Mətnə, şəklə və ya karta <u>iki dəfə</u> toxunun</span>
    <button type="button" id="edToggle">Redaktə: açıq</button><a href="admin.html" id="edPanel">Admin panel</a>
    <button type="button" id="edStudent">Tələbə kimi bax</button>`;
  document.body.append(tb);
  $('#edToggle').onclick = () => { editing = !editing; if (!editing && cur) finish(true); document.body.classList.toggle('ed-on', editing); $('#edToggle').textContent = 'Redaktə: ' + (editing ? 'açıq' : 'bağlı'); $('.ed-hint').style.display = editing ? '' : 'none'; };
  $('#edStudent').onclick = () => window.RARE_SETROLE && window.RARE_SETROLE('student');
}

export function start(client) {
  if (started) return; started = true; sb = client; editing = true;
  if (!document.getElementById('editorCss')) { const l = document.createElement('link'); l.id = 'editorCss'; l.rel = 'stylesheet'; l.href = 'editor.css'; document.head.append(l); }
  const d = (window.RARE_DOCS && window.RARE_DOCS.edits) || {};
  const same = d.v === EDITS_VERSION;   // köhnə versiyanın mətn redaktələri götürülmür (səhifə quruluşu dəyişib)
  ED = { t: same ? { ...d.t } : {}, h: same ? { ...d.h } : {}, i: { ...d.i }, x: same ? { ...d.x } : {}, v: EDITS_VERSION };
  collect();
  if (!P.state.list.length) { P.setList(window.RARE_DOCS && window.RARE_DOCS.programs && window.RARE_DOCS.programs.list); P.renderAll(); P.bind(); }
  P.state.editing = true; window.RARE_EDITOR = { decorateDetail };
  document.body.classList.add('ed-on'); toolbar(); decorateCards();
  try { clearInterval(timer); paused = true; } catch (e) {}                 // slayder redaktə zamanı dayanır
  document.addEventListener('dblclick', onDbl, true);
  document.addEventListener('pointerup', onTap, true);
  document.addEventListener('click', onClickCapture, true);
}
export function stop() {
  if (!started) return; started = false; if (cur) finish(false);
  document.removeEventListener('dblclick', onDbl, true); document.removeEventListener('pointerup', onTap, true); document.removeEventListener('click', onClickCapture, true);
  document.body.classList.remove('ed-on'); P.state.editing = false; window.RARE_EDITOR = null;
  ['edTb', 'edIcons'].forEach(i => { const n = document.getElementById(i); if (n) n.remove(); });
  document.querySelectorAll('.ed-ctl, .ed-add').forEach(n => n.remove()); document.querySelectorAll('.ed-li').forEach(n => n.classList.remove('ed-li'));
  try { paused = false; window.start(); } catch (e) {}                      // slayder yenidən işə düşür
}
