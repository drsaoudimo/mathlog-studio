import { useState, useEffect } from "react";
import Editor from "@monaco-editor/react";
import { runAmpl, getPy } from "./pyodide-runner";

// دروس جاهزة متدرجة الصعوبة — برامج قابلة للتعديل والتنفيذ (المترجم الحقيقي)
type Lesson = { id: string; level: string; title: string; desc: string; code: string };
const LESSONS: Lesson[] = [
  { id: "1", level: "مبتدئ", title: "اطبع نصاً", desc: "أول برنامج: استدعاء عرض لتطبيق نص على الشاشة.",
    code: `عرض "مرحباً بكم في AMPL"` },
  { id: "2", level: "مبتدئ", title: "متغيرات وحسابات بسيطة", desc: "تعريف متغيرات وجمع/ضرب.",
    code: `تعريف س = 5
تعريف ص = 3
عرض س + ص
عرض س × ص` },
  { id: "3", level: "مبتدئ", title: "حساب دقيق (كسور)", desc: "القسمة تعطي كسرة دقيقة: 1/3 + 2/7 = 13/21، و2^16.",
    code: `تعريف س = 1 ÷ 3
تعريف ص = 2 ÷ 7
تعريف مجموع = س + ص
عرض مجموع
تعريف قوة = 2 ^ 16
عرض قوة` },
  { id: "4", level: "مبتدئ", title: "شروط (if/else)", desc: "تنفيذ كتلة حسب شرط.",
    code: `تعريف العمر = 25
عند العمر أكبر من أو يساوي 18 نفذ
    عرض "الشخص بالغ"
وإلا
    عرض "الشخص قاصر"` },
  { id: "5", level: "متوسط", title: "حلقات (لكل / عندما)", desc: "تكرار: مجموع 1..100 = 5050، وحلقة حتى.",
    code: `تعريف مجموع = 0
لكل من 1 حتى 100
    مجموع = مجموع + عنصر
عرض مجموع

تعريف س = 0
عندما س < 5 نفذ
    س = س + 2
عرض س` },
  { id: "6", level: "متوسط", title: "دوال", desc: "تعريف دالة واستدعاؤها: مربع(3)+مربع(4) = 25.",
    code: `دالة مربع(س) = س × س
دالة مجموع_مربعات(أ, ب) = مربع(أ) + مربع(ب)

تعريف ناتج = مجموع_مربعات(3, 4)
عرض ناتج` },
  { id: "7", level: "متوسط", title: "مصفوفات/متجهات", desc: "إنشاء متجه وعرضه.",
    code: `تعريف متجه_أ = متجه(1, 2, 3)
عرض متجه_أ` },
  { id: "8", level: "متقدم", title: "تحليل الأخطاء (قسمة على صفر)", desc: "جرّب التشغيل لترى محلّل الأخطاء يكتشف القسمة على صفر ويمنع التنفيذ.",
    code: `تعريف صفر = 0
تعريف س = 5 ÷ صفر
عرض س` },
  { id: "9", level: "متوسط", title: "مصفوفات (matrices)", desc: "إنشاء مصفوفة بأرقام وعرضها (يُطبع كل عناصرها).",
    code: `تعريف م = مصفوفة(1, 2, 3, 4, 5, 6)
عرض م` },
  { id: "10", level: "متوسط", title: "حلقات مع عداد", desc: "حلقة «عندما» بعدّاد i: جمع 1..5 = 15، وتحديث العداد i = i + 1.",
    code: `تعريف مجموع = 0
تعريف i = 1
عندما i < 6 نفذ
    مجموع = مجموع + i
    i = i + 1
عرض مجموع` },
  { id: "11", level: "متقدم", title: "خطأ شائع: نوع بيانات خاطئ", desc: "جمع نص + رقم يُكتشف خطأً مبرهنًا (عملية غير معرفة) ويمنع التنفيذ.",
    code: `تعريف س = "hello"
عرض س + 1` },
  { id: "12", level: "متقدم", title: "خطأ شائع: تناقض في التحقق", desc: "تحقق بشرط خاطئ رياضياً يُكتشف كتناقض مبرهن ويمنع التنفيذ.",
    code: `تعريف س = 1
تحقق أن س = 2` },
];

