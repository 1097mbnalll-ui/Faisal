/* =========================================================
   منطق الموقع: صفحة واحدة بأقسام، فيستمر التشغيل أثناء التنقّل
   - المشغّل: صوت حقيقي، أو يوتيوب الرسمي، أو عرض تجريبي
   - شاشة «يُشغَّل الآن» الكاملة + المشغّل المصغّر فوق الشريط السفلي
   - المفضلة والتحميلات وآخر استماع (تُحفظ في الجهاز)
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
const fmtTime = s => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0');
  return toAr(h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`);
};
const SKIP = 15;            // ثوانٍ للتقديم والتأخير
const DEMO_LEN = 20 * 60;   // طول افتراضي للتلاوات التي لم يُضف ملفها بعد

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
let ITEMS = null;
function allItems() {
  if (ITEMS) return ITEMS;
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
  return (ITEMS = out);
}
const index = () => { const m = {}; allItems().forEach(it => m[it.id] = it); return m; };
const byId = id => index()[id];

/* =========================================================
   المشغّل: محرّك واحد بثلاث طرق (صوت · يوتيوب · تجريبي)
   ========================================================= */
const audio = new Audio();
audio.preload = 'none';
let current = null, queue = [], playing = false;
let yt = null, ytReady = false, ytApi = null, wantPlay = false;
let demoPos = 0, demoTimer = null;
const kind = it => !it ? null : it.src ? 'audio' : it.youtube ? 'yt' : 'demo';

const engine = {
  pos() {
    const k = kind(current);
    if (k === 'audio') return audio.currentTime || 0;
    if (k === 'yt') return ytReady && yt.getCurrentTime ? yt.getCurrentTime() || 0 : 0;
    return demoPos;
  },
  dur() {
    const k = kind(current);
    if (k === 'audio') return isFinite(audio.duration) ? audio.duration : 0;
    if (k === 'yt') return ytReady && yt.getDuration ? yt.getDuration() || 0 : 0;
    return k ? DEMO_LEN : 0;
  },
  seek(t) {
    const d = this.dur();
    t = Math.max(0, d ? Math.min(t, d - 1) : t);
    const k = kind(current);
    if (k === 'audio') audio.currentTime = t;
    else if (k === 'yt') { if (ytReady) yt.seekTo(t, true); }
    else demoPos = t;
    tick(true);
  },
  play() {
    const k = kind(current);
    if (k === 'audio') audio.play().catch(() => setPlaying(false));
    else if (k === 'yt') { wantPlay = true; if (ytReady) yt.playVideo(); }
    else { clearInterval(demoTimer); demoTimer = setInterval(() => { demoPos += 1; if (demoPos >= DEMO_LEN) ended(); }, 1000); }
    if (k !== 'yt') setPlaying(true);
  },
  pause() {
    const k = kind(current);
    if (k === 'audio') audio.pause();
    else if (k === 'yt') { wantPlay = false; if (ytReady) yt.pauseVideo(); }
    else clearInterval(demoTimer);
    if (k !== 'yt') setPlaying(false);
  },
  stop() {
    audio.pause(); audio.removeAttribute('src');
    clearInterval(demoTimer);
    if (yt?.destroy) { try { yt.destroy(); } catch {} }
    yt = null; ytReady = false; wantPlay = false;
    $('#ytbox').innerHTML = '';
  }
};

function play(item, { startAt = 0, from = null, open = true } = {}) {
  if (!item) return;
  if (from) queue = from;
  if (current?.id === item.id) { if (open) openNP(); if (!playing) engine.play(); return; }
  engine.stop();
  current = item;
  document.body.classList.toggle('has-player', true);
  document.body.classList.toggle('has-video', kind(item) === 'yt');
  if (kind(item) === 'audio') {
    audio.src = item.src;
    if (startAt) audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt; }, { once: true });
    engine.play();
  } else if (kind(item) === 'yt') {
    mountYouTube(item, startAt);
  } else {
    demoPos = startAt; engine.play();
  }
  fillNowPlaying();
  mediaSession(item);
  saveLast();
  if (open) openNP();
  tick(true);
}
function toggle() { if (current) playing ? engine.pause() : engine.play(); }
function step(dir) {
  const i = queue.findIndex(q => q.id === current?.id);
  const next = queue[i + dir];
  if (next) play(next, { open: false }); else toast(dir > 0 ? 'هذه آخر تلاوة في القائمة' : 'هذه أول تلاوة في القائمة');
}
function ended() { clearInterval(demoTimer); setPlaying(false); saveLast(100); }
function closePlayer() {
  saveLast();
  engine.stop();
  current = null; setPlaying(false);
  document.body.classList.remove('has-player', 'has-video');
  closeNP(true);
}

