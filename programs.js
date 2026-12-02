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

/* Sayt mətnləri (Rare_Academy_Sayt_Metnleri.pdf): admin hələ ətraflı məlumat yazmayıbsa, bu standart mətnlər göstərilir.
   Admin redaktorunda yazılan mətn həmişə bunlardan üstündür. */
const DEFAULTS = {
  "Dövlət qulluğu": { sub: "Dövlət qulluğu imtahanına test və müsahibə mərhələsi daxil olmaqla tam hazırlıq.", info: [{ h: "Proqram haqqında", t: "Gələcəyin dövlət qulluqçusu olmaq yolunda ilk addımınızı bizimlə atın!\n\nDövlət qulluğuna qəbul imtahanına peşəkar və sistemli hazırlıq proqramımız namizədlərin həm test, həm də müsahibə mərhələsinə hazırlaşmasını nəzərdə tutur. Tədris proqramı müvafiq imtahan istiqamətləri və tələbləri əsasında təşkil olunur." }, { h: "Tədris proqramımız", t: "Hazırlıq prosesi aşağıdakı fənləri əhatə edir:\n• Qanunvericilik – Azərbaycan Respublikasının qanunvericilik aktlarının izahı, mühüm maddələrin təhlili və imtahan formatına uyğun testlərin işlənməsi.\n• Məntiq – məntiqi təfəkkürün inkişaf etdirilməsi, müxtəlif çətinlik səviyyəli tapşırıqların həlli və imtahan strategiyalarının öyrədilməsi.\n• Azərbaycan dili – qrammatik qaydaların mənimsənilməsi, dil normalarının öyrənilməsi və test tapşırıqlarının həlli.\n• İnformatika – informasiya texnologiyaları, kompüter bilikləri və imtahan proqramına uyğun mövzuların tədrisi." }, { h: "Dərs prosesi necə təşkil olunur?", t: "Tədris prosesi iştirakçıların vaxtına və gündəlik məşğulluğuna uyğun şəkildə təşkil edilir.\n• Gündüz və axşam qrupları;\n• Sistemli və ardıcıl dərs proqramı;\n• Mövzuların ətraflı və anlaşıqlı izahı;\n• İmtahan formatına uyğun test tapşırıqlarının işlənməsi;\n• Keçilən mövzuların mütəmadi təkrarı;\n• Namizədlərin bilik səviyyəsinin yoxlanılması və nəticələrinin izlənilməsi." }, { h: "İmtahan mərhələsinə kompleks hazırlıq", t: "Hazırlıq proqramı yalnız test imtahanı ilə məhdudlaşmır. Test mərhələsini uğurla tamamlayan namizədlər üçün müsahibə mərhələsinə də hazırlıq təşkil olunur.\n• Azərbaycan Respublikasının Konstitusiyası;\n• Dövlət qulluğu haqqında Azərbaycan Respublikasının Qanunu;\n• Dövlət qulluqçularının etik davranış qaydaları;\n• Vəzifə və qulluq funksiyalarına uyğun biliklər;\n• Müsahibələrdə tez-tez qarşıya çıxan suallar;\n• Praktiki sual-cavab və sınaq müsahibələri.\n\nNamizədlərin nəzəri bilikləri ilə yanaşı, fikirlərini sərbəst, aydın və əsaslandırılmış şəkildə ifadə etmək bacarıqlarının inkişafına da xüsusi diqqət yetirilir." }, { h: "Nə üçün bizi seçməlisiniz?", t: "• Təcrübəli və peşəkar müəllim heyəti;\n• Gündüz və axşam tədris qrupları;\n• İmtahan proqramına uyğun hazırlıq;\n• Mövzuların sistemli və ətraflı izahı;\n• Test və müsahibə mərhələsini əhatə edən hazırlıq;\n• Namizədlərə fərdi yanaşma;\n• Nəticəyönümlü tədris prosesi.\n\nMəqsədimiz yalnız imtahana hazırlamaq deyil, dövlət qulluğuna qəbul yolunda namizədlərə düzgün bilik və bacarıqlar qazandırmaqdır!" }, { h: "Kimlər üçündür", t: "Ali təhsilli, dövlət qulluğuna ilk dəfə müraciət edən və ya sertifikatını yeniləmək istəyən namizədlər." }, { h: "Qeydiyyat", t: "Dövlət qulluğu imtahanına hazırlaşmaq istəyən hər kəsi tədris proqramımıza qoşulmağa dəvət edirik. Ətraflı məlumat və qeydiyyat üçün bizimlə əlaqə saxlayın." }] },
  "Magistratura": { sub: "Məntiq, informatika və xarici dil üzrə magistratura imtahanına peşəkar hazırlıq.", info: [{ h: "Proqram haqqında", t: "Magistratura imtahanı 3 saat 30 dəqiqə davam edir: məntiq, informatika və xarici dil üzrə 95 test və xarici dildə esse, cəmi 100 bal. Proqram hər üç fənni əhatə edir, esse yazma üzrə ayrıca məşqlər keçirilir. 3 fənn üzrə kompleks paket və ya seçilmiş fənn üzrə fərdi/qrup hazırlıq mümkündür. Vaxt idarəetməsi və mürəkkəb sual tiplərinin qısa həll yolları əsas diqqətdədir." }, { h: "Kimlər üçündür", t: "Bakalavrı bitirmiş və ya son kursda oxuyan tələbələr." }] },
  "Abituriyent": { sub: "Buraxılış və ali məktəbə qəbul imtahanlarına ixtisas qrupları üzrə hazırlıq.", info: [{ h: "Proqram haqqında", t: "Proqram buraxılış imtahanını (I mərhələ) və ixtisas qrupları üzrə qəbul imtahanını (II mərhələ) əhatə edir. Tələbə seçdiyi qrupa uyğun fənlər üzrə hazırlaşır, müntəzəm sınaqlarla balını izləyir. Valideynlərə aylıq inkişaf hesabatı göndərilir." }, { h: "Kimlər üçündür", t: "IX–XI sinif şagirdləri və əvvəlki illərin məzunları." }] },
  "Miqrasiya": { sub: "Dövlət Miqrasiya Xidmətinə qəbul imtahanına hazırlıq və sınaqlar.", info: [{ h: "Proqram haqqında", t: "Hazırlıq Dövlət Miqrasiya Xidmətinin rəsmi test proqramı əsasında qurulur: Azərbaycan dili, məntiq, kompüter bilikləri və miqrasiya qanunvericiliyi. Qanunvericilik bloku Miqrasiya Məcəlləsi və əlaqəli qanunlar üzrə mövzu-mövzu keçilir." }, { h: "Kimlər üçündür", t: "Miqrasiya orqanlarında işləmək istəyən namizədlər." }] },
  "Gömrük hazırlığı": { sub: "Gömrük orqanlarına qəbul imtahanına keyfiyyətli hazırlıq.", info: [{ h: "Proqram haqqında", t: "Dövlət Gömrük Komitəsinə qəbul üçün elan olunan imtahan proqramına uyğun hazırlıq. Gömrük Məcəlləsi və əlaqəli qanunvericilik, məntiq və ümumi bilik blokları üzrə dərslər, real imtahan formatında sınaqlar." }, { h: "Kimlər üçündür", t: "Gömrük orqanlarında xidmət etmək istəyən namizədlər." }] },
  "İcra məmuru": { sub: "Dövlət icra məmuru müsabiqəsinə test və söhbət mərhələsi üzrə hazırlıq.", info: [{ h: "Proqram haqqında", t: "Ədliyyə Nazirliyinin müsabiqəsi test imtahanından və söhbət mərhələsindən ibarətdir. Hazırlıq Konstitusiya, \"Dövlət icra məmurları haqqında\" və \"İcra haqqında\" qanunlar daxil olmaqla rəsmi siyahıdakı normativ aktları əhatə edir. Əlavə olaraq məntiq, ümumi bilik və söhbət mərhələsi üçün müsahibə məşqləri keçirilir." }, { h: "Kimlər üçündür", t: "Ali təhsilli, icra məmuru vəzifəsinə müraciət etmək istəyən namizədlər." }] },
  "Səfərbərlik": { sub: "Səfərbərlik xidmətinə qəbul imtahanına hazırlıq və sınaqlar.", info: [{ h: "Proqram haqqında", t: "Səfərbərlik və Hərbi Xidmətə Çağırış üzrə Dövlət Xidmətinə qəbul üçün elan olunan imtahan proqramına uyğun hazırlıq. Qanunvericilik, məntiq və ümumi bilik üzrə dərslər, real imtahan formatında sınaqlar." }, { h: "Kimlər üçündür", t: "Bu xidmətdə işləmək istəyən namizədlər." }] },
  "Xarici dillər": { sub: "İngilis, rus və alman dilləri — sıfırdan sərbəst danışığa qədər.", info: [{ h: "Proqram haqqında", t: "Dərslər səviyyəyə görə qruplaşdırılır (A1–C1). Qrammatika və lüğət ehtiyatı ilə yanaşı, danışıq, dinləyib-anlama və yazı bacarıqları üzrə işlənilir. İmtahan məqsədli (magistratura, dövlət qulluğu, IELTS) və ümumi danışıq kursları ayrıca təqdim olunur." }, { h: "Kimlər üçündür", t: "Məktəblilər, tələbələr və iş üçün dil öyrənən böyüklər." }] },
  "Şahmat dərsləri": { sub: "Məntiqi təfəkkürü və diqqəti inkişaf etdirən şahmat dərsləri.", info: [{ h: "Proqram haqqında", t: "Başlanğıc, orta və irəli səviyyələr üzrə qruplar. Proqram açılışlar, taktika, endşpil və oyun analizini əhatə edir. Daxili turnirlər tələbələrin inkişafını ölçməyə imkan verir." }, { h: "Kimlər üçündür", t: "Uşaqlar və böyüklər." }] }
};
const OLD_SUBS = new Set(["Uğurlu karyera üçün hazırlıq", "Vətənə xidmətə hazırlıq", "Qanunla peşəkar hazırlıq", "Beynəlxalq imkanlar üçün hazırlıq", "Ali təhsil üçün hazırlıq", "Peşəkar bilik, uğurlu karyera", "Rus, Alman və İngilis dili", "Strategiya və məntiq"]);
const withDefaults = p => {
  const d = DEFAULTS[p.title]; if (!d) return p;
  const q = { ...p };
  if (!String(q.sub || '').trim() || OLD_SUBS.has(q.sub)) q.sub = d.sub;
  const empty = !(q.info || []).some(b => (b.h || '').trim() || (b.t || '').trim());
  const stale = q.title === 'Dövlət qulluğu' && q.info && q.info[0] && String(q.info[0].t || '').startsWith('Dövlət orqanlarında karyera qurmaq istəyənlər üçün proqram.');   // əvvəlki qısa standart mətn → yeni təqdimat mətni
  if (empty || stale) q.info = d.info.map(b => ({ ...b }));
  return q;
};
export function setList(list) { state.list = (Array.isArray(list) && list.length ? list : seedFromDom().map(p => ({ ...p }))).map(withDefaults); }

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
export 
/* Mətn blokları: "• " ilə başlayan sətirlər siyahıya, qalanları abzaslara çevrilir */
function fmtBlock(t) {
  const out = []; let ul = null, para = [];
  const flush = () => { if (para.length) { out.push(`<p>${para.join('<br>')}</p>`); para = []; } };
  String(t).split(/\r?\n/).forEach(line => {
    const m = /^\s*(?:[•●▪]|-\s)\s*(.+)$/.exec(line);
    if (m) { flush(); (ul = ul || []).push(`<li>${esc(m[1])}</li>`); }
    else { if (ul) { out.push(`<ul class="pd-ul">${ul.join('')}</ul>`); ul = null; } if (line.trim()) para.push(esc(line)); else flush(); }
  });
  if (ul) out.push(`<ul class="pd-ul">${ul.join('')}</ul>`); flush();
  return out.join('');
}

