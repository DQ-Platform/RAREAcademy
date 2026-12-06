/* =====================================================================
   RARE Academy – ana səhifədə "Nümunə suallar" bölməsi (#questions)
   • Ziyarətçi: sualı oxuyur, variantı seçir → düzgün / səhv dərhal göstərilir.
   • Admin rejimi (auth.js → "Admin kimi daxil ol"): sual əlavə et / redaktə et / sil / sıralama.
   • Məlumat Supabase "site" cədvəlində doc='questions' sətrində saxlanılır (imtahan modulu ilə eyni üsul).
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 600);
const say = m => { if (typeof toast === 'function') toast(m); else console.log(m); };
const LET = 'ABCDEFGH';
const PAGE = 6;
const newId = () => 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const ic = id => `<svg aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* Başlanğıc suallar (admin hələ heç nə saxlamayıbsa göstərilir) */
const SEED = [
  { id: 's1', subject: 'Azərbaycan dili', q: 'Vurğunun düzgün qoyulduğu sözü müəyyən edin.', opts: ["qəsdə'n", "re'plika", "nə'vazişlə", "novato'r", "ki'myəvi"], ans: 1 },
  { id: 's2', subject: 'Konstitusiya', q: 'Azərbaycan Respublikasının Konstitusiyasına əsasən doğrudur:', opts: [
    'Üçüncü şəxslər haqqında məlumat almaq məqsədi ilə elektron formada və ya kağız üzərində aparılan informasiya ehtiyatlarına daxil olmaq hər bir halda qadağandır.',
    'Məlumatın aid olduğu şəxsin buna razılığını aşkar ifadə etdiyi hallar, ayrı-seçkiliyə yol verməmək şərti ilə anonim xarakterli statistik məlumatların emalı və qanunun yol verdiyi digər hallar istisna olmaqla, informasiya texnologiyalarından əqidəyə dair məlumatların açıqlanması üçün istifadə edilməsi yolveriləndir.',
    'Hər kəsin şəxsi və ailə həyatına qanunsuz müdaxilədən müdafiə hüququ vardır.',
    'Fərdi məlumatların dairəsi və emalı Konstitusiya Qanunu ilə müəyyən edilir.'], ans: 2 },
  { id: 's3', subject: 'Məntiq', q: 'İlin aylarının birində 5 şənbə və 5 bazar günü, 4 cümə və 4 bazar ertəsi var. Bu halda növbəti aya aid göstəricini müəyyən edin.', opts: ['5 çərşənbə', '5 bazar', '5 cümə', '5 cümə axşamı', '5 şənbə'], ans: 0 },
  { id: 's4', subject: 'İnformatika', q: 'Elektron məktub göndərərkən Mövzu (Subject) sahəsini boş qoyduqda nə baş verir?', opts: [
    'Mövzu sahəsinin yazılması üçün elektron məktub geri qayıdır.', 'Məktub ünvana getmir, yenidən göndərmək lazımdır.', 'Məktub problemsiz şəkildə göndərilən ünvana çatır.',
    'Ünvanlanan şəxs məktubu alır, lakin oxuya bilmir.', 'Məktub göndərildiyi vaxtdan 24 saat sonra ünvana çatır.'], ans: 2 }
];

const S = { list: [], admin: false, sb: null, loaded: false, subj: '', shown: PAGE, picked: {}, seeded: false };
let root = null, dlg = null;

function norm(p) {
  p = p || {}; const opts = (Array.isArray(p.opts) ? p.opts : []).map(o => str(o, 400)).filter(Boolean).slice(0, 8);
  const ans = Math.min(Math.max(parseInt(p.ans, 10) || 0, 0), Math.max(0, opts.length - 1));
  return { id: str(p.id, 40) || newId(), subject: str(p.subject, 40), q: str(p.q, 900), opts, ans };
}
const normDoc = d => ({ list: (Array.isArray(d && d.list) ? d.list : []).map(norm).filter(x => x.q && x.opts.length >= 2) });
function apply(doc) { S.list = normDoc(doc).list; S.loaded = true; render(); }
function load() {
  const d = window.RARE_DOCS && window.RARE_DOCS.questions;
  if (d && Array.isArray(d.list)) { S.seeded = false; apply(d); } else { S.seeded = true; apply({ list: SEED }); }
}