function setPlaying(on) {
  playing = on;
  document.body.classList.toggle('is-playing', on);
  $$('.track').forEach(t => {
    const mine = t.dataset.id === current?.id;
    t.classList.toggle('active', mine);
    t.classList.toggle('playing', mine && on);
  });
  const last = store.get('last', {});
  $$('[data-r="resume-play"]').forEach(b => b.classList.toggle('playing', on && current?.id === last.id));
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
}
audio.addEventListener('play', () => setPlaying(true));
audio.addEventListener('pause', () => setPlaying(false));
audio.addEventListener('ended', ended);
audio.addEventListener('error', () => { if (current?.src) { setPlaying(false); toast('تعذّر تشغيل التلاوة، تأكد من الاتصال'); } });

function saveLast(pctOverride) {
  if (!current) return;
  const d = engine.dur(), t = engine.pos();
  const pct = pctOverride ?? (d ? t / d * 100 : 0);
  store.set('last', { id: current.id, title: current.title, sub: current.sub, src: current.src || '', pct, time: pctOverride === 100 ? 0 : t, at: Date.now() });
}

/* ---------- تحديث الشاشات كل نصف ثانية ---------- */
let lastSave = 0, scrubbing = false;
function tick(force) {
  if (!current) return;
  const d = engine.dur(), t = engine.pos(), pct = d ? t / d * 100 : 0;
  if (!scrubbing) {
    $$('.np-bar i, .mini-bar i').forEach(i => i.style.width = pct + '%');
    $('.np-bar .knob').style.left = pct + '%';
    $('.np-cur').textContent = fmtTime(t);
    $('.np-left').textContent = d ? '-' + fmtTime(d - t) : '--:--';
  }
  const last = store.get('last', {});
  if (current.id === last.id) $$('[data-r="resume"] .progress i').forEach(i => i.style.width = pct + '%');
  if (playing && (force || Date.now() - lastSave > 3000)) { lastSave = Date.now(); saveLast(); }
}
setInterval(tick, 500);

/* ---------- يوتيوب الرسمي (يبقى ظاهرًا دائمًا كما تشترط يوتيوب) ---------- */
function loadYtApi() {
  if (ytApi) return ytApi;
  ytApi = new Promise(res => {
    if (window.YT?.Player) return res();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev?.(); res(); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => res(); // دون اتصال بالواجهة: يعمل الفيديو بأزراره هو
    document.head.appendChild(s);
  });
  return ytApi;
}
function mountYouTube(item, startAt) {
  const box = $('#ytbox');
  const ifr = document.createElement('iframe');
  ifr.src = `https://www.youtube-nocookie.com/embed/${item.youtube}?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1&start=${Math.floor(startAt)}&origin=${encodeURIComponent(location.origin)}`;
  ifr.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  ifr.allowFullscreen = true;
  ifr.title = item.title;
  box.innerHTML = '';
  box.appendChild(ifr);
  wantPlay = true;
  setPlaying(true);
  loadYtApi().then(() => {
    if (!window.YT?.Player || current !== item) return;
    yt = new YT.Player(ifr, {
      events: {
        onReady: () => { ytReady = true; if (wantPlay) yt.playVideo(); tick(true); },
        onStateChange: e => {
          if (e.data === 0) return ended();
          if (e.data === 1) setPlaying(true);
          else if (e.data === 2) setPlaying(false);
        }
      }
    });
  });
}

/* ---------- التحكم من شاشة القفل وسماعات البلوتوث ---------- */
function mediaSession(item) {
  if (!('mediaSession' in navigator)) return;
  const ms = navigator.mediaSession;
  ms.metadata = new MediaMetadata({
    title: item.title, artist: 'فيصل بن محمد الهاجري', album: item.sub || '',
    artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }]
  });
  const h = {
    play: () => engine.play(), pause: () => engine.pause(),
    seekbackward: () => engine.seek(engine.pos() - SKIP), seekforward: () => engine.seek(engine.pos() + SKIP),
    previoustrack: () => step(-1), nexttrack: () => step(1),
    seekto: e => engine.seek(e.seekTime)
  };
  Object.entries(h).forEach(([k, fn]) => { try { ms.setActionHandler(k, fn); } catch {} });
}

