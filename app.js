/* منطق الموقع المشترك: المشغّل + بناء صفحات التراويح والفروض والإصدارات */

const D = window.DATA || {};
const $ = (s, el = document) => el.querySelector(s);
const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const PRAYER = { fajr: 'الفجر', maghrib: 'المغرب', isha: 'العشاء' };
const ORD = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة',
  'الحادية عشرة', 'الثانية عشرة', 'الثالثة عشرة', 'الرابعة عشرة', 'الخامسة عشرة', 'السادسة عشرة', 'السابعة عشرة', 'الثامنة عشرة',
  'التاسعة عشرة', 'العشرون', 'الحادية والعشرون', 'الثانية والعشرون', 'الثالثة والعشرون', 'الرابعة والعشرون', 'الخامسة والعشرون',
  'السادسة والعشرون', 'السابعة والعشرون', 'الثامنة والعشرون', 'التاسعة والعشرون', 'الثلاثون'];
const years = obj => Object.keys(obj || {}).sort((a, b) => b - a);

/* ================= المشغّل ================= */
const audio = new Audio();
let current = null, demoTimer = null, demoPct = 0;

function playerEl() {
  let p = $('#player');
  if (p) return p;
  p = document.createElement('div');
  p.id = 'player'; p.className = 'player'; p.hidden = true;
  p.innerHTML = `
    <button class="pbtn" aria-label="تشغيل/إيقاف"></button>
    <div class="pinfo"><strong></strong><small></small></div>
    <div class="pbar"><i></i></div>`;
  document.body.appendChild(p);
  $('.pbtn', p).addEventListener('click', toggle);
  return p;
}
function setProgress(pct) { $('.pbar i', playerEl()).style.width = pct + '%'; }
function setState(on) {
  playerEl().classList.toggle('playing', on);
  document.querySelectorAll('.track').forEach(t => t.classList.toggle('playing', on && t === current?.row));
}
function play(item, row) {
  const p = playerEl();
  p.hidden = false;
  $('strong', p).textContent = item.title;
  $('small', p).textContent = item.sub || '';
  document.querySelectorAll('.track.active').forEach(t => t.classList.remove('active'));
  row?.classList.add('active');
  current = { item, row };
  clearInterval(demoTimer); audio.pause();
  if (item.src) {
    audio.src = item.src; audio.play();
  } else {
    // لا يوجد ملف صوت بعد: عرض تجريبي للتقدّم فقط
    demoPct = 0; demoTimer = setInterval(() => setProgress(demoPct = (demoPct + 0.5) % 100), 400);
  }
  setState(true);
}
function toggle() {
  if (!current) return;
  const on = !playerEl().classList.contains('playing');
  if (current.item.src) on ? audio.play() : audio.pause();
  else { clearInterval(demoTimer); if (on) demoTimer = setInterval(() => setProgress(demoPct = (demoPct + 0.5) % 100), 400); }
  setState(on);
}
audio.addEventListener('timeupdate', () => audio.duration && setProgress(audio.currentTime / audio.duration * 100));
audio.addEventListener('ended', () => setState(false));

/* ================= عناصر مشتركة ================= */
function trackRow(badge, item, sub) {
  const li = document.createElement('li');
  li.className = 'track';
  li.innerHTML = `
    <span class="badge">${badge}</span>
    <div class="tinfo"><strong></strong><small></small></div>
    ${item.duration ? `<span class="dur">${item.duration}</span>` : ''}
    ${item.src ? `<a class="dl" href="${item.src}" download aria-label="تحميل"><svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg></a>` : ''}
    <button class="tplay" aria-label="تشغيل"></button>`;
  $('strong', li).textContent = item.title;
  $('small', li).textContent = sub;
  $('.tplay', li).addEventListener('click', () => {
    if (current?.row === li) return toggle();
    play({ ...item, sub }, li);
  });
  return li;
}
function chips(el, list, active, onPick, label = toAr) {
  el.innerHTML = '';
  list.forEach(v => {
    const b = document.createElement('button');
    b.className = 'chip' + (v === active ? ' on' : '');
    b.textContent = label(v);
    b.addEventListener('click', () => {
      el.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
      b.classList.add('on'); onPick(v);
    });
    el.appendChild(b);
  });
}
const empty = msg => `<li class="empty">${msg}</li>`;

