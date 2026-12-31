import { useState } from "react";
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

      <main className="main">
        <section className="pane editor-pane">
          <div className="pane-title">المحرّر — {active.title} (قابل للتعديل ثم «تشغيل»)</div>
          <Editor
            height="100%"
            defaultLanguage="plaintext"
            value={code}
            onChange={(v) => setCode(v ?? "")}
            options={{ minimap: { enabled: false }, fontSize: 14, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", scrollBeyondLastLine: false, automaticLayout: true, tabSize: 2 }}
            theme="vs-dark"
          />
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