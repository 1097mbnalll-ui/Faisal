/* =========================================================
   منطق الموقع المشترك
   - المشغّل (صوت حقيقي إن وُجد الرابط، وإلا عرض تجريبي)
   - المفضلة والتحميلات وآخر استماع (تُحفظ في الجهاز)
   - بناء صفحات: الرئيسية · التراويح · الفروض · الإصدارات · المفضلة · تحميلاتي
   ========================================================= */

const D = window.DATA || {};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const PRAYER = { fajr: 'الفجر', maghrib: 'المغرب', isha: 'العشاء' };
const ORD = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة',
  'الحادية عشرة', 'الثانية عشرة', 'الثالثة عشرة', 'الرابعة عشرة', 'الخامسة عشرة', 'السادسة عشرة', 'السابعة عشرة', 'الثامنة عشرة',
  'التاسعة عشرة', 'العشرون', 'الحادية والعشرون', 'الثانية والعشرون', 'الثالثة والعشرون', 'الرابعة والعشرون', 'الخامسة والعشرون',
  'السادسة والعشرون', 'السابعة والعشرون', 'الثامنة والعشرون', 'التاسعة والعشرون', 'الثلاثون'];
const years = obj => Object.keys(obj || {}).sort((a, b) => b - a);
const fmtTime = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/* ================= التخزين في الجهاز ================= */
const store = {
  get: (k, def) => { try { return JSON.parse(localStorage.getItem('fh:' + k)) ?? def; } catch { return def; } },
  set: (k, v) => { try { localStorage.setItem('fh:' + k, JSON.stringify(v)); } catch {} }
};
const favs = () => store.get('favs', {});
const downloads = () => store.get('downloads', {});
const isFav = id => !!favs()[id];
function toggleFav(item) {
  const f = favs();
  if (f[item.id]) delete f[item.id]; else f[item.id] = { ...item, added: Date.now() };
  store.set('favs', f);
  return !!f[item.id];
}

/* ================= فهرسة كل التلاوات بمعرّف ثابت ================= */
function allItems() {
  const out = [];
  years(D.taraweeh).forEach(y => (D.taraweeh[y] || []).forEach((it, i) => out.push({
    ...it, id: `t-${y}-${i}`, badge: toAr(it.night), note: it.detail,
    sub: `الليلة ${ORD[it.night] || toAr(it.night)}، رمضان ${toAr(y)}هـ`
  })));
  years(D.prayers).forEach(y => (D.prayers[y] || []).forEach((it, i) => out.push({
    ...it, id: `p-${y}-${i}`, badge: PRAYER[it.prayer][2],
    sub: `${PRAYER[it.prayer]}، ${it.detail || toAr(y) + 'هـ'}`
  })));
  (D.releases || []).forEach(r => r.tracks.forEach((t, i) => out.push({
    ...t, id: `r-${r.id}-${i}`, badge: toAr(i + 1), sub: r.name
  })));
  return out;
}
const byId = id => allItems().find(it => it.id === id);

/* ================= المشغّل ================= */
const audio = new Audio();
audio.preload = 'none';
let current = null, demoTimer = null, demoPct = 0;

