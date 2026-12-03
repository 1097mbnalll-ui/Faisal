"""يحوّل ملف فهرس رمضان (JSON) إلى مدخلات التراويح في data.js.

الاستخدام:
    python3 tools/ramadan_to_data.py data/ramadan-1447.json
ثم انسخ الناتج مكان سنة رمضان المطابقة داخل taraweeh في docs/data.js.
"""
import json, re, sys

TITLES = {
    "recitation": "صلاة التراويح",
    "tarawih_recitation": "صلاة التراويح",
    "dua": "دعاء القنوت",
    "tahajjud_with_dua": "صلاة التهجد مع الدعاء",
    "tahajjud_al_dukhan": "التهجد · سورة الدخان",
    "tahajjud_al_rahman": "التهجد · سورة الرحمن",
    "tahajjud_al_insan": "التهجد · سورة الإنسان",
    "tahajjud_al_mutaffifin": "التهجد · سورة المطففين",
}
AR = str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩")

def yt_id(url):
    m = re.search(r"[?&]v=([\w-]{11})", url or "")
    return m.group(1) if m else ""

def main(path):
    data = json.load(open(path, encoding="utf-8"))
    rows = []
    for r in data["recordings"]:
        notes = []
        if r.get("note_ar"):
            notes.append(r["note_ar"])
        if r.get("dua_starts_at_seconds"):
            s = r["dua_starts_at_seconds"]
            notes.append(f"يبدأ الدعاء عند {s // 60}:{s % 60:02d}".translate(AR))
        rows.append({
            "night": r["night"],
            "title": TITLES.get(r["type"], r["type"]),
            "detail": " — ".join(notes),
            "duration": "",
            "src": r.get("audio_url") or "",          # رابط صوت مصرّح به فقط
            "youtube": yt_id(r.get("source_page")),   # يُعرض في مشغّل يوتيوب الرسمي
            **({"chapterStart": r["dua_starts_at_seconds"]} if r.get("dua_starts_at_seconds") else {}),
        })
    year = data["hijri_year"]
    print(f'    "{year}": [')
    print(",\n".join("      " + json.dumps(x, ensure_ascii=False) for x in rows))
    print("    ]")

if __name__ == "__main__":
    main(sys.argv[1])
