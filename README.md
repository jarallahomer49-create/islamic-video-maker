---
title: Mishkat Islamic Video Maker
emoji: 🕌
colorFrom: green
colorTo: gray
sdk: docker
app_port: 3000
pinned: false
---

# صانع الفيديوهات الإسلامية

استوديو عربي متكامل لتصميم وتوليد فيديوهات القرآن الكريم والأحاديث النبوية الشريفة تلقائياً، مع:
- تلاوات متصلة من mp3quran.net مع مزامنة رسمية دقيقة لكل آية (24 قارئاً).
- موسوعة أحاديث موثقة (أكثر من 50,000 حديث من 17 كتاباً) مع أصوات رجالية عربية مجانية (Edge TTS).
- خلفيات طبيعية متحركة، خطوط عربية، ألوان، ترجمة بـ 15 لغة، و8 مقاسات جاهزة.
- استوديو من 4 خطوات مع تحقق من الإعدادات: لا يمكن التصدير إلا بعد إكمال جميع الخطوات.

## محرك التصدير

- **التصدير السريع للقرآن (على الخادم):** يرسم الإطارات بـ `@napi-rs/canvas` (خطوط عربية أصلية من `public/fonts`) ويرمّز/يدمج بـ FFmpeg الأصلي — أسرع بعشرات المرات من المتصفح، ويدعم:
  - ملف مستقل لكل سورة (114 ملفاً).
  - ملفات مدمجة (نحو 30 دقيقة لكل ملف، سور كاملة).
  - **فيديو واحد كامل للمصحف الكامل** (نحو 25 ساعة في ملف MP4 واحد، ~3–4 جيجابايت).
  - يتطلب وجود أمر `ffmpeg` على الخادم (مثبت في Dockerfile). على Vercel Serverless غير المتوفر فيه FFmpeg يعمل التصدير تلقائياً داخل المتصفح (FFmpeg WASM) مع قفل خيار الملف الواحد للمحتوى الكبير.
- **التصدير السحابي الطويل (GitHub Actions، مجاناً):** على Vercel (Serverless) يُرسل مسار `/api/export/remote` طلب `workflow_dispatch` عبر GitHub API إلى مستودعك، فيشغّل `.github/workflows/render-quran.yml` على `ubuntu-latest` (FFmpeg + ذاكرة أكبر) لإنشاء الفيديو الطويل (المصحف الكامل 6236 آية والسور الطويلة مثل البقرة والنساء) في الخلفية. يُرفع الناتج كـ GitHub Release مؤقت بوسم `render-<jobId>` مع `manifest.json`، وتُحذف تلقائياً بعد 24 ساعة عبر `.github/workflows/cleanup-renders.yml`. الواجهة تستقصي الحالة كل 5 ثوانٍ وتعرض زر التحميل المباشر بمجرد الاكتمال، فيبقى الموقع سريعاً على الجوال ويتحمّل عدة زوار متزامنين.
- **تصدير الأحاديث:** يتم داخل المتصفح عبر FFmpeg (WASM).
- **مصادر التوقيت:** نصوص المصحف تُجلب دفعة واحدة لكل النسخة (`/api/quran/full`) وتُخزَّن على القرص مع توقيتات mp3quran الرسمية، فتبقى مدة المصحف الكامل ثابتة (≈ 25:14) وسريعة التحميل بعد أول مرة.

### واجهات التصدير

- `GET /api/export/capabilities` — هل محرك FFmpeg الأصلي متاح؟
- `POST /api/export/quran` — بدء مهمة تصدير للقرآن (يعيد حالة المهمة).
- `GET /api/export/quran/:id` — متابعة التقدم والملفات الجاهزة.
- `GET /api/export/quran/:id/file/:index` — تنزيل الملف الناتج (يدعم إرسال الملف كاملاً مع اسم عربي صحيح).
- `DELETE /api/export/quran/:id` — إلغاء المهمة وتنظيف ملفاتها.
- `POST /api/export/remote` — بدء مهمة تصدير سحابية (Vercel → GitHub Actions) للفيديوهات الطويلة/المصحف الكامل.
- `GET /api/export/remote/:id` — متابعة تقدم المهمة السحابية عبر GitHub API.
- `DELETE /api/export/remote/:id` — إلغاء المهمة السحابية.

