/* RARE Academy – "Nəticələr" bölməsi: məzun kartları.
   Məlumat: site cədvəli, doc="results" → { list:[{ id, name, photo, program, score, place }] } (admin paneli → Nəticələr) */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const okImg = u => typeof u === 'string' && /^(https:\/\/|data:image\/)/.test(u);
const initials = n => String(n).trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toLocaleUpperCase('az');

export function renderResults(doc) {
  const ul = document.getElementById('grads'), empty = document.getElementById('gradsEmpty'); if (!ul) return;
  const list = doc && Array.isArray(doc.list) ? doc.list.filter(x => x && String(x.name || '').trim()) : [];
  ul.hidden = !list.length; if (empty) empty.hidden = !!list.length;
  ul.innerHTML = list.map(g => `<li class="grad">
    <div class="g-ph${okImg(g.photo) ? '' : ' no'}">${okImg(g.photo) ? `<img src="${esc(g.photo)}" alt="${esc(g.name)}" loading="lazy">` : `<span>${esc(initials(g.name))}</span>`}</div>
    <b class="g-name">${esc(g.name)}</b>
    ${g.program ? `<span class="g-prog">${esc(g.program)}</span>` : ''}
    ${g.score ? `<div class="g-score"><small>Topladığı bal</small><strong>${esc(g.score)}</strong></div>` : ''}
    ${g.place ? `<div class="g-place"><small>Qəbul olduğu yer / vəzifə</small><span>${esc(g.place)}</span></div>` : ''}
  </li>`).join('');
}
