# ملتقى شبيبة الطاهرة — تطبيق ويب تقدّمي (PWA)

تطبيق يتيح للطلاب تحميل ملفات PDF، معرفة مواعيد اللقاءات، والاطّلاع على الإعلانات، واستقبال
الإشعارات **بدون إنشاء حساب**. لوحة تحكم منفصلة ومحمية بكلمة مرور (عبر Firebase
Authentication) مخصصة للمشرفين فقط.

## 📁 هيكل الملفات

```
index.html                  الصفحة الرئيسية (الطلاب)
admin.html                  لوحة تحكم المشرفين
css/style.css                التصميم الكامل
js/firebase-config.js       إعدادات Firebase (يجب تعديلها)
js/app.js                   منطق واجهة الطلاب
js/admin.js                 منطق لوحة التحكم
manifest.json                إعدادات PWA
sw.js                        Service Worker (عمل دون اتصال)
firebase-messaging-sw.js    Service Worker للإشعارات
firestore.rules              قواعد أمان قاعدة البيانات
icons/icon.svg                أيقونة التطبيق
```

> 💡 تخزين ملفات PDF يتم عبر **نفس مستودع GitHub** المستخدم لاستضافة الموقع
> (مجاني بالكامل، بدون بطاقة ائتمان، وبدون قيود جغرافية) — بدلاً من Firebase Storage
> الذي أصبح يتطلب خطة الدفع (Blaze)، أو Cloudinary غير المتوفر في بعض الدول.

## 🔧 خطوات الإعداد (Firebase)

### 1. إنشاء المشروع
1. اذهب إلى https://console.firebase.google.com
2. أنشئ مشروعاً جديداً (مجاني — خطة Spark تكفي هذا الاستخدام، ولا تحتاج بطاقة ائتمان)
3. من **Project Settings > General**، أضف تطبيق ويب (Web App) وانسخ بيانات `firebaseConfig`

### 2. تفعيل الخدمات
- **Firestore Database**: من القائمة الجانبية → Create database → ابدأ في وضع Production
- **Authentication**: فعّل طريقة "Email/Password" من تبويب Sign-in method
- **Cloud Messaging**: من Project Settings → Cloud Messaging → أنشئ "Web Push certificate" (VAPID Key)

*(لا حاجة لتفعيل Storage — التخزين يتم عبر Cloudinary، راجع القسم التالي)*

### 3. إنشاء حساب المشرف
من Authentication → Users → Add user، أدخل بريد وكلمة مرور خاصة بالمشرف.
يمكنك إضافة أكثر من مشرف بنفس الطريقة.

### 4. ربط مفاتيح Firebase بالمشروع
- افتح `js/firebase-config.js` وضع فيه بيانات `firebaseConfig` و `VAPID_KEY`
- افتح `firebase-messaging-sw.js` وضع فيه **نفس** بيانات `firebaseConfig` (الملف منفصل تقنياً ولا يمكنه قراءة الملف الآخر)

