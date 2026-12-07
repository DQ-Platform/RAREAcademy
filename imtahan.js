/* =====================================================================
   RARE Academy – "İmtahan" modulu
   • Menyudakı "İmtahan" düyməsi ayrıca səhifə kimi açılır: başlıq, başlıqda istiqamət nişanları və
     istiqamətlər karuseli (qapaq şəkli solda, mətn və düymələr sağda).
   • Düymələr: "Dərslər üçün qeydiyyat" və "Ətraflı məlumat"; admin sınaq qeydiyyatını aktiv edəndə
     üçüncü düymə – "Sınaq imtahanına yazıl" – görünür.
   • Admin rejimində (auth.js → "Admin kimi daxil ol"): istiqamət əlavə et / redaktə et / sil / sıralama /
     gizlət, qapaq şəkli yüklə, sınaq qeydiyyatını aç-bağla, başlığı dəyiş.
   • Məlumat Supabase "site" cədvəlində doc='exam' sətrində saxlanılır (bir dəfəlik: supabase-exam.sql).
   ===================================================================== */
import { ICONS, okImg, newId, state as PS } from './programs.js';
import { contacts, waUrl } from './contacts.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 400);
const say = m => { if (typeof toast === 'function') toast(m); else console.log(m); };
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const EXAM_PREFIX = 'Sınaq imtahanı · ';
const DEF_TITLE = 'İmtahan';
const DEF_SUB = 'İstiqamət və kateqoriyanı seçin, sınaqların nömrəsinə baxın və qeydiyyatdan keçin.';
const svg = id => `<svg aria-hidden="true"><use href="#i-${ICONS[id] ? id : 'book'}"/></svg>`;
const ic = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* ---------- vəziyyət ---------- */
const S = { title: DEF_TITLE, subtitle: DEF_SUB, list: [], curId: null, open: false, admin: false, sb: null, loaded: false, trigger: null, timer: null, hover: false, dir: null, cat: null };
let root = null, home = null, dlgInfo = null, dlgEdit = null;
const AUTO_MS = 2500;                                          /* ana səhifə karuseli: hər 2,5 saniyədən bir növbəti slayd */

/* ---------- normallaşdırma ---------- */
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const isoOk = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
function normItem(p) {
  p = p || {}; const ex = p.ex || {};
  return {
    id: str(p.id, 40) || newId(), title: str(p.title, 90), sub: str(p.sub, 260), tag: str(p.tag, 32),
    icon: ICONS[p.icon] ? p.icon : 'book', cover: okImg(p.cover) ? p.cover : '', hidden: !!p.hidden, home: p.home !== false, exam: p.exam !== false,
    info: (Array.isArray(p.info) ? p.info : []).map(b => ({ h: str(b && b.h, 120), t: String((b && b.t) || '').slice(0, 4000) })).filter(b => b.h || b.t.trim()),
    ex: {
      on: !!ex.on, date: isoOk(ex.date), until: isoOk(ex.until), note: str(ex.note, 200),
      cats: (Array.isArray(ex.cats) ? ex.cats : []).slice(0, 24).map(c => ({
        name: str(c && c.name, 24),
        items: (Array.isArray(c && c.items) ? c.items : []).slice(0, 60).map(x => ({ price: str(x && x.price, 20), date: isoOk(x && x.date) }))
      })).filter(c => c.name)
    }
  };
}
const normDoc = d => { d = d || {}; return { xseed: !!d.xseed, title: str(d.title, 80) || DEF_TITLE, subtitle: str(d.subtitle, 300) || DEF_SUB, list: (Array.isArray(d.list) ? d.list : []).map(normItem).filter(x => x.title) }; };
const exOpen = it => it.ex.on && !(it.ex.until && todayISO() > it.ex.until);
const exClosed = it => it.ex.on && !exOpen(it);

/* İmtahan bölməsinin əlavə istiqamətləri (ana səhifə karuselində göstərilmir). Bir dəfə əlavə olunur; admin sonra silə bilər. */
const EXTRAS = [['Vergi', 'chart'], ['Yüksəliş müsabiqəsi', 'trophy'], ['XİN', 'globe'], ['Hakimlik', 'scale'], ['Prokurorluq', 'shield']];
function addExtras(d) {
  if (d.xseed) return d;
  EXTRAS.forEach(([title, icon]) => { if (!d.list.some(x => x.title.toLowerCase() === title.toLowerCase())) d.list.push(normItem({ id: 'x-' + title.toLowerCase().replace(/[^a-z0-9əıöüçşğ]+/gi, '-'), title, icon, home: false })); });
  d.list.forEach(x => { if (/^(xarici dillər|şahmat dərsləri)$/i.test(x.title)) x.exam = false; });   // dil və şahmat dərsləri imtahan bölməsində göstərilmir
  d.xseed = true; return d;
}
/* İlk açılışda (admin hələ heç nə saxlamayıbsa) siyahı saytdakı mövcud istiqamətlərdən götürülür */
function seedList() {
  /* Saytdakı istiqamətlər (programs.js – standart ətraflı mətnlərlə birlikdə) başlanğıc siyahı olur */
  if (Array.isArray(PS.list) && PS.list.length) return PS.list.map(p => normItem({ id: p.id, title: p.title, sub: p.sub, icon: p.icon, cover: p.cover, info: p.info }));
  const docs = window.RARE_DOCS || {}, pl = docs.programs && docs.programs.list;
  if (Array.isArray(pl) && pl.length) return pl.map(p => normItem({ id: p.id, title: p.title, sub: p.sub, icon: p.icon, cover: p.cover, info: p.info }));
  return [...document.querySelectorAll('.cards .card')].map((c, i) => normItem({
    id: c.dataset.pid || 'd' + i, title: (c.querySelector('b') || {}).textContent, sub: (c.querySelector('small') || {}).textContent,
    icon: ((c.querySelector('.ct use') || { getAttribute() { return '#i-book'; } }).getAttribute('href') || '#i-book').replace('#i-', '')
  }));
}
function apply(doc) {
  const d = addExtras(normDoc(doc)); S.title = d.title; S.subtitle = d.subtitle; S.list = d.list; S.loaded = true;
  if (!S.list.some(x => x.id === S.curId)) S.curId = hv()[0] ? hv()[0].id : null;
}
function load() {
  const docs = window.RARE_DOCS || {};
  if (docs.exam && Array.isArray(docs.exam.list)) apply(docs.exam);
  else { apply({ list: seedList() }); S.seeded = true; }
  render();
}
const visible = () => S.list.filter(x => S.admin || !x.hidden);
const hv = () => visible().filter(x => x.home);              /* ana səhifə karuseli: yalnız "home" işarəli istiqamətlər */
const curIndex = () => Math.max(0, hv().findIndex(x => x.id === S.curId));