/* ================= الصفحات ================= */
const pages = {

  home() {
    // أعداد الأقسام في البطاقات
    const tNights = years(D.taraweeh).reduce((n, y) => n + D.taraweeh[y].length, 0);
    const set = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt; };
    set('#count-taraweeh', `${toAr(tNights)} ليلة في ${toAr(years(D.taraweeh).length)} سنوات`);
    set('#count-releases', `${toAr((D.releases || []).length)} إصدارات`);

    const btn = $('#resume-play'), bar = $('.progress i');
    let t = null, pct = 62;
    btn?.addEventListener('click', () => {
      const on = btn.classList.toggle('playing');
      clearInterval(t);
      if (on) t = setInterval(() => { pct = Math.min(100, pct + 0.3); bar.style.width = pct + '%'; }, 400);
    });
  },

  taraweeh() {
    const ys = years(D.taraweeh), list = $('#list');
    const show = y => {
      const items = D.taraweeh[y] || [];
      $('#summary').textContent = `رمضان ${toAr(y)}هـ، ${toAr(items.length)} ليلة`;
      list.innerHTML = items.length ? '' : empty('لا توجد تلاوات لهذه السنة بعد');
      items.forEach(it => list.appendChild(
        trackRow(toAr(it.night), it, `الليلة ${ORD[it.night] || toAr(it.night)}، ${it.detail}`)));
    };
    chips($('#years'), ys, ys[0], show, y => `${toAr(y)}هـ`);
    show(ys[0]);
  },

  prayers() {
    const ys = years(D.prayers), list = $('#list');
    let year = ys[0], prayer = 'all';
    const show = () => {
      const items = (D.prayers[year] || []).filter(it => prayer === 'all' || it.prayer === prayer);
      list.innerHTML = items.length ? '' : empty('لا توجد تلاوات هنا بعد');
      items.forEach(it => list.appendChild(trackRow(PRAYER[it.prayer][2], it, `${PRAYER[it.prayer]}، ${it.detail}`)));
    };
    chips($('#prayer-seg'), ['all', 'fajr', 'maghrib', 'isha'], 'all', v => { prayer = v; show(); },
      v => v === 'all' ? 'الكل' : PRAYER[v]);
    chips($('#years'), ys, year, y => { year = y; show(); }, y => `${toAr(y)}هـ`);
    show();
  },

  releases() {
    const id = new URLSearchParams(location.search).get('id');
    const rel = (D.releases || []).find(r => r.id === id);
    if (!rel) {
      const grid = $('#grid');
      (D.releases || []).forEach((r, i) => {
        const a = document.createElement('a');
        a.href = `releases.html?id=${encodeURIComponent(r.id)}`;
        a.className = 'rcard';
        a.innerHTML = `<div class="rcover c${i % 3 + 1}"></div><strong></strong><small>${toAr(r.year)}هـ، ${toAr(r.tracks.length)} مقطع</small>`;
        if (r.cover) $('.rcover', a).style.backgroundImage = `url("${r.cover}")`;
        $('strong', a).textContent = r.name;
        grid.appendChild(a);
      });
      return;
    }
    // صفحة إصدار واحد
    $('#grid').hidden = true;
    $('#detail').hidden = false;
    $('#page-title').textContent = 'الإصدار';
    $('#back').href = 'releases.html';
    $('#rel-name').textContent = rel.name;
    $('#rel-meta').textContent = `${toAr(rel.year)}هـ، ${toAr(rel.tracks.length)} مقطع`;
    if (rel.cover) $('#rel-cover').style.backgroundImage = `url("${rel.cover}")`;
    const list = $('#list');
    list.innerHTML = rel.tracks.length ? '' : empty('ستُضاف المقاطع قريبًا');
    rel.tracks.forEach((t, i) => list.appendChild(trackRow(toAr(i + 1), t, t.detail || rel.name)));
  }
};

pages[document.body.dataset.page]?.();
