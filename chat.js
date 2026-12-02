/* =====================================================================
   RARE Academy – sağ aşağı çatbot.
   • Hazır suallar (sayt mətnlərindəki "Tez-tez verilən suallar") – toxunanda cavab yazılır.
   • Əlavə sual → Supabase-ə (chat_send) göndərilir, admin panelinə bildiriş gedir.
   • Admin aktivdirsə canlı cavab verir; aktiv deyilsə: "Sorğunuz və sualınız qəbul edildi. Sizə geri dönüş ediləcək."
   • "Bildirişi aktiv et" – cavab veriləndə brauzer bildirişi (Web Push qoşulubsa, sayt bağlı olanda da).
   Quraşdırma: CHAT-SETUP.md və supabase-chat.sql
   ===================================================================== */
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase-config.js';
import { VAPID_PUBLIC_KEY, WHATSAPP, PHONE, TEL } from './chat-config.js';
import { contacts } from './contacts.js';
/* Əlaqə vasitələri admin paneldən gəlir (📞 Əlaqə); yoxdursa chat-config.js dəyərləri */
const CT = () => { const c = contacts(); return { phone: c.phone || PHONE, tel: c.tel || TEL, wa: c.wa || WHATSAPP, email: c.email, phones: c.phones, emails: c.emails }; };

const SB_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm';
const AVATAR = 'chat-avatar.png';
const REG = '[data-open="register"]';

/* ---------- Hazır suallar (Rare_Academy_Sayt_Metnleri.pdf → 6. Tez-tez verilən suallar, 7. Əlaqə) ---------- */
const FAQ = [
  { q: 'Sizdə sınaq dərsi varmı?', a: 'Bəli, ilk dərs ödənişsizdir. Gəlib dərsin necə keçdiyini özünüz görə bilərsiniz.', act: ['reg'] },
  { q: 'Dərslər onlayn keçirilir, yoxsa əyani?', a: 'Hər ikisi mümkündür. Onlayn dərslər canlı keçirilir və yazıları şəxsi kabinetdə saxlanılır.' },
  { q: 'Qruplar neçə nəfərlik olur?', a: 'Qruplar kiçik saxlanılır ki, müəllim hər tələbəyə vaxt ayıra bilsin. Fərdi dərs də seçmək olar.' },
  { q: 'İşləyirəm, mənə uyğun qrafik var?', a: 'Bəli, axşam və həftəsonu qruplarımız var.' },
  { q: 'Hazırlıq nə qədər çəkir?', a: 'Səviyyənizə və istiqamətə görə dəyişir. Diaqnostik testdən sonra sizə dəqiq plan veririk.', act: ['reg'] },
  { q: 'Qiymətlər necədir?', a: 'Qiymət istiqamətə və formata görə dəyişir. Ətraflı məlumat üçün bizə zəng edin və ya yazın.', act: ['call', 'ask'] },
  { q: 'Yalnız bir fənn seçmək olar?', a: 'Bəli. Məsələn, magistratura üzrə yalnız məntiq və ya yalnız ingilis dili üzrə hazırlaşmaq mümkündür.' },
  { q: 'Necə qoşulmaq olar?', a: '1. Saytda və ya telefonla müraciət edin.\n2. Ödənişsiz diaqnostik testdən keçin.\n3. Məsləhətçi ilə səviyyənizə uyğun qrup və qrafik seçin.\n4. İlk dərsə ödənişsiz sınaq dərsi kimi qatılın.\n5. Qeydiyyatdan sonra şəxsi kabinetiniz aktivləşir.', act: ['reg'] },
  { q: 'Əlaqə məlumatları', a: () => { const c = CT(); const ph = (c.phones.length ? c.phones.map(p => (p.label ? p.label + ': ' : '') + p.value) : [c.phone]).join(', '); const em = (c.emails.length ? c.emails.map(e => e.value) : [c.email]).filter(Boolean).join(', '); return `Telefon: ${ph}` + (em ? `\nE-poçt: ${em}` : '') + '\nÜnvan: Bakı, Azərbaycan'; }, act: ['call', 'wa', 'ask'] },
];
const GREET = 'Salam! 👋 Mən RARE Academy köməkçisiyəm. Aşağıdakı suallardan birini seçin və ya öz sualınızı yazın — komandamıza çatdıraq.';
const ACK_OFFLINE = 'Sorğunuz və sualınız qəbul edildi. Sizə geri dönüş ediləcək.';
const ACK_WAIT = 'Sualınız adminə çatdırıldı. Admin hazırda aktivdir, cavab yazan kimi burada görəcəksiniz.';
const ACK_TIMEOUT = 'Admin hazırda cavab verə bilmədi. Sorğunuz və sualınız qəbul edildi, sizə geri dönüş ediləcək.';