function playerEl() {
  let p = $('#player');
  if (p) return p;
  p = document.createElement('div');
  p.id = 'player'; p.className = 'player'; p.hidden = true;
  p.innerHTML = `
    <button class="pbtn" aria-label="تشغيل/إيقاف"></button>
    <div class="pinfo"><strong></strong><small></small></div>
    <span class="ptime"></span>
    <div class="pbar"><i></i></div>`;
  document.body.appendChild(p);
  $('.pbtn', p).addEventListener('click', toggle);
  $('.pbar', p).addEventListener('click', e => {
    const r = e.currentTarget.getBoundingClientRect();
    const pct = (r.right - e.clientX) / r.width; // RTL: البداية من اليمين
    if (current?.src && audio.duration) audio.currentTime = pct * audio.duration;
    else { demoPct = pct * 100; setProgress(demoPct); }
  });
  return p;
}
function setProgress(pct) {
  $('.pbar i', playerEl()).style.width = pct + '%';
  const rb = $('#resume .progress i'); if (rb && current?.id === store.get('last', {}).id) rb.style.width = pct + '%';
}
function saveLast(pct, time) {
  if (!current) return;
  store.set('last', { id: current.id, title: current.title, sub: current.sub, src: current.src || '', pct, time, at: Date.now() });
}
function syncRows() {
  const on = playerEl().classList.contains('playing');
  $$('.track').forEach(t => {
    const mine = t.dataset.id === current?.id;
    t.classList.toggle('active', mine);
    t.classList.toggle('playing', mine && on);
  });
  $('#resume-play')?.classList.toggle('playing', on && current?.id === store.get('last', {}).id);
}
function setState(on) { playerEl().classList.toggle('playing', on); syncRows(); }

function startDemo() {
  clearInterval(demoTimer);
  demoTimer = setInterval(() => {
    demoPct = Math.min(100, demoPct + 0.4);
    setProgress(demoPct); saveLast(demoPct, 0);
    if (demoPct >= 100) { clearInterval(demoTimer); setState(false); }
  }, 400);
}

function play(item, startAt = 0) {
  if (!item.src && item.youtube) return playVideo(item, startAt);
  closeVideo();
  const p = playerEl();
  p.hidden = false;
  $('strong', p).textContent = item.title;
  $('small', p).textContent = item.sub || '';
  $('.ptime', p).textContent = '';
  current = item;
  clearInterval(demoTimer); audio.pause();
  if (item.src) {
    audio.src = item.src;
    audio.currentTime = 0;
    if (startAt) audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt; }, { once: true });
    audio.play().catch(() => setState(false));
  } else {
    demoPct = startAt; setProgress(demoPct); startDemo(); // لا يوجد ملف صوت بعد: عرض تجريبي
  }
  saveLast(item.src ? 0 : demoPct, startAt);
  setState(true);
  mediaSession(item);
}
function toggle() {
  if (!current) return;
  if (!current.src && current.youtube) {
    if (!yt?.getPlayerState) return;
    yt.getPlayerState() === 1 ? yt.pauseVideo() : yt.playVideo();
    return;
  }
  const on = !playerEl().classList.contains('playing');
  if (current.src) on ? audio.play() : audio.pause();
  else on ? startDemo() : clearInterval(demoTimer);
  setState(on);
}
audio.addEventListener('timeupdate', () => {
  if (!audio.duration || !isFinite(audio.duration)) return; // طول الملف غير معروف بعد
  const pct = audio.currentTime / audio.duration * 100;
  setProgress(pct);
  $('.ptime', playerEl()).textContent = fmtTime(audio.duration - audio.currentTime);
  saveLast(pct, audio.currentTime);
});
audio.addEventListener('ended', () => { setState(false); saveLast(100, 0); });

// التحكم من شاشة القفل وسماعات البلوتوث
function mediaSession(item) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: item.title, artist: 'فيصل بن محمد الهاجري', album: item.sub || '',
    artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }]
  });
  navigator.mediaSession.setActionHandler('play', () => { if (!playerEl().classList.contains('playing')) toggle(); });
  navigator.mediaSession.setActionHandler('pause', () => { if (playerEl().classList.contains('playing')) toggle(); });
}


