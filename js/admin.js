// =======================================================
// لوحة تحكم المشرف — محمية عبر Firebase Authentication
// =======================================================

let currentUser = null;

document.addEventListener("DOMContentLoaded", () => {
  initAuth();
  initSidebar();
  initModals();
  wireForms();
});

// ---------- المصادقة ----------
function initAuth(){
  const loginForm = document.getElementById("loginForm");
  const logoutBtn = document.getElementById("logoutBtn");

  auth.onAuthStateChanged(user => {
    currentUser = user;
    const loginView = document.getElementById("adminLogin");
    const appView = document.getElementById("adminApp");
    if(user){
      loginView.style.display = "none";
      appView.style.display = "flex";
      startAdminData();
    }else{
      loginView.style.display = "grid";
      appView.style.display = "none";
    }
  });

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail").value.trim();
    const pass = document.getElementById("loginPassword").value;
    const errBox = document.getElementById("loginError");
    errBox.textContent = "";
    try{
      await auth.signInWithEmailAndPassword(email, pass);
    }catch(err){
      errBox.textContent = "بيانات الدخول غير صحيحة. تحقق من البريد وكلمة المرور.";
      console.error(err);
    }
  });

  logoutBtn?.addEventListener("click", () => auth.signOut());
}

// ---------- التنقل بين الأقسام ----------
function initSidebar(){
  const buttons = document.querySelectorAll(".admin-sidebar button");
  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
      document.getElementById(btn.dataset.panel).classList.add("active");
    });
  });
}

let dataLoaded = false;
function startAdminData(){
  if(dataLoaded) return;
  dataLoaded = true;
  watchTable(COLLECTIONS.files, "filesTable", renderFileRow, "createdAt");
  watchTable(COLLECTIONS.schedule, "scheduleTable", renderScheduleRow, "date");
  watchTable(COLLECTIONS.announcements, "announceTable", renderAnnounceRow, "createdAt");
}

function watchTable(collection, tbodyId, rowRenderer, orderField){
  const tbody = document.getElementById(tbodyId);
  if(!tbody) return;
  db.collection(collection).orderBy(orderField, "desc").onSnapshot(snap => {
    if(snap.empty){
      tbody.innerHTML = `<tr><td colspan="6" class="muted">لا توجد عناصر بعد.</td></tr>`;
      return;
    }
    tbody.innerHTML = snap.docs.map(doc => rowRenderer(doc.id, doc.data())).join("");
    bindRowActions(collection, tbody);
  });
}

function bindRowActions(collection, tbody){
  tbody.querySelectorAll("[data-edit]").forEach(b => {
    b.addEventListener("click", () => openEditModal(collection, b.dataset.edit, JSON.parse(b.dataset.payload)));
  });
  tbody.querySelectorAll("[data-delete]").forEach(b => {
    b.addEventListener("click", () => confirmDelete(collection, b.dataset.delete));
  });
}