/* ---------- Yardımçılar ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mk = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const hhmm = d => { d = d ? new Date(d) : new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const ICON = {
  bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/></svg>'
};
/* Token və seçimlər: kuki icazəsi "Rədd et" olanda yalnız sessiya ərzində saxlanılır */
const store = () => { try { return window.RARE_CONSENT && !window.RARE_CONSENT.allows('preferences') ? sessionStorage : localStorage; } catch (e) { return sessionStorage; } };
const sget = k => { try { return store().getItem(k); } catch (e) { return null; } };
const sset = (k, v) => { try { v == null ? store().removeItem(k) : store().setItem(k, v); } catch (e) {} };
const TK = 'rare_chat_token', NK = 'rare_chat_notify', LK = 'rare_chat_seen';
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
const b64u8 = b => { const p = '='.repeat((4 - b.length % 4) % 4), s = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(s, c => c.charCodeAt(0)); };

/* ---------- Supabase (yalnız lazım olanda yüklənir) ---------- */
let sb = null, ch = null;
const backend = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
async function client() {
  if (sb) return sb;
  const { createClient } = await import(SB_CDN);
  sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storageKey: 'rare-chat-anon', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return sb;
}
async function rpc(name, args) {
  const { data, error } = await (await client()).rpc(name, args);
  if (error) throw error;
  return data;
}

/* ---------- Görünüş ---------- */
const root = mk('div', 'rc');
root.id = 'rareChat';
root.innerHTML = `
  <div class="rc-tip" hidden role="status"><span>Sualınız var? Bizə yazın 👋</span><button type="button" aria-label="Bağla">×</button></div>
  <section class="rc-panel" role="dialog" aria-label="RARE Academy çatı" hidden>
    <header class="rc-head">
      <img class="rc-av" src="${AVATAR}" alt="" width="46" height="46">
      <div><b>RARE Academy</b><div class="rc-state"><i></i><span>Yoxlanılır…</span></div></div>
      <div class="rc-hb"><button type="button" class="rc-bell" aria-label="Bildiriş ayarları" title="Cavab veriləndə bildiriş">${ICON.bell}</button><button type="button" class="rc-x" aria-label="Çatı bağla">${ICON.x}</button></div>
    </header>
    <div class="rc-body" aria-live="polite"></div>
    <div class="rc-chips"></div>
    <form class="rc-form" autocomplete="off"><input type="text" maxlength="1000" placeholder="Sualınızı yazın…" aria-label="Sualınız"><button class="rc-send" type="submit" aria-label="Göndər">${ICON.send}</button></form>
  </section>
  <button class="rc-launch" type="button" aria-label="Çatı aç" aria-expanded="false"><img src="${AVATAR}" alt="" width="64" height="64"><span class="rc-dot" aria-hidden="true"></span><span class="rc-badge" hidden>1</span></button>`;
document.body.append(root);

const panel = $('.rc-panel', root), body = $('.rc-body', root), chips = $('.rc-chips', root), form = $('.rc-form', root), input = $('input', form),
  launch = $('.rc-launch', root), tip = $('.rc-tip', root), badge = $('.rc-badge', root), bell = $('.rc-bell', root), stateTxt = $('.rc-state span', root);

const scroll = () => requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });

function bubble(who, text, o = {}) {
  const row = mk('div', 'rc-m rc-' + who);
  if (who !== 'me') row.append(Object.assign(mk('img', 'rc-mini'), { src: AVATAR, alt: '', width: 28, height: 28 }));
  const b = mk('div', 'rc-b');
  if (who === 'admin') b.append(mk('span', 'rc-who', esc(o.author || 'RARE Academy · Admin')));
  b.append(mk('span', '', esc(text).replace(/\n/g, '<br>')));
  if (o.time !== false) b.append(mk('time', '', hhmm(o.time)));
  if (o.actions) b.append(actions(o.actions));
  row.append(b); if (o.id) row.dataset.id = o.id;
  body.append(row); scroll(); return row;
}
const sys = t => { const n = mk('div', 'rc-sys', esc(t)); body.append(n); scroll(); return n; };
function typing() { const r = mk('div', 'rc-m rc-bot'); r.append(Object.assign(mk('img', 'rc-mini'), { src: AVATAR, alt: '' }), mk('div', 'rc-b rc-typing', '<i></i><i></i><i></i>')); body.append(r); scroll(); return r; }