/* ================= مشغّل يوتيوب الرسمي (للتسجيلات بلا ملف صوت) ================= */
let yt = null, ytTimer = null, ytApi = null;
function loadYtApi() {
  if (ytApi) return ytApi;
  ytApi = new Promise(res => {
    if (window.YT?.Player) return res();
    window.onYouTubeIframeAPIReady = res;
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => res(); // دون اتصال: يبقى الفيديو يعمل بدون تتبّع التقدّم
    document.head.appendChild(s);
  });
  return ytApi;
}
function videoSheet() {
  let v = $('#vsheet');
  if (v) return v;
  v = document.createElement('div');
  v.id = 'vsheet'; v.className = 'vsheet'; v.hidden = true;
  v.innerHTML = `
    <div class="vhead">
      <div class="pinfo"><strong></strong><small></small></div>
      <button class="vclose" aria-label="إغلاق"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="vframe"></div>
    <div class="vfoot">
      <button class="vchapter" hidden></button>
      <a class="vlink" target="_blank" rel="noopener">فتح في يوتيوب ↗</a>
    </div>`;
  document.body.appendChild(v);
  $('.vclose', v).addEventListener('click', closeVideo);
  return v;
}
function playVideo(item, startAt = 0) {
  audio.pause(); clearInterval(demoTimer);
  const pl = $('#player'); if (pl) pl.hidden = true;
  const v = videoSheet();
  current = item;
  $('strong', v).textContent = item.title;
  $('small', v).textContent = item.sub || '';
  $('.vlink', v).href = `https://www.youtube.com/watch?v=${item.youtube}${startAt ? `&t=${Math.floor(startAt)}s` : ''}`;
  const ch = $('.vchapter', v);
  ch.hidden = !item.chapterStart;
  if (item.chapterStart) {
    ch.textContent = `انتقل إلى الدعاء (${toAr(fmtTime(item.chapterStart))})`;
    ch.onclick = () => yt?.seekTo ? yt.seekTo(item.chapterStart, true) : null;
  }
  const frame = $('.vframe', v);
  frame.innerHTML = '';
  const ifr = document.createElement('iframe');
  ifr.src = `https://www.youtube-nocookie.com/embed/${item.youtube}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&start=${Math.floor(startAt)}&origin=${encodeURIComponent(location.origin)}`;
  ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  ifr.allowFullscreen = true;
  ifr.title = item.title;
  frame.appendChild(ifr);
  v.hidden = false;
  document.body.classList.add('video-open');
  saveLast(0, startAt);
  setState(true);

  clearInterval(ytTimer); yt = null;
  loadYtApi().then(() => {
    if (!window.YT?.Player || current !== item) return;
    yt = new YT.Player(ifr, { events: { onStateChange: e => setState(e.data === 1 || e.data === 3) } });
    ytTimer = setInterval(() => {
      if (!yt?.getDuration) return;
      const d = yt.getDuration(), t = yt.getCurrentTime();
      if (d) { saveLast(t / d * 100, t); }
    }, 3000);
  });
}
function closeVideo() {
  const v = $('#vsheet');
  if (!v || v.hidden) return;
  if (yt?.getCurrentTime && current?.youtube) {
    const d = yt.getDuration(), t = yt.getCurrentTime();
    if (d) saveLast(t / d * 100, t);
  }
  clearInterval(ytTimer); yt = null;
  $('.vframe', v).innerHTML = '';
  v.hidden = true;
  document.body.classList.remove('video-open');
  setState(false);
}

/* ================= التحميل للاستماع بدون إنترنت ================= */
async function download(item, btn) {
  if (!item.src) return;
  btn.classList.add('busy');
  try {
    if ('caches' in window) {
      const c = await caches.open('fh-audio');
      await c.add(new Request(item.src, { mode: 'no-cors' }));
    }
    const d = downloads(); d[item.id] = { ...item, added: Date.now() }; store.set('downloads', d);
    btn.classList.add('done');
    toast('تم الحفظ في تحميلاتي');
  } catch {
    // إن تعذّر الحفظ في الموقع، نفتح الملف للتنزيل على الجهاز
    const a = document.createElement('a'); a.href = item.src; a.download = ''; a.click();
  }
  btn.classList.remove('busy');
}
async function removeDownload(item) {
  const d = downloads(); delete d[item.id]; store.set('downloads', d);
  if ('caches' in window && item.src) (await caches.open('fh-audio')).delete(item.src);
}

