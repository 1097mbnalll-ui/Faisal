// "مقترح لهذا الوقت": يتغير العنوان حسب وقت الجهاز
(() => {
  const h = new Date().getHours();
  const [label, mainTag, tag] =
    h >= 3 && h < 11  ? ['بعد الفجر', 'فجرية', 'صباحية'] :
    h >= 11 && h < 17 ? ['وقت الظهيرة', 'نهارية', 'نهارية'] :
    h >= 17 && h < 19 ? ['بعد المغرب', 'مغربية', 'مغربية'] :
                        ['بعد العشاء', 'قبل النوم', 'عشائية'];
  document.getElementById('time-label').textContent = label;
  document.querySelectorAll('.sug small').forEach((el, i) => { el.textContent = i ? tag : mainTag; });
})();

// زر "أكمل من حيث توقفت" (تجريبي — تُربط ملفات الصوت لاحقًا)
const btn = document.getElementById('resume-play');
const bar = document.querySelector('.progress i');
let timer = null, pct = 62;
btn.addEventListener('click', () => {
  const on = btn.classList.toggle('playing');
  clearInterval(timer);
  if (on) timer = setInterval(() => { pct = Math.min(100, pct + 0.3); bar.style.width = pct + '%'; }, 400);
});