function renderDetail(p) {
  const body = document.getElementById('pdBody');
  const blocks = (p.info || []).filter(b => (b.h || '').trim() || (b.t || '').trim());
  const sch = (p.schedule || []).filter(r => (r.d || '').trim() || (r.t || '').trim() || (r.n || '').trim());
  const poster = okImg(p.poster) ? `<img class="pd-poster" src="${esc(p.poster)}" alt="${esc(p.title)} posteri">` : '';
  const schHtml = sch.length ? `<section><h4>Dərs cədvəli</h4><div class="pd-sch"><table><thead><tr><th>Gün</th><th>Vaxt</th><th>Mövzu / müəllim</th></tr></thead><tbody>${sch.map(r => `<tr><td>${esc(r.d)}</td><td>${esc(r.t)}</td><td>${esc(r.n)}</td></tr>`).join('')}</tbody></table></div></section>` : '';
  body.innerHTML = `<div class="pd-head${okImg(p.cover) ? ' has-cover' : ''}"${okImg(p.cover) ? ` style="background-image:linear-gradient(180deg,#0A1A3A55,#0A1A3Ad9),url('${esc(p.cover)}')"` : ''}><span class="pd-ic">${svg(p.icon)}</span><div><h3 id="pdTitle">${esc(p.title)}</h3><p>${esc(p.sub)}</p></div></div>
    <div class="pd-blocks">${poster}${blocks.length || poster || schHtml ? blocks.map(b => `<section>${b.h ? `<h4>${esc(b.h)}</h4>` : ''}${b.t ? fmtBlock(b.t) : ''}</section>`).join('') + schHtml : '<p class="pd-empty">Ətraflı məlumat tezliklə əlavə olunacaq.</p>'}</div>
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
