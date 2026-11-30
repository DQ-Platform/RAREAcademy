/* RARE Academy – saytın redaktə olunan elementləri: açarlar, tətbiq, təmizləmə.
   Saxlanılan sənəd (site cədvəli, doc="edits"): { t:{açar:mətn}, h:{açar:html}, i:{açar:şəkil url}, x:{açar:1} }  */
const TEXT_SEL = '.topbar a, .nav .menu a, .nav .menu .dd>button, main h1, main h2, main h3, main p, main small, main b, main li, main .btn, main .pill, main .eyebrow, footer h4, footer p, footer a, footer span, footer em';
const SKIP = '#slideTitle, #slideText, #acctMenu, #acctIn, #adminLi, #year, #timer, #newsMsg, dialog, .cards, .annc, [data-ui], script, style, .sub, .progress, .totop';
const IMG_SEL = '.nav img, main img, footer img, .hero-bg';
const ALLOWED = new Set(['EM', 'BR', 'B', 'STRONG', 'I']);
/* Mətn açarları (e0, e1…) səhifədəki sıraya görə yaranır. Səhifə quruluşu dəyişəndə versiyanı artırın:
   köhnə versiyalı mətn redaktələri yeni səhifəyə səhv elementə düşməsin deyə tətbiq edilmir (şəkillər dəyişmir). */
export const EDITS_VERSION = 2;

export const hasOwnText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());

/* HTML-i yalnız em/br/b/strong/i saxlayaraq təmizləyir */
export function sanitize(html) {
  const doc = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html');
  const walk = n => {
    [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1 || !ALLOWED.has(c.tagName)) { c.replaceWith(document.createTextNode(c.textContent || '')); return; }
      [...c.attributes].forEach(a => c.removeAttribute(a.name)); walk(c);
    });
  };
  walk(doc.body); return doc.body.innerHTML;
}

/* Səhifədəki redaktə oluna bilən elementləri sabit açarlarla toplayır (DOM dəyişməzdən ƏVVƏL çağırılmalıdır). */
let cache = null;
export function collect() {
  if (cache) return cache;
  const texts = [], imgs = []; let i = 0;
  document.querySelectorAll(TEXT_SEL).forEach(el => {
    if (el.closest(SKIP) || !hasOwnText(el)) return;
    const key = el.dataset.cms || 'e' + i; i++;
    el.dataset.ek = key; texts.push({ key, el });
  });
  let j = 0;
  document.querySelectorAll(IMG_SEL).forEach(el => { if (el.closest('dialog')) return; const key = 'img' + j++; el.dataset.ei = key; imgs.push({ key, el }); });
  return (cache = { texts, imgs });
}

export function setText(el, str) {
  const nodes = [...el.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
  if (nodes.length) { nodes[0].textContent = str; nodes.slice(1).forEach(n => n.remove()); } else el.append(str);
}
export function setImage(el, url) {
  if (el.tagName === 'IMG') { el.src = url; el.removeAttribute('srcset'); } else el.style.backgroundImage = 'url("' + String(url).replace(/"/g, '%22') + '")';
}
/* Rəqəm göstəricilərində (data-n) animasiya köhnə elementi saxladığı üçün onu klonla əvəz edirik */
function setStat(el, str) {
  const m = String(str).match(/^([\d.\s]+)(\D*)$/); const c = el.cloneNode(false);
  if (m) { c.dataset.n = m[1].replace(/\D/g, ''); c.dataset.s = m[2].trim(); } else delete c.dataset.n;
  c.textContent = str; el.replaceWith(c); return c;
}
export function applyOne(el, kind, v) {
  if (kind === 'h') el.innerHTML = sanitize(v);
  else if (el.dataset.n !== undefined) setStat(el, v);
  else setText(el, v);
}
export function applyEdits(ed) {
  if (!ed || typeof ed !== 'object') return;
  const { texts, imgs } = collect();
  const textsOk = ed.v === EDITS_VERSION;
  texts.forEach(({ key, el }) => {
    if (!textsOk) return;
    if (ed.x && ed.x[key]) { el.remove(); return; }
    if (ed.h && typeof ed.h[key] === 'string') applyOne(el, 'h', ed.h[key]);
    else if (ed.t && typeof ed.t[key] === 'string') applyOne(el, 't', ed.t[key]);
  });
  imgs.forEach(({ key, el }) => { const u = ed.i && ed.i[key]; if (typeof u === 'string' && /^(https:\/\/|data:image\/)/.test(u)) setImage(el, u); });
}
