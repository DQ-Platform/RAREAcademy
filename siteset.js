/* RARE Academy – "Sayt tənzimləmələri" (admin: 🛠 Sayt tənzimləmələri) saytın üzərinə tətbiqi.
   site cədvəli, doc="settings" → siteSet: { ctaTitle, ctaText, slogan, address, copyright, quick:[{label,href,active}],
   socials:[{type,url,active}], legal:[{label,href,active}] }. Boş qalan sahə standart mətni saxlayır. */
export const SOCIAL_TYPES = {
  telegram: ['Telegram', 'tg'], instagram: ['Instagram', 'ig'], youtube: ['YouTube', 'yt'], whatsapp: ['WhatsApp', 'chat'],
  facebook: ['Facebook', 'f'], tiktok: ['TikTok', 'TT'], linkedin: ['LinkedIn', 'in'], x: ['X (Twitter)', 'X'], other: ['Digər', 'globe']
};
export const okHref = u => /^(https?:\/\/|mailto:|tel:|#|\/)/i.test(String(u || '').trim()) && !/^\s*javascript:/i.test(u);
export const okUrl = u => /^https?:\/\//i.test(String(u || '').trim());
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = t => {
  const d = SOCIAL_TYPES[t] || SOCIAL_TYPES.other, k = d[1];
  if (['tg', 'ig', 'yt', 'chat', 'globe'].includes(k)) return `<svg><use href="#i-${k}"/></svg>`;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="17" text-anchor="middle" font-family="Outfit,Arial,sans-serif" font-weight="800" font-size="${k.length > 1 ? 14 : 20}" fill="currentColor">${esc(k)}</text></svg>`;
};
const linkAttrs = h => /^(https?:)?\/\//i.test(h) ? ' target="_blank" rel="noopener noreferrer"' : '';
const text = (el, v) => { if (el && typeof v === 'string' && v.trim()) el.textContent = v.trim(); };

export function applySiteSet(st) {
  const c = st && st.siteSet; if (!c || typeof c !== 'object') return;
  /* "Nümunə suallar" bölməsi: admin paneldən gizlədilə bilər */
  document.documentElement.classList.toggle('qs-off', c.showQuestions === false);
  /* "Sualınız var?" zolağı */
  const cb = document.querySelector('.cband > div:first-child');
  if (cb) { text(cb.querySelector('h3'), c.ctaTitle); text(cb.querySelector('p'), c.ctaText); }
  /* footer: sloqan, ünvan */
  text(document.querySelector('.f-brand p'), c.slogan);
  if (typeof c.address === 'string' && c.address.trim()) {
    const a = document.querySelector('#footContacts > span');
    if (a) { const sv = a.querySelector('svg'); a.replaceChildren(); if (sv) a.append(sv); a.append(document.createTextNode(c.address.trim())); }
  }
  /* sürətli keçid */
  if (Array.isArray(c.quick)) {
    const nav = document.querySelector('nav[aria-label="Sürətli keçid"]');
    if (nav) {
      nav.querySelectorAll('a').forEach(a => a.remove());
      c.quick.filter(x => x && x.active !== false && x.label && okHref(x.href)).forEach(x => nav.insertAdjacentHTML('beforeend', `<a href="${esc(x.href.trim())}"${linkAttrs(x.href.trim())}>${esc(x.label)}</a>`));
    }
  }
  /* sosial şəbəkələr (siyahı varsa köhnə üç düymənin yerinə) */
  if (Array.isArray(c.socials)) {
    const soc = document.querySelector('.foot .soc');
    if (soc) {
      soc.replaceChildren();
      c.socials.filter(x => x && x.active !== false && okUrl(x.url)).forEach(x => {
        const nm = (SOCIAL_TYPES[x.type] || SOCIAL_TYPES.other)[0];
        soc.insertAdjacentHTML('beforeend', `<a href="${esc(x.url.trim())}" target="_blank" rel="noopener noreferrer" aria-label="${esc(x.label || nm)}" title="${esc(x.label || nm)}">${icon(x.type)}</a>`);
      });
    }
  }
  /* alt zolaq */
  const legal = document.querySelector('.legal');
  if (legal) {
    const spans = legal.querySelectorAll(':scope > span');
    if (typeof c.copyright === 'string' && c.copyright.trim() && spans[0]) spans[0].innerHTML = `&copy; <span id="year">${new Date().getFullYear()}</span> ${esc(c.copyright.trim())}`;
    if (Array.isArray(c.legal) && spans[1]) {
      const cookie = spans[1].querySelector('[data-cookie-settings]');
      const links = c.legal.filter(x => x && x.active !== false && x.label && okHref(x.href)).map(x => `<a href="${esc(x.href.trim())}"${linkAttrs(x.href.trim())}>${esc(x.label)}</a>`);
      spans[1].innerHTML = links.join(' | ') + (cookie ? (links.length ? ' | ' : '') + '<a href="#" data-cookie-settings>' + esc(cookie.textContent) + '</a>' : '');
    }
  }
}