function esc(s){ const d=document.createElement("div"); d.textContent = s ?? ""; return d.innerHTML; }
function fmt(ts){
  if(!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("ar-EG");
}
// يحوّل كائن Date إلى تنسيق يقبله حقل <input type="datetime-local"> بالتوقيت المحلي: yyyy-MM-ddThh:mm
function toDatetimeLocalValue(date){
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderFileRow(id, d){
  return `<tr>
    <td>${esc(d.title)}</td>
    <td>${fmt(d.createdAt)}</td>
    <td><a href="${esc(d.fileUrl)}" target="_blank" rel="noopener">فتح</a></td>
    <td class="row-actions">
      <button class="icon-btn" data-edit="${id}" data-payload='${escapeAttr({title:d.title,description:d.description})}'>✎</button>
      <button class="icon-btn danger" data-delete="${id}">🗑</button>
    </td>
  </tr>`;
}
function renderScheduleRow(id, d){
  const dt = d.date?.toDate ? d.date.toDate() : new Date(d.date);
  return `<tr>
    <td>${esc(d.title)}</td>
    <td>${dt.toLocaleString("ar-EG")}</td>
    <td>${esc(d.location || "—")}</td>
    <td class="row-actions">
      <button class="icon-btn" data-edit="${id}" data-payload='${escapeAttr({title:d.title,location:d.location,notes:d.notes,dateISO:toDatetimeLocalValue(dt)})}'>✎</button>
      <button class="icon-btn danger" data-delete="${id}">🗑</button>
    </td>
  </tr>`;
}
function renderAnnounceRow(id, d){
  return `<tr>
    <td>${esc(d.title)}</td>
    <td>${esc((d.body||"").slice(0,60))}</td>
    <td>${fmt(d.createdAt)}</td>
    <td class="row-actions">
      <button class="icon-btn" data-edit="${id}" data-payload='${escapeAttr({title:d.title,body:d.body})}'>✎</button>
      <button class="icon-btn danger" data-delete="${id}">🗑</button>
    </td>
  </tr>`;
}
function escapeAttr(obj){ return esc(JSON.stringify(obj)).replace(/'/g, "&#39;"); }

function confirmDelete(collection, id){
  if(!confirm("هل أنت متأكد من الحذف؟ لا يمكن التراجع عن هذا الإجراء.")) return;
  db.collection(collection).doc(id).delete()
    .then(() => toast("تم الحذف بنجاح"))
    .catch(e => { console.error(e); toast("تعذّر الحذف", true); });
}

// ---------- النوافذ المنبثقة (إضافة/تعديل) ----------
let editState = { collection:null, id:null };

function initModals(){
  document.querySelectorAll("[data-open-modal]").forEach(btn => {
    btn.addEventListener("click", () => openAddModal(btn.dataset.openModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach(bg => {
    bg.addEventListener("click", (e) => { if(e.target === bg) closeModal(bg.id); });
  });
  document.querySelectorAll("[data-close-modal]").forEach(btn => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
}

function openAddModal(collection){
  editState = { collection, id:null };
  const form = document.getElementById(`form-${collection}`);
  form.reset();
  document.getElementById(`title-${collection}`).textContent = "إضافة عنصر جديد";
  document.getElementById(`modal-${collection}`).classList.add("open");
}
function openEditModal(collection, id, payload){
  editState = { collection, id };
  const form = document.getElementById(`form-${collection}`);
  form.reset();
  Object.entries(payload).forEach(([k,v]) => {
    const el = form.elements[k];
    if(el) el.value = v ?? "";
  });
  document.getElementById(`title-${collection}`).textContent = "تعديل العنصر";
  document.getElementById(`modal-${collection}`).classList.add("open");
}
function closeModal(id){ document.getElementById(id).classList.remove("open"); }

// ---------- حفظ النماذج ----------
function wireForms(){
  wireFileForm();
  wireScheduleForm();
  wireAnnounceForm();
}

function wireFileForm(){
  const form = document.getElementById("form-files");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const fileInput = form.elements["pdfFile"];
    const bar = document.getElementById("fileProgress");
    const barInner = bar.querySelector("span");
    const submitBtn = form.querySelector("button[type=submit]");
    let fileUrl = fd.get("existingUrl") || "";

    if(fileInput.files[0]){
      try{
        submitBtn.disabled = true;
        bar.style.display = "block";
        barInner.style.width = "30%";
        fileUrl = await uploadToGithub(fileInput.files[0]);
        barInner.style.width = "100%";
      }catch(err){
        console.error(err);
        toast(err.message || "تعذّر رفع الملف. تحقق من إعدادات GitHub", true);
        submitBtn.disabled = false;
        bar.style.display = "none";
        return;
      }
      submitBtn.disabled = false;
      bar.style.display = "none";
    }

    if(!fileUrl){ toast("الرجاء اختيار ملف PDF", true); return; }

    const payload = {
      title: fd.get("title").trim(),
      description: fd.get("description").trim(),
      fileUrl
    };
    await saveDoc(COLLECTIONS.files, payload);
    closeModal("modal-files");
  });
}

// رفع ملف إلى نفس مستودع GitHub عبر Contents API، ثم إرجاع رابط عرض/تحميل عبر jsDelivr CDN
async function uploadToGithub(file){
  if(GITHUB_OWNER.includes("ضع-") || GITHUB_REPO.includes("ضع-") || GITHUB_TOKEN.includes("ضع-")){
    throw new Error("إعدادات GitHub غير مكتملة في js/firebase-config.js");
  }
  if(file.size > 20 * 1024 * 1024){
    throw new Error("الملف كبير جداً (الحد الأقصى المناسب لـ GitHub تقريباً 20MB)");
  }

  const base64 = await fileToBase64(file);
  const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9_.\-\u0600-\u06FF]/g, "_")}`;
  const path = `${GITHUB_FILES_PATH}/${safeName}`;

  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${path}`,
    {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${GITHUB_TOKEN}`,
        "Accept": "application/vnd.github+json"
      },
      body: JSON.stringify({
        message: `رفع ملف: ${file.name}`,
        content: base64,
        branch: GITHUB_BRANCH
      })
    }
  );

  if(!res.ok){
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || "فشل الرفع إلى GitHub");
  }

  // رابط عرض سريع وموثوق عبر jsDelivr (CDN مجاني للمستودعات العامة على GitHub)
  return `https://cdn.jsdelivr.net/gh/${GITHUB_OWNER}/${GITHUB_REPO}@${GITHUB_BRANCH}/${path}`;
}

function fileToBase64(file){
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function wireScheduleForm(){
  const form = document.getElementById("form-schedule");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {
      title: fd.get("title").trim(),
      location: fd.get("location").trim(),
      notes: fd.get("notes").trim(),
      date: firebase.firestore.Timestamp.fromDate(new Date(fd.get("dateISO")))
    };
    await saveDoc(COLLECTIONS.schedule, payload);
    closeModal("modal-schedule");
  });
}

function wireAnnounceForm(){
  const form = document.getElementById("form-announcements");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const payload = {
      title: fd.get("title").trim(),
      body: fd.get("body").trim(),
    };
    await saveDoc(COLLECTIONS.announcements, payload);
    closeModal("modal-announcements");
  });
}

async function saveDoc(collection, payload){
  try{
    if(editState.id){
      await db.collection(collection).doc(editState.id).update(payload);
      toast("تم التعديل بنجاح");
    }else{
      payload.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection(collection).add(payload);
      toast("تمت الإضافة بنجاح");
    }
  }catch(e){
    console.error(e);
    toast("حدث خطأ، حاول مجدداً", true);
  }
}

function toast(msg, isError=false){
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.style.background = isError ? "#B8433D" : "#0A2C2D";
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2600);
}
