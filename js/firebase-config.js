// =======================================================
// إعدادات Firebase — ضع هنا مفاتيح مشروعك الخاص
// احصل عليها من: Firebase Console > Project Settings > General > Your apps
// =======================================================
const firebaseConfig = {
  apiKey: "AIzaSyDfuCp4oJhHy8TYlJOLKdHxUbslUnNxNY4",
  authDomain: "multaqa-notify.firebaseapp.com",
  projectId: "multaqa-notify",
  storageBucket: "multaqa-notify.firebasestorage.app",
  messagingSenderId: "691573607429",
  appId: "1:691573607429:web:4c18893ba68be16a01206c"
};

// مفتاح VAPID لإشعارات FCM على الويب
// من: Firebase Console > Project Settings > Cloud Messaging > Web Push certificates
let VAPID_KEY = "BLqsIkWC1F516tjyM32mCo_SLeMJvTvLWZ5CEMLFOXjoI4cho7FBWTPd-9EA-w9CkJ24Iq0-hGDewnlQt1A0hBE";

// =======================================================
// إعدادات GitHub (لتخزين ملفات PDF مجاناً — بديل عن Cloudinary/Storage)
// نفس المستودع (repo) الذي يستضيف موقعك يُستخدم كمكان تخزين للملفات
// =======================================================
// 1) اسم المستخدم أو المنظمة على GitHub، مثال: "ahmed-dev"
const GITHUB_OWNER = "projectsmultaqa-dotcom";
// 2) اسم المستودع، مثال: "shabiba-tahira"
const GITHUB_REPO = "shabeba";
// 3) اسم الفرع (عادة main)
const GITHUB_BRANCH = "main";
// 4) Personal Access Token (Fine-grained) بصلاحية Contents: Read & Write
//    على هذا المستودع فقط فقط (اشرح طريقة إنشائه في README)
//    ⚠️ هذا التوكن سيكون ظاهراً في كود المتصفح — استخدمه بصلاحية محدودة على هذا المستودع فقط
let GITHUB_TOKEN = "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"; // سيُنظَّف تلقائياً أدناه
// 5) المجلد داخل المستودع الذي ستُحفظ فيه الملفات
const GITHUB_FILES_PATH = "uploads";

// تهيئة Firebase (نسخة compat سهلة الاستخدام مباشرة عبر <script>)
firebase.initializeApp(firebaseConfig);

const db = firebase.firestore();
// auth مطلوبة فقط بصفحة admin.html (تحمّل مكتبة firebase-auth-compat.js)
// index.html لا يحمّلها، لذا نتجنب كسر الصفحة لو لم تكن متوفرة
const auth = (typeof firebase.auth === "function") ? firebase.auth() : null;

// حماية إضافية: إزالة أي مسافات/أسطر خفية قد تنضاف عند النسخ واللصق من الكونسول
// (سبب شائع لأخطاء مثل "Failed to execute 'atob'" أو فشل رفع الملفات بصمت)
if(typeof VAPID_KEY === "string") VAPID_KEY = VAPID_KEY.trim();
if(typeof GITHUB_TOKEN === "string") GITHUB_TOKEN = GITHUB_TOKEN.trim();

// أسماء المجموعات (Collections) في Firestore — موحّدة عبر كل الملفات
const COLLECTIONS = {
  files: "files",             // ملفات PDF
  schedule: "schedule",       // مواعيد اللقاءات
  announcements: "announcements" // الإعلانات
};
