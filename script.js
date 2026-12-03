// التبويبات: يظهر قسم واحد في كل مرة
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab, .panel').forEach(el => el.classList.remove('on'));
    tab.classList.add('on');
    document.getElementById(tab.dataset.tab).classList.add('on');
  });
});

// تصفية الفروض حسب الصلاة
document.getElementById('prayer-filter').addEventListener('change', e => {
  document.querySelectorAll('#prayers .item').forEach(item => {
    item.hidden = e.target.value !== 'all' && item.dataset.type !== e.target.value;
  });
});

// مشغّل تجريبي (تُربط ملفات الصوت لاحقًا)
const player = document.getElementById('player');
const playerBtn = document.getElementById('player-btn');
let current = null;

function setPlaying(on) {
  playerBtn.classList.toggle('playing', on);
  current?.querySelector('.play').classList.toggle('playing', on);
}

document.querySelectorAll('.item .play').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.item');
    if (item === current) return setPlaying(!btn.classList.contains('playing'));
    if (current) { current.classList.remove('active'); current.querySelector('.play').classList.remove('playing'); }
    current = item;
    item.classList.add('active');
    document.getElementById('player-title').textContent = item.querySelector('strong').textContent;
    document.getElementById('player-sub').textContent = item.querySelector('small').textContent;
    player.hidden = false;
    setPlaying(true);
  });
});
playerBtn.addEventListener('click', () => setPlaying(!playerBtn.classList.contains('playing')));