/* ---------- yadda saxlama (həmişə ən son sənədə tətbiq olunur) ---------- */
async function mutate(fn, okMsg) {
  if (!S.sb || !S.admin) { say('Dəyişiklik üçün admin kimi daxil olun.'); return false; }
  try {
    const r = await S.sb.from('site').select('data').eq('doc', 'exam').maybeSingle();
    if (r.error) throw r.error;
    const cur = r.data && r.data.data && Array.isArray(r.data.data.list) ? normDoc(r.data.data) : { title: S.title, subtitle: S.subtitle, list: JSON.parse(JSON.stringify(S.list)) };
    addExtras(cur); fn(cur);
    const w = await S.sb.from('site').upsert({ doc: 'exam', data: cur, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
    if (w.error) throw w.error;
    (window.RARE_DOCS = window.RARE_DOCS || {}).exam = cur; S.seeded = false;
    apply(cur); render(); say(okMsg || 'Saxlanıldı ✓'); return true;
  } catch (e) {
    console.error('[RARE imtahan]', e);
    const msg = String((e && (e.message || e.details)) || ''), code = String((e && e.code) || '');
    if (code === '42501' || /row-level security|permission denied|jwt|not authorized/i.test(msg)) say('Saxlamaq üçün icazə yoxdur. Supabase SQL Editor-də supabase-exam.sql faylını işə salın və admin hesabı ilə yenidən daxil olun.');
    else if (code === '42P01' || /does not exist|schema cache|relation/i.test(msg)) say('"site" cədvəli tapılmadı. Supabase SQL Editor-də supabase-exam.sql faylını işə salın.');
    else if (/fetch|network|failed to|402|quota|restricted/i.test(msg + code)) say('Baza ilə əlaqə alınmadı (' + (code || msg.slice(0, 60)) + '). İnterneti və Supabase limitini yoxlayın.');
    else say('Saxlamaq alınmadı: ' + (msg.slice(0, 90) || code || 'naməlum xəta')); return false;
  }
}

/* ---------- görünüş ---------- */
function ensureView() {
  if (root) return root;
  root = document.createElement('div'); root.id = 'imtahanView'; root.className = 'im-view'; root.hidden = true;
  root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'İmtahan');
  document.body.append(root);
  root.addEventListener('click', onClick);
  return root;
}
function ensureHome() {
  ensureSide();
  if (home) return home;
  home = document.getElementById('homeSlider'); if (!home) return null;
  home.addEventListener('click', onClick);
  home.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select')) return;
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); } else if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
  });
  home.addEventListener('mouseenter', () => { S.hover = true; });
  home.addEventListener('mouseleave', () => { S.hover = false; });
  home.addEventListener('focusin', () => { S.hover = true; });
  home.addEventListener('focusout', () => { S.hover = false; });
  swipe(home);
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { homeVisible = es[0].isIntersecting; }, { threshold: 0.2 }).observe(home);
  return home;
}
function place() {
  if (!root) return;
  const h = $('.nav-shell'); root.style.top = Math.max(0, h ? Math.round(h.getBoundingClientRect().bottom) : 0) + 'px';
}
function slideHtml(it, i, n) {
  const open = exOpen(it), closed = exClosed(it), A = S.admin;
  const media = `<div class="im-media${it.cover ? ' has-cover' : ''}"${it.cover ? ` style="background-image:url('${esc(it.cover)}')"` : ''}>
      ${it.cover ? '' : `<span class="im-gl">${svg(it.icon)}</span>`}
      ${it.hidden ? '<span class="im-rb">Gizli (yalnız admin görür)</span>' : ''}
      ${A ? `<button type="button" class="im-cv" data-act="cover" data-id="${esc(it.id)}">${ic('file')}${it.cover ? 'Qapağı dəyiş' : 'Qapaq şəkli əlavə et'}</button>` : ''}
    </div>`;
  const meta = `<div class="im-meta"><span class="im-chip">${esc(it.tag || 'İstiqamət')}</span>
      ${it.ex.on && it.ex.date ? `<time datetime="${esc(it.ex.date)}">Sınaq: ${esc(it.ex.date)}</time>` : ''}
      ${open ? '<span class="im-live"><i></i>Sınaq qeydiyyatı açıqdır</span>' : ''}${closed ? '<span class="im-off">Sınaq qeydiyyatı bağlanıb</span>' : ''}</div>`;
  const btns = `<div class="im-btns">
      <button type="button" class="im-btn pri" data-act="reg" data-id="${esc(it.id)}">Dərslər üçün qeydiyyat ${ic('arrow')}</button>
      <button type="button" class="im-btn sec" data-act="info" data-id="${esc(it.id)}">${ic('eye')}Ətraflı məlumat</button>
      ${open ? `<button type="button" class="im-btn gold" data-act="exreg" data-id="${esc(it.id)}">${ic('target')}Sınaq imtahanına yazıl</button>` : ''}
    </div>`;
  const adm = A ? `<div class="im-adm" role="group" aria-label="İdarəetmə">
      <label class="im-sw" title="Sınaq imtahanına qeydiyyatı aç / bağla"><input type="checkbox" data-act="extoggle" data-id="${esc(it.id)}"${it.ex.on ? ' checked' : ''}><i></i><span>Sınaq qeydiyyatı: <b>${it.ex.on ? (closed ? 'vaxtı bitib' : 'aktiv') : 'passiv'}</b></span></label>
      <span class="im-ab">
        <button type="button" data-act="edit" data-id="${esc(it.id)}" title="Redaktə et">✎ Redaktə</button>
        <button type="button" data-act="left" data-id="${esc(it.id)}" title="Əvvələ çək" aria-label="Əvvələ çək">◀</button>
        <button type="button" data-act="right" data-id="${esc(it.id)}" title="Sonraya çək" aria-label="Sonraya çək">▶</button>
        <button type="button" data-act="hide" data-id="${esc(it.id)}">${it.hidden ? 'Göstər' : 'Gizlət'}</button>
        <button type="button" class="dg" data-act="del" data-id="${esc(it.id)}" aria-label="Sil">🗑 Sil</button>
      </span></div>` : '';
  const active = it.id === S.curId;
  return `<article class="im-slide${active ? ' is-active' : ''}" id="imS-${esc(it.id)}" role="group" aria-roledescription="slayd" aria-label="${i + 1} / ${n}: ${esc(it.title)}"${active ? '' : ' inert aria-hidden="true"'}>
    <div class="im-card">${media}<div class="im-body">${meta}<h2>${esc(it.title)}</h2>${it.sub ? `<p>${esc(it.sub)}</p>` : ''}${btns}${adm}</div></div></article>`;
}
function sliderHtml(L, n, ci) {
  return `<section class="im-slider" aria-roledescription="karusel" aria-label="İstiqamətlər">
      <div class="im-vp"><div class="im-track" style="transform:translateX(${-ci * 100}%)">${L.map((it, i) => slideHtml(it, i, n)).join('')}</div></div>
      ${n > 1 ? `<div class="im-nav"><button type="button" class="im-ar" data-act="prev" aria-label="Əvvəlki">${ic('left')}</button>
        <div class="im-dots" role="tablist" aria-label="Slaydlar">${L.map((it, i) => `<button type="button" class="im-dot${i === ci ? ' on' : ''}" data-act="dot" data-i="${i}" aria-label="${i + 1}. ${esc(it.title)}"${i === ci ? ' aria-current="true"' : ''}></button>`).join('')}</div>
        <button type="button" class="im-ar" data-act="next" aria-label="Sonrakı">${ic('right')}</button></div>` : ''}</section>`;
}
/* Ana səhifədəki karusel (#homeSlider) */
/* Sağ yan panel: qeydiyyatı aktiv olan sınaqlar (birdən çox olanda hər 2 saniyədən bir növbətiyə keçir) */
const SIDE_MS = 2000;
let side = null, sideI = 0, sideHover = false, sideVis = true;
const sideList = () => visible().filter(x => x.exam && exOpen(x));
function renderSide(anim) {
  if (!side) return;
  const L = sideList(), n = L.length;
  if (!n) { side.innerHTML = `<div class="qa-card"><div class="qa-hd"><span class="qa-live off"><i></i>Sınaq qeydiyyatı</span></div><div class="qa-body"><h3>Hazırda aktiv qeydiyyat yoxdur</h3><p>Yeni sınaq elan olunanda burada görünəcək.</p><button type="button" class="im-btn gold" data-qa="all">Sınaq bölməsinə bax ${ic('arrow')}</button></div></div>`; return; }
  sideI = ((sideI % n) + n) % n; const it = L[sideI];
  const prices = []; let cnt = 0;
  it.ex.cats.forEach(c => c.items.forEach(x => { cnt++; const v = parseFloat(String(x.price).replace(',', '.')); if (isFinite(v)) prices.push(v); }));
  const pr = prices.length ? (Math.min(...prices) === Math.max(...prices) ? Math.min(...prices) : Math.min(...prices) + '–' + Math.max(...prices)) + ' AZN' : '';
  side.innerHTML = `<div class="qa-card" aria-roledescription="karusel" aria-label="Aktiv sınaq qeydiyyatı">
    <div class="qa-hd"><span class="qa-live"><i></i>Qeydiyyat açıqdır</span>${n > 1 ? `<span class="qa-cnt">${sideI + 1} / ${n}</span>` : ''}</div>
    <div class="qa-body${anim ? ' qa-in' : ''}"><span class="qa-k">Sınaq imtahanı</span><h3>${esc(it.title)}</h3>
      ${it.ex.cats.length ? `<ul class="qa-cats">${it.ex.cats.map(c => `<li><b>${esc(c.name)}</b><span>${c.items.length} sınaq</span></li>`).join('')}</ul>` : ''}
      <dl class="qa-meta">${cnt ? `<div><dt>Sınaq</dt><dd>${cnt}</dd></div>` : ''}${pr ? `<div><dt>Qiymət</dt><dd>${esc(pr)}</dd></div>` : ''}${it.ex.date ? `<div><dt>Tarix</dt><dd>${esc(it.ex.date)}</dd></div>` : ''}${it.ex.until ? `<div><dt>Son qeydiyyat</dt><dd>${esc(it.ex.until)}</dd></div>` : ''}</dl>
      ${it.ex.note ? `<p class="qa-note">${esc(it.ex.note)}</p>` : ''}
      <button type="button" class="im-btn gold" data-qa="go" data-id="${esc(it.id)}">Qeydiyyatdan keç ${ic('arrow')}</button></div>
    ${n > 1 ? `<div class="qa-dots" role="tablist" aria-label="Sınaqlar">${L.map((x, i) => `<button type="button" class="qa-dot${i === sideI ? ' on' : ''}" data-qa="dot" data-i="${i}" aria-label="${i + 1}. ${esc(x.title)}"></button>`).join('')}</div>` : ''}</div>`;
}
function ensureSide() {
  side = document.getElementById('examSide'); if (!side || side.dataset.on) return;
  side.dataset.on = '1';
  side.addEventListener('click', e => {
    const b = e.target.closest('[data-qa]'); if (!b) return;
    if (b.dataset.qa === 'dot') { sideI = +b.dataset.i; renderSide(true); }
    else if (b.dataset.qa === 'go') openPanel(b.dataset.id);
    else openView(true);
  });
  side.addEventListener('mouseenter', () => { sideHover = true; });
  side.addEventListener('mouseleave', () => { sideHover = false; });
  side.addEventListener('focusin', () => { sideHover = true; });
  side.addEventListener('focusout', () => { sideHover = false; });
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { sideVis = es[0].isIntersecting; }, { threshold: 0.1 }).observe(side);
  setInterval(() => { if (reduce || sideHover || document.hidden || !sideVis || S.open || document.querySelector('dialog[open]') || sideList().length < 2) return; sideI++; renderSide(true); }, SIDE_MS);
}
function renderHome() {
  renderSide();
  if (!home) return;
  const L = hv(), n = L.length, ci = curIndex();
  const bar = S.admin ? `<div class="im-tools" role="toolbar" aria-label="Admin alətləri"><span class="im-mode">${ic('shield')}Admin rejimi</span>
      <button type="button" class="im-t pri" data-act="add">＋ İstiqamət əlavə et</button></div>` : '';
  home.innerHTML = bar + (n ? sliderHtml(L, n, ci)
    : `<div class="im-empty">${S.admin ? '<b>Hələ istiqamət yoxdur.</b><p>Yuxarıdakı "＋ İstiqamət əlavə et" düyməsi ilə ilk istiqaməti yaradın.</p>' : '<b>İstiqamətlər tezliklə əlavə olunacaq.</b><p>Bir az sonra yenidən yoxlayın və ya bizimlə əlaqə saxlayın.</p>'}</div>`);
}
/* İmtahan paneli: yalnız sınaq qeydiyyatı aktiv olan istiqamətlər → kateqoriyalar → nömrələnmiş sınaqlar */
const panelList = () => visible().filter(x => x.exam);
const priceTxt = v => { v = String(v || '').trim(); return !v ? '' : /^\d+([.,]\d+)?$/.test(v) ? v + ' AZN' : v; };
function panelDir() {
  const L = panelList();
  let it = L.find(x => x.id === S.dir);
  if (!it) { it = L[0] || null; S.dir = it ? it.id : null; S.cat = null; }
  return it;
}
function panelMain(it) {
  if (!it) return `<div class="im-empty"><b>İstiqamət yoxdur.</b><p>Tezliklə əlavə olunacaq.</p></div>`;
  const A = S.admin, open = exOpen(it), closed = exClosed(it), cats = it.ex.cats;
  const head = `<div class="im-dh"><div><h2>${esc(it.title)}</h2>${open ? '<span class="im-live"><i></i>Qeydiyyat açıqdır</span>' : closed ? '<span class="im-off">Qeydiyyat bağlanıb</span>' : '<span class="im-off">Qeydiyyat tezliklə</span>'}</div>
    ${A ? `<div class="im-adm im-dadm"><label class="im-sw" title="Sınaq qeydiyyatını aç / bağla"><input type="checkbox" data-act="extoggle" data-id="${esc(it.id)}"${it.ex.on ? ' checked' : ''}><i></i><span>Qeydiyyat: <b>${it.ex.on ? (closed ? 'vaxtı bitib' : 'aktiv') : 'passiv'}</b></span></label>
      <span class="im-ab"><button type="button" data-act="edit" data-id="${esc(it.id)}">✎ Kateqoriya / sınaqları redaktə et</button></span></div>` : ''}</div>`;
  if (!cats.length) return head + `<div class="im-empty"><b>Sınaqlar tezliklə əlavə olunacaq.</b><p>${A ? 'Yuxarıdakı "Redaktə" düyməsi ilə kateqoriya və sınaqları əlavə edin.' : 'Bir az sonra yenidən yoxlayın və ya bizimlə əlaqə saxlayın.'}</p></div>`;
  if (S.cat == null || !cats[S.cat]) {
    return head + `<p class="im-hint">Kateqoriyanı seçin</p><div class="im-cats">${cats.map((c, i) => `<button type="button" class="im-catc" data-act="cat" data-i="${i}"><b>${esc(c.name)}</b><span>${c.items.length} sınaq</span></button>`).join('')}</div>`;
  }
  const c = cats[S.cat];
  return head + `<div class="im-crumb"><button type="button" class="im-back2" data-act="catback">${ic('left')}Kateqoriyalar</button><h3>${esc(it.title)} · <b>${esc(c.name)}</b></h3></div>
    ${c.items.length ? `<div class="im-exams">${c.items.map((x, j) => `<article class="im-exc"><header><span class="im-en">Sınaq ${j + 1}</span>${x.price ? `<span class="im-pr">${esc(priceTxt(x.price))}</span>` : ''}</header>
      ${x.date ? `<time datetime="${esc(x.date)}">${esc(x.date)}</time>` : ''}
      <div class="im-ec"><button type="button" class="im-btn pri" data-act="sreg" data-id="${esc(it.id)}" data-c="${S.cat}" data-n="${j}"${open ? '' : ' disabled'}>Qeydiyyatdan keç</button></div></article>`).join('')}</div>`
      : '<div class="im-empty"><b>Bu kateqoriyada sınaq yoxdur.</b></div>'}`;
}
function renderPanel() {
  if (!root) return;
  const L = panelList(), n = L.length, it = panelDir();
  const tabs = n ? L.map(x => `<button type="button" role="tab" class="im-tab${x.id === S.dir ? ' on' : ''}${x.hidden ? ' ghost' : ''}" aria-selected="${x.id === S.dir}" data-act="tab" data-id="${esc(x.id)}">${esc(x.title)}${exOpen(x) ? '<i title="Sınaq qeydiyyatı açıqdır"></i>' : ''}</button>`).join('') : '';
  const bar = S.admin ? `<div class="im-tools" role="toolbar" aria-label="Admin alətləri">
      <span class="im-mode">${ic('shield')}Admin rejimi</span>
      <button type="button" class="im-t pri" data-act="add">＋ İstiqamət əlavə et</button>
      <button type="button" class="im-t" data-act="dirs">✎ İstiqaməti redaktə et</button>
      <button type="button" class="im-t" data-act="head">✎ Başlığı dəyiş</button></div>` : '';
  const keep = root.querySelector('.im-scroll'), st = keep ? keep.scrollTop : 0;
  root.innerHTML = `<div class="im-scroll"><header class="im-hero"><div class="im-wrap">
      <button type="button" class="im-back" data-act="back">${ic('left')}Ana səhifə</button>
      <span class="im-pill">Sınaq imtahanları</span>
      <h1 id="imTitle" tabindex="-1">${esc(S.title)}</h1><p class="im-sub">${esc(S.subtitle)}</p>
      ${n ? `<div class="im-tabs" role="tablist" aria-label="İstiqamətlər">${tabs}</div>` : ''}${bar}
    </div></header>
    <main class="im-wrap im-main">${panelMain(it)}</main></div>`;
  const sc = root.querySelector('.im-scroll'); if (sc) sc.scrollTop = st;
  const act = root.querySelector('.im-tab.on'); if (act) { const tb = act.parentElement; if (tb) tb.scrollLeft = Math.max(0, act.offsetLeft - tb.clientWidth / 2 + act.clientWidth / 2); }
}
function render() { renderPanel(); renderHome(); autoplay(); }

