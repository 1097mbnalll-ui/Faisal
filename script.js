// ===== تصفية تلاوات الفروض =====
document.querySelectorAll('.tabs[data-group]').forEach(tabs => {
  const list = document.querySelector(`[data-list="${tabs.dataset.group}"]`);
  tabs.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.querySelectorAll('.tab').forEach(t => t.classList.remove('on'));
      tab.classList.add('on');
      const f = tab.dataset.filter;
      list.querySelectorAll('[data-type]').forEach(item => {
        item.style.display = f === 'all' || item.dataset.type === f ? '' : 'none';
      });
    });
  });
});

// ===== مشغّل تجريبي (تُربط ملفات الصوت لاحقًا) =====
const $ = id => document.getElementById(id);
const mini = $('mini'), wave = $('wave'), disc = $('disc'), mainPlay = $('main-play');
const PLAY = '<path d="M8 6l10 6-10 6z"/>';
const PAUSE = '<path d="M8 5h3v14H8zM13 5h3v14h-3z"/>';
let timer = null, pct = 0, playing = false;

function render() {
  wave.classList.toggle('on', playing);
  mainPlay.querySelector('svg').innerHTML = playing ? PAUSE : PLAY;
  $('mini-toggle').textContent = playing ? '❚❚' : '▶';
}
function tick() {
  pct = (pct + 0.4) % 100;
  $('mini-progress').style.width = pct + '%';
  disc.style.setProperty('--p', pct);
}
function setPlaying(on) {
  playing = on;
  clearInterval(timer);
  if (on) timer = setInterval(tick, 400);
  render();
}
function load(title, sub) {
  $('now-title').textContent = $('mini-title').textContent = title;
  $('now-sub').textContent = $('mini-sub').textContent = sub;
  mini.hidden = false;
  pct = 0;
  setPlaying(true);
}

document.querySelectorAll('.row .pl').forEach(btn => {
  btn.addEventListener('click', e => {
    e.preventDefault();
    const row = btn.closest('.row');
    document.querySelectorAll('.row.playing').forEach(r => r.classList.remove('playing'));
    row.classList.add('playing');
    load(row.dataset.title, row.dataset.sub || '');
  });
});
mainPlay.addEventListener('click', () => { mini.hidden = false; setPlaying(!playing); });
$('mini-toggle').addEventListener('click', () => setPlaying(!playing));

// ===== تمييز القسم الحالي =====
const navs = document.querySelectorAll('.seg a, .tabbar a');
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    navs.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  });
}, { rootMargin: '-40% 0px -55% 0px' });
['home', 'ramadan', 'prayers', 'releases'].forEach(id => io.observe($(id)));
