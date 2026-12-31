import { useState } from "react";
import Editor from "@monaco-editor/react";
import { runAmpl, getPy } from "./pyodide-runner";

const DEFAULT = `# مثال 3: العمليات الرياضية (حساب دقيق)
تعريف س = 1 ÷ 3
تعريف ص = 2 ÷ 7
تعريف مجموع = س + ص
عرض مجموع
تعريف قوة = 2 ^ 16
عرض قوة`;

type Finding = { severity: string; message: string; line?: number | null; col?: number | null };
type Result = { ok: boolean; output: string[]; findings: Finding[]; error: string | null; elapsed_ms: number };

export default function App() {
  const [code, setCode] = useState(DEFAULT);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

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

      <main className="main">
        <section className="pane editor-pane">
          <div className="pane-title">المحرّر — .mpl / .mlog</div>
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
            {!result && !busy && <div className="muted">اكتب برنامجًا ثم اضغط «تشغيل».</div>}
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
        <span className="muted">AMPL: لغة برمجة عربية رياضية · جميع الحقوق محفوظة</span>
      </footer>
    </div>
  );
}