/* RARE Academy – bölmələr arası naviqasiya: yan "rail" (aktiv bölmə), hamar keçid, başlıq vurğusu, menyu valideyn işıqlandırması */
(function () {
  'use strict';
  var S = [['home', 'Ana səhifə'], ['programs', 'İstiqamətlər'], ['about', 'Haqqımızda'], ['why', 'Niyə Rare Academy?'], ['how', 'Necə qoşulmaq olar?'], ['exam', 'Sınaqlar'], ['results', 'Nəticələr'], ['final', 'Son çağırış'], ['contact', 'Əlaqə']]
    .filter(function (x) { return document.getElementById(x[0]); });
  if (!S.length) return;
  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var rail = document.createElement('nav'); rail.className = 'rail'; rail.setAttribute('aria-label', 'Bölmələr');
  rail.innerHTML = S.map(function (x) { return '<a href="#' + x[0] + '" data-id="' + x[0] + '"><span>' + x[1] + '</span><i></i></a>'; }).join('');
  document.body.appendChild(rail);
  var links = [].slice.call(rail.querySelectorAll('a'));
  var menuMap = { programs: 'İstiqamətlər', about: 'Haqqımızda', why: 'Haqqımızda', how: 'Haqqımızda' };

  function setActive(id) {
    links.forEach(function (a) { var on = a.dataset.id === id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var parent = menuMap[id];
    document.querySelectorAll('.menu .dd > button').forEach(function (b) { b.classList.toggle('sec-on', !!parent && b.textContent.trim().indexOf(parent) === 0); });
    rail.classList.toggle('dark', id === 'home' || id === 'exam' || id === 'final' || id === 'contact');
  }
  var cur = '';
  function spy() {
    var y = window.scrollY + window.innerHeight * 0.34, id = S[0][0];
    S.forEach(function (x) { var el = document.getElementById(x[0]); if (el && el.getBoundingClientRect().top + window.scrollY <= y) id = x[0]; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) id = S[S.length - 1][0];
    if (id !== cur) { cur = id; setActive(id); }
    /* yuxarı menyu: yalnız cari bölməyə uyğun element aktiv olsun (köhnə izləyicini əvəz edir) */
    document.querySelectorAll('.menu > li > a[href^="#"]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + id); });
  }
  var tick = false;
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; spy(); }); } }, { passive: true });
  addEventListener('resize', spy); spy();

  /* Hamar keçid + başlıq vurğusu (menyu, rail, footer və bütün #bölmə linkləri üçün) */
  function flash(el) {
    var h = el.querySelector('h1,h2'); if (!h) return;
    h.classList.remove('hl'); void h.offsetWidth; h.classList.add('hl'); setTimeout(function () { h.classList.remove('hl'); }, 1800);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return;
    var id = a.getAttribute('href').slice(1); if (!id || id === 'chat') return;
    var el = document.getElementById(id); if (!el) return;
    e.preventDefault();
    var m = document.getElementById('menu'); if (m) m.classList.remove('open');
    var top = id === 'home' ? 0 : el.getBoundingClientRect().top + window.scrollY - (document.querySelector('.nav-shell') ? document.querySelector('.nav-shell').offsetHeight : 0) + 2;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
    try { history.replaceState(null, '', '#' + id); } catch (x) {}
    setTimeout(function () { flash(el); }, reduce ? 0 : 520);
  });
  if (location.hash && location.hash !== '#chat') { var t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(function () { flash(t); }, 700); }
})();
