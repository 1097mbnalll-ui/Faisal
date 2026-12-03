// زر "أكمل من حيث توقفت" (تجريبي — تُربط ملفات الصوت لاحقًا)
const btn = document.getElementById('resume-play');
const bar = document.querySelector('.progress i');
let timer = null, pct = 62;
btn.addEventListener('click', () => {
  const on = btn.classList.toggle('playing');
  clearInterval(timer);
  if (on) timer = setInterval(() => { pct = Math.min(100, pct + 0.3); bar.style.width = pct + '%'; }, 400);
});