/* Karusel / ətraflı məlumat → imtahan paneli (həmin istiqamət açılır) */
function openPanel(id) { S.dir = id; S.cat = null; if (S.open) { render(); const sc = root.querySelector('.im-scroll'); if (sc) sc.scrollTop = 0; } else openView(true); }

/* ---------- naviqasiya (karusel) ---------- */
function setCur(id, instant) {
  S.curId = id; const L = hv(), ci = curIndex();
  const tr = home && home.querySelector('.im-track');
  if (!tr) return renderHome();
  if (instant || reduce) tr.style.transition = 'none'; else tr.style.transition = '';
  tr.style.transform = `translateX(${-ci * 100}%)`;
  home.querySelectorAll('.im-slide').forEach((s, i) => { const on = i === ci; s.classList.toggle('is-active', on); s.toggleAttribute('inert', !on); on ? s.removeAttribute('aria-hidden') : s.setAttribute('aria-hidden', 'true'); });
  home.querySelectorAll('.im-dot').forEach((d, i) => { d.classList.toggle('on', i === ci); i === ci ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'); });
  void L;
}
function go(d) { const L = hv(); if (L.length < 2) return; const i = (curIndex() + d + L.length) % L.length; setCur(L[i].id); }
let homeVisible = true;
function autoplay() {
  clearInterval(S.timer);
  if (!home || S.admin || reduce || hv().length < 2) return;
  S.timer = setInterval(() => {
    if (S.hover || document.hidden || !homeVisible || S.open || document.querySelector('dialog[open]')) return;
    go(1);
  }, AUTO_MS);
}
function swipe(el) {
  let x0 = 0, y0 = 0, on = false;
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !e.target.closest('.im-vp') || e.target.closest('button,a,input,label')) return; on = true; x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('pointerup', e => { if (!on) return; on = false; const dx = e.clientX - x0, dy = e.clientY - y0; if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1); });
  el.addEventListener('pointercancel', () => { on = false; });
}