### 5. رفع قواعد أمان Firestore
باستخدام Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
firebase init firestore
firebase deploy --only firestore:rules
```
أو انسخ محتوى `firestore.rules` يدوياً من داخل الكونسول (Firestore → Rules).

## 📦 إعداد GitHub لتخزين ملفات PDF (مجاني 100%، بدون قيود جغرافية)

سنستخدم نفس المستودع (repo) الذي سترفع عليه الموقع كمكان لتخزين ملفات PDF أيضاً.

### 1. أنشئ المستودع (إن لم يكن موجوداً)
- من https://github.com → New repository → أعطه اسماً (مثال: `shabiba-tahira`)
- اجعله **Public** (حتى يعمل رابط jsDelivr المجاني لعرض الملفات — لا مشكلة، الملفات نفسها مخصصة للنشر العام أصلاً)
- ارفع عليه كل ملفات المشروع (يمكنك السحب والإفلات من واجهة GitHub مباشرة، أو عبر Git)

### 2. أنشئ مجلد الرفع
داخل المستودع، أنشئ مجلداً باسم `uploads` (يكفي رفع أي ملف مؤقت بداخله ليُنشأ المجلد، لوحة التحكم سترفع الملفات فيه لاحقاً تلقائياً)

### 3. أنشئ Personal Access Token محدود الصلاحية
1. اذهب إلى https://github.com/settings/tokens?type=beta (Fine-grained tokens)
2. اضغط **Generate new token**
3. **Repository access** → اختر **Only select repositories** → اختر مستودعك فقط (مهم جداً: لا تعطه صلاحية على كل حساباتك)
4. تحت **Permissions** → **Repository permissions** → ابحث عن **Contents** → غيّرها إلى **Read and write**
5. اضغط **Generate token** وانسخ التوكن فوراً (يظهر مرة واحدة فقط)

### 4. ضع القيم في المشروع
افتح `js/firebase-config.js` وعبّئ:
```js
const GITHUB_OWNER = "اسم-حسابك-على-GitHub";
const GITHUB_REPO = "اسم-المستودع";
const GITHUB_BRANCH = "main";
const GITHUB_TOKEN = "التوكن-اللي-نسخته";
```

### كيف يعمل؟
عند رفع المشرف لملف PDF من لوحة التحكم، يُرسل الملف مباشرة إلى مستودعك عبر GitHub API
ويُحفظ داخل مجلد `uploads/`، ثم يُخزَّن رابط عرضه (عبر **jsDelivr**، وهو CDN عالمي مجاني
لملفات GitHub العامة) داخل Firestore تلقائياً — لا حاجة لأي خطوة يدوية بعد الإعداد الأولي.

**الحد العملي:** لا يوجد حد تخزين صارم لمستودعات GitHub العامة (يُنصح ألا يتجاوز حجم
المستودع الواحد 1GB تقريباً للأداء الأفضل)، وحجم كل ملف أقل من 20MB (كافٍ جداً لملفات PDF تعليمية).

> 🔒 ملاحظة أمان مهمة: هذا التوكن سيكون ظاهراً داخل كود الموقع في المتصفح (لأنه لا يوجد خادم وسيط).
> لتقليل المخاطر:
> - تأكد أن صلاحيته مقتصرة على مستودع واحد فقط (خطوة 3 أعلاه)
> - لا تعطه أي صلاحية غير Contents: Read/Write
> - إذا شعرت أن التوكن تسرّب أو أسيء استخدامه، الغِه فوراً من نفس صفحة الإعدادات وأنشئ غيره

## 🚀 النشر (استضافة مجانية)

### الخيار 1: GitHub Pages
1. ارفع الملفات إلى مستودع GitHub
2. Settings → Pages → اختر الفرع (main) والمجلد (root)
3. الرابط سيكون: `https://username.github.io/repo-name`

### الخيار 2: Cloudflare Pages
1. اربط حساب GitHub بـ Cloudflare Pages
2. أنشئ مشروعاً جديداً واختر المستودع
3. اتركه Build command فارغ (لا حاجة للبناء، الملفات جاهزة)

### الخيار 3: Vercel
```bash
npm install -g vercel
vercel
```

> ⚠️ ملاحظة: PWA و Service Worker يعملان فقط عبر HTTPS (متوفر تلقائياً في الخيارات الثلاثة).

## 🔔 إرسال الإشعارات

الرموز (tokens) التي يسجّلها الطلاب تُحفظ في مجموعة `fcmTokens` في Firestore.
لإرسال إشعار جماعي، استخدم:
- **Firebase Console → Cloud Messaging → New campaign** (الأسهل، بدون كتابة كود)
- أو Cloud Function مصغّرة تُرسل عبر Admin SDK لكل الرموز المخزّنة (خطوة اختيارية لاحقة)

## ✏️ تخصيص المحتوى

كل المحتوى (الملفات، المواعيد، الإعلانات) يُدار بالكامل من لوحة التحكم
`admin.html` — لا حاجة لتعديل الكود لإضافة محتوى جديد.

## 🎨 هوية التصميم
- الألوان: أخضر مزرق داكن `#0F3D3E` + ذهبي `#C9A24B` على خلفية ورقية دافئة `#FAF7F0`
- الخطوط: **Amiri** عناوين، **Tajawal** نصوص
- العنصر المميز: قوس محرابي يفتح المقدمة (Hero) ويؤطر الهوية البصرية للملتقى

## ✅ ما تحتاج فعله بنفسك
1. وضع مفاتيح Firebase الحقيقية في الملفين المذكورين أعلاه (`js/firebase-config.js` و `firebase-messaging-sw.js`)
2. إنشاء Personal Access Token من GitHub ووضعه مع بيانات المستودع في `js/firebase-config.js`
3. استبدال `icons/icon.svg` بشعار الملتقى الفعلي إن رغبت (نفس الاسم أو حدّث المسار في `manifest.json` و `index.html`)
4. إنشاء حساب/حسابات المشرفين من Firebase Console
5. رفع المشروع على إحدى منصات الاستضافة المذكورة (كلها مجانية 100%)