function actions(list) {
  const w = mk('div', 'rc-acts');
  list.forEach(a => {
    if (a === 'call') w.append(Object.assign(mk('a', 'rc-act g', '📞 Zəng et'), { href: CT().tel }));
    if (a === 'wa') w.append(Object.assign(mk('a', 'rc-act', '💬 WhatsApp'), { href: `https://wa.me/${CT().wa}?text=${encodeURIComponent('Salam! RARE Academy ilə bağlı sualım var.')}`, target: '_blank', rel: 'noopener noreferrer' }));
    if (a === 'reg') { const b = mk('button', 'rc-act g', '✍️ Ödənişsiz sınaq dərsinə yazıl'); b.type = 'button'; b.dataset.a = 'reg'; w.append(b); }
    if (a === 'ask') { const b = mk('button', 'rc-act', '💬 Sualımı yazıram'); b.type = 'button'; b.dataset.a = 'ask'; w.append(b); }
  });
  return w;
}
body.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'); if (!a) return;
  if (a.dataset.a === 'reg') { close(); const r = $(REG); if (r) r.click(); }
  if (a.dataset.a === 'ask') { input.focus(); }
});

/* ---------- Hazır suallar ---------- */
const asked = new Set(); let showAll = false;
function renderChips() {
  chips.replaceChildren();
  const left = FAQ.map((f, i) => ({ f, i })).filter(x => !asked.has(x.i));
  const list = showAll ? left : left.slice(0, 5);
  chips.append(mk('p', '', asked.size ? 'Başqa sual seçin:' : 'Tez-tez verilən suallar:'));
  const wrap = mk('div');
  list.forEach(({ f, i }) => { const c = mk('button', 'rc-chip', esc(f.q)); c.type = 'button'; c.dataset.i = i; wrap.append(c); });
  if (!showAll && left.length > 5) { const m = mk('button', 'rc-chip more', 'Daha çox…'); m.type = 'button'; m.dataset.more = 1; wrap.append(m); }
  const own = mk('button', 'rc-chip own', '✍️ Öz sualımı yazıram'); own.type = 'button'; own.dataset.own = 1; wrap.append(own);
  chips.append(wrap);
}
chips.addEventListener('click', async e => {
  const c = e.target.closest('button'); if (!c) return;
  if (c.dataset.more) { showAll = true; renderChips(); return; }
  if (c.dataset.own) { input.focus(); return; }
  const i = +c.dataset.i, f = FAQ[i]; if (!f || asked.has(i)) return;
  asked.add(i); renderChips();
  bubble('me', f.q);
  const t = typing(); await new Promise(r => setTimeout(r, 650));
  t.remove(); bubble('bot', typeof f.a === 'function' ? f.a() : f.a, { actions: f.act });
});

/* ---------- Admin statusu ---------- */
let online = false, statT = null;
function setOnline(v) {
  online = !!v; root.classList.toggle('on', online);
  stateTxt.textContent = online ? 'Onlayn — cavab verməyə hazırdır' : 'Hazırda oflayn — sualınızı yazın';
}
async function refreshStatus() {
  if (!backend) { setOnline(false); stateTxt.textContent = 'Sualınızı yazın'; return; }
  try { setOnline(await rpc('chat_status')); } catch (e) { setOnline(false); }
}