/* ---------- açıb-bağlama ---------- */
function openView(push) {
  ensureView(); if (!S.loaded) load();
  S.trigger = document.activeElement;
  S.open = true; place(); render(); root.hidden = false;
  document.documentElement.classList.add('im-open');
  document.querySelectorAll('.menu > li > a').forEach(a => a.classList.toggle('active', a.dataset.im === 'open'));
  if (push && location.hash !== '#imtahan') { try { history.pushState({ im: 1 }, '', '#imtahan'); } catch (e) {} }
  const h = $('#imTitle', root); if (h) h.focus({ preventScroll: true });
  document.title = (S.title || DEF_TITLE) + ' – RARE Academy';
}
function closeView(fromHash) {
  if (!S.open) return;
  S.open = false; root.hidden = true; autoplay();
  document.documentElement.classList.remove('im-open');
  document.title = DOC_TITLE;
  document.querySelectorAll('.menu > li > a').forEach(a => { if (a.dataset.im === 'open') a.classList.remove('active'); });
  if (!fromHash && location.hash === '#imtahan') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  window.dispatchEvent(new Event('scroll'));                 // nav-pro.js menyu vurğusunu yeniləyir
  try { if (S.trigger && S.trigger.focus && document.contains(S.trigger)) S.trigger.focus({ preventScroll: true }); } catch (e) {}
}
const DOC_TITLE = document.title;

/* ---------- qeydiyyat (mövcud qeydiyyat pəncərəsi ilə) ---------- */
function openRegister(it, exam) {
  const val = exam ? EXAM_PREFIX + it.title : it.title;
  ['program', 'confirmProgram'].forEach(id => {
    const s = document.getElementById(id); if (!s) return;
    if (![...s.options].some(o => o.value === val)) { const o = new Option(val, val); o.dataset.im = '1'; s.append(o); }
    s.value = val;
  });
  const b = document.querySelector('[data-open="register"]');
  if (b) b.click(); else say('Qeydiyyat pəncərəsi tapılmadı.');
}
(function cleanOnClose() {                                   // başqa yerdən açılan qeydiyyatda sınaq seçimi qalmasın
  const d = document.getElementById('register'); if (!d) return;
  d.addEventListener('close', () => ['program', 'confirmProgram'].forEach(id => {
    const s = document.getElementById(id); if (!s) return;
    if (s.value.startsWith(EXAM_PREFIX)) s.value = '';
    s.querySelectorAll('option[data-im]').forEach(o => o.remove());
  }));
})();