type BU = { cat: string; fns: [string, string][] };
const BUILTINS_GROUPS: BU[] = [
  { cat: "رياضيات", fns: [
    ["جذر_جيب", "جيب الزاوية (sin)"], ["جيب_تمام", "جيب تمام (cos)"], ["ظل", "ظل (tan)"],
    ["جيب_معكوس", "arcsin"], ["جيب_تمام_معكوس", "arccos"], ["لوغاريتم", "log"], ["أسي", "exp"],
    ["باي", "الثابت π"], ["عدد_أويلر", "الثابت e"], ["غاما", "دالة غاما"], ["قيمة_مطلقة", "abs"],
    ["أرضية", "floor"], ["سقف", "ceil"], ["تقريب", "round"], ["إشارة", "sign"],
    ["عاملية", "factorial"], ["قاسم_مشترك_أكبر", "gcd"], ["مضاعف_مشترك_أصغر", "lcm"],
    ["أولي", "هل هو عدد أولي"], ["زوجي", "هل هو زوجي"], ["فردي", "هل هو فردي"],
    ["راديان_إلى_درجات", "تحويل راديان→درجات"], ["درجات_إلى_راديان", "تحويل درجات→راديان"],
    ["اشتقاق", "اشتقاق رمزي"], ["تكامل", "تكامل رمزي"],
  ]},
  { cat: "نصوص", fns: [
    ["طول_نص", "طول النص"], ["ضم", "دمج نصين"], ["جزء_نص", "جزء من نص"],
    ["استبدال", "استبدال نص"], ["كبير", "تحويل لكبير"], ["صغير", "تحويل لصغير"],
    ["تجريد", "إزالة الفراغات"], ["تقسيم_نص", "تقسيم نص"], ["ضم_عناصر", "دمج قائمة نصية"],
    ["يبدأ_بـ", "هل يبدأ بـ"], ["ينتهي_بـ", "هل ينتهي بـ"], ["يحتوي", "هل يحتوي"],
    ["موضع", "موضع نص فرعي"], ["تكرار", "تكرار نص"], ["إلى_نص", "تحويل إلى نص"],
    ["إلى_عدد", "تحويل إلى عدد"], ["رمز_حرف", "الرمز من كود"], ["فئة_حرف", "فئة الحرف"],
  ]},
  { cat: "متجهات/مصفوفات", fns: [
    ["متجه", "إنشاء متجه"], ["متتالية", "توليد متتالية أرقام"], ["طول_متجه", "طول المتجه/المصفوفة"],
    ["عنصر", "قراءة عنصر"], ["تعيين", "تعيين عنصر"], ["إضافة", "إضافة عنصر"],
    ["إزالة", "إزالة عنصر"], ["مجموع_متجه", "مجموع عناصر"], ["أدنى", "الحد الأدنى"], ["أعلى", "الحد الأعلى"],
    ["عكس_متجه", "عكس ترتيب"], ["ضرب_نقطي", "ضرب نقطي"], ["ضرب_مصفوفي", "ضرب مصفوفات"],
    ["ترتيب", "ترتيب تصاعدي"], ["ترتيب_تنازلي", "ترتيب تنازلي"], ["بحث_خطي", "بحث خطي"],
    ["بحث_ثنائي", "بحث ثنائي"], ["فريد", "إزالة التكرارات"], ["عدد_ظهور", "عدد ظهور قيمة"],
    ["متوسط", "متوسط"], ["شكل_مصفوفة", "شكل المصفوفة"], ["جمع_مصفوفات", "جمع مصفوفات"],
  ]},
  { cat: "ملفات/نظام", fns: [
    ["قراءة_ملف", "قراءة ملف"], ["كتابة_ملف", "كتابة ملف"], ["إضافة_ملف", "إضافة للملف"],
    ["ملف_موجود", "هل الملف موجود"], ["حذف_ملف", "حذف ملف"], ["حجم_ملف", "حجم الملف"],
    ["قائمة_ملفات", "قائمة ملفات/مجلد"], ["وقت_حالي", "الوقت الحالي"], ["طابع_زمني", "طابع زمني"],
    ["سنة_حالية", "السنة الحالية"], ["شهر_حالية", "الشهر الحالي"], ["يوم_حالية", "اليوم الحالي"],
    ["ساعة_حالية", "الساعة الحالية"], ["دقيقة_حالية", "الدقيقة الحالية"], ["ثانية_حالية", "الثانية الحالية"],
    ["تجزئة", "تجزئة/هاش"], ["تجزئة_مختصرة", "هاش مختصر (md)"],
    ["تينسر", "إنشاء tensor"], ["ريلو", "دالة ReLU"], ["سوفتماكس", "Softmax"], ["كمية", "تكميم (quantize)"],
    ["نموذج_ذكاء", "نموذج ذكاء"], ["توليد_نص", "توليد نص"],
    ["نشاط", "نشاط/تطبيق"], ["إضافة_عرض", "إضافة واجهة"], ["إضافة_عنصر", "إضافة عنصر واجهة"],
    ["طلب_إذن", "طلب إذن"], ["إيقاف_نشاط", "إيقاف نشاط"], ["حالة_نشاط", "حالة النشاط"],
    ["تطبيق", "تطبيق"], ["نافذة", "نافذة"], ["إظهار_التطبيق", "إظهار التطبيق"], ["إيقاف_التطبيق", "إيقاف التطبيق"],
    ["ربط_حدث", "ربط حدث"], ["عناصر_النافذة", "عناصر النافذة"],
    ["تخصيص_صفحة_مادية", "تخصيص صفحة ذاكرة"], ["قراءة_ذاكرة", "قراءة ذاكرة"], ["كتابة_ذاكرة", "كتابة ذاكرة"],
    ["ربط_صفحة", "ربط صفحة"], ["إرسال_مقاطعة", "إرسال مقاطعة"], ["تسجيل_مقاطعة", "تسجيل مقاطعة"],
    ["اكتشاف_جهاز", "اكتشاف جهاز"], ["كتابة_جهاز", "كتابة جهاز"], ["إنشاء_مهمة", "إنشاء مهمة"], ["إيقاف_مهمة", "إيقاف مهمة"],
  ]},
];

