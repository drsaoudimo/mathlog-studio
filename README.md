# Mathlog Studio — بيئة تطوير ويب للغة AMPL

منصة ويب تتيح للمتابعين كتابة برامج بلغة **AMPL** (اللغة البرمجية العربية الرياضية)
وتشغيلها عبر **المترجم الحقيقي** يعمل داخل المتصفح (Pyodide = CPython compiled to WASM).
لا توجد محاكاة بجافاسكربت أو بايثون: الترجمة والتنفيذ عبر مترجم AMPL الأصلي (Python stdlib-only).

## التشغيل التجريبي (مضمّن)
- مثال 3 (العمليات الرياضية الحسابية الدقيقة): `1/3 + 2/7 = 13/21` و`2^16 = 65536`.
- مثال 14 (كشف القسمة على صفر): يُظهر `[خطأ مثبت]` و**لا ينفّذ** البرنامج (بلا -6).

## حقوق التأليف
© 2026 **الدكتور محمد سعودي** — +213 65 73 48 90
جميع الحقوق محفوظة. انظر `COPYRIGHT` و`LICENSE`.

## التقنية
- Frontend: React + TypeScript + Vite + Monaco Editor، واجهة RTL عربية.
- التنفيذ: Pyodide (Python في WASM) + حزمة AMPL الأصلية (pure Python, stdlib-only).
- الكود الحقيقي: `public/ampl/` (مثلث المحلّل اللفظي/النحوي/المحلّل الرياضي/الـVM).

## التشغيل locally
```bash
npm install
npm run dev      # تطوير
npm run build    # بناء إنتاجي -> dist/
npm run preview  # معاينة dist/
```

## النشر على Vercel
المنصة ثابتة (static) وتُبنى بـ `npm run build` وتُخدم من `dist/`.

1) أسهل طريقة: اربط هذا المستودع على [Vercel](https://vercel.com) (Import Git Repo) —
   Vercel يكتشف Vite تلقائيًا (build: `npm run build`, output: `dist`).
2) أو سطرأمام:
```bash
npm i -g vercel
vercel --prod
```

ملاحظة: Pyodide وملفات AMPL مضمّنة محليًا (لا CDN)، لذا تعمل دون إنترنت خارجي وقت التشغيل.