/* ---------- sınaq qeydiyyatı: ad-soyad → WhatsApp hazır mesaj ---------- */
let dlgReg = null;
function openExamReg(it, ci, n) {
  const c = it.ex.cats[ci], x = c && c.items[n]; if (!x) return;
  if (!dlgReg) { dlgReg = document.createElement('dialog'); dlgReg.id = 'imReg'; dlgReg.setAttribute('aria-labelledby', 'imRegT'); document.body.append(dlgReg); dlgReg.addEventListener('click', e => { if (e.target === dlgReg || e.target.closest('[data-x]')) dlgReg.close(); }); }
  const label = `${it.title} · Sınaq ${n + 1} · ${c.name}`;
  dlgReg.innerHTML = `<form class="im-ed sm" novalidate><header><h3 id="imRegT">Sınaq qeydiyyatı</h3><button type="button" class="im-x" data-x aria-label="Bağla">✕</button></header>
    <div class="im-edb"><div class="im-sum"><b>${esc(label)}</b>${x.price ? `<span class="im-pr">${esc(priceTxt(x.price))}</span>` : ''}</div>
    <label>Ad və soyad<input name="name" maxlength="80" autocomplete="name" required placeholder="Məs. Aysel Məmmədova"></label>
    <p class="im-err" id="imRegErr" role="alert"></p><a class="im-btn pri im-wa" id="imRegLink" hidden target="_blank" rel="noopener">WhatsApp-ı aç</a></div>
    <footer><button type="button" class="im-t" data-x>Ləğv et</button><button type="submit" class="im-t pri">Davam et</button></footer></form>`;
  const f = dlgReg.querySelector('form'), err = f.querySelector('#imRegErr');
  f.addEventListener('submit', e => {
    e.preventDefault(); const name = str(f.name.value, 80).replace(/\s+/g, ' ');
    if (name.length < 3 || !/\s/.test(name)) { err.textContent = 'Ad və soyadınızı yazın.'; f.name.focus(); return; }
    let url = ''; try { if (contacts().wa) url = waUrl(`Salam mən ${it.title} üzrə Sınaq ${n + 1} - ${c.name} kateqoriyası üçün qeydiyyatdan keçmək istəyirəm.\n\nAd: ${name}\nÖdəniş üçün kart kodu qeyd edə bilərsizmi zəhmət olmasa.`); } catch (_) {}
    if (!url) { err.textContent = 'WhatsApp nömrəsi tapılmadı. Zəhmət olmasa bizimlə birbaşa əlaqə saxlayın.'; return; }
    let w = null; try { w = window.open(url, '_blank', 'noopener'); } catch (_) {}
    if (w) dlgReg.close(); else { const a = f.querySelector('#imRegLink'); a.href = url; a.hidden = false; err.textContent = 'WhatsApp avtomatik açılmadı – düyməyə basın.'; }
  });
  dlgReg.showModal(); setTimeout(() => f.name.focus(), 40);
}