function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ================= صف التلاوة ================= */
const ICON = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
function trackRow(item, { onRemove } = {}) {
  const li = document.createElement('li');
  li.className = 'track';
  li.dataset.id = item.id;
  li.innerHTML = `
    <span class="badge"></span>
    <div class="tinfo"><strong></strong><small></small>${item.note ? '<em class="note"></em>' : ''}</div>
    ${item.duration ? `<span class="dur">${item.duration}</span>` : ''}
    ${onRemove ? `<button class="ibtn rm" aria-label="إزالة">${ICON.x}</button>` : `
      <button class="ibtn fav${isFav(item.id) ? ' on' : ''}" aria-label="المفضلة">${ICON.heart}</button>
      ${item.src ? `<button class="ibtn dl${downloads()[item.id] ? ' done' : ''}" aria-label="تحميل">${ICON.dl}</button>` : ''}`}
    <button class="tplay" aria-label="تشغيل"></button>`;
  $('.badge', li).textContent = item.badge;
  $('strong', li).textContent = item.title;
  $('small', li).textContent = item.sub;
  if (item.note) $('.note', li).textContent = item.note;
  if (item.youtube && !item.src) li.classList.add('is-video');
  $('.tplay', li).addEventListener('click', () => current?.id === item.id ? toggle() : play(item));
  $('.fav', li)?.addEventListener('click', e => {
    const on = toggleFav(item);
    e.currentTarget.classList.toggle('on', on);
    toast(on ? 'أُضيفت إلى المفضلة' : 'أُزيلت من المفضلة');
  });
  $('.dl', li)?.addEventListener('click', e => !e.currentTarget.classList.contains('done') && download(item, e.currentTarget));
  $('.rm', li)?.addEventListener('click', () => onRemove(item, li));
  if (current?.id === item.id) { li.classList.add('active'); li.classList.toggle('playing', playerEl().classList.contains('playing')); }
  return li;
}
function chips(el, list, active, onPick, label = toAr) {
  el.innerHTML = '';
  list.forEach(v => {
    const b = document.createElement('button');
    b.className = 'chip' + (v === active ? ' on' : '');
    b.textContent = label(v);
    b.addEventListener('click', () => {
      $$('.chip', el).forEach(c => c.classList.remove('on'));
      b.classList.add('on'); onPick(v);
    });
    el.appendChild(b);
  });
}
const emptyRow = msg => `<li class="empty">${msg}</li>`;
const index = () => { const m = {}; allItems().forEach(it => m[it.id] = it); return m; };

