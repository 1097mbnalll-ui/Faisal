// تصفية القوائم حسب التبويب (التراويح/القيام، الفجر/المغرب/العشاء)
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

// مشغّل تجريبي: يعرض المقطع في الشريط السفلي (تُربط ملفات الصوت لاحقًا)
const player = document.getElementById('player');
const title = document.getElementById('player-title');
const sub = document.getElementById('player-sub');
const progress = document.getElementById('player-progress');
const toggle = document.getElementById('player-toggle');
let timer = null, pct = 0, playing = false;

function tick() {
  pct = (pct + 0.5) % 100;
  progress.style.width = pct + '%';
}

document.querySelectorAll('.track .play, .card .play, .mini .play').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.track, .card, .mini');
    document.querySelectorAll('.playing').forEach(el => el.classList.remove('playing'));
    item.classList.add('playing');
    const t = item.dataset.title || item.querySelector('strong').textContent;
    const s = item.dataset.sub || item.querySelector('.info span, .prayer')?.textContent || '';
    title.textContent = t;
    sub.textContent = s;
    player.hidden = false;
    pct = 0;
    playing = true;
    toggle.textContent = '❚❚';
    clearInterval(timer);
    timer = setInterval(tick, 500);
  });
});

toggle.addEventListener('click', () => {
  playing = !playing;
  toggle.textContent = playing ? '❚❚' : '▶';
  clearInterval(timer);
  if (playing) timer = setInterval(tick, 500);
});

// تمييز القسم الحالي في شريط التنقّل السفلي
const navLinks = document.querySelectorAll('.bottom-nav a');
const observer = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
['home', 'ramadan', 'prayers', 'releases'].forEach(id => observer.observe(document.getElementById(id)));
