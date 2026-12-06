/* RARE Academy – admin paneli: 🛠 Sayt tənzimləmələri.
   Footer məlumatları, "Sualınız var?" mətni, sosial şəbəkə hesabları (istənilən sayda), sürətli keçid və alt zolaq linkləri.
   site cədvəli, doc="settings" → siteSet (siteset.js saytda tətbiq edir). */
import { SOCIAL_TYPES, okHref, okUrl } from './siteset.js';
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, a = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k === 'value') n.value = v; else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); }
  for (const c of kids.flat()) n.append(c instanceof Node ? c : document.createTextNode(c == null ? '' : c));
  return n;
};
const say = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('show'), 3200); };
const DEF = {
  quick: [['Ana səhifə', '#home'], ['Haqqımızda', '#about'], ['İstiqamətlər', '#programs'], ['Sınaqlar', '#exam'], ['Nəticələr', '#results'], ['Əlaqə', '#contact']].map(([label, href]) => ({ label, href, active: true })),
  legal: [{ label: 'İstifadə şərtləri', href: '#', active: true }, { label: 'Məxfilik siyasəti', href: '#', active: true }]
};
let started = false;
export function start(sb) {
  if (started || !$('#tab-siteset')) return; started = true;
  let settings = {}, quick = [], socials = [], legal = [];

  const load = async () => {
    const r = await sb.from('site').select('data').eq('doc', 'settings').maybeSingle(); settings = (r.data && r.data.data) || {};
    const c = settings.siteSet || {};
    $('#ss_ctaTitle').value = c.ctaTitle || ''; $('#ss_ctaText').value = c.ctaText || ''; $('#ss_slogan').value = c.slogan || '';
    $('#ss_address').value = c.address || ''; $('#ss_copyright').value = c.copyright || '';
    $('#ss_showQuestions').checked = c.showQuestions !== false;
    quick = (Array.isArray(c.quick) ? c.quick : DEF.quick).map(x => ({ ...x }));
    legal = (Array.isArray(c.legal) ? c.legal : DEF.legal).map(x => ({ ...x }));
    socials = Array.isArray(c.socials) ? c.socials.map(x => ({ ...x })) : [['telegram', settings.telegramUrl], ['youtube', settings.youtubeUrl], ['instagram', settings.instagramUrl]].filter(x => x[1]).map(([type, url]) => ({ type, url, active: true }));
    paint();
  };

  /* ümumi sıra-düymələri */
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; paint(); };
  const actions = (arr, i) => [
    h('label', { class: 'ct-sw', title: 'Saytda göstər' }, h('input', { type: 'checkbox', checked: arr[i].active !== false, onchange: e => { arr[i].active = e.target.checked; paint(); } }), h('span', {}), 'Aktiv'),
    h('span', { class: 'ss-mv' }, h('button', { class: 'btn ghost sm', type: 'button', title: 'Yuxarı', 'aria-label': 'Yuxarı', onclick: () => move(arr, i, -1) }, '▲'), h('button', { class: 'btn ghost sm', type: 'button', title: 'Aşağı', 'aria-label': 'Aşağı', onclick: () => move(arr, i, 1) }, '▼')),
    h('button', { class: 'btn red sm', type: 'button', onclick: () => { if (confirm('Silinsin?')) { arr.splice(i, 1); paint(); } } }, 'Sil')];
  const linkRows = (arr, ph) => arr.map((x, i) => h('div', { class: 'ss-row' + (x.active === false ? ' off' : '') },
    h('input', { value: x.label || '', placeholder: 'Ad', maxlength: 40, 'aria-label': 'Ad', oninput: e => { x.label = e.target.value; } }),
    h('input', { value: x.href || '', placeholder: ph, 'aria-label': 'Keçid', oninput: e => { x.href = e.target.value; } }), ...actions(arr, i)));
  const socRows = () => socials.map((x, i) => {
    const sel = h('select', { 'aria-label': 'Şəbəkə', onchange: e => { x.type = e.target.value; paint(); } }, ...Object.entries(SOCIAL_TYPES).map(([k, v]) => h('option', { value: k }, v[0]))); sel.value = x.type in SOCIAL_TYPES ? x.type : 'other';
    return h('div', { class: 'ss-row' + (x.active === false ? ' off' : '') }, sel,
      h('input', { value: x.url || '', placeholder: 'https://…', 'aria-label': 'Hesab linki', oninput: e => { x.url = e.target.value; } }), ...actions(socials, i));
  });
  function paint() {
    $('#ss_quick').replaceChildren(...(quick.length ? linkRows(quick, '#about və ya https://…') : [h('div', { class: 'empty' }, 'Keçid yoxdur.')]));
    $('#ss_legal').replaceChildren(...(legal.length ? linkRows(legal, 'https://… və ya #') : [h('div', { class: 'empty' }, 'Keçid yoxdur (yalnız “Kuki seçimləri” qalacaq).')]));
    $('#ss_soc').replaceChildren(...(socials.length ? socRows() : [h('div', { class: 'empty' }, 'Sosial şəbəkə hesabı yoxdur. Aşağıdakı düymələrlə əlavə edin.')]));
  }
  document.querySelectorAll('[data-addsoc]').forEach(b => b.addEventListener('click', () => {
    if (socials.length >= 12) return say('Ən çox 12 hesab əlavə etmək olar.');
    socials.push({ type: b.dataset.addsoc, url: '', active: true }); paint(); const r = $('#ss_soc').lastElementChild; if (r) r.querySelector('input').focus();
  }));
  $('#ss_addQuick').addEventListener('click', () => { if (quick.length >= 12) return say('Ən çox 12 keçid.'); quick.push({ label: '', href: '', active: true }); paint(); $('#ss_quick').lastElementChild.querySelector('input').focus(); });
  $('#ss_addLegal').addEventListener('click', () => { if (legal.length >= 6) return say('Ən çox 6 keçid.'); legal.push({ label: '', href: '', active: true }); paint(); $('#ss_legal').lastElementChild.querySelector('input').focus(); });
  $('#ss_reset').addEventListener('click', async () => {
    if (!confirm('Bütün sayt tənzimləmələri standarta qaytarılsın? (Əlaqə vasitələrinə toxunulmur.)')) return;
    const { siteSet, ...rest } = settings; await write(rest, 'Standarta qaytarıldı ✓');
  });
  async function write(merged, ok) {
    const r = await sb.from('site').upsert({ doc: 'settings', data: merged, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
    if (r.error) return say('Saxlanılmadı: ' + (r.error.code || r.error.message));
    settings = merged; load(); say(ok); if (window.__rareSettingsSync) window.__rareSettingsSync(merged);
  }
  $('#ss_save').addEventListener('click', async () => {
    const q = quick.filter(x => (x.label || '').trim() || (x.href || '').trim()), lg = legal.filter(x => (x.label || '').trim() || (x.href || '').trim()), sc = socials.filter(x => (x.url || '').trim());
    const badQ = q.find(x => !(x.label || '').trim() || !okHref(x.href)); if (badQ) return say('Sürətli keçid: ad yazın və keçid #, / və ya http(s):// ilə başlasın.');
    const badL = lg.find(x => !(x.label || '').trim() || !okHref(x.href)); if (badL) return say('Alt zolaq: ad yazın və keçid #, / və ya http(s):// ilə başlasın.');
    const badS = sc.find(x => !okUrl(x.url)); if (badS) return say('Sosial şəbəkə linki http:// və ya https:// ilə başlamalıdır: ' + badS.url);
    const clean = a => a.map(x => ({ label: (x.label || '').trim(), href: (x.href || '').trim(), active: x.active !== false }));
    const cs = sc.map(x => ({ type: x.type in SOCIAL_TYPES ? x.type : 'other', url: x.url.trim(), active: x.active !== false }));
    const first = t => (cs.find(x => x.type === t && x.active) || {}).url || '';
    const siteSet = { ctaTitle: $('#ss_ctaTitle').value.trim(), ctaText: $('#ss_ctaText').value.trim(), slogan: $('#ss_slogan').value.trim(), address: $('#ss_address').value.trim(),
      copyright: $('#ss_copyright').value.trim(), quick: clean(q), legal: clean(lg), socials: cs, showQuestions: $('#ss_showQuestions').checked };
    /* yuxarı zolaqdakı üç ikon köhnə sahələrdən oxunur – eyni qalsın deyə sinxronlaşdırılır */
    const merged = { ...settings, siteSet, telegramUrl: first('telegram'), youtubeUrl: first('youtube'), instagramUrl: first('instagram') };
    $('#ss_save').disabled = true; await write(merged, 'Sayt tənzimləmələri saxlanıldı ✓ Sayt yenilənəndə görünəcək.'); $('#ss_save').disabled = false;
  });
  $('#tab-siteset').addEventListener('rare:show', load); load();
}
