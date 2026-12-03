/* =========================================================
   بيانات التلاوات — عدّل هذا الملف فقط لإضافة التلاوات الحقيقية
   ---------------------------------------------------------
   لكل تلاوة:
     title    : اسم السورة أو عنوان المقطع
     detail   : تفاصيل (الآيات مثلًا)
     duration : المدة، مثل "32:15"
     src      : رابط ملف الصوت (mp3). اتركه فارغًا "" إن لم يتوفر بعد
   ========================================================= */

window.DATA = {

  /* ----- التراويح: حسب السنة الهجرية، كل ليلة برقمها ----- */
  taraweeh: {
    "1446": [
      { night: 1,  title: "سورة البقرة", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 2,  title: "سورة البقرة", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 3,  title: "سورة البقرة", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 4,  title: "سورة آل عمران", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 5,  title: "سورة النساء", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 6,  title: "سورة النساء", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 7,  title: "سورة المائدة", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 27, title: "دعاء ختم القرآن", detail: "ليلة الختم", duration: "", src: "" }
    ],
    "1445": [
      { night: 1, title: "[السورة]", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 2, title: "[السورة]", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 3, title: "[السورة]", detail: "[من الآية — إلى —]", duration: "", src: "" }
    ],
    "1444": [
      { night: 1, title: "[السورة]", detail: "[من الآية — إلى —]", duration: "", src: "" },
      { night: 2, title: "[السورة]", detail: "[من الآية — إلى —]", duration: "", src: "" }
    ]
  },

  /* ----- الفروض: prayer = fajr | maghrib | isha ----- */
  prayers: {
    "1446": [
      { prayer: "fajr",    title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" },
      { prayer: "maghrib", title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" },
      { prayer: "isha",    title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" },
      { prayer: "fajr",    title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" },
      { prayer: "isha",    title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" }
    ],
    "1445": [
      { prayer: "fajr",    title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" },
      { prayer: "maghrib", title: "[السورة]", detail: "[التاريخ]", duration: "", src: "" }
    ]
  },

  /* ----- الإصدارات: كل إصدار له مقاطع ----- */
  releases: [
    { id: "r1", name: "[اسم الإصدار الأول]",  year: "1446", cover: "", tracks: [
      { title: "[المقطع الأول]", detail: "", duration: "", src: "" },
      { title: "[المقطع الثاني]", detail: "", duration: "", src: "" }
    ]},
    { id: "r2", name: "[اسم الإصدار الثاني]", year: "1445", cover: "", tracks: [
      { title: "[المقطع الأول]", detail: "", duration: "", src: "" }
    ]},
    { id: "r3", name: "[اسم الإصدار الثالث]", year: "1443", cover: "", tracks: [] },
    { id: "r4", name: "[اسم الإصدار الرابع]", year: "1440", cover: "", tracks: [] }
  ]
};