/* ---------- Açma / bağlama ---------- */
let opened = false, rendered = false;
function open() {
  panel.hidden = false; root.classList.add('open'); launch.setAttribute('aria-expanded', 'true');
  tip.hidden = true; try { sessionStorage.setItem('rare_chat_tip', '1'); } catch (e) {}
  if (!opened) {
    opened = true;
    bubble('bot', GREET, { time: false }); renderChips();
    loadHistory();
  } else markSeen();
  refreshStatus(); clearInterval(statT); statT = setInterval(refreshStatus, 30000);
  badgeSet(0); titleClear(); scroll();
  if (!matchMedia('(max-width:520px)').matches) setTimeout(() => input.focus(), 120);
}
function close() {
  panel.hidden = true; root.classList.remove('open'); launch.setAttribute('aria-expanded', 'false'); clearInterval(statT);
}
launch.addEventListener('click', () => (panel.hidden ? open() : close()));
$('.rc-x', root).addEventListener('click', () => { close(); launch.focus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { close(); launch.focus(); } });
document.addEventListener('click', e => { const t = e.target.closest('[data-chat-open]'); if (t) { e.preventDefault(); open(); } });
if (location.hash === '#chat') setTimeout(open, 300);
window.addEventListener('hashchange', () => { if (location.hash === '#chat') open(); });
tip.addEventListener('click', e => { if (e.target.closest('button')) { tip.hidden = true; try { sessionStorage.setItem('rare_chat_tip', '1'); } catch (x) {} } else open(); });
setTimeout(() => { let seen = null; try { seen = sessionStorage.getItem('rare_chat_tip'); } catch (e) {} if (!seen && panel.hidden) tip.hidden = false; }, 7000);
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'rare-chat-open') open(); });

/* ---------- Yazışma (əlavə sual) ---------- */
let lastId = 0; const seen = new Set(); const pend = []; let waitT = null, askedOnce = false;
const token = create => { let t = sget(TK); if (!t && create) { t = uuid(); sset(TK, t); } return t; };
const notifyOn = () => sget(NK) === '1';

async function loadHistory() {
  const tk = token(false); if (!tk || !backend) { rendered = true; return; }
  try {
    const rows = await rpc('chat_fetch', { p_token: tk, p_after: 0 });
    if (rows && rows.length) {
      sys('Əvvəlki yazışmanız');
      rows.forEach(r => { seen.add(r.id); lastId = Math.max(lastId, r.id); bubble(r.sender === 'visitor' ? 'me' : r.sender, r.body, { time: r.created_at, id: r.id, author: r.author }); });
      askedOnce = true; if (!notifyOn() && !$('.rc-card', body)) card(true);
      markSeen();
    }
  } catch (e) { console.info('[RARE chat] tarixçə yüklənmədi', e && e.message); }
  rendered = true; startRealtime(); scroll();
}

async function sync() {
  const tk = token(false); if (!tk || !backend || !rendered) return;
  let rows; try { rows = await rpc('chat_fetch', { p_token: tk, p_after: lastId }); } catch (e) { return; }
  let admin = null;
  (rows || []).forEach(r => {
    if (seen.has(r.id)) return; seen.add(r.id); lastId = Math.max(lastId, r.id);
    if (r.sender === 'visitor') { const p = pend.shift(); if (p) { p.dataset.id = r.id; return; } bubble('me', r.body, { time: r.created_at, id: r.id }); return; }
    bubble(r.sender, r.body, { time: r.created_at, id: r.id, author: r.author });
    if (r.sender === 'admin') admin = r;
  });
  if (admin) { clearTimeout(waitT); onAdmin(admin); }
}

/* Panel bağlı ikən yeni cavabları aşkar etmək (səssiz yoxlama): düymədə say, tab başlığı, bildiriş */
let notified = 0;
async function quietCheck() {
  const tk = token(false); if (!tk || !backend || !panel.hidden) return;
  let rows; try { rows = await rpc('chat_fetch', { p_token: tk, p_after: Number(sget(LK) || 0) }); } catch (e) { return; }
  const unread = (rows || []).filter(r => r.sender === 'admin'); if (!unread.length) return;
  badgeSet(unread.length); tip.hidden = true;
  const newest = unread[unread.length - 1];
  if (newest.id > notified) { notified = newest.id; alertUser(newest); }
}
function markSeen() { if (lastId) sset(LK, String(lastId)); }

/* Pəncərə açıqdır (sync): görünürsə – oxunmuş sayılır; tab arxa fondadırsa – xəbərdarlıq */
function onAdmin(r) {
  if (!panel.hidden && !document.hidden) { markSeen(); if (notifyOn()) beep(); return; }
  alertUser(r);
}
function alertUser(r) {
  titleBlink();
  if (notifyOn()) { show('RARE Academy cavab verdi', r.body); beep(); }
}
function badgeSet(n) { badge.hidden = !n; badge.textContent = n; }

