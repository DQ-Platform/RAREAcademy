/* RARE Academy – admin paneli: Çat (canlı sual-cavab) və Nəticələr (məzun kartları).
   admin.js giriş uğurlu olanda start(sb, user) çağırır. SQL: supabase-chat.sql */
import { VAPID_PUBLIC_KEY } from './chat-config.js';
const $ = (s, r = document) => r.querySelector(s);
const h = (tag, a = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(a)) { if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v === true) n.setAttribute(k, ''); else if (v !== false && v != null) n.setAttribute(k, v); }
  for (const c of kids.flat()) n.append(c instanceof Node ? c : document.createTextNode(c == null ? '' : c));
  return n;
};
const pad = n => String(n).padStart(2, '0');
const fmt = d => { d = new Date(d); const t = new Date(); const same = d.toDateString() === t.toDateString(); return same ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : `${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const say = m => { const t = $('#toast'); if (!t) return; t.textContent = m; t.classList.add('show'); clearTimeout(say.t); say.t = setTimeout(() => t.classList.remove('show'), 3000); };
const b64u8 = b => { const p = '='.repeat((4 - b.length % 4) % 4), s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };
function beep() { try { const A = window.AudioContext || window.webkitAudioContext, c = new A(), o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(880, c.currentTime); o.frequency.exponentialRampToValueAtTime(1320, c.currentTime + .12); g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.15, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .4); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .45); setTimeout(() => c.close(), 700); } catch (e) {} }

let started = false;
export function start(sb, user, opts = {}) { if (started) return; started = true; chat(sb, user, opts); if (!opts.chatOnly) results(sb); }

/* ===================== ÇAT ===================== */
function chat(sb, user, opts = {}) {
  const list = $('#chList'), view = $('#chView'), online = $('#chOnline'), sound = $('#chSound'), nbtn = $('#chNotif'), info = $('#chInfo'), badge = $('#chBadge');
  let threads = [], cur = null, hb = null;
  const LS = 'rare_admin_chat';
  const pref = (() => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } })();
  const savePref = () => { try { localStorage.setItem(LS, JSON.stringify(pref)); } catch (e) {} };
  sound.checked = pref.sound !== false; online.checked = !!pref.online;

  /* Aktiv / aktiv deyil: hər 25 saniyədə "sağam" siqnalı (75 san-dən çox gəlməsə, ziyarətçilər oflayn görür) */
  const beat = async on => {
    try { const r = await sb.from('chat_staff_presence').upsert({ user_id: user.id, online: on, seen_at: new Date().toISOString() }); if (!r.error) return; } catch (e) {}
    try { await sb.from('chat_presence').upsert({ id: 1, online: on, seen_at: new Date().toISOString() }); } catch (e) {}   // supabase-staff.sql hələ işə salınmayıbsa
  };
  function applyOnline() {
    clearInterval(hb); pref.online = online.checked; savePref();
    info.textContent = online.checked ? '🟢 Aktivsiniz – ziyarətçilər "Onlayn" görür. Bu səhifə açıq qaldıqca aktiv qalırsınız.' : '⚪ Aktiv deyilsiniz – ziyarətçilərə "Sorğunuz qəbul edildi, geri dönüş ediləcək" göstərilir.';
    beat(online.checked); if (online.checked) hb = setInterval(() => beat(true), 25000);
  }
  online.addEventListener('change', applyOnline); applyOnline();
  addEventListener('pagehide', () => { if (online.checked) beat(false); });
  sound.addEventListener('change', () => { pref.sound = sound.checked; savePref(); });

  /* Bildirişlər */
  const reflectNotif = () => { const ok = 'Notification' in window && Notification.permission === 'granted'; nbtn.textContent = ok ? '🔔 Bildirişlər aktivdir' : '🔔 Bildirişləri aktiv et'; nbtn.classList.toggle('on', ok); };
  reflectNotif();
  nbtn.addEventListener('click', async () => {
    if (!('Notification' in window)) return say('Brauzeriniz bildirişləri dəstəkləmir.');
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    reflectNotif(); if (p !== 'granted') return say('Bildiriş bloklanıb. Brauzerin sayt ayarlarından icazə verin.');
    say('Bildirişlər aktivdir ✓');
    if (VAPID_PUBLIC_KEY && 'serviceWorker' in navigator && 'PushManager' in window) {
      try {
        await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
        const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(VAPID_PUBLIC_KEY) });
        const j = sub.toJSON();
        const r = await sb.from('chat_push_subs').upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, admin_id: user.id, thread_id: null }, { onConflict: 'endpoint' });
        if (r.error) throw r.error; say('Panel bağlı olsa da bildiriş gələcək ✓');
      } catch (e) { console.info('[admin chat] push', e); }
    }
  });
  async function notify(text) {
    if (sound.checked) beep();
    if (!('Notification' in window) || Notification.permission !== 'granted' || (!document.hidden && !$('#tab-chat').hidden)) return;
    const o = { body: String(text).slice(0, 140), icon: 'chat-avatar.png', tag: 'rare-admin-chat', renotify: true, data: { url: '/admin.html#chat' } };
    try { const reg = await navigator.serviceWorker.getRegistration(); if (reg) return reg.showNotification('Yeni sual – RARE Academy', o); } catch (e) {}
    try { const n = new Notification('Yeni sual – RARE Academy', o); n.onclick = () => { focus(); document.querySelector('[data-tab="chat"]').click(); n.close(); }; } catch (e) {}
  }

  /* Siyahı */
  const unreadTotal = () => threads.reduce((s, t) => s + (t.unread_admin || 0), 0);
  const baseTitle = document.title;
  function paintBadge() { const n = unreadTotal(); badge.hidden = !n; badge.textContent = n; document.title = n ? `(${n}) ${baseTitle}` : baseTitle; }
  async function loadThreads() {
    const r = await sb.from('chat_threads').select('*').order('last_message_at', { ascending: false }).limit(200);
    if (r.error) { list.replaceChildren(h('div', { class: 'empty' }, 'Çat cədvəli tapılmadı. supabase-chat.sql işə salınıb? (' + (r.error.code || '') + ')')); return; }
    threads = r.data; paintList(); paintBadge();
  }
  function paintList() {
    if (!threads.length) { list.replaceChildren(h('div', { class: 'empty' }, 'Hələ sual yoxdur.')); return; }
    list.replaceChildren(...threads.map((t, i) => h('button', { class: 'th' + (cur && cur.id === t.id ? ' on' : '') + (t.unread_admin ? ' un' : ''), type: 'button', onclick: () => openThread(t) },
      h('span', { class: 'th-top' }, h('b', {}, 'Ziyarətçi #' + t.id.slice(0, 4).toUpperCase()), h('time', {}, fmt(t.last_message_at))),
      h('span', { class: 'th-txt' }, t.last_text || ''),
      h('span', { class: 'th-meta' }, t.unread_admin ? h('em', {}, t.unread_admin + ' yeni') : '', t.notify ? h('em', { class: 'n' }, '🔔') : '', t.contact ? h('em', { class: 'c' }, t.contact) : '', t.status === 'closed' ? h('em', { class: 'x' }, 'bağlı') : ''))));
  }

  /* Söhbət */
  async function openThread(t) {
    cur = t; paintList(); $('#tab-chat').classList.add('open');
    const box = h('div', { class: 'msgs' }), ta = h('textarea', { rows: 2, maxlength: 2000, placeholder: 'Cavabınızı yazın… (Enter – göndər, Shift+Enter – yeni sətir)' });
    const send = h('button', { class: 'btn', type: 'button' }, 'Göndər');
    const head = h('div', { class: 'cv-head' },
      h('button', { class: 'btn ghost sm back', type: 'button', onclick: () => $('#tab-chat').classList.remove('open') }, '←'),
      h('div', {}, h('b', {}, 'Ziyarətçi #' + t.id.slice(0, 4).toUpperCase()), h('small', {}, [t.contact ? 'Əlaqə: ' + t.contact : 'Əlaqə vasitəsi yazılmayıb', t.notify ? ' · bildiriş aktivdir' : ''].join(''))),
      h('div', { class: 'sp' }),
      h('button', { class: 'btn ghost sm', type: 'button', onclick: async () => { const s = t.status === 'closed' ? 'open' : 'closed'; const r = await sb.from('chat_threads').update({ status: s }).eq('id', t.id); if (!r.error) { t.status = s; paintList(); say(s === 'closed' ? 'Söhbət bağlandı.' : 'Söhbət açıldı.'); } } }, t.status === 'closed' ? 'Yenidən aç' : 'Bağla'),
      h('button', { class: 'btn red sm', type: 'button', onclick: async () => { if (!confirm('Bu söhbət silinsin?')) return; const r = await sb.from('chat_threads').delete().eq('id', t.id); if (!r.error) { threads = threads.filter(x => x.id !== t.id); cur = null; view.replaceChildren(h('div', { class: 'empty' }, 'Söhbət seçin.')); paintList(); paintBadge(); } } }, 'Sil'));
    view.replaceChildren(head, box, h('div', { class: 'cv-form' }, ta, send));
    const r = await sb.from('chat_messages').select('*').eq('thread_id', t.id).order('id'); if (r.error) return say('Mesajlar yüklənmədi.');
    r.data.forEach(m => box.append(msg(m))); box.scrollTop = box.scrollHeight;
    if (t.unread_admin) { t.unread_admin = 0; sb.from('chat_threads').update({ unread_admin: 0 }).eq('id', t.id).then(() => {}); paintList(); paintBadge(); }
    const go = async () => {
      const v = ta.value.trim(); if (!v) return; send.disabled = true;
      let x = await sb.from('chat_messages').insert({ thread_id: t.id, sender: 'admin', body: v, author: opts.author || null }).select().single();
      if (x.error && /author|42703|PGRST204/i.test(x.error.code + ' ' + x.error.message)) x = await sb.from('chat_messages').insert({ thread_id: t.id, sender: 'admin', body: v }).select().single();
      send.disabled = false; if (x.error) return say('Göndərilmədi: ' + (x.error.code || ''));
      ta.value = ''; if (!box.querySelector(`[data-id="${x.data.id}"]`)) { box.append(msg(x.data)); box.scrollTop = box.scrollHeight; } ta.focus();
    };
    send.onclick = go; ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
    ta.focus();
  }
  const msg = m => h('div', { class: 'cm ' + m.sender, 'data-id': m.id }, h('div', { class: 'cb' }, m.body), h('time', {}, (m.sender === 'bot' ? 'avto-cavab · ' : '') + (m.sender === 'admin' && m.author ? m.author + ' · ' : '') + fmt(m.created_at)));

  /* Realtime: yeni mesaj anında */
  sb.channel('admin-chat').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, async p => {
    const m = p.new; let t = threads.find(x => x.id === m.thread_id);
    if (!t) { await loadThreads(); t = threads.find(x => x.id === m.thread_id); } else {
      t.last_text = m.body.slice(0, 140); t.last_message_at = m.created_at; if (m.sender === 'visitor') t.unread_admin = (t.unread_admin || 0) + 1;
      threads.sort((a, b) => new Date(b.last_message_at) - new Date(a.last_message_at));
    }
    if (cur && m.thread_id === cur.id) {
      const box = $('.msgs', view); if (box && !box.querySelector(`[data-id="${m.id}"]`)) { box.append(msg(m)); box.scrollTop = box.scrollHeight; }
      if (m.sender === 'visitor' && !document.hidden && !$('#tab-chat').hidden) { t.unread_admin = 0; sb.from('chat_threads').update({ unread_admin: 0 }).eq('id', t.id).then(() => {}); }
    }
    paintList(); paintBadge();
    if (m.sender === 'visitor') notify(m.body);
  }).subscribe();
  setInterval(loadThreads, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadThreads(); });
  $('#tab-chat').addEventListener('rare:show', loadThreads);
  loadThreads();
  view.replaceChildren(h('div', { class: 'empty' }, 'Söhbət seçin.'));
  if (location.hash === '#chat') setTimeout(() => document.querySelector('[data-tab="chat"]').click(), 400);
}

/* ===================== NƏTİCƏLƏR (məzun kartları) ===================== */
function results(sb) {
  const box = $('#rsList'), f = $('#rsForm'); let doc = { list: [] }, editing = null;
  const load = async () => { const r = await sb.from('site').select('data').eq('doc', 'results').maybeSingle(); doc = (r.data && r.data.data && Array.isArray(r.data.data.list)) ? r.data.data : { list: [] }; paint(); };
  const persist = async () => { const r = await sb.from('site').upsert({ doc: 'results', data: doc, updated_at: new Date().toISOString() }, { onConflict: 'doc' }); if (r.error) { say('Saxlanılmadı: ' + (r.error.code || '')); return false; } say('Saxlanıldı ✓ Sayt yenilənəndə görünəcək.'); return true; };
  function paint() {
    box.replaceChildren(...(doc.list.length ? doc.list.map((g, i) => h('div', { class: 'rs-item' },
      g.photo ? h('img', { src: g.photo, alt: '' }) : h('span', { class: 'rs-no' }, (g.name || '?')[0]),
      h('div', { class: 'rs-t' }, h('b', {}, g.name), h('small', {}, [g.program, g.score && 'Bal: ' + g.score, g.place].filter(Boolean).join(' · '))),
      h('button', { class: 'btn ghost sm', type: 'button', onclick: () => fill(i) }, 'Redaktə'),
      h('button', { class: 'btn ghost sm', type: 'button', disabled: i === 0, onclick: () => move(i, -1) }, '↑'),
      h('button', { class: 'btn ghost sm', type: 'button', disabled: i === doc.list.length - 1, onclick: () => move(i, 1) }, '↓'),
      h('button', { class: 'btn red sm', type: 'button', onclick: async () => { if (!confirm('Silinsin?')) return; doc.list.splice(i, 1); await persist(); paint(); } }, 'Sil'))) : [h('div', { class: 'empty' }, 'Hələ məzun əlavə edilməyib. Aşağıdakı formadan əlavə edin.')]));
  }
  async function move(i, d) { const j = i + d; [doc.list[i], doc.list[j]] = [doc.list[j], doc.list[i]]; await persist(); paint(); }
  const val = n => f.elements[n].value.trim();
  function fill(i) { editing = i; const g = doc.list[i]; ['name', 'program', 'score', 'place', 'photo'].forEach(k => { f.elements[k].value = g[k] || ''; }); $('#rsTitle').textContent = 'Məzunu redaktə et'; $('#rsCancel').hidden = false; f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  function reset() { editing = null; f.reset(); $('#rsTitle').textContent = 'Yeni məzun əlavə et'; $('#rsCancel').hidden = true; }
  $('#rsCancel').onclick = reset;
  f.addEventListener('submit', async e => {
    e.preventDefault(); const g = { name: val('name'), program: val('program'), score: val('score'), place: val('place'), photo: val('photo') };
    if (!g.name) return say('Ad və soyad yazın.'); if (g.photo && !/^(https:\/\/|data:image\/)/.test(g.photo)) return say('Şəkil linki https:// ilə başlamalıdır.');
    if (editing == null) doc.list.push(g); else doc.list[editing] = g;
    if (await persist()) { reset(); paint(); }
  });
  $('#rsUpload').onchange = async e => {
    const file = e.target.files[0]; if (!file) return; say('Şəkil yüklənir…');
    try {
      const bmp = await createImageBitmap(file), W = 480, k = Math.min(1, W / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
      const path = 'results/' + Date.now() + '.jpg', up = await sb.storage.from('site-media').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (!up.error) f.elements.photo.value = sb.storage.from('site-media').getPublicUrl(path).data.publicUrl;
      else { const c2 = document.createElement('canvas'); c2.width = 240; c2.height = Math.round(240 * c.height / c.width); c2.getContext('2d').drawImage(bmp, 0, 0, c2.width, c2.height); f.elements.photo.value = c2.toDataURL('image/jpeg', .8); }
      say('Şəkil hazırdır ✓');
    } catch (x) { say('Şəkil yüklənmədi.'); }
    e.target.value = '';
  };
  $('#tab-results').addEventListener('rare:show', load); load();
}
