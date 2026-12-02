/* RARE Academy – admin paneli: 👥 Komanda (admin / menecer / müəllim) – şəxsi giriş linkləri.
   SQL: supabase-staff.sql. Link: admin.html?invite=TOKEN (yalnız dəvət olunan e-poçtla işləyir). */
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, a = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); }
  for (const c of kids.flat()) n.append(c instanceof Node ? c : document.createTextNode(c == null ? '' : c));
  return n;
};
const say = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('show'), 3200); };
export const ROLE = { admin: 'Admin', manager: 'Menecer', teacher: 'Müəllim' };
const tok = () => crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
const link = t => location.origin + location.pathname.replace(/[^/]*$/, '') + 'admin.html?invite=' + t;
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
let started = false;
export function start(sb) {
  if (started) return; started = true;
  const box = $('#stList'); let rows = [];
  const load = async () => {
    const r = await sb.from('staff').select('*').order('created_at', { ascending: false });
    if (r.error) { box.replaceChildren(h('div', { class: 'empty' }, 'Komanda cədvəli tapılmadı. supabase-staff.sql işə salınıb? (' + (r.error.code || '') + ')')); return; }
    rows = r.data; paint();
  };
  async function copy(t, label) { try { await navigator.clipboard.writeText(t); say(label || 'Link kopyalandı ✓'); } catch (e) { prompt('Linki kopyalayın:', t); } }
  function paint() {
    box.replaceChildren(...(rows.length ? rows.map(s => {
      const st = !s.active ? ['Deaktiv', 'off'] : s.user_id ? ['Aktiv', 'ok'] : ['Dəvət gözləyir', 'wait'], l = link(s.token);
      return h('div', { class: 'st-row' + (s.active ? '' : ' off') },
        h('div', { class: 'st-who' }, h('b', {}, s.name), h('small', {}, s.email)),
        h('span', { class: 'st-role' }, ROLE[s.role] || s.role),
        h('span', { class: 'st-st ' + st[1] }, st[0]),
        h('div', { class: 'st-act' },
          h('button', { class: 'btn ghost sm', type: 'button', onclick: () => copy(l) }, '🔗 Linki kopyala'),
          h('a', { class: 'btn ghost sm', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(`Salam, ${s.name}! RARE Academy komanda panelinə giriş linkiniz (yalnız ${s.email} ilə işləyir):\n${l}`) }, 'WhatsApp'),
          h('button', { class: 'btn ghost sm', type: 'button', title: 'Köhnə link ləğv olunur, yeni link yaranır', onclick: async () => { if (!confirm('Yeni link yaradılsın? Köhnə link və bağlı cihaz girişi ləğv olunacaq.')) return; const r = await sb.from('staff').update({ token: tok(), user_id: null, redeemed_at: null }).eq('id', s.id); if (r.error) return say('Alınmadı.'); say('Yeni link yaradıldı.'); load(); } }, 'Yeni link'),
          h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { const r = await sb.from('staff').update({ active: !s.active }).eq('id', s.id); if (r.error) return say('Alınmadı.'); load(); } }, s.active ? 'Söndür' : 'Aktiv et'),
          h('button', { class: 'btn red sm', type: 'button', onclick: async () => { if (!confirm(`“${s.name}” komandadan silinsin?`)) return; const r = await sb.from('staff').delete().eq('id', s.id); if (r.error) return say('Silinmədi.'); load(); } }, 'Sil')));
    }) : [h('div', { class: 'empty' }, 'Hələ komanda üzvü yoxdur. Aşağıdan əlavə edin.')]));
  }
  $('#stForm').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, name = f.name.value.trim(), email = f.email.value.trim().toLowerCase(), role = f.role.value;
    if (name.length < 2) return say('Ad və soyadı yazın.'); if (!emailOk(email)) return say('Düzgün e-poçt yazın (Gmail).');
    const r = await sb.from('staff').insert({ name, email, role }).select().single();
    if (r.error) return say(/duplicate|23505/.test(r.error.message + r.error.code) ? 'Bu e-poçt artıq komandadadır.' : 'Əlavə edilmədi: ' + (r.error.code || ''));
    f.reset(); await load(); say('Əlavə edildi. Şəxsi linki kopyalayıb göndərin.'); copy(link(r.data.token), 'Şəxsi link kopyalandı ✓');
  });
  $('#tab-team').addEventListener('rare:show', load); load();
}