let tBase = null, tTimer = null;
function titleBlink() { if (tTimer) return; tBase = document.title; let on = false; tTimer = setInterval(() => { on = !on; document.title = on ? '💬 Yeni cavab — RARE Academy' : tBase; }, 1200); }
function titleClear() { if (tTimer) { clearInterval(tTimer); tTimer = null; document.title = tBase || document.title; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && !panel.hidden) { titleClear(); badgeSet(0); markSeen(); } });

function beep() {
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A(), o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(880, c.currentTime); o.frequency.exponentialRampToValueAtTime(1320, c.currentTime + .12);
    g.gain.setValueAtTime(.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(.12, c.currentTime + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .35);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .4); setTimeout(() => c.close(), 600);
  } catch (e) {}
}
async function swReg() { try { if (!('serviceWorker' in navigator)) return null; return (await navigator.serviceWorker.register('sw.js')) && navigator.serviceWorker.ready; } catch (e) { return null; } }
async function show(title, text) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const opts = { body: String(text).slice(0, 140), icon: AVATAR, badge: 'favicon.png', tag: 'rare-chat', renotify: true, data: { url: '/#chat' } };
  try { const reg = await swReg(); if (reg && reg.showNotification) return reg.showNotification(title, opts); } catch (e) {}
  try { const n = new Notification(title, opts); n.onclick = () => { window.focus(); open(); n.close(); }; } catch (e) {}
}

/* Realtime (Broadcast) + ehtiyat sorğu */
function startRealtime() {
  const tk = token(false); if (!tk || !backend || ch) return;
  client().then(c => { ch = c.channel('chat-' + tk).on('broadcast', { event: 'msg' }, () => { if (!panel.hidden) sync(); else quietCheck(); }).subscribe(); }).catch(() => {});
}
setInterval(() => { if (!sget(TK)) return; if (!panel.hidden) sync(); else quietCheck(); }, 20000);
if (sget(TK) && backend) { setTimeout(() => { quietCheck(); startRealtime(); }, 2500); }

/* Göndər */
form.addEventListener('submit', async e => {
  e.preventDefault();
  const text = input.value.trim(); if (!text) return;
  input.value = ''; send(text);
});
async function send(text) {
  const row = bubble('me', text);
  if (!backend) return fallback(text);
  const btn = $('.rc-send', form); btn.disabled = true;
  const tk = token(true); pend.push(row);
  try {
    const res = await rpc('chat_send', { p_token: tk, p_body: text, p_contact: null, p_notify: notifyOn() ? true : null, p_page: location.pathname + location.hash });
    rendered = true; await sync(); startRealtime();
    const isOnline = !!(res && res.online); setOnline(isOnline); askedOnce = true;
    if (isOnline) {
      sys(ACK_WAIT);
      clearTimeout(waitT); waitT = setTimeout(() => { bubble('bot', ACK_TIMEOUT); waOffer(text); card(); }, 120000);
    } else { waOffer(text); if (!$('.rc-card', body)) card(); }
    if (notifyOn()) subscribePush();
  } catch (err) {
    const i = pend.indexOf(row); if (i > -1) pend.splice(i, 1);
    const m = String((err && (err.message || err.code)) || '');
    if (/rate_limited/.test(m)) bubble('bot', 'Çox sürətlə mesaj göndərirsiniz. Bir az gözləyib yenidən cəhd edin.');
    else { console.info('[RARE chat]', err); fallback(text); }
  }
  btn.disabled = false; input.focus();
}
/* Sualı WhatsApp-da da göndərmək (hazır mesajla, əsas WhatsApp nömrəsinə) */
let waShown = 0;
function waOffer(text) {
  const n = CT().wa; if (!n || Date.now() - waShown < 60000) return; waShown = Date.now();
  const row = bubble('bot', 'İstəsəniz sualınızı WhatsApp-da da göndərə bilərsiniz – hazır mesajla birbaşa açılır.', { time: false });
  const a = mk('a', 'rc-act g', '💬 WhatsApp-da göndər'); a.href = `https://wa.me/${n}?text=${encodeURIComponent('Salam! Saytdakı çatdan yazıram:\n' + text)}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
  const w = mk('div', 'rc-acts'); w.append(a); $('.rc-b', row).append(w); scroll();
}
function fallback(text) {
  const w = mk('a', 'rc-act g', '💬 WhatsApp ilə göndər'); w.href = `https://wa.me/${CT().wa}?text=${encodeURIComponent(text)}`; w.target = '_blank'; w.rel = 'noopener noreferrer';
  const row = bubble('bot', 'Çat xidməti hazırda əlçatmazdır. Sualınızı WhatsApp ilə göndərə və ya bizə zəng edə bilərsiniz:', {});
  const a = mk('div', 'rc-acts'); a.append(w, Object.assign(mk('a', 'rc-act', '📞 ' + CT().phone), { href: CT().tel })); $('.rc-b', row).append(a);
}

