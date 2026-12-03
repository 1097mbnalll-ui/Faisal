// تصفية تلاوات رمضان (التراويح / القيام)
document.querySelectorAll('.tabs[data-group]').forEach(tabs => {
  const list = document.querySelector(`[data-list="${tabs.dataset.group}"]`);
  tabs.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const f = tab.dataset.filter;
      list.querySelectorAll('[data-type]').forEach(item => {
        item.style.display = f === 'all' || item.dataset.type === f ? '' : 'none';
      });
    });
  });
});

// مشغّل تجريبي (تُربط ملفات الصوت لاحقًا)
const player = document.getElementById('player');
const title = document.getElementById('player-title');
const sub = document.getElementById('player-sub');
const progress = document.getElementById('player-progress');
const toggle = document.getElementById('player-toggle');
const ICON_PAUSE = '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M9 7l8 5-8 5z"/></svg>';
let timer = null, pct = 0, playing = false;

const tick = () => { pct = (pct + 0.5) % 100; progress.style.width = pct + '%'; };
const start = () => { clearInterval(timer); timer = setInterval(tick, 500); };

document.querySelectorAll('.row .play').forEach(btn => {
  btn.addEventListener('click', () => {
    const row = btn.closest('.row');
    document.querySelectorAll('.row.playing').forEach(el => el.classList.remove('playing'));
    row.classList.add('playing');
    title.textContent = row.dataset.title || row.querySelector('strong').textContent;
    sub.textContent = row.dataset.sub || row.querySelector('.info span').textContent;
    player.hidden = false;
    pct = 0; playing = true; toggle.innerHTML = ICON_PAUSE; start();
  });
});

toggle.addEventListener('click', () => {
  playing = !playing;
  toggle.innerHTML = playing ? ICON_PAUSE : ICON_PLAY;
  playing ? start() : clearInterval(timer);
});

// تمييز القسم الحالي في تنقّل الجوال
const navLinks = document.querySelectorAll('.bottom-nav a');
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['home', 'ramadan', 'prayers', 'releases'].forEach(id => observer.observe(document.getElementById(id)));
