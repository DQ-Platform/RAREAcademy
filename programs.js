/* RARE Academy – istiqamətlər: kartlar, menyu, qeydiyyat siyahısı və ətraflı məlumat pəncərəsi.
   Saxlanılan sənəd (site cədvəli, doc="programs"): { list:[{id,title,sub,icon,info:[{h,t}]}] } */
export const ICONS = { landmark: 'Dövlət', shield: 'Qalxan', scale: 'Qanun', globe: 'Qlobus', cap: 'Təhsil', award: 'Mükafat', book: 'Kitab', lang: 'Dil', crown: 'Şahmat', users: 'İnsanlar', monitor: 'Kompüter', chart: 'Statistika', file: 'Sənəd', brain: 'Məntiq', route: 'Yol', trophy: 'Kubok', headset: 'Dəstək' };
export const state = { list: [], editing: false, onChange: null };

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const okImg = u => typeof u === 'string' && /^(https:\/\/|data:image\/)/.test(u);
const svg = id => `<svg><use href="#i-${ICONS[id] ? id : 'book'}"/></svg>`;
export const DAYS = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
export const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* Standart istiqamətləri hazırkı HTML-dən oxuyur (bir dəfə, DOM dəyişməzdən əvvəl) */
let seed = null;
export function seedFromDom() {
  if (seed) return seed;
  seed = [...document.querySelectorAll('.cards .card')].map((c, i) => ({
    id: 'd' + i, title: (c.querySelector('b') || {}).textContent || '', sub: (c.querySelector('small') || {}).textContent || '',
    icon: ((c.querySelector('.ct use') || {}).getAttribute && c.querySelector('.ct use').getAttribute('href') || '#i-book').replace('#i-', ''), info: []
  }));
  return seed;
}
export function setList(list) { state.list = Array.isArray(list) && list.length ? list : seedFromDom().map(p => ({ ...p })); }

export function renderCards() {
  const ul = document.querySelector('.cards'); if (!ul) return;
  ul.innerHTML = state.list.map(p => `<li><button type="button" class="card" data-pid="${esc(p.id)}"><em class="ct${okImg(p.cover) ? ' has-cover' : ''}" aria-hidden="true"${okImg(p.cover) ? ` style="background-image:url('${esc(p.cover)}')"` : ''}>${svg(p.icon)}</em><span><b>${esc(p.title)}</b><small>${esc(p.sub)}</small></span><i><svg><use href="#i-arrow"/></svg></i></button></li>`).join('');
  ul.querySelectorAll('li').forEach(li => li.classList.add('rv', 'in'));
}
export function renderMenu() {
  const dd = [...document.querySelectorAll('.menu .dd')].find(d => /İstiqamətlər/.test((d.querySelector('button') || {}).textContent || '')); if (!dd) return;
  const sub = dd.querySelector('.sub'); if (!sub) return;
  sub.innerHTML = state.list.map(p => `<li><a href="#programs" data-pid="${esc(p.id)}">${esc(p.title)}</a></li>`).join('') + '<li><a href="#programs">Bütün istiqamətlər</a></li>';
}
export function syncSelects() {
  ['program', 'confirmProgram'].forEach(id => {
    const sel = document.getElementById(id); if (!sel) return; const cur = sel.value;
    sel.replaceChildren(new Option('Seçin', '')); state.list.forEach(p => sel.append(new Option(p.title, p.title)));
    sel.value = [...sel.options].some(o => o.value === cur) ? cur : '';
  });
}
export function renderAll() { renderCards(); renderMenu(); syncSelects(); }

/* ---- Ətraflı məlumat pəncərəsi ---- */
function dlg() {
  let d = document.getElementById('pdlg'); if (d) return d;
  d = document.createElement('dialog'); d.id = 'pdlg'; d.setAttribute('aria-labelledby', 'pdTitle');
  d.innerHTML = '<div class="dlg pd"><button class="x" type="button" data-close aria-label="Bağla"><svg><use href="#i-x"/></svg></button><div id="pdBody"></div></div>';
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  document.body.append(d); return d;
}
export const find = id => state.list.find(p => p.id === id);
export function renderDetail(p) {
  const body = document.getElementById('pdBody');
  const blocks = (p.info || []).filter(b => (b.h || '').trim() || (b.t || '').trim());
  const sch = (p.schedule || []).filter(r => (r.d || '').trim() || (r.t || '').trim() || (r.n || '').trim());
  const poster = okImg(p.poster) ? `<img class="pd-poster" src="${esc(p.poster)}" alt="${esc(p.title)} posteri">` : '';
  const schHtml = sch.length ? `<section><h4>Dərs cədvəli</h4><div class="pd-sch"><table><thead><tr><th>Gün</th><th>Vaxt</th><th>Mövzu / müəllim</th></tr></thead><tbody>${sch.map(r => `<tr><td>${esc(r.d)}</td><td>${esc(r.t)}</td><td>${esc(r.n)}</td></tr>`).join('')}</tbody></table></div></section>` : '';
  body.innerHTML = `<div class="pd-head${okImg(p.cover) ? ' has-cover' : ''}"${okImg(p.cover) ? ` style="background-image:linear-gradient(180deg,#0A1A3A55,#0A1A3Ad9),url('${esc(p.cover)}')"` : ''}><span class="pd-ic">${svg(p.icon)}</span><div><h3 id="pdTitle">${esc(p.title)}</h3><p>${esc(p.sub)}</p></div></div>
    <div class="pd-blocks">${poster}${blocks.length || poster || schHtml ? blocks.map(b => `<section>${b.h ? `<h4>${esc(b.h)}</h4>` : ''}${b.t ? `<p>${esc(b.t).replace(/\n/g, '<br>')}</p>` : ''}</section>`).join('') + schHtml : '<p class="pd-empty">Ətraflı məlumat tezliklə əlavə olunacaq.</p>'}</div>
    <div class="pd-act"><button class="btn green big" type="button" id="pdReg">Qeydiyyatdan keç<svg class="ic-s"><use href="#i-arrow"/></svg></button></div>`;
  body.querySelector('#pdReg').onclick = () => {
    const sel = document.getElementById('program'); if (sel) sel.value = p.title;
    dlg().close(); const b = document.querySelector('[data-open="register"]'); if (b) b.click();
  };
  if (state.editing && window.RARE_EDITOR && window.RARE_EDITOR.decorateDetail) window.RARE_EDITOR.decorateDetail(body, p);
}
export function openProgram(id) {
  const p = find(id); if (!p) return;
  const d = dlg(); renderDetail(p); if (!d.open) d.showModal();
}
/* Kartlara və menyudakı istiqamət linklərinə klik (kapturda: köhnə "qeydiyyat" açan işləyiciləri əvəz edir) */
let bound = false;
export function bind() {
  if (bound) return; bound = true;
  document.addEventListener('click', e => {
    const t = e.target.closest('.card[data-pid], a[data-pid]'); if (!t) return;
    if (window.RARE_EDITOR && window.RARE_EDITOR.cardClick && state.editing && window.RARE_EDITOR.cardClick(e, t)) return;
    e.preventDefault(); e.stopImmediatePropagation();
    openProgram(t.dataset.pid);
    const m = document.getElementById('menu'); if (m) m.classList.remove('open');
  }, true);
}