/* ---------- Bildiriş kartı ---------- */
function card(compact) {
  if ($('.rc-card', body)) { scroll(); return; }
  const c = mk('div', 'rc-card');
  c.innerHTML = `<h4>🔔 Cavab veriləndə xəbərdar olun</h4>
    <p>${compact ? 'Bildirişi aktiv edin — admin cavab yazanda sizə xəbər verək.' : 'Admin cavab yazanda sizə bildiriş göndərək. İstəsəniz, geri dönüş üçün əlaqə vasitəsi də yaza bilərsiniz.'}</p>
    <input type="text" maxlength="120" placeholder="Telefon və ya e-poçt (istəyə bağlı)" aria-label="Əlaqə vasitəsi" autocomplete="tel">
    <label class="rc-sw"><input type="checkbox" ${notifyOn() ? 'checked' : ''}><span></span>Bildirişi aktiv et</label>
    <div class="rc-st" role="status"></div>
    <button type="button" class="rc-save">Əlaqəni saxla</button>`;
  body.append(c); scroll();
  const sw = $('input[type=checkbox]', c), st = $('.rc-st', c), ct = $('input[type=text]', c);
  const say = (t, bad) => { st.textContent = t; st.classList.toggle('bad', !!bad); };
  if (notifyOn()) say(statusText());
  sw.addEventListener('change', async () => {
    if (sw.checked) { const r = await enableNotify(); sw.checked = r.ok; say(r.msg, !r.ok); }
    else { await disableNotify(); say('Bildiriş söndürüldü.'); }
    bell.classList.toggle('act', notifyOn());
  });
  $('.rc-save', c).addEventListener('click', async () => {
    const v = ct.value.trim(); if (!v) return say('Əlaqə vasitəsini yazın.', true);
    try { await rpc('chat_set_prefs', { p_token: token(true), p_contact: v, p_notify: null }); say('Saxlanıldı ✓ Sizinlə əlaqə saxlayacağıq.'); } catch (e) { say('Saxlamaq alınmadı.', true); }
  });
}
bell.addEventListener('click', () => { card(); bell.blur(); });
bell.classList.toggle('act', notifyOn());
const statusText = () => (VAPID_PUBLIC_KEY ? 'Aktivdir ✓ Sayt bağlı olsa da bildiriş alacaqsınız.' : 'Aktivdir ✓ Sayt bu brauzerdə açıq olanda bildiriş gələcək.');

async function enableNotify() {
  if (!('Notification' in window)) return { ok: false, msg: 'Brauzeriniz bildirişləri dəstəkləmir.' };
  let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission();
  if (p !== 'granted') return { ok: false, msg: 'Bildiriş bloklanıb. Brauzerin sayt ayarlarından icazə verin.' };
  sset(NK, '1');
  if (token(false) && backend) { try { await rpc('chat_set_prefs', { p_token: token(false), p_contact: null, p_notify: true }); } catch (e) {} }
  await swReg(); const pushed = await subscribePush();
  return { ok: true, msg: pushed ? 'Aktivdir ✓ Sayt bağlı olsa da bildiriş alacaqsınız.' : 'Aktivdir ✓ Sayt bu brauzerdə açıq olanda bildiriş gələcək.' };
}
async function disableNotify() {
  sset(NK, null);
  if (token(false) && backend) { try { await rpc('chat_set_prefs', { p_token: token(false), p_contact: null, p_notify: false }); } catch (e) {} }
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) {}
}
async function subscribePush() {
  const tk = token(false); if (!VAPID_PUBLIC_KEY || !tk || !backend || !('PushManager' in window)) return false;
  try {
    const reg = await swReg(); if (!reg) return false;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u8(VAPID_PUBLIC_KEY) });
    const j = sub.toJSON();
    await rpc('chat_save_push', { p_token: tk, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    return true;
  } catch (e) { console.info('[RARE chat] push abunəliyi alınmadı', e && e.message); return false; }
}

refreshStatus();