/* ---------- ətraflı məlumat ---------- */
function fmtBlock(t) {
  const out = []; let ul = null, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${para.join('<br>')}</p>`); para = []; } };
  String(t).split(/\r?\n/).forEach(line => {
    const m = /^\s*(?:[•●▪]|-\s)\s*(.+)$/.exec(line);
    if (m) { flush(); (ul = ul || []).push(`<li>${esc(m[1])}</li>`); }
    else { if (ul) { out.push(`<ul class="pd-ul">${ul.join('')}</ul>`); ul = null; } if (line.trim()) para.push(esc(line)); else flush(); }
  });
  if (ul) out.push(`<ul class="pd-ul">${ul.join('')}</ul>`); flush();
  return out.join('');
}
function openInfo(it) {
  if (!dlgInfo) {
    dlgInfo = document.createElement('dialog'); dlgInfo.id = 'imDlg'; dlgInfo.setAttribute('aria-labelledby', 'imDlgT');
    dlgInfo.addEventListener('click', e => {
      if (e.target === dlgInfo || e.target.closest('[data-close]')) return dlgInfo.close();
      const b = e.target.closest('[data-reg]'); if (!b) return;
      const x = S.list.find(p => p.id === b.dataset.id); dlgInfo.close(); if (x) { if (b.dataset.reg === 'exam') openPanel(x.id); else openRegister(x, false); }
    });
    document.body.append(dlgInfo);
  }
  const open = exOpen(it), closed = exClosed(it);
  const blocks = it.info.map(b => `<section>${b.h ? `<h4>${esc(b.h)}</h4>` : ''}${b.t ? fmtBlock(b.t) : ''}</section>`).join('');
  const exBox = it.ex.on ? `<section class="im-exbox${open ? '' : ' off'}"><h4>${ic('target')}Sınaq imtahanı</h4>
      <dl>${it.ex.date ? `<div><dt>Tarix</dt><dd>${esc(it.ex.date)}</dd></div>` : ''}${it.ex.until ? `<div><dt>Qeydiyyat bitir</dt><dd>${esc(it.ex.until)}</dd></div>` : ''}<div><dt>Status</dt><dd>${open ? 'Qeydiyyat açıqdır' : closed ? 'Qeydiyyat bağlanıb' : ''}</dd></div></dl>
      ${it.ex.note ? `<p>${esc(it.ex.note)}</p>` : ''}</section>` : '';
  dlgInfo.innerHTML = `<div class="dlg pd"><button class="x" type="button" data-close aria-label="Bağla">${ic('x')}</button>
    <div class="pd-head${it.cover ? ' has-cover' : ''}"${it.cover ? ` style="background-image:linear-gradient(180deg,#0A1A3A55,#0A1A3Ad9),url('${esc(it.cover)}')"` : ''}><span class="pd-ic">${svg(it.icon)}</span><div><h3 id="imDlgT">${esc(it.title)}</h3>${it.sub ? `<p>${esc(it.sub)}</p>` : ''}</div></div>
    <div class="pd-blocks">${exBox}${blocks || (it.ex.on ? '' : '<p class="pd-empty">Ətraflı məlumat tezliklə əlavə olunacaq.</p>')}</div>
    <div class="im-dact"><button class="im-btn pri" type="button" data-reg="course" data-id="${esc(it.id)}">Dərslər üçün qeydiyyat ${ic('arrow')}</button>${open ? `<button class="im-btn gold" type="button" data-reg="exam" data-id="${esc(it.id)}">${ic('target')}Sınaq imtahanına yazıl</button>` : ''}</div></div>`;
  if (!dlgInfo.open) dlgInfo.showModal();
}

/* ---------- şəkil yükləmə ---------- */
async function shrink(file, maxW, type) {
  const bmp = await createImageBitmap(file), k = Math.min(1, maxW / bmp.width);
  const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, type, 0.86));
}
function chooseImage() {
  return new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg,image/webp,image/*';
    inp.onchange = () => res(inp.files[0] || null); inp.addEventListener('cancel', () => res(null)); inp.click();
  });
}
async function uploadCover(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('not-image');
  if (file.size > 25e6) throw new Error('too-big');
  let blob = await shrink(file, 1400, 'image/jpeg');
  const path = 'exam-cover-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '.jpg';
  try {
    const up = await S.sb.storage.from('site-media').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (!up.error) return S.sb.storage.from('site-media').getPublicUrl(path).data.publicUrl;
  } catch (e) { /* qovluq yoxdursa – aşağıda kiçik şəkil birbaşa saxlanır */ }
  if (blob.size > 300e3) blob = await shrink(file, 900, 'image/jpeg');
  return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
}
async function pickCover(id) {
  const f = await chooseImage(); if (!f) return;
  say('Şəkil yüklənir…');
  try { const url = await uploadCover(f); await mutate(d => { const x = d.list.find(p => p.id === id); if (x) x.cover = url; }, 'Qapaq şəkli saxlanıldı ✓'); }
  catch (e) { console.error(e); say(e.message === 'too-big' ? 'Şəkil çox böyükdür (maks. 25 MB).' : 'Şəkil yüklənmədi.'); }
}

/* ---------- admin: redaktə pəncərəsi ---------- */
function editorDialog() {
  if (dlgEdit) return dlgEdit;
  dlgEdit = document.createElement('dialog'); dlgEdit.id = 'imEdit'; dlgEdit.setAttribute('aria-labelledby', 'imEdT'); document.body.append(dlgEdit);
  dlgEdit.addEventListener('cancel', e => { if (dlgEdit.dataset.dirty === '1' && !confirm('Dəyişikliklər saxlanılmayıb. Bağlansın?')) e.preventDefault(); });
  return dlgEdit;
}
function blockRow(b) {
  return `<div class="im-blk"><input class="bh" placeholder="Başlıq (məs. Proqram haqqında)" maxlength="120" value="${esc(b.h)}"><textarea class="bt" rows="4" maxlength="4000" placeholder="Mətn. Siyahı üçün sətri • ilə başlayın.">${esc(b.t)}</textarea><button type="button" class="im-rm" data-rm aria-label="Bloku sil">✕</button></div>`;
}
const sinaqRow = x => `<div class="im-xr"><input class="xp" maxlength="20" placeholder="Qiymət (məs. 10)" value="${esc(x.price)}" aria-label="Qiymət"><input class="xd" type="date" value="${esc(x.date)}" aria-label="Tarix"><button type="button" class="im-rm2" data-rmx aria-label="Sınağı sil">✕</button></div>`;
const catRow = c => `<div class="im-cat"><div class="im-cath"><input class="cn" maxlength="24" placeholder="Kateqoriya (məs. BB)" value="${esc(c.name)}" aria-label="Kateqoriya adı"><button type="button" class="im-rm2" data-rmcat aria-label="Kateqoriyanı sil">🗑</button></div><div class="im-xs">${c.items.map(sinaqRow).join('')}</div><button type="button" class="im-t sm" data-addx>＋ Sınaq</button></div>`;
function openEditor(id) {
  const isNew = !id, it = isNew ? normItem({ id: newId(), title: '', info: [], ex: {}, home: false }) : S.list.find(p => p.id === id); if (!it) return;
  const d = editorDialog(); let cover = it.cover, icon = it.icon;
  const icons = Object.keys(ICONS).map(k => `<button type="button" class="im-ico${k === icon ? ' on' : ''}" data-ico="${k}" title="${esc(ICONS[k])}" aria-label="${esc(ICONS[k])}"><svg aria-hidden="true"><use href="#i-${k}"/></svg></button>`).join('');
  d.dataset.dirty = '0';
  d.innerHTML = `<form class="im-ed" novalidate>
    <header><h3 id="imEdT">${isNew ? 'Yeni istiqamət' : 'İstiqaməti redaktə et'}</h3><button type="button" class="im-x" data-x aria-label="Bağla">✕</button></header>
    <div class="im-edb">
      <label>Ad *<input name="title" maxlength="90" required value="${esc(it.title)}" placeholder="Məs. Dövlət qulluğu"></label>
      <label>Qısa təsvir<textarea name="sub" rows="2" maxlength="260" placeholder="Kartda görünən 1-2 cümlə">${esc(it.sub)}</textarea></label>
      <label>Etiket<input name="tag" maxlength="32" value="${esc(it.tag)}" placeholder="İstiqamət (boş qalsa belə yazılır)"></label>
      <div class="im-f"><span>Qapaq şəkli</span>
        <div class="im-cvp"><div class="im-prev${cover ? ' has' : ''}" id="imPrev"${cover ? ` style="background-image:url('${esc(cover)}')"` : ''}></div>
          <div class="im-cvb"><button type="button" class="im-t" data-pick>🖼 Şəkil seç</button><button type="button" class="im-t dg" data-nocv${cover ? '' : ' hidden'}>Şəkli sil</button><small id="imCvMsg">JPG / PNG, tövsiyə: 16:10 nisbət. Şəkil avtomatik kiçildilir.</small></div></div></div>
      <div class="im-f"><span>İkon <small>(qapaq şəkli olmayanda göstərilir)</small></span><div class="im-icons">${icons}</div></div>
      <div class="im-f"><span>Ətraflı məlumat blokları</span><div id="imBlks">${it.info.map(blockRow).join('')}</div><button type="button" class="im-t" data-addblk>＋ Blok əlavə et</button></div>
      <fieldset class="im-ex"><legend>Sınaq imtahanına qeydiyyat</legend>
        <label class="im-sw lg"><input type="checkbox" name="exon"${it.ex.on ? ' checked' : ''}><i></i><span>Qeydiyyat aktivdir <small>(saytda "Sınaq imtahanına yazıl" düyməsi görünür)</small></span></label>
        <div class="im-two"><label>Sınaq tarixi<input type="date" name="exdate" value="${esc(it.ex.date)}"></label><label>Qeydiyyat bitmə tarixi<input type="date" name="exuntil" value="${esc(it.ex.until)}"></label></div>
        <label>Qeyd / şərtlər<input name="exnote" maxlength="200" value="${esc(it.ex.note)}" placeholder="Məs. İştirak haqqı, yer, vaxt"></label>
        <small>Bitmə tarixi keçəndə qeydiyyat avtomatik bağlanır.</small>
        <div class="im-f"><span>Kateqoriyalar və sınaqlar <small>(məs. BB, BA, AB, AC – hər kateqoriyada sınaqlar avtomatik 1, 2, 3… nömrələnir)</small></span>
          <div id="imCats">${it.ex.cats.map(catRow).join('')}</div><button type="button" class="im-t" data-addcat>＋ Kateqoriya əlavə et</button></div></fieldset>
      <label class="im-sw"><input type="checkbox" name="exam"${it.exam ? ' checked' : ''}><i></i><span>İmtahan bölməsində göstər</span></label>
      <label class="im-sw"><input type="checkbox" name="home"${it.home ? ' checked' : ''}><i></i><span>Ana səhifə karuselində göstər <small>(söndürülsə yalnız İmtahan bölməsində görünür)</small></span></label>
      <label class="im-sw"><input type="checkbox" name="hidden"${it.hidden ? ' checked' : ''}><i></i><span>Gizli saxla <small>(yalnız admin görür)</small></span></label>
      <p class="im-err" id="imErr" role="alert"></p>
    </div>
    <footer><button type="button" class="im-t" data-x>Ləğv et</button><button type="submit" class="im-t pri" id="imSave">Saxla</button></footer></form>`;
  const f = d.querySelector('form'), dirty = () => { d.dataset.dirty = '1'; };
  f.addEventListener('input', dirty); f.addEventListener('change', dirty);
  const setPrev = () => {
    const p = d.querySelector('#imPrev'); p.classList.toggle('has', !!cover); p.style.backgroundImage = cover ? `url('${cover.replace(/'/g, '%27')}')` : '';
    d.querySelector('[data-nocv]').hidden = !cover;
  };
  f.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-x]')) { if (d.dataset.dirty !== '1' || confirm('Dəyişikliklər saxlanılmayıb. Bağlansın?')) d.close(); return; }
    const ico = t.closest('[data-ico]'); if (ico) { icon = ico.dataset.ico; d.querySelectorAll('.im-ico').forEach(b => b.classList.toggle('on', b === ico)); dirty(); return; }
    if (t.closest('[data-addblk]')) { d.querySelector('#imBlks').insertAdjacentHTML('beforeend', blockRow({ h: '', t: '' })); dirty(); const l = d.querySelectorAll('.bh'); l[l.length - 1].focus(); return; }
    if (t.closest('[data-addcat]')) { d.querySelector('#imCats').insertAdjacentHTML('beforeend', catRow({ name: '', items: [{ price: '', date: '' }] })); dirty(); const l = d.querySelectorAll('.cn'); l[l.length - 1].focus(); return; }
    const ax = t.closest('[data-addx]'); if (ax) { ax.previousElementSibling.insertAdjacentHTML('beforeend', sinaqRow({ price: '', date: '' })); dirty(); return; }
    const rx = t.closest('[data-rmx]'); if (rx) { rx.closest('.im-xr').remove(); dirty(); return; }
    const rc = t.closest('[data-rmcat]'); if (rc) { rc.closest('.im-cat').remove(); dirty(); return; }
    const rm = t.closest('[data-rm]'); if (rm) { rm.closest('.im-blk').remove(); dirty(); return; }
    if (t.closest('[data-nocv]')) { cover = ''; setPrev(); dirty(); return; }
    if (t.closest('[data-pick]')) {
      const fl = await chooseImage(); if (!fl) return; const m = d.querySelector('#imCvMsg'); m.textContent = 'Şəkil yüklənir…';
      try { cover = await uploadCover(fl); setPrev(); dirty(); m.textContent = 'Şəkil əlavə olundu. "Saxla" düyməsinə basın.'; }
      catch (x) { console.error(x); m.textContent = x.message === 'too-big' ? 'Şəkil çox böyükdür (maks. 25 MB).' : 'Şəkil yüklənmədi. Başqa şəkil seçin.'; }
    }
  });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const err = d.querySelector('#imErr'), fd = new FormData(f); err.textContent = '';
    const title = str(fd.get('title'), 90);
    if (title.length < 2) { err.textContent = 'İstiqamətin adını yazın.'; f.title.focus(); return; }
    const exon = fd.get('exon') === 'on', exdate = isoOk(fd.get('exdate')), exuntil = isoOk(fd.get('exuntil'));
    if (exdate && exuntil && exuntil > exdate) { err.textContent = 'Qeydiyyat bitmə tarixi sınaq tarixindən sonra ola bilməz.'; return; }
    const upd = normItem({
      id: it.id, title, sub: fd.get('sub'), tag: fd.get('tag'), icon, cover, hidden: fd.get('hidden') === 'on', home: fd.get('home') === 'on', exam: fd.get('exam') === 'on',
      info: [...d.querySelectorAll('.im-blk')].map(r => ({ h: r.querySelector('.bh').value, t: r.querySelector('.bt').value })),
      ex: { on: exon, date: exdate, until: exuntil, note: fd.get('exnote'),
        cats: [...d.querySelectorAll('.im-cat')].map(r => ({ name: r.querySelector('.cn').value, items: [...r.querySelectorAll('.im-xr')].map(q => ({ price: q.querySelector('.xp').value, date: q.querySelector('.xd').value })) })) }
    });
    const btn = d.querySelector('#imSave'); btn.disabled = true; btn.textContent = 'Saxlanılır…';
    const ok = await mutate(doc => { const i = doc.list.findIndex(p => p.id === upd.id); if (i < 0) doc.list.push(upd); else doc.list[i] = upd; }, isNew ? 'İstiqamət əlavə olundu ✓' : 'Saxlanıldı ✓');
    btn.disabled = false; btn.textContent = 'Saxla';
    if (ok) { d.dataset.dirty = '0'; d.close(); S.curId = upd.id; render(); }
  });
  d.showModal(); setTimeout(() => { const t = f.title; if (t) t.focus(); }, 40);
}
/* ---------- admin: istiqamətlərin siyahı ilə idarəsi (ad dəyiş / əlavə et / gizlət / sil / sırala) ---------- */
function openDirs() {
  const d = editorDialog(); d.dataset.dirty = '0';
  const rows = panelList().map(x => ({ id: x.id, title: x.title, hidden: !!x.hidden, del: false, isNew: false, cur: x.id === S.dir }));
  const rowHtml = (r, i) => `<div class="im-mg${r.del ? ' del' : ''}${r.hidden ? ' hid' : ''}${r.cur ? ' cur' : ''}" data-i="${i}">
      <input class="mt" maxlength="90" value="${esc(r.title)}" aria-label="İstiqamətin adı" placeholder="İstiqamətin adı"${r.del ? ' disabled' : ''}>
      <span class="mb"><button type="button" class="im-ib" data-mv="-1" title="Yuxarı" aria-label="Yuxarı"${i === 0 ? ' disabled' : ''}>↑</button>
      <button type="button" class="im-ib" data-mv="1" title="Aşağı" aria-label="Aşağı"${i === rows.length - 1 ? ' disabled' : ''}>↓</button>
      <button type="button" class="im-ib" data-hd title="${r.hidden ? 'Göstər' : 'Gizlət'}" aria-label="${r.hidden ? 'Göstər' : 'Gizlət'}">${r.hidden ? '🙈' : '👁'}</button>
      <button type="button" class="im-ib dg" data-dl title="${r.del ? 'Geri qaytar' : 'Sil'}" aria-label="${r.del ? 'Geri qaytar' : 'Sil'}">${r.del ? '↩' : '🗑'}</button></span>
      ${r.hidden && !r.del ? '<small>Gizlidir – yalnız admin görür</small>' : ''}${r.del ? '<small>Saxlayanda silinəcək</small>' : ''}${r.isNew && !r.del ? '<small>Yeni – saxlayanda əlavə olunacaq</small>' : ''}</div>`;
  const draw = () => {
    d.querySelector('#imMg').innerHTML = rows.length ? rows.map(rowHtml).join('') : '<p class="im-mgE">İstiqamət yoxdur. Aşağıdan əlavə edin.</p>';
  };
  d.innerHTML = `<form class="im-ed" novalidate>
    <header><h3 id="imEdT">İstiqaməti redaktə et</h3><button type="button" class="im-x" data-x aria-label="Bağla">✕</button></header>
    <div class="im-edb"><p class="im-mgH">Adı birbaşa dəyişin, 👁 ilə gizlədin, 🗑 ilə silin, ↑↓ ilə sıralayın. Dəyişikliklər <b>Saxla</b> düyməsi ilə tətbiq olunur.</p>
      <div id="imMg" class="im-mgl"></div>
      <div class="im-mga"><input id="imMgN" maxlength="90" placeholder="Yeni istiqamətin adı (məs. Dövlət qulluğu)" aria-label="Yeni istiqamət"><button type="button" class="im-t pri" data-mgadd>＋ Əlavə et</button></div>
      <p class="im-err" id="imErr" role="alert"></p></div>
    <footer><button type="button" class="im-t" data-x>Ləğv et</button><button type="submit" class="im-t pri" id="imSave">Saxla</button></footer></form>`;
  draw();
  const f = d.querySelector('form'), dirty = () => { d.dataset.dirty = '1'; }, err = d.querySelector('#imErr');
  const addNew = () => {
    const inp = d.querySelector('#imMgN'), t = str(inp.value, 90);
    if (t.length < 2) { err.textContent = 'Yeni istiqamətin adını yazın.'; inp.focus(); return; }
    if (rows.some(r => !r.del && r.title.trim().toLowerCase() === t.toLowerCase())) { err.textContent = 'Bu adda istiqamət artıq var.'; return; }
    err.textContent = ''; rows.push({ id: newId(), title: t, hidden: false, del: false, isNew: true, cur: false }); inp.value = ''; dirty(); draw();
    const l = d.querySelector('#imMg'); l.scrollTop = l.scrollHeight;
  };
  f.addEventListener('input', e => { const r = e.target.closest('.im-mg'); if (r && e.target.classList.contains('mt')) { rows[+r.dataset.i].title = e.target.value; dirty(); } });
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'imMgN') { e.preventDefault(); addNew(); } });
  f.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-x]')) { if (d.dataset.dirty !== '1' || confirm('Dəyişikliklər saxlanılmayıb. Bağlansın?')) d.close(); return; }
    if (t.closest('[data-mgadd]')) { addNew(); return; }
    const row = t.closest('.im-mg'); if (!row) return; const i = +row.dataset.i, r = rows[i];
    const mv = t.closest('[data-mv]');
    if (mv) { const j = i + +mv.dataset.mv; if (j >= 0 && j < rows.length) { [rows[i], rows[j]] = [rows[j], rows[i]]; dirty(); draw(); } return; }
    if (t.closest('[data-hd]')) { r.hidden = !r.hidden; dirty(); draw(); return; }
    if (t.closest('[data-dl]')) { if (r.isNew) rows.splice(i, 1); else r.del = !r.del; dirty(); draw(); }
  });
  f.addEventListener('submit', async e => {
    e.preventDefault(); err.textContent = '';
    const live = rows.filter(r => !r.del);
    if (live.some(r => str(r.title, 90).length < 2)) { err.textContent = 'Hər istiqamətin adı ən azı 2 simvol olmalıdır.'; return; }
    const delN = rows.filter(r => r.del && !r.isNew).length;
    if (delN && !confirm(delN + ' istiqamət silinəcək. Bu əməliyyat geri qaytarılmır. Davam edilsin?')) return;
    const btn = d.querySelector('#imSave'); btn.disabled = true; btn.textContent = 'Saxlanılır…';
    const ok = await mutate(doc => {
      const delIds = new Set(rows.filter(r => r.del && !r.isNew).map(r => r.id));
      doc.list = doc.list.filter(p => !delIds.has(p.id));
      const keep = live.filter(r => !r.isNew), byId = new Map(doc.list.map(p => [p.id, p]));
      keep.forEach(r => { const p = byId.get(r.id); if (p) { p.title = str(r.title, 90); p.hidden = r.hidden; } });
      const slots = []; doc.list.forEach((p, i) => { if (keep.some(r => r.id === p.id)) slots.push(i); });
      keep.forEach((r, k) => { const p = byId.get(r.id); if (p && slots[k] != null) doc.list[slots[k]] = p; });
      live.filter(r => r.isNew).forEach(r => doc.list.push(normItem({ id: r.id, title: r.title, hidden: r.hidden, home: false, exam: true, info: [], ex: {} })));
    }, 'İstiqamətlər saxlanıldı ✓');
    btn.disabled = false; btn.textContent = 'Saxla';
    if (ok) { d.dataset.dirty = '0'; d.close(); render(); }
  });
  d.showModal();
}
function openHead() {
  const d = editorDialog(); d.dataset.dirty = '0';
  d.innerHTML = `<form class="im-ed sm" novalidate><header><h3 id="imEdT">Səhifə başlığı</h3><button type="button" class="im-x" data-x aria-label="Bağla">✕</button></header>
    <div class="im-edb"><label>Başlıq<input name="title" maxlength="80" value="${esc(S.title)}"></label>
    <label>Alt mətn<textarea name="subtitle" rows="3" maxlength="300">${esc(S.subtitle)}</textarea></label><p class="im-err" id="imErr" role="alert"></p></div>
    <footer><button type="button" class="im-t" data-x>Ləğv et</button><button type="submit" class="im-t pri">Saxla</button></footer></form>`;
  const f = d.querySelector('form');
  f.addEventListener('click', e => { if (e.target.closest('[data-x]')) d.close(); });
  f.addEventListener('submit', async e => {
    e.preventDefault(); const t = str(f.title.value, 80), s = str(f.subtitle.value, 300);
    if (!t) { d.querySelector('#imErr').textContent = 'Başlıq boş ola bilməz.'; return; }
    if (await mutate(doc => { doc.title = t; doc.subtitle = s || DEF_SUB; }, 'Başlıq saxlanıldı ✓')) d.close();
  });
  d.showModal(); setTimeout(() => f.title.focus(), 40);
}

