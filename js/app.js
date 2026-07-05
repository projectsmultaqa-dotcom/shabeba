// =======================================================
// منطق واجهة الطلاب (بدون حساب)
// =======================================================

document.addEventListener("DOMContentLoaded", () => {
  initNav();
  loadFiles();
  loadSchedule();
  loadAnnouncements();
  initNotifications();
  registerServiceWorker();
});

function initNav(){
  const toggle = document.getElementById("navToggle");
  const links = document.getElementById("navLinks");
  if(!toggle || !links) return;
  toggle.addEventListener("click", () => links.classList.toggle("open"));
}

function escapeHtml(str){
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

function formatDate(ts){
  if(!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("ar-EG", { year:"numeric", month:"long", day:"numeric" });
}
function formatDateTime(ts){
  if(!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleString("ar-EG", { year:"numeric", month:"long", day:"numeric", hour:"2-digit", minute:"2-digit" });
}

// ---------- ملفات PDF ----------
function loadFiles(){
  const grid = document.getElementById("filesGrid");
  if(!grid) return;
  db.collection(COLLECTIONS.files).orderBy("createdAt", "desc").limit(30)
    .onSnapshot(snap => {
      if(snap.empty){
        grid.innerHTML = emptyState("لا توجد ملفات بعد", "ستظهر ملفات PDF هنا بعد رفعها.");
        return;
      }
      grid.innerHTML = snap.docs.map(doc => {
        const d = doc.data();
        return `
        <article class="card">
          <div class="card-body">
            <span class="card-tag">PDF</span>
            <h3>${escapeHtml(d.title)}</h3>
            <p class="muted">${escapeHtml(d.description || "")}</p>
            <div class="card-foot">
              <span class="muted">${formatDate(d.createdAt)}</span>
              <a class="link-btn" href="${escapeHtml(d.fileUrl)}" target="_blank" rel="noopener">تحميل الملف ⇩</a>
            </div>
          </div>
        </article>`;
      }).join("");
    }, err => { grid.innerHTML = errorState(); console.error(err); });
}

// ---------- المواعيد ----------
function loadSchedule(){
  const wrap = document.getElementById("scheduleList");
  if(!wrap) return;
  const now = new Date();
  db.collection(COLLECTIONS.schedule).orderBy("date", "asc")
    .onSnapshot(snap => {
      const upcoming = snap.docs.filter(doc => {
        const d = doc.data().date;
        const dt = d?.toDate ? d.toDate() : new Date(d);
        return dt >= new Date(now.getFullYear(), now.getMonth(), now.getDate());
      });
      if(upcoming.length === 0){
        wrap.innerHTML = emptyState("لا توجد مواعيد قادمة", "تابعنا لمعرفة موعد اللقاء القادم.");
        return;
      }
      wrap.innerHTML = `<div class="timeline">` + upcoming.map(doc => {
        const d = doc.data();
        return `
        <div class="timeline-item">
          <div class="timeline-date">${formatDateTime(d.date)}</div>
          <div class="timeline-title">${escapeHtml(d.title)}</div>
          <div class="timeline-meta">${escapeHtml(d.location || "")}</div>
          ${d.notes ? `<p class="muted">${escapeHtml(d.notes)}</p>` : ""}
        </div>`;
      }).join("") + `</div>`;
    }, err => { wrap.innerHTML = errorState(); console.error(err); });
}

// ---------- الإعلانات ----------
function loadAnnouncements(){
  const wrap = document.getElementById("announceList");
  if(!wrap) return;
  db.collection(COLLECTIONS.announcements).orderBy("createdAt", "desc").limit(10)
    .onSnapshot(snap => {
      if(snap.empty){
        wrap.innerHTML = emptyState("لا توجد إعلانات حالياً", "تابعنا لمعرفة آخر المستجدات.");
        return;
      }
      wrap.innerHTML = snap.docs.map(doc => {
        const d = doc.data();
        return `
        <div class="announce">
          <time>${formatDateTime(d.createdAt)}</time>
          <h4>${escapeHtml(d.title)}</h4>
          <p>${escapeHtml(d.body || "")}</p>
        </div>`;
      }).join("");
    }, err => { wrap.innerHTML = errorState(); console.error(err); });
}

function emptyState(title, desc){
  return `<div class="state-box"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(desc)}</span></div>`;
}
function errorState(){
  return `<div class="state-box"><strong>تعذّر تحميل المحتوى</strong><span>تحقّق من اتصالك بالإنترنت وأعد المحاولة.</span></div>`;
}

// ---------- الإشعارات (FCM) ----------
function initNotifications(){
  const btn = document.getElementById("notifyBtn");
  if(!btn || !("Notification" in window)) return;

  updateNotifyBtn();

  btn.addEventListener("click", async () => {
    // لو المستخدم حظر الإذن سابقاً، المتصفح لا يعرض نافذة السؤال مجدداً أبداً
    if(Notification.permission === "denied"){
      alert("تم حظر إذن الإشعارات مسبقاً لهذا الموقع.\n\nلإعادة تفعيله: اضغط على أيقونة القفل 🔒 بجانب رابط الموقع في شريط العنوان، ثم غيّر إعداد الإشعارات إلى \"سماح\"، وحدّث الصفحة.");
      return;
    }
    try{
      const permission = await Notification.requestPermission();
      if(permission !== "granted"){
        updateNotifyBtn();
        return;
      }
      if(!("serviceWorker" in navigator)){
        throw new Error("المتصفح لا يدعم Service Worker اللازم للإشعارات");
      }
      const swReg = await navigator.serviceWorker.register("./firebase-messaging-sw.js");
      await navigator.serviceWorker.ready;

      const messaging = firebase.messaging();
      const cleanVapidKey = (typeof VAPID_KEY === "string") ? VAPID_KEY.trim() : VAPID_KEY;
      const token = await messaging.getToken({ vapidKey: cleanVapidKey, serviceWorkerRegistration: swReg });

      if(!token){
        throw new Error("لم يتم الحصول على توكن. تحقق من صحة VAPID_KEY في js/firebase-config.js");
      }
      await db.collection("fcmTokens").doc(token).set({
        token, createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      updateNotifyBtn();
    }catch(e){
      console.error("تعذّر تفعيل الإشعارات:", e);
      alert("تعذّر تفعيل الإشعارات: " + (e?.message || "خطأ غير معروف") + "\n\nقد يكون السبب قيود شبكة على خدمات Google في منطقتك، أو خطأ بمفتاح VAPID. جرّب VPN للتأكد.");
      updateNotifyBtn();
    }
  });
}

function updateNotifyBtn(){
  const btn = document.getElementById("notifyBtn");
  if(!btn) return;
  if(Notification.permission === "granted"){
    btn.textContent = "🔔 الإشعارات مفعّلة";
    btn.disabled = true;
  }else if(Notification.permission === "denied"){
    btn.textContent = "🔕 الإشعارات محظورة (اضغط للتعليمات)";
    btn.disabled = false;
  }else{
    btn.textContent = "🔔 فعّل الإشعارات";
    btn.disabled = false;
  }
}

// ---------- Service Worker (PWA) ----------
function registerServiceWorker(){
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js").catch(e => console.error("SW error:", e));
  }
}