async function mutate(fn, okMsg) {
  if (!S.sb || !S.admin) { say('Dəyişiklik üçün admin kimi daxil olun.'); return false; }
  try {
    const r = await S.sb.from('site').select('data').eq('doc', 'questions').maybeSingle();
    if (r.error) throw r.error;
    const cur = r.data && r.data.data && Array.isArray(r.data.data.list) ? normDoc(r.data.data) : { list: JSON.parse(JSON.stringify(S.list)) };
    fn(cur);
    const w = await S.sb.from('site').upsert({ doc: 'questions', data: cur, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
    if (w.error) throw w.error;
    (window.RARE_DOCS = window.RARE_DOCS || {}).questions = cur; apply(cur); say(okMsg || 'Saxlanıldı ✓'); return true;
  } catch (e) {
    console.error('[RARE suallar]', e); say('Saxlamaq alınmadı (' + (e.code || e.message || 'xəta') + ').'); return false;
  }
}

/* ---------- görünüş ---------- */
function cardHtml(it, idx) {
  const picked = S.picked[it.id], done = picked != null;
  const opts = it.opts.map((o, i) => {
    const cls = !done ? '' : i === it.ans ? ' ok' : i === picked ? ' bad' : ' dim';
    return `<li><button type="button" class="qs-o${cls}" data-act="pick" data-id="${esc(it.id)}" data-i="${i}"${done ? ' disabled' : ''}><span class="qs-l">${LET[i]}</span><span class="qs-t">${esc(o)}</span></button></li>`;
  }).join('');
  const res = done ? `<p class="qs-res ${picked === it.ans ? 'ok' : 'bad'}" role="status">${picked === it.ans ? '✓ Düzgündür!' : '✗ Səhvdir.'} <b>Cavab: ${LET[it.ans]}</b></p>` : '';
  const adm = S.admin ? `<div class="qs-adm"><button type="button" data-act="edit" data-id="${esc(it.id)}">✎ Redaktə</button><button type="button" data-act="up" data-id="${esc(it.id)}" aria-label="Yuxarı">▲</button><button type="button" data-act="down" data-id="${esc(it.id)}" aria-label="Aşağı">▼</button><button type="button" class="dg" data-act="del" data-id="${esc(it.id)}">🗑 Sil</button></div>` : '';
  return `<article class="qs-card"><header><span class="qs-n">Sual ${idx + 1}</span>${it.subject ? `<span class="qs-tag">${esc(it.subject)}</span>` : ''}</header>
    <h3>${esc(it.q)}</h3><ol class="qs-opts">${opts}</ol>${res}${adm}</article>`;
}
function render() {
  if (!root) return;
  const subjects = [...new Set(S.list.map(x => x.subject).filter(Boolean))];
  if (S.subj && !subjects.includes(S.subj)) S.subj = '';
  const L = S.list.filter(x => !S.subj || x.subject === S.subj);
  const shown = L.slice(0, S.shown);
  const answered = S.list.filter(x => S.picked[x.id] != null), right = answered.filter(x => S.picked[x.id] === x.ans).length;
  const bar = S.admin ? `<div class="im-tools" role="toolbar" aria-label="Admin alətləri"><span class="im-mode">${ic('shield')}Admin rejimi</span><button type="button" class="im-t pri" data-act="add">＋ Sual əlavə et</button><button type="button" class="im-t" data-act="toggleqs" title="${qsOff() ? 'Bölməni ziyarətçilərə yenidən göstər' : 'Bölməni ziyarətçilərdən gizlət (suallar silinmir)'}">${qsOff() ? '👁 Göstər' : '🙈 Gizlət'}</button>${qsOff() ? '<span class="im-mode">Ziyarətçilərə gizlidir</span>' : ''}</div>` : '';
  const chips = subjects.length > 1 ? `<div class="qs-chips" role="tablist" aria-label="Fənn">${['', ...subjects].map(s => `<button type="button" role="tab" class="qs-chip${s === S.subj ? ' on' : ''}" aria-selected="${s === S.subj}" data-act="subj" data-s="${esc(s)}">${s ? esc(s) : 'Hamısı'}</button>`).join('')}</div>` : '';
  root.innerHTML = `<div class="sec-head"><div><p class="eyebrow dark">Nümunə suallar</p><h2 id="qsTitle">Bilik səviyyəni yoxla</h2><p class="sec-sub">Variantı seçin – düzgün cavab dərhal göstərilir.</p></div></div>
    ${bar}${chips}
    ${answered.length ? `<p class="qs-score">Cavab verilən: <b>${answered.length}</b> · Düzgün: <b>${right}</b></p>` : ''}
    ${shown.length ? `<div class="qs-list">${shown.map((it, i) => cardHtml(it, S.list.indexOf(it))).join('')}</div>` : `<div class="im-empty"><b>Suallar tezliklə əlavə olunacaq.</b>${S.admin ? '<p>"＋ Sual əlavə et" düyməsi ilə ilk sualı yazın.</p>' : ''}</div>`}
    ${L.length > S.shown ? `<div class="qs-more"><button type="button" class="im-btn sec" data-act="more">Daha çox sual (${L.length - S.shown})</button></div>` : ''}`;
}

/* ---------- admin: sual redaktəsi ---------- */
function optRow(v, i, isAns) {
  return `<div class="qs-or"><label class="qs-rad" title="Düzgün cavab"><input type="radio" name="ans" value="${i}"${isAns ? ' checked' : ''}><b>${LET[i]}</b></label><input class="qo" maxlength="400" placeholder="Variant ${LET[i]}" value="${esc(v)}"><button type="button" class="im-rm2" data-rmo aria-label="Variantı sil">✕</button></div>`;
}
function openEditor(id) {
  const isNew = !id, it = isNew ? { id: newId(), subject: '', q: '', opts: ['', '', '', ''], ans: 0 } : S.list.find(x => x.id === id); if (!it) return;
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'qsEdit'; dlg.setAttribute('aria-labelledby', 'qsEdT'); document.body.append(dlg); }
  const subs = [...new Set(S.list.map(x => x.subject).filter(Boolean))];
  dlg.innerHTML = `<form class="im-ed" novalidate><header><h3 id="qsEdT">${isNew ? 'Yeni sual' : 'Sualı redaktə et'}</h3><button type="button" class="im-x" data-x aria-label="Bağla">✕</button></header>
    <div class="im-edb">
      <label>Fənn <small>(filtr üçün, məs. Məntiq)</small><input name="subject" list="qsSubs" maxlength="40" value="${esc(it.subject)}" placeholder="Azərbaycan dili, Məntiq, İnformatika…"><datalist id="qsSubs">${subs.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
      <label>Sual *<textarea name="q" rows="3" maxlength="900" required placeholder="Sualın mətni">${esc(it.q)}</textarea></label>
      <div class="im-f"><span>Variantlar <small>(düzgün cavabın solundakı düyməni seçin)</small></span><div id="qsOpts">${it.opts.map((o, i) => optRow(o, i, i === it.ans)).join('')}</div><button type="button" class="im-t" data-addo>＋ Variant əlavə et</button></div>
      <p class="im-err" id="qsErr" role="alert"></p></div>
    <footer><button type="button" class="im-t" data-x>Ləğv et</button><button type="submit" class="im-t pri" id="qsSave">Saxla</button></footer></form>`;
  const f = dlg.querySelector('form'), box = f.querySelector('#qsOpts');
  const relabel = () => [...box.querySelectorAll('.qs-or')].forEach((r, i) => { r.querySelector('b').textContent = LET[i]; r.querySelector('input[type=radio]').value = i; r.querySelector('.qo').placeholder = 'Variant ' + LET[i]; });
  f.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-x]')) return dlg.close();
    if (t.closest('[data-addo]')) { if (box.children.length >= 8) return; box.insertAdjacentHTML('beforeend', optRow('', box.children.length, false)); box.lastElementChild.querySelector('.qo').focus(); return; }
    const rm = t.closest('[data-rmo]'); if (rm) { if (box.children.length <= 2) return; const was = rm.closest('.qs-or').querySelector('input[type=radio]').checked; rm.closest('.qs-or').remove(); relabel(); if (was) box.querySelector('input[type=radio]').checked = true; }
  });
  f.addEventListener('submit', async e => {
    e.preventDefault(); const err = f.querySelector('#qsErr'); err.textContent = '';
    const rows = [...box.querySelectorAll('.qs-or')].map((r, i) => ({ v: r.querySelector('.qo').value.trim(), ans: r.querySelector('input[type=radio]').checked, i }));
    const q = str(f.q.value, 900); if (q.length < 3) { err.textContent = 'Sualın mətnini yazın.'; f.q.focus(); return; }
    const filled = rows.filter(r => r.v); if (filled.length < 2) { err.textContent = 'Ən azı 2 variant yazın.'; return; }
    const a = rows.find(r => r.ans); if (!a || !a.v) { err.textContent = 'Düzgün cavab olaraq boş olmayan variantı seçin.'; return; }
    const upd = norm({ id: it.id, subject: f.subject.value, q, opts: filled.map(r => r.v), ans: filled.indexOf(a) });
    const btn = f.querySelector('#qsSave'); btn.disabled = true; btn.textContent = 'Saxlanılır…';
    const ok = await mutate(d => { const i = d.list.findIndex(x => x.id === upd.id); if (i < 0) d.list.push(upd); else d.list[i] = upd; }, isNew ? 'Sual əlavə olundu ✓' : 'Saxlanıldı ✓');
    btn.disabled = false; btn.textContent = 'Saxla'; if (ok) { delete S.picked[upd.id]; dlg.close(); render(); }
  });
  dlg.showModal(); setTimeout(() => f.q.focus(), 40);
}