type Finding = { severity: string; message: string; line?: number | null; col?: number | null };
type Result = { ok: boolean; output: string[]; findings: Finding[]; error: string | null; elapsed_ms: number };

export default function App() {
  const [activeId, setActiveId] = useState("1");
  const [code, setCode] = useState(LESSONS[0].code);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  const active = LESSONS.find((l) => l.id === activeId) ?? LESSONS[0];
  const [tab, setTab] = useState<"editor" | "output">("editor");
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 820px), (pointer: coarse)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  function loadLesson(id: string) {
    const l = LESSONS.find((x) => x.id === id);
    if (!l) return;
    setActiveId(l.id);
    setCode(l.code);
    setResult(null);
  }

  async function run() {
    setBusy(true);
    try {
      if (!ready) { await getPy(); setReady(true); }
      const r = await runAmpl(code);
      setResult({ ok: r.ok, output: r.output || [], findings: r.findings || [], error: r.error, elapsed_ms: r.elapsed_ms });
    } catch (e: any) {
      setResult({ ok: false, output: [], findings: [], error: String(e?.message || e), elapsed_ms: 0 });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo">◧</span>
          <div>
            <h1>Mathlog Studio</h1>
            <p className="sub">لغة AMPL — المترجم الحقيقي يعمل في المتصفح (Pyodide) بلا محاكاة</p>
          </div>
        </div>
        <div className="actions">
          <button className="run" onClick={run} disabled={busy}>{busy ? "…جارٍ التشغيل" : "▶ تشغيل"}</button>
        </div>
      </header>

      <div className="lessons-bar">
        <label className="lbl">الدروس:</label>
        <select className="lesson-select" value={activeId} onChange={(e) => loadLesson(e.target.value)}>
          {LESSONS.map((l) => <option key={l.id} value={l.id}>{l.id}. [{l.level}] {l.title}</option>)}
        </select>
        <span className="lesson-info"><b>{active.title}</b> · {active.level} — {active.desc}</span>
      </div>

      <details className="builtins-ref">
        <summary>📚 دوال اللغة الثابتة (built-in) — {BUILTINS_GROUPS.reduce((n, g) => n + g.fns.length, 0)} دالة</summary>
        <div className="bi-groups">
          {BUILTINS_GROUPS.map((g, gi) => (
            <div key={gi} className="bi-group">
              <div className="bi-cat">{g.cat}</div>
              <ul>
                {g.fns.map(([n, d], i) => <li key={i}><code>{n}</code> — {d}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </details>

      <div className="mobile-tabs">
        <button className={tab === "editor" ? "active" : ""} onClick={() => setTab("editor")}>✏️ المحرّر</button>
        <button className={tab === "output" ? "active" : ""} onClick={() => setTab("output")}>📟 المخرج</button>
      </div>

      <main className={`main tab-${tab}`}>
        <section className="pane editor-pane">
          <div className="pane-title">المحرّر — {active.title} (قابل للتعديل ثم «تشغيل»)</div>
          {isMobile ? (
            <textarea
              className="mobile-editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              placeholder="اكتب كود AMPL هنا… ثم اضغط «تشغيل»"
            />
          ) : (
            <Editor
              height="100%"
              defaultLanguage="plaintext"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              options={{ minimap: { enabled: false }, fontSize: 14, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", scrollBeyondLastLine: false, automaticLayout: true, tabSize: 2 }}
              theme="vs-dark"
            />
          )}
        </section>

        <section className="pane out-pane">
          <div className="pane-title">المخرج / Terminal</div>
          <div className="out-body">
            {!result && !busy && <div className="muted">عدّل البرنامج ثم اضغط «تشغيل».</div>}
            {busy && <div className="muted">جارٍ تحميل المترجم وأول تشغيل…</div>}
            {result && (
              <>
                <div className={`status ${result.ok ? "ok" : "fail"}`}>
                  {result.ok ? "✓ نجح التنفيذ" : "✗ فشل/خطأ"} — {result.elapsed_ms} ms
                </div>
                {result.error && <pre className="err">{result.error}</pre>}
                {result.findings.length > 0 && (
                  <div className="findings">
                    {result.findings.map((f, i) => (
                      <div key={i} className={`finding ${f.severity}`}>
                        <b>[{f.severity}]</b> {f.message}
                        {f.line ? <> — السطر {f.line}</> : ""}
                      </div>
                    ))}
                  </div>
                )}
                <pre className="output">{result.output.length ? result.output.join("\n") : "(لا مخرجات)"}</pre>
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>© 2026 <b>الدكتور محمد سعودي</b> — +213 65 73 48 90</span>
        <span className="muted">AMPL: لغة برمجة عربية رياضية · دروس متدرجة · جميع الحقوق محفوظة</span>
      </footer>
    </div>
  );
}