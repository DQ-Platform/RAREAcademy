/* RARE Academy – əlaqə vasitələri (telefon, WhatsApp, e-poçt). Admin panelindən (📞 Əlaqə) idarə olunur:
   site cədvəli, doc="settings" → contacts:[{id,type:'phone'|'whatsapp'|'email',label,value,active,main}], waTemplate.
   Qeydiyyatdan sonra hazır mesaj əsas WhatsApp nömrəsinə yönləndirilir. */

export const DEFAULT_TEMPLATE = 'Salam! RARE Academy-yə qeydiyyatdan keçdim.\nAd: {ad}\nTelefon: {telefon}\nİstiqamət: {istiqamət}\nE-poçt: {email}\nÖdənişsiz sınaq dərsinə yazılmaq istəyirəm.';
const FALLBACK = [
  { id: 'p1', type: 'phone', label: '', value: '050 430 51 62', active: true },
  { id: 'w1', type: 'whatsapp', label: '', value: '+994 50 430 51 62', active: true, main: true },
  { id: 'e1', type: 'email', label: '', value: 'info@rareacademy.az', active: true }
];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const digits = v => String(v || '').replace(/\D/g, '');
/* 050…, 50…, 994… → 994XXXXXXXXX */
export const intl = v => { const d = digits(v); if (!d) return ''; if (d.startsWith('994')) return d; if (d.startsWith('0')) return '994' + d.slice(1); return d.length <= 9 ? '994' + d : d; };
export const phoneOk = v => digits(v).length >= 9;
export const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());

/* Cari vəziyyət (admin yazmayıbsa köhnə phone/whatsapp/email sahələrindən və ya standartdan) */
let C = build(null);
function build(st) {
  let list = st && Array.isArray(st.contacts) ? st.contacts : null;
  if (!list) {
    list = [];
    if (st && st.phone) list.push({ type: 'phone', value: st.phone, active: true });
    if (st && st.whatsapp) list.push({ type: 'whatsapp', value: st.whatsapp, active: true, main: true });
    if (st && st.email) list.push({ type: 'email', value: st.email, active: true });
    if (!list.length) list = FALLBACK;
  }
  const on = list.filter(c => c && c.active !== false && String(c.value || '').trim());
  const phones = on.filter(c => c.type === 'phone'), was = on.filter(c => c.type === 'whatsapp'), emails = on.filter(c => c.type === 'email');
  const main = was.find(c => c.main) || was[0] || null;
  return {
    list, phones, whatsapps: was, emails,
    phone: phones[0] ? phones[0].value : '', tel: phones[0] ? 'tel:+' + intl(phones[0].value) : '',
    wa: main ? intl(main.value) : '', email: emails[0] ? emails[0].value.trim() : '',
    template: (st && typeof st.waTemplate === 'string' && st.waTemplate.trim()) ? st.waTemplate : DEFAULT_TEMPLATE
  };
}
export const contacts = () => C;

/* Hazır mesaj: {ad} {telefon} {istiqamət} {email} */
export function waMessage(f) {
  const map = { ad: f.name, telefon: f.phone, 'istiqamət': f.program, email: f.email };
  return C.template.replace(/\{(ad|telefon|istiqamət|email)\}/gi, (_, k) => (map[k.toLowerCase()] || '—')).trim();
}
export const waUrl = (text, num) => { const n = num || C.wa; return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''; };

/* Saytın görünən hissələrini yeniləyir */
export function applyContacts(st) {
  C = build(st);
  window.RARE_CONTACTS = C;
  if (typeof CONFIG !== 'undefined') { if (C.wa) CONFIG.whatsappNumber = C.wa; if (C.email) CONFIG.contactEmail = C.email; }
  const label = c => (c.label ? `<span class="cl">${esc(c.label)}:</span> ` : '');
  const ic = n => `<svg class="ic-s"><use href="#i-${n}"/></svg>`;
  /* yuxarı zolaq */
  document.querySelectorAll('a[href^="tel:"]').forEach(a => {
    if (a.closest('#footContacts,#cbBtns')) return;
    if (!C.tel) { a.hidden = true; return; } a.hidden = false; a.href = C.tel;
    const t = [...a.childNodes].reverse().find(x => x.nodeType === 3 && x.textContent.trim()); if (t) t.textContent = C.phone;
  });
  /* "Sualınız var?" düymələri */
  const cb = document.getElementById('cbBtns');
  if (cb) {
    const chat = cb.querySelector('[data-chat-open]');
    cb.replaceChildren();
    cb.insertAdjacentHTML('beforeend',
      (C.tel ? `<a class="btn green" href="${esc(C.tel)}">${ic('phone')}Zəng et</a>` : '') +
      (C.wa ? `<a class="btn ghost" href="${esc(waUrl('Salam! RARE Academy ilə bağlı sualım var.'))}" target="_blank" rel="noopener noreferrer">${ic('chat')}WhatsApp</a>` : '') +
      (C.email ? `<a class="btn ghost" href="mailto:${esc(C.email)}">${ic('mail')}E-poçt yaz</a>` : ''));
    if (chat) cb.append(chat);
  }
  /* footer əlaqə sütunu */
  const fc = document.getElementById('footContacts');
  if (fc) {
    const head = fc.querySelector('h4'), addr = fc.querySelector('span');
    fc.replaceChildren(); if (head) fc.append(head);
    const rows = C.list.filter(c => c && c.active !== false && String(c.value || '').trim()).map(c => {
      if (c.type === 'phone') return `<a href="tel:+${intl(c.value)}">${ic('phone')}${label(c)}${esc(c.value)}</a>`;
      if (c.type === 'whatsapp') return `<a href="https://wa.me/${intl(c.value)}" target="_blank" rel="noopener noreferrer">${ic('chat')}${label(c) || '<span class="cl">WhatsApp:</span> '}${esc(c.value)}</a>`;
      return `<a href="mailto:${esc(c.value.trim())}">${ic('mail')}${label(c)}${esc(c.value.trim())}</a>`;
    });
    fc.insertAdjacentHTML('beforeend', rows.join(''));
    if (addr) fc.append(addr);
  }
  window.dispatchEvent(new CustomEvent('rare:contacts'));
}