## التصدير السحابي عبر GitHub Actions (إعداد لمرة واحدة)

1. اجعل المستودع **عاماً (Public)** للحصول على دقائق GitHub Actions غير محدودة (يفيد في المصحف الكامل).
2. تأكد من رفع الملفات التالية إلى المستودع ضمن الفرع الافتراضي:
   - `.github/workflows/render-quran.yml`
   - `.github/workflows/cleanup-renders.yml`
   - `scripts/render-quran-action.ts`
3. أضف المتغيرات السرية (لا تُ كتب أي مفاتيح داخل الكود؛ تُقرأ فقط من متغيرات البيئة / Secrets):

### على Vercel (Project → Settings → Environment Variables)

| الاسم | إلزامي؟ | الوصف |
| --- | --- | --- |
| `GH_TOKEN` | نعم | رمز وصول شخصي (Personal Access Token / Fine-grained) بصلاحيات **Actions: Read and write** و **Contents: Read and write** على هذا المستودع. يُستخدم من الـ API لتشغيل الـ workflow ومتابعته. |
| `GH_REPO` | نعم | اسم المستودع بصيغة `owner/repo` (مثال: `username/islamic-video-maker`). |
| `PIXABAY_API_KEY` | لا | مفتاح Pixabay لجلب خلفيات إضافية (يحسّن تنوّع الخلفيات). |
| `GH_WORKFLOW_FILE` | لا | اسم ملف الـ workflow إن غيّرته (افتراضي: `render-quran.yml`). |
| `GH_REF` | لا | الفرع المستهدف للتشغيل (افتراضي: الفرع الافتراضي للمستودع). |

### على GitHub (Settings → Secrets and variables → Actions)

| الاسم | إلزامي؟ | الوصف |
| --- | --- | --- |
| `PIXABAY_API_KEY` | لا | نفس مفتاح Pixabay لاستخدامه داخل الـ runner أثناء التوليد. |
| `GH_TOKEN` | لا | لو أردت رمزاً مخصصاً بدل `GITHUB_TOKEN` التلقائي عند رفع الـ Release. إن لم تُضفه يستخدم الـ workflow `GITHUB_TOKEN` التلقائي (يكفي لأن المستودع عام والصلاحية `contents: write`). |

> ملاحظة: إن لم تُهيّأ `GH_TOKEN` و `GH_REPO` على Vercel فسيرجع `/api/export/capabilities` القيمة `remote: false` ويتحوّل التصدير الطويل تلقائياً إلى محرك المتصفح (FFmpeg WASM).

## التشغيل محلياً

1. ثبّت FFmpeg (مطلوب لمحرك التصدير السريع): `sudo apt-get install -y ffmpeg` (أو `brew install ffmpeg` على macOS).
2. تثبيت الحزم: `npm install --legacy-peer-deps`
3. (اختياري) أضف `PIXABAY_API_KEY` في `.env.local` لجلب خلفيات إضافية من Pixabay.
4. تشغيل التطبيق: `npm run dev` ثم افتح `http://localhost:3000`.

## النشر

- Vercel: `npm run build` (يبني الواجهة في `dist` والدالة في `api/index.js`). لا يتوفر FFmpeg في Serverless، فيعمل التصدير الطويل (المصحف الكامل/السور الطويلة) في الخلفية عبر GitHub Actions (انظر الأعلى)، ويبقى محرك المتصفح بديلاً احتياطياً عند عدم تهيئة الـ Secrets.
- Docker / Render / Railway: يستخدم `Dockerfile` (يثبّت FFmpeg) ويشغّل `node server.mjs` مع التصدير السريع الكامل بما فيه المصحف الكامل في ملف واحد.