/* ---------- klik idarəsi ---------- */

/* Bölməni ziyarətçilərdən gizlət / yenidən göstər (admin paneldəki "Sayt tənzimləmələri" ilə eyni ayar: siteSet.showQuestions) */
const qsOff = () => document.documentElement.classList.contains('qs-off');
async function toggleSection() {
  if (!S.sb || !S.admin) { say('Dəyişiklik üçün admin kimi daxil olun.'); return; }
  const hide = !qsOff();
  if (hide && !confirm('“Nümunə suallar” bölməsi ziyarətçilərdən gizlədilsin? Suallar silinmir, istənilən vaxt yenidən göstərə bilərsiniz.')) return;
  try {
    const r = await S.sb.from('site').select('data').eq('doc', 'settings').maybeSingle();
    if (r.error) throw r.error;
    const cur = (r.data && r.data.data) || {};
    const merged = { ...cur, siteSet: { ...(cur.siteSet || {}), showQuestions: !hide } };
    const w = await S.sb.from('site').upsert({ doc: 'settings', data: merged, updated_at: new Date().toISOString() }, { onConflict: 'doc' });
    if (w.error) throw w.error;
    document.documentElement.classList.toggle('qs-off', hide);
    if (window.__rareSettingsSync) window.__rareSettingsSync(merged);
    render(); say(hide ? 'Bölmə ziyarətçilərdən gizlədildi ✓ (siz admin kimi görürsünüz)' : 'Bölmə yenidən göstərilir ✓');
  } catch (e) { console.error('[RARE suallar]', e); say('Saxlamaq alınmadı (' + (e.code || e.message || 'xəta') + ').'); }
}
async function onClick(e) {
  const b = e.target.closest('[data-act]'); if (!b) return; const id = b.dataset.id;
  switch (b.dataset.act) {
    case 'pick': S.picked[id] = +b.dataset.i; render(); break;
    case 'subj': S.subj = b.dataset.s; S.shown = PAGE; render(); break;
    case 'more': S.shown += PAGE; render(); break;
    case 'add': openEditor(null); break;
    case 'toggleqs': await toggleSection(); break;
    case 'edit': openEditor(id); break;
    case 'up': case 'down': await mutate(d => { const i = d.list.findIndex(x => x.id === id), j = i + (b.dataset.act === 'up' ? -1 : 1); if (i >= 0 && j >= 0 && j < d.list.length) { const [m] = d.list.splice(i, 1); d.list.splice(j, 0, m); } }, 'Sıra dəyişdi ✓'); break;
    case 'del': if (confirm('Bu sual silinsin? Əməliyyat geri qaytarılmır.')) await mutate(d => { d.list = d.list.filter(x => x.id !== id); }, 'Silindi ✓'); break;
  }
}

function init() {
  root = document.getElementById('qsRoot'); if (!root) return;
  root.addEventListener('click', onClick);
  if (!S.loaded) load();
}
window.addEventListener('rare:site', load);
window.addEventListener('rare:role', e => { S.admin = !!(e.detail && e.detail.on); document.documentElement.classList.toggle('qs-admin', S.admin); S.sb = (e.detail && e.detail.sb) || S.sb; render(); });
if (window.RARE_ADMIN) { S.admin = !!window.RARE_ADMIN.on; document.documentElement.classList.toggle('qs-admin', S.admin); S.sb = window.RARE_ADMIN.sb || null; }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
