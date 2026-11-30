/* RARE Academy – admin paneli: 📞 Əlaqə vasitələri (telefon, WhatsApp, e-poçt) – əlavə et, dəyiş, söndür, sil.
   site cədvəli, doc="settings" → contacts, waTemplate (+ köhnə phone/whatsapp/email sahələri üçün uyğunluq). */
import { DEFAULT_TEMPLATE, phoneOk, emailOk, digits, intl } from './contacts.js';
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, a = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'value') n.value = v; else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); }
  for (const c of kids.flat()) n.append(c instanceof Node ? c : document.createTextNode(c == null ? '' : c));
  return n;
};
const say = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('show'), 3200); };
const TYPES = { phone: ['📞 Telefon', '050 430 51 62'], whatsapp: ['💬 WhatsApp', '+994 50 430 51 62'], email: ['✉️ E-poçt', 'info@rareacademy.az'] };
const uid = () => 'c' + Math.random().toString(36).slice(2, 8);
const DEFAULTS = [
  { id: 'p1', type: 'phone', label: '', value: '050 430 51 62', active: true },
  { id: 'w1', type: 'whatsapp', label: 'Qeydiyyat', value: '+994 50 430 51 62', active: true, main: true },
  { id: 'e1', type: 'email', label: '', value: 'info@rareacademy.az', active: true }
];
let started = false;
export function start(sb) {
  if (started) return; started = true;
  const box = $('#ctList'), tpl = $('#ctTpl'), prev = $('#ctPrev'); let settings = {}, list = [];
  const load = async () => {
    const r = await sb.from('site').select('data').eq('doc', 'settings').maybeSingle(); settings = (r.data && r.data.data) || {};
    list = Array.isArray(settings.contacts) ? settings.contacts.map(c => ({ ...c })) : legacy(settings);
    tpl.value = settings.waTemplate || DEFAULT_TEMPLATE; paint();
  };
  const legacy = s => { const o = []; if (s.phone) o.push({ id: uid(), type: 'phone', label: '', value: s.phone, active: true }); if (s.whatsapp) o.push({ id: uid(), type: 'whatsapp', label: '', value: s.whatsapp, active: true, main: true }); if (s.email) o.push({ id: uid(), type: 'email', label: '', value: s.email, active: true }); return o.length ? o : DEFAULTS.map(c => ({ ...c })); };

  function paint() {
    if (!list.some(c => c.type === 'whatsapp' && c.main)) { const w = list.find(c => c.type === 'whatsapp'); if (w) w.main = true; }
    box.replaceChildren(...(list.length ? list.map((c, i) => row(c, i)) : [h('div', { class: 'empty' }, 'Əlaqə vasitəsi yoxdur. Aşağıdakı düymələrlə əlavə edin.')]));
    const m = list.find(c => c.type === 'whatsapp' && c.main && c.active !== false && digits(c.value));
    prev.textContent = m ? `Qeydiyyatdan sonra hazır mesaj bu nömrəyə gedəcək: +${intl(m.value)}` : '⚠️ Aktiv WhatsApp nömrəsi yoxdur – qeydiyyatdan sonra mesaj yönləndirilməyəcək.';
    prev.classList.toggle('bad', !m);
  }
  function row(c, i) {
    const val = h('input', { value: c.value || '', placeholder: TYPES[c.type][1], 'aria-label': 'Nömrə / e-poçt', oninput: e => { c.value = e.target.value; } });
    const lab = h('input', { value: c.label || '', placeholder: 'Ad (məs. Qəbul, Müəllim)', maxlength: 30, 'aria-label': 'Ad', oninput: e => { c.label = e.target.value; } });
    const type = h('select', { 'aria-label': 'Növ', onchange: e => { c.type = e.target.value; if (c.type !== 'whatsapp') c.main = false; paint(); } }, ...Object.entries(TYPES).map(([k, v]) => h('option', { value: k }, v[0])));
    type.value = c.type;
    return h('div', { class: 'ct-row' + (c.active === false ? ' off' : '') },
      type, lab, val,
      h('label', { class: 'ct-sw', title: 'Saytda göstər' }, h('input', { type: 'checkbox', checked: c.active !== false, onchange: e => { c.active = e.target.checked; paint(); } }), h('span', {}), 'Aktiv'),
      c.type === 'whatsapp' ? h('label', { class: 'ct-main', title: 'Qeydiyyat mesajları bu nömrəyə gedir' }, h('input', { type: 'radio', name: 'ctMain', checked: !!c.main, onchange: () => { list.forEach(x => { x.main = x === c; }); paint(); } }), 'Əsas') : h('span', { class: 'ct-main' }),
      h('button', { class: 'btn red sm', type: 'button', title: 'Sil (ləğv et)', onclick: () => { if (!confirm('Bu əlaqə vasitəsi silinsin?')) return; list.splice(i, 1); paint(); } }, 'Sil'));
  }
  document.querySelectorAll('[data-addct]').forEach(b => b.addEventListener('click', () => {
    if (list.length >= 20) return say('Ən çox 20 əlaqə vasitəsi əlavə etmək olar.');
    list.push({ id: uid(), type: b.dataset.addct, label: '', value: '', active: true, main: false }); paint();
    const inp = box.querySelectorAll('.ct-row')[list.length - 1]; if (inp) { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); inp.querySelectorAll('input[type=text],input:not([type])')[1]?.focus(); }
  }));
  $('#ctReset').addEventListener('click', () => { if (confirm('Standart əlaqə vasitələri və mesaj şablonu bərpa edilsin? (Saxlamaq üçün ayrıca “Saxla” basın.)')) { list = DEFAULTS.map(c => ({ ...c })); tpl.value = DEFAULT_TEMPLATE; paint(); } });
  $('#ctSave').addEventListener('click', async () => {
    const clean = list.map(c => ({ id: c.id || uid(), type: c.type, label: (c.label || '').trim(), value: (c.value || '').trim(), active: c.active !== false, main: c.type === 'whatsapp' && !!c.main })).filter(c => c.value);
    const bad = clean.find(c => c.type === 'email' ? !emailOk(c.value) : !phoneOk(c.value));
    if (bad) return say(bad.type === 'email' ? `E-poçt düzgün deyil: ${bad.value}` : `Nömrə düzgün deyil: ${bad.value} (ən azı 9 rəqəm)`);
    if (clean.some(c => c.type === 'whatsapp') && !clean.some(c => c.type === 'whatsapp' && c.main)) clean.find(c => c.type === 'whatsapp').main = true;
    const on = t => clean.filter(c => c.active && c.type === t);
    const main = on('whatsapp').find(c => c.main) || on('whatsapp')[0];
    const merged = { ...settings, contacts: clean, waTemplate: tpl.value.trim() === DEFAULT_TEMPLATE ? '' : tpl.value.trim(),
      phone: on('phone')[0] ? on('phone')[0].value : '', whatsapp: main ? intl(main.value) : '', email: on('email')[0] ? on('email')[0].value : '' };
    const r = await sb.from('site').upsert({ doc: 'settings', data: merged, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
    if (r.error) return say('Saxlanılmadı: ' + (r.error.code || r.error.message));
    settings = merged; list = clean.map(c => ({ ...c })); paint(); say('Əlaqə vasitələri saxlanıldı ✓ Sayt yenilənəndə görünəcək.');
    if (window.__rareSettingsSync) window.__rareSettingsSync(merged);
  });
  $('#tab-contacts').addEventListener('rare:show', load); load();
}