/* =========================================================
   شاشة «يُشغَّل الآن» + المشغّل المصغّر
   ========================================================= */
const ICON = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  dl: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  back: `<svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 1-6.6 4.7"/><path d="M5 4v5h5"/></svg>`,
  fwd: `<svg viewBox="0 0 24 24"><path d="M12 5a7 7 0 1 0 6.6 4.7"/><path d="M19 4v5h-5"/></svg>`,
  prev: '<svg viewBox="0 0 24 24"><path d="M7 5v14M18 6l-8 6 8 6z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M17 5v14M6 6l8 6-8 6z"/></svg>'
};

function buildPlayerUI() {
  // مكان الفيديو: عنصر ثابت لا يُنقل في الصفحة حتى لا يُعاد تحميله
  const box = document.createElement('div');
  box.id = 'ytbox'; box.className = 'ytbox';
  document.body.appendChild(box);

  const np = document.createElement('div');
  np.id = 'np'; np.className = 'np'; np.hidden = true;
  np.setAttribute('role', 'dialog'); np.setAttribute('aria-label', 'يُشغَّل الآن');
  np.innerHTML = `
    <header class="np-head">
      <button class="np-close" aria-label="تصغير">${ICON.down}</button>
      <span>يُشغَّل الآن</span>
      <button class="np-stop" aria-label="إيقاف وإغلاق">${ICON.x}</button>
    </header>
    <div class="np-body">
      <div class="np-art">
        <div class="np-video" aria-hidden="true"></div>
        <div class="np-cover"><div class="ring"><div class="photo">صورة الشيخ</div></div><b class="np-badge"></b></div>
      </div>
      <div class="np-titles"><h2 class="np-title"></h2><p class="np-sub"></p><em class="np-note"></em></div>
      <div class="np-scrub">
        <div class="np-bar" role="slider" aria-label="موضع التشغيل" tabindex="0"><i></i><span class="knob"></span></div>
        <div class="np-times"><span class="np-cur">٠:٠٠</span><span class="np-left">--:--</span></div>
      </div>
      <div class="np-ctrl">
        <button class="np-prev" aria-label="التلاوة السابقة">${ICON.prev}</button>
        <button class="np-back" aria-label="رجوع ${SKIP} ثانية">${ICON.back}<b>${toAr(SKIP)}</b></button>
        <button class="np-play" aria-label="تشغيل/إيقاف"></button>
        <button class="np-fwd" aria-label="تقديم ${SKIP} ثانية">${ICON.fwd}<b>${toAr(SKIP)}</b></button>
        <button class="np-next" aria-label="التلاوة التالية">${ICON.next}</button>
      </div>
      <div class="np-actions">
        <button class="np-chapter" hidden></button>
        <button class="np-fav">${ICON.heart}<span>المفضلة</span></button>
        <button class="np-dl" hidden>${ICON.dl}<span>تحميل</span></button>
        <a class="np-yt" target="_blank" rel="noopener" hidden>فتح في يوتيوب ↗</a>
      </div>
      <p class="np-hint" hidden>من يوتيوب · يبقى الفيديو ظاهرًا أثناء التشغيل</p>
    </div>`;
  document.body.appendChild(np);

  const mini = document.createElement('div');
  mini.id = 'mini'; mini.className = 'mini';
  mini.innerHTML = `
    <div class="mini-thumb" aria-hidden="true"><b></b></div>
    <button class="mini-open"><strong></strong><small></small></button>
    <button class="pbtn mini-play" aria-label="تشغيل/إيقاف"></button>
    <button class="mini-x" aria-label="إغلاق المشغّل">${ICON.x}</button>
    <div class="mini-bar"><i></i></div>`;
  document.body.appendChild(mini);

  $('.np-close', np).onclick = () => closeNP();
  $('.np-stop', np).onclick = closePlayer;
  $('.np-play', np).onclick = toggle;
  $('.np-back', np).onclick = () => engine.seek(engine.pos() - SKIP);
  $('.np-fwd', np).onclick = () => engine.seek(engine.pos() + SKIP);
  $('.np-prev', np).onclick = () => step(-1);
  $('.np-next', np).onclick = () => step(1);
  $('.np-fav', np).onclick = e => {
    const on = toggleFav(current);
    e.currentTarget.classList.toggle('on', on);
    $$(`.track[data-id="${current.id}"] .fav`).forEach(b => b.classList.toggle('on', on));
    toast(on ? 'أُضيفت إلى المفضلة' : 'أُزيلت من المفضلة');
  };
  $('.np-dl', np).onclick = e => !e.currentTarget.classList.contains('done') && download(current, e.currentTarget);
  $('.mini-open', mini).onclick = openNP;
  $('.mini-thumb', mini).onclick = openNP;
  $('.mini-play', mini).onclick = toggle;
  $('.mini-x', mini).onclick = closePlayer;

  // شريط التقدّم: سحب أو نقر. أزرار التشغيل وشريطه لا تُعكس في العربية (كعادة مشغّلات الصوت)
  const bar = $('.np-bar', np);
  const at = e => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const show = p => {
    $('i', bar).style.width = p * 100 + '%'; $('.knob', bar).style.left = p * 100 + '%';
    const d = engine.dur(); $('.np-cur').textContent = fmtTime(p * d);
  };
  bar.addEventListener('pointerdown', e => { scrubbing = true; bar.setPointerCapture(e.pointerId); show(at(e)); });
  bar.addEventListener('pointermove', e => scrubbing && show(at(e)));
  bar.addEventListener('pointerup', e => { if (!scrubbing) return; scrubbing = false; engine.seek(at(e) * engine.dur()); });
  bar.addEventListener('pointercancel', () => { scrubbing = false; });
  bar.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') engine.seek(engine.pos() + SKIP);
    if (e.key === 'ArrowLeft') engine.seek(engine.pos() - SKIP);
  });
  document.addEventListener('keydown', e => {
    if (np.hidden) return;
    if (e.key === 'Escape') closeNP();
    if (e.key === ' ' && e.target === document.body) { e.preventDefault(); toggle(); }
  });
}