/* ================= الصفحات ================= */
const pages = {

  home() {
    const ty = years(D.taraweeh);
    const tNights = ty.reduce((n, y) => n + new Set(D.taraweeh[y].map(it => it.night)).size, 0);
    $('#count-taraweeh').textContent = ty.length === 1
      ? `${toAr(tNights)} ليلة، رمضان ${toAr(ty[0])}هـ`
      : `${toAr(tNights)} ليلة في ${toAr(ty.length)} سنوات`;
    $('#count-releases').textContent = `${toAr((D.releases || []).length)} إصدارات`;

    // أكمل من حيث توقفت: آخر تلاوة فعلية، وإلا أول ليلة من أحدث رمضان
    const last = store.get('last', null);
    const item = (last && byId(last.id)) || allItems()[0];
    if (!item) { $('#resume').hidden = true; return; }
    const resumed = last && last.id === item.id && last.pct < 99;
    $('#resume small').textContent = resumed ? 'أكمل من حيث توقفت' : 'ابدأ الاستماع';
    $('#resume strong').textContent = item.title;
    $('#resume span').textContent = item.sub;
    $('#resume .progress i').style.width = (resumed ? last.pct : 0) + '%';
    if (!resumed) store.set('last', { id: item.id, pct: 0, time: 0 });
    $('#resume-play').addEventListener('click', () => {
      if (current?.id === item.id) return toggle();
      const l = store.get('last', {});
      play(item, item.src || item.youtube ? (l.time || 0) : (l.pct || 0));
    });
  },

  taraweeh() {
    const ys = years(D.taraweeh), list = $('#list'), idx = index();
    const show = y => {
      const items = D.taraweeh[y] || [];
      const nights = new Set(items.map(it => it.night)).size;
      $('#summary').textContent = `رمضان ${toAr(y)}هـ، ${toAr(nights)} ليلة، ${toAr(items.length)} تسجيلًا`;
      list.innerHTML = items.length ? '' : emptyRow('لا توجد تلاوات لهذه السنة بعد');
      items.forEach((it, i) => {
        const row = trackRow(idx[`t-${y}-${i}`]);
        if (i && items[i - 1].night === it.night) row.classList.add('cont'); // نفس الليلة
        list.appendChild(row);
      });
    };
    chips($('#years'), ys, ys[0], show, y => `${toAr(y)}هـ`);
    if (ys.length < 2) $('#years').hidden = true;
    if (D.playlist) { const a = $('#playlist'); a.href = D.playlist; a.hidden = false; }
    show(ys[0]);
  },

  prayers() {
    const ys = years(D.prayers), list = $('#list'), idx = index();
    let year = ys[0], prayer = 'all';
    const show = () => {
      const items = (D.prayers[year] || []).map((it, i) => idx[`p-${year}-${i}`])
        .filter(it => prayer === 'all' || it.prayer === prayer);
      list.innerHTML = items.length ? '' : emptyRow('لا توجد تلاوات هنا بعد');
      items.forEach(it => list.appendChild(trackRow(it)));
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
    $('#grid').hidden = true;
    $('#detail').hidden = false;
    $('#page-title').textContent = 'الإصدار';
    $('#back').href = 'releases.html';
    $('#rel-name').textContent = rel.name;
    $('#rel-meta').textContent = `${toAr(rel.year)}هـ، ${toAr(rel.tracks.length)} مقطع`;
    if (rel.cover) $('#rel-cover').style.backgroundImage = `url("${rel.cover}")`;
    const list = $('#list'), idx = index();
    list.innerHTML = rel.tracks.length ? '' : emptyRow('ستُضاف المقاطع قريبًا');
    rel.tracks.forEach((t, i) => list.appendChild(trackRow(idx[`r-${rel.id}-${i}`])));
  },

  favorites() {
    const list = $('#list'), idx = index();
    const render = () => {
      const items = Object.values(favs()).sort((a, b) => b.added - a.added).map(f => idx[f.id] || f);
      $('#summary').textContent = items.length ? `${toAr(items.length)} تلاوة محفوظة` : '';
      list.innerHTML = items.length ? '' : '';
      $('#empty').hidden = !!items.length;
      items.forEach(it => list.appendChild(trackRow(it, {
        onRemove: (item, li) => { toggleFav(item); li.remove(); render(); toast('أُزيلت من المفضلة'); }
      })));
    };
    render();
  },

  downloads() {
    const list = $('#list'), idx = index();
    const render = () => {
      const items = Object.values(downloads()).sort((a, b) => b.added - a.added).map(d => idx[d.id] || d);
      $('#summary').textContent = items.length ? `${toAr(items.length)} تلاوة متاحة بدون إنترنت` : '';
      list.innerHTML = '';
      $('#empty').hidden = !!items.length;
      items.forEach(it => list.appendChild(trackRow(it, {
        onRemove: async item => { await removeDownload(item); render(); toast('حُذفت من تحميلاتي'); }
      })));
    };
    render();
  }
};

/* ================= تشغيل ================= */
const page = document.body.dataset.page;
$$('a[data-link="youtube"]').forEach(a => { if (D.playlist) { a.href = D.playlist; a.target = '_blank'; a.rel = 'noopener'; } });
// تمييز الزر الحالي في الشريط السفلي
$$('.dock-pill a').forEach(a => a.classList.toggle('on', a.dataset.nav === page));
pages[page]?.();

// تشغيل الموقع كتطبيق وحفظ الملفات للاستماع بدون إنترنت
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
