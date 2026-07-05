importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

// ⚠️ انسخ نفس القيم الموجودة في js/firebase-config.js هنا يدوياً
// (لا يمكن استيراد ملفات ES module داخل service worker بهذه الطريقة)
firebase.initializeApp({
  apiKey: "AIzaSyDfuCp4oJhHy8TYlJOLKdHxUbslUnNxNY4",
  authDomain: "multaqa-notify.firebaseapp.com",
  projectId: "multaqa-notify",
  storageBucket: "multaqa-notify.firebasestorage.app",
  messagingSenderId: "691573607429",
  appId: "1:691573607429:web:4c18893ba68be16a01206c"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "ملتقى شبيبة الطاهرة";
  const options = {
    body: payload.notification?.body || "",
    icon: "icons/icon.svg",
    badge: "icons/icon.svg"
  };
  self.registration.showNotification(title, options);
});