function fillNowPlaying() {
  const it = current, np = $('#np'), mini = $('#mini');
  const isYt = kind(it) === 'yt';
  $('.np-title', np).textContent = it.title;
  $('.np-sub', np).textContent = it.sub || '';
  $('.np-note', np).textContent = it.note || '';
  $('.np-badge', np).textContent = it.night ? toAr(it.night) : '';
  $('.np-badge', np).hidden = !it.night;
  $('.np-fav', np).classList.toggle('on', isFav(it.id));
  const dl = $('.np-dl', np);
  dl.hidden = !it.src; dl.classList.toggle('done', !!downloads()[it.id]);
  const yl = $('.np-yt', np);
  yl.hidden = !isYt; if (isYt) yl.href = `https://www.youtube.com/watch?v=${it.youtube}`;
  $('.np-hint', np).hidden = !isYt;
  const ch = $('.np-chapter', np);
  ch.hidden = !it.chapterStart;
  if (it.chapterStart) {
    ch.textContent = `انتقل إلى الدعاء (${fmtTime(it.chapterStart)})`;
    ch.onclick = () => engine.seek(it.chapterStart);
  }
  const i = queue.findIndex(q => q.id === it.id);
  $('.np-prev', np).disabled = i <= 0;
  $('.np-next', np).disabled = i < 0 || i >= queue.length - 1;
  $('.mini-open strong', mini).textContent = it.title;
  $('.mini-open small', mini).textContent = it.sub || '';
  $('.mini-thumb b', mini).textContent = it.night ? toAr(it.night) : (it.badge || '');
  np.classList.toggle('video', isYt);
}