/* ---------- klik idarəsi ---------- */
async function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, id = b.dataset.id, it = id && S.list.find(p => p.id === id);
  if (act === 'extoggle') return;                                   // "change" hadisəsində işlənir
  switch (act) {
    case 'back': history.length > 1 && location.hash === '#imtahan' && history.state && history.state.im ? history.back() : closeView(); break;
    case 'prev': go(-1); break;
    case 'next': go(1); break;
    case 'dot': { const x = hv()[+b.dataset.i]; if (x) setCur(x.id); break; }
    case 'tab': S.dir = id; S.cat = null; renderPanel(); break;
    case 'cat': S.cat = +b.dataset.i; renderPanel(); { const sc = root.querySelector('.im-scroll'); if (sc) sc.scrollTop = 0; } break;
    case 'catback': S.cat = null; renderPanel(); break;
    case 'sreg': if (it) openExamReg(it, +b.dataset.c, +b.dataset.n); break;
    case 'reg': if (it) openRegister(it, false); break;
    case 'exreg': if (it) openPanel(it.id); break;
    case 'info': if (it) openInfo(it); break;
    case 'add': openEditor(null); break;
    case 'head': openHead(); break;
    case 'dirs': openDirs(); break;
    case 'edit': if (it) openEditor(id); break;
    case 'cover': if (it) pickCover(id); break;
    case 'hide': if (it) await mutate(d => { const x = d.list.find(p => p.id === id); if (x) x.hidden = !x.hidden; }, it.hidden ? 'İstiqamət göstərilir ✓' : 'İstiqamət gizlədildi ✓'); break;
    case 'left': case 'right': if (it) await mutate(d => {
      const vis = d.list.filter(p => S.admin || !p.hidden), i = d.list.findIndex(p => p.id === id), j = d.list.findIndex(p => p.id === (vis[vis.findIndex(p => p.id === id) + (act === 'left' ? -1 : 1)] || {}).id);
      if (i >= 0 && j >= 0) { const [m] = d.list.splice(i, 1); d.list.splice(j, 0, m); }
    }, 'Sıra dəyişdi ✓'); break;
    case 'del': if (it && confirm('"' + it.title + '" istiqaməti silinsin? Bu əməliyyat geri qaytarılmır.')) await mutate(d => { d.list = d.list.filter(p => p.id !== id); }, 'Silindi ✓'); break;
  }
}
document.addEventListener('change', e => {                           // sınaq qeydiyyatını bir kliklə aç/bağla
  const c = e.target.closest && e.target.closest('input[data-act="extoggle"]'); if (!c || !((home && home.contains(c)) || (root && root.contains(c)))) return;
  const id = c.dataset.id, on = c.checked; c.disabled = true;
  mutate(d => { const x = d.list.find(p => p.id === id); if (x) x.ex.on = on; }, on ? 'Sınaq qeydiyyatı aktiv edildi ✓' : 'Sınaq qeydiyyatı bağlandı ✓').then(ok => { if (!ok) render(); });
});