function openNP() {
  if (!current) return;
  const np = $('#np');
  if (!np.hidden) return;
  np.hidden = false;
  document.body.classList.add('np-open');
  // زر الرجوع في الجوال يصغّر الشاشة بدل الخروج من الموقع
  history.pushState({ np: 1 }, '', location.hash || '#/');
  requestAnimationFrame(() => np.classList.add('in'));
  $('.np-close', np).focus({ preventScroll: true });
}
function closeNP(fromStop) {
  const np = $('#np');
  if (np.hidden) return;
  if (history.state?.np) { history.back(); return; } // يكمل الإغلاق في popstate
  hideNP();
}
function hideNP() {
  const np = $('#np');
  np.classList.remove('in');
  document.body.classList.remove('np-open');
  np.hidden = true;
}
window.addEventListener('popstate', () => { if (!history.state?.np && !$('#np').hidden) hideNP(); });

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
// الضغط على الصف يفتح شاشة التشغيل؛ زر التشغيل الصغير يشغّل/يوقف فقط
function trackRow(item, { onRemove, from = [] } = {}) {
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
  li.addEventListener('click', () => play(item, { from, startAt: resumeAt(item) }));
  $('.tplay', li).addEventListener('click', e => {
    e.stopPropagation();
    current?.id === item.id ? toggle() : play(item, { from, startAt: resumeAt(item), open: false });
  });
  $('.fav', li)?.addEventListener('click', e => {
    e.stopPropagation();
    const on = toggleFav(item);
    e.currentTarget.classList.toggle('on', on);
    toast(on ? 'أُضيفت إلى المفضلة' : 'أُزيلت من المفضلة');
  });
  $('.dl', li)?.addEventListener('click', e => { e.stopPropagation(); !e.currentTarget.classList.contains('done') && download(item, e.currentTarget); });
  $('.rm', li)?.addEventListener('click', e => { e.stopPropagation(); onRemove(item, li); });
  if (current?.id === item.id) { li.classList.add('active'); li.classList.toggle('playing', playing); }
  return li;
}
// يكمل من آخر موضع إن كانت هي آخر تلاوة مسموعة ولم تنتهِ
function resumeAt(item) {
  const l = store.get('last', {});
  return l.id === item.id && l.pct < 99 && l.time ? l.time : 0;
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

/* ================= الأقسام ================= */
const pages = {

  home(v, r) {
    const ty = years(D.taraweeh);
    const tNights = ty.reduce((n, y) => n + new Set(D.taraweeh[y].map(it => it.night)).size, 0);
    r('count-taraweeh').textContent = ty.length === 1
      ? `${toAr(tNights)} ليلة، رمضان ${toAr(ty[0])}هـ`
      : `${toAr(tNights)} ليلة في ${toAr(ty.length)} سنوات`;
    r('count-releases').textContent = `${toAr((D.releases || []).length)} إصدارات`;

    // أكمل من حيث توقفت: آخر تلاوة فعلية، وإلا أول ليلة من أحدث رمضان
    const last = store.get('last', null);
    const item = (last && byId(last.id)) || allItems()[0];
    const card = r('resume');
    if (!item) { card.hidden = true; return; }
    const resumed = last && last.id === item.id && last.pct > 0 && last.pct < 99;
    $('small', card).textContent = resumed ? 'أكمل من حيث توقفت' : 'ابدأ الاستماع';
    $('strong', card).textContent = item.title;
    $('span', card).textContent = item.sub;
    $('.progress i', card).style.width = (resumed ? last.pct : 0) + '%';
    if (!last) store.set('last', { id: item.id, pct: 0, time: 0 });
    const from = allItems().filter(it => it.id[0] === item.id[0]);
    card.onclick = () => play(item, { from, startAt: resumeAt(item) });
    r('resume-play').onclick = e => {
      e.stopPropagation();
      current?.id === item.id ? toggle() : play(item, { from, startAt: resumeAt(item), open: false });
    };
    r('resume-play').classList.toggle('playing', playing && current?.id === item.id);
  },

  taraweeh(v, r) {
    const ys = years(D.taraweeh), list = r('list'), idx = index();
    const show = y => {
      const items = (D.taraweeh[y] || []).map((it, i) => idx[`t-${y}-${i}`]);
      const nights = new Set(items.map(it => it.night)).size;
      r('summary').textContent = `رمضان ${toAr(y)}هـ، ${toAr(nights)} ليلة، ${toAr(items.length)} تسجيلًا`;
      list.innerHTML = items.length ? '' : emptyRow('لا توجد تلاوات لهذه السنة بعد');
      items.forEach((it, i) => {
        const row = trackRow(it, { from: items });
        if (i && items[i - 1].night === it.night) row.classList.add('cont'); // نفس الليلة
        list.appendChild(row);
      });
    };
    chips(r('years'), ys, ys[0], show, y => `${toAr(y)}هـ`);
    r('years').hidden = ys.length < 2;
    if (D.playlist) { const a = r('playlist'); a.href = D.playlist; a.hidden = false; }
    show(ys[0]);
  },

  prayers(v, r) {
    const ys = years(D.prayers), list = r('list'), idx = index();
    let year = ys[0], prayer = 'all';
    const show = () => {
      const items = (D.prayers[year] || []).map((it, i) => idx[`p-${year}-${i}`])
        .filter(it => prayer === 'all' || it.prayer === prayer);
      list.innerHTML = items.length ? '' : emptyRow('لا توجد تلاوات هنا بعد');
      items.forEach(it => list.appendChild(trackRow(it, { from: items })));
    };
    chips(r('prayer-seg'), ['all', 'fajr', 'maghrib', 'isha'], 'all', p => { prayer = p; show(); },
      p => p === 'all' ? 'الكل' : PRAYER[p]);
    chips(r('years'), ys, year, y => { year = y; show(); }, y => `${toAr(y)}هـ`);
    show();
  },

  releases(v, r, id) {
    const rel = (D.releases || []).find(x => x.id === id);
    r('grid').hidden = !!rel;
    r('detail').hidden = !rel;
    r('page-title').textContent = rel ? 'الإصدار' : 'الإصدارات';
    r('back').href = rel ? '#/releases' : '#/';
    if (!rel) {
      const grid = r('grid');
      grid.innerHTML = '';
      (D.releases || []).forEach((x, i) => {
        const a = document.createElement('a');
        a.href = `#/releases/${encodeURIComponent(x.id)}`;
        a.className = 'rcard';
        a.innerHTML = `<div class="rcover c${i % 3 + 1}"></div><strong></strong><small>${toAr(x.year)}هـ، ${toAr(x.tracks.length)} مقطع</small>`;
        if (x.cover) $('.rcover', a).style.backgroundImage = `url("${x.cover}")`;
        $('strong', a).textContent = x.name;
        grid.appendChild(a);
      });
      return;
    }
    r('rel-name').textContent = rel.name;
    r('rel-meta').textContent = `${toAr(rel.year)}هـ، ${toAr(rel.tracks.length)} مقطع`;
    r('rel-cover').style.backgroundImage = rel.cover ? `url("${rel.cover}")` : '';
    const list = r('list'), idx = index();
    const items = rel.tracks.map((t, i) => idx[`r-${rel.id}-${i}`]);
    list.innerHTML = items.length ? '' : emptyRow('ستُضاف المقاطع قريبًا');
    items.forEach(it => list.appendChild(trackRow(it, { from: items })));
  },

  favorites(v, r) {
    const list = r('list'), idx = index();
    const render = () => {
      const items = Object.values(favs()).sort((a, b) => b.added - a.added).map(f => idx[f.id] || f);
      r('summary').textContent = items.length ? `${toAr(items.length)} تلاوة محفوظة` : '';
      list.innerHTML = '';
      r('empty').hidden = !!items.length;
      items.forEach(it => list.appendChild(trackRow(it, {
        from: items,
        onRemove: item => { toggleFav(item); render(); toast('أُزيلت من المفضلة'); }
      })));
    };
    render();
  },

  downloads(v, r) {
    const list = r('list'), idx = index();
    const render = () => {
      const items = Object.values(downloads()).sort((a, b) => b.added - a.added).map(d => idx[d.id] || d);
      r('summary').textContent = items.length ? `${toAr(items.length)} تلاوة متاحة بدون إنترنت` : '';
      list.innerHTML = '';
      r('empty').hidden = !!items.length;
      items.forEach(it => list.appendChild(trackRow(it, {
        from: items,
        onRemove: async item => { await removeDownload(item); render(); toast('حُذفت من تحميلاتي'); }
      })));
    };
    render();
  }
};

/* ================= التنقّل بين الأقسام دون إعادة تحميل الصفحة ================= */
const TITLES = {
  home: 'تلاوات القارئ فيصل بن محمد الهاجري', taraweeh: 'التراويح', prayers: 'الفروض',
  releases: 'الإصدارات', favorites: 'المفضلة', downloads: 'تحميلاتي'
};
const scrollPos = {};
let shown = null;
function route() {
  const [name = 'home', arg] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const page = pages[name] ? name : 'home';
  if (shown) scrollPos[shown] = scrollY;
  $$('.view').forEach(v => v.hidden = v.dataset.view !== page);
  const v = $(`.view[data-view="${page}"]`);
  pages[page](v, k => $(`[data-r="${k}"]`, v), arg);
  document.body.dataset.page = page;
  document.title = page === 'home' ? TITLES.home : `${TITLES[page]} | ${TITLES.home}`;
  $$('.dock-pill a').forEach(a => a.classList.toggle('on', a.dataset.nav === page));
  scrollTo(0, shown === page && arg === undefined ? (scrollPos[page] || 0) : 0);
  shown = page;
}

/* ================= تشغيل ================= */
buildPlayerUI();
$$('a[data-link="youtube"]').forEach(a => { if (D.playlist) { a.href = D.playlist; a.target = '_blank'; a.rel = 'noopener'; } });
window.addEventListener('hashchange', route);
route();

// تشغيل الموقع كتطبيق وحفظ الملفات للاستماع بدون إنترنت
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