/* ---------- menyu, hash və klaviatura ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="#imtahan"]');
  if (a) { e.preventDefault(); e.stopImmediatePropagation(); const m = document.getElementById('menu'); if (m) m.classList.remove('open'); if (!S.open) openView(true); return; }
  if (S.open && e.target.closest('a[href^="#"]') && !e.target.closest('#imtahanView')) closeView();   // başqa bölməyə keçid
}, true);
addEventListener('hashchange', () => { if (location.hash === '#imtahan') { if (!S.open) openView(false); } else if (S.open) closeView(true); });
addEventListener('popstate', () => { if (location.hash !== '#imtahan' && S.open) closeView(true); });
addEventListener('resize', place);
addEventListener('scroll', () => { if (S.open) place(); }, { passive: true });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.open && !document.querySelector('dialog[open]')) { if (location.hash === '#imtahan' && history.state && history.state.im) history.back(); else closeView(); } });
document.addEventListener('visibilitychange', autoplay);

function ensureHomeWhenReady() {
  const init = () => { ensureHome(); if (!S.loaded) load(); else renderHome(); autoplay(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}
/* ---------- mənbələr: sayt məlumatı və admin rejimi ---------- */
window.addEventListener('rare:site', load);
window.addEventListener('rare:role', e => {
  const was = S.admin; S.admin = !!(e.detail && e.detail.on); S.sb = (e.detail && e.detail.sb) || S.sb;
  if (S.admin !== was) { if (!hv().some(x => x.id === S.curId)) S.curId = hv()[0] ? hv()[0].id : null; render(); }
});
if (window.RARE_ADMIN) { S.admin = !!window.RARE_ADMIN.on; S.sb = window.RARE_ADMIN.sb || null; }
ensureHomeWhenReady();
if (window.RARE_DOCS) load();
if (location.hash === '#imtahan') { const go0 = () => openView(false); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go0); else go0(); }
window.RARE_IMTAHAN = { open: id => id ? openPanel(id) : openView(true), close: () => closeView() };
