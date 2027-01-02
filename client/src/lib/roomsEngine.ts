// @ts-nocheck
/* ============================================================
   Sesli / Görüntülü Odalar motoru (dashboard kartı içinde çalışır)
   • Arkadaş Odaları      : özel oda, davet kodu, ses + kamera
   • Toplum Sesli Sohbet  : herkese açık, sesli toplu sohbet
   • Görüntülü Dershane   : kamera + ekran paylaşımı
   Ses/görüntü tarayıcılar arasında WebRTC ile akar, kaydedilmez.
   Sinyal: aynı cihazdaki pencereler BroadcastChannel, giriş
   yapılmışsa Firestore (rooms/{id}/signal).
   ============================================================ */
import { toast } from "sonner";
import {
  roomsCloudEnabled, roomsMyUid, listenRooms, createRoomDoc, deleteRoomDoc, sendSignalDoc, listenSignalDocs,
} from "./roomsCloud";

const CAP = { arkadas: 4, toplum: 16, dershane: 30 };
const TYPES = {
  arkadas: { label: "Arkadaş Odası", icon: "👥", media: "video", note: "Özel oda: davet koduyla arkadaşların katılır. Ses + kamera." },
  toplum: { label: "Toplum Sesli Sohbet", icon: "🔊", media: "audio", note: "Herkese açık sesli toplu sohbet odası (kamera yok)." },
  dershane: { label: "Görüntülü Dershane", icon: "🎥", media: "video", note: "Kamera + ekran paylaşımı; öğrenciler katılır, soru sorar." },
};
const SUBJECTS = ["Matematik", "Fen Bilimleri", "Türkçe", "İngilizce", "T.C. İnkılap Tarihi", "Din Kültürü", "Sosyal Bilgiler"];
const SEED = [
  { id: "demo_toplum", type: "toplum", name: "8. Sınıf Sesli Toplu Sohbet", hostName: "Zeynep", hostUid: "seed", code: "", subject: "", createdAt: 0, cap: 16, demo: true },
  { id: "demo_arkadas", type: "arkadas", name: "Deneme Çalışma Odası", hostName: "Mert", hostUid: "seed", code: "DENEME", subject: "", createdAt: 0, cap: 4, demo: true },
  { id: "demo_dershane", type: "dershane", name: "Matematik Görüntülü Dershane", hostName: "Matematik Öğretmeni", hostUid: "seed", code: "", subject: "Matematik", createdAt: 0, cap: 30, demo: true },
];

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function notify(msg) { try { toast(msg); } catch (e) {} }

function injectStyle() {
  if (document.getElementById("ohr-style")) return;
  const st = document.createElement("style");
  st.id = "ohr-style";
  st.textContent = `
.ohr-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.ohr-tab{padding:8px 14px;border-radius:999px;border:1px solid #2c3f66;background:#0a1120;color:#93a3c2;font:700 13px system-ui,sans-serif;cursor:pointer}
.ohr-tab.active{background:#1b2a47;color:#e9eef8;border-color:#4f8ff7}
.ohr-note{background:rgba(79,143,247,.10);border:1px solid rgba(79,143,247,.32);border-radius:12px;padding:10px 14px;color:#cfe0ff;font-size:13px;margin-bottom:12px;line-height:1.5}
.ohr-h{margin:16px 0 8px;font-size:15px;font-weight:800;color:#e9eef8}
.ohr-h small{font-weight:500;color:#93a3c2;font-size:12px}
.ohr-list{display:flex;flex-direction:column;gap:8px}
.ohr-item{display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #22314f;border-radius:12px;background:#0a1120;flex-wrap:wrap}
.ohr-item .ohr-ico{font-size:22px;flex:none}
.ohr-item .ohr-body{flex:1;min-width:170px}
.ohr-item b{color:#e9eef8;font-size:14px;display:block}
.ohr-item small{color:#93a3c2;font-size:12px}
.ohr-btn{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:10px;border:1px solid #2c3f66;background:#15213a;color:#e9eef8;font:700 13px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.ohr-btn:hover{background:#1b2a47}
.ohr-btn.sm{padding:6px 12px;font-size:12.5px;border-radius:8px}
.ohr-btn.primary{background:linear-gradient(100deg,#4f8ff7,#3fd68f);color:#04121a;border-color:transparent}
.ohr-btn.danger{background:rgba(239,83,80,.16);border-color:rgba(239,83,80,.55);color:#ffb3b1}
.ohr-btn[disabled]{opacity:.45;cursor:not-allowed}
.ohr-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}
.ohr-input{padding:9px 12px;border-radius:10px;border:1px solid #2c3f66;background:#0a1120;color:#e9eef8;font:500 14px system-ui,sans-serif}
.ohr-input::placeholder{color:#6b7c9c}
.ohr-empty{text-align:center;color:#93a3c2;padding:18px;border:1px dashed #2c3f66;border-radius:12px;font-size:13px;font-weight:500}
.ohr-info{font-size:12.5px;color:#93a3c2;margin:8px 0 0;line-height:1.5}
.ohr-overlay{position:fixed;inset:0;z-index:9999;background:rgba(3,7,14,.78);display:flex;align-items:center;justify-content:center;padding:16px}
.ohr-modal{width:min(880px,100%);max-height:92vh;overflow:auto;background:#101a2d;border:1px solid #2c3f66;border-radius:18px;padding:18px 20px;color:#e9eef8;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
.ohr-modal-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}
.ohr-modal-head h3{font-size:18px;margin:0;font-weight:800}
.ohr-close{background:transparent;border:0;color:#93a3c2;font-size:18px;cursor:pointer;padding:4px 8px;border-radius:8px}
.ohr-close:hover{background:#1b2a47;color:#e9eef8}
.ohr-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px;margin-top:12px}
.ohr-tile{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:#081120;border:1px solid #2c3f66;display:flex;align-items:center;justify-content:center}
.ohr-tile video{width:100%;height:100%;object-fit:cover;background:#000}
.ohr-tile .ohr-avatar{width:62px;height:62px;border-radius:50%;background:#1b2a47;display:grid;place-items:center;font:800 22px system-ui,sans-serif;color:#e9eef8}
.ohr-tile .ohr-name{position:absolute;left:8px;bottom:8px;background:rgba(4,10,20,.74);border:1px solid #2c3f66;border-radius:999px;padding:3px 9px;font-size:11.5px;font-weight:700;max-width:calc(100% - 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ohr-tile.local{border-color:#3fd68f}
.ohr-tile .ohr-status{position:absolute;top:8px;right:8px;font-size:10.5px;color:#93a3c2;background:rgba(4,10,20,.74);padding:2px 8px;border-radius:999px}
.ohr-people{margin-top:12px;color:#93a3c2;font-size:12.5px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ohr-people span.p{background:#0a1120;border:1px solid #22314f;border-radius:999px;padding:3px 10px;color:#e9eef8}
.ohr-statusline{background:#0a1120;border:1px solid #22314f;border-radius:12px;padding:10px 14px;font-size:12.5px;color:#cfe0ff;line-height:1.5}
.ohr-statusline b{color:#e9eef8}
`;
  document.head.appendChild(st);
}

export function mountRooms(root, opts = {}) {
  injectStyle();
  const meName = String(opts.name || "Öğrenci").slice(0, 30);
  let tab = opts.initialTab === "classroom" ? "classroom" : "rooms";
  const RK = "oh_rooms_v1";
  let cloudRooms = [];
  let cloudListening = false;
  let cloudStop = null;

  const S = { active: false, room: null, stream: null, peers: {}, bc: null, unsub: null, timer: null, hand: false, viewer: false, overlay: null, screenTrack: null, cloud: false };

  function devId() {
    try {
      let v = localStorage.getItem("oh_device_v1");
      if (!v) { v = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); localStorage.setItem("oh_device_v1", v); }
      return v;
    } catch (e) { return "c0"; }
  }
  function tabId() {
    try {
      let t = sessionStorage.getItem("oh_tab_id");
      if (!t) { t = devId() + "-" + Math.random().toString(36).slice(2, 6); sessionStorage.setItem("oh_tab_id", t); }
      return t;
    } catch (e) { return devId(); }
  }
  const cloudOn = () => roomsCloudEnabled();
  const myId = () => (cloudOn() ? (roomsMyUid() || tabId()) : tabId());
  const isHost = (r) => !!r && (r.hostUid === myId() || r.hostUid === tabId());

  function loadLocal() {
    try { const a = JSON.parse(localStorage.getItem(RK) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function saveLocal(list) { try { localStorage.setItem(RK, JSON.stringify(list)); } catch (e) {} }

  function startCloud() {
    if (!cloudOn() || cloudListening) return;
    cloudListening = true;
    try {
      cloudStop = listenRooms((list) => {
        cloudRooms = (list || []).filter((r) => r && !r.closed);
        if (tab !== "stage") renderPanel();
      });
    } catch (e) { cloudListening = false; }
  }

  const allOf = (type) => {
    let list = cloudOn() ? cloudRooms.filter((r) => r.type === type) : loadLocal().filter((r) => r.type === type);
    list = list.slice();
    SEED.forEach((s) => { if (s.type === type) list.push(s); });
    return list;
  };
  function findRoom(id) {
    const all = [].concat(allOf("arkadas"), allOf("toplum"), allOf("dershane"));
    for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
    return null;
  }

  function createRoom(type, name, subject) {
    const nm = String(name || "").trim().slice(0, 60) || (TYPES[type].label + " · " + meName);
    const room = {
      id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      type, name: nm, subject: type === "dershane" ? (subject || "Genel") : "",
      code: type === "arkadas" ? Math.random().toString(36).slice(2, 7).toUpperCase() : "",
      hostUid: myId(), hostName: meName, createdAt: Date.now(), cap: CAP[type] || 8, demo: false,
    };
    if (cloudOn()) {
      return createRoomDoc(room).then(() => room, (e) => {
        notify("Oda buluta açılamadı (" + String((e && e.code) || "hata") + "). Bu cihazda açılıyor.");
        saveLocal(loadLocal().concat([room]));
        return room;
      });
    }
    saveLocal(loadLocal().concat([room]));
    return Promise.resolve(room);
  }

  function endRoom(room) {
    if (!room) return;
    if (room.demo) { notify("Örnek oda kapatılamaz; sadece gezmek için."); return; }
    if (!isHost(room)) { notify("Odayı yalnızca kuran kişi bitirebilir."); return; }
    if (S.active && S.room && S.room.id === room.id) leaveRoom(true);
    if (cloudOn() && room.id.charAt(0) === "r") {
      deleteRoomDoc(room.id).then(() => { notify("Oda bitirildi, herkes çıkarıldı."); renderPanel(); },
        () => notify("Oda kapatılamadı; internetini kontrol et."));
    } else {
      saveLocal(loadLocal().filter((r) => r.id !== room.id));
      notify("Oda bitirildi.");
      renderPanel();
    }
  }

  function joinByCode(code) {
    code = String(code || "").trim().toUpperCase();
    if (!code) { notify("Davet kodunu yaz."); return; }
    const all = allOf("arkadas");
    for (let i = 0; i < all.length; i++) if ((all[i].code || "").toUpperCase() === code) { joinRoom(all[i]); return; }
    notify("Bu kodla bir oda bulunamadı.");
  }

  /* ---------------- panel (dashboard kartı) ---------------- */
  function roomItem(r) {
    const t = TYPES[r.type] || TYPES.arkadas;
    const live = S.active && S.room && S.room.id === r.id;
    return '<div class="ohr-item">' +
      '<div class="ohr-ico">' + t.icon + '</div>' +
      '<div class="ohr-body"><b>' + esc(r.name) + '</b><small>' + esc(t.label) + (r.subject ? " · " + esc(r.subject) : "") +
        " · kurucu " + esc(r.hostName || "Kurucu") +
        (r.code ? " · davet kodu <b>" + esc(r.code) + "</b>" : "") +
        (r.demo ? " · <i>örnek oda</i>" : "") + "</small></div>" +
      '<button class="ohr-btn sm primary" type="button" data-join="' + esc(r.id) + '"' + (live ? " disabled" : "") + ">" + (live ? "İçindesin" : "Katıl") + "</button>" +
      ((isHost(r) && !r.demo) ? '<button class="ohr-btn sm danger" type="button" data-end="' + esc(r.id) + '">Bitir</button>' : "") +
      "</div>";
  }
  function listHtml(type) {
    const list = allOf(type);
    if (!list.length) return '<div class="ohr-empty">Henüz oda yok. İlk odayı sen aç.</div>';
    return '<div class="ohr-list">' + list.map(roomItem).join("") + "</div>";
  }
  function formHtml(type) {
    if (type === "arkadas") {
      return '<input class="ohr-input" data-name="arkadas" maxlength="50" placeholder="Oda adı (örn. Deneme Çalışma Odası)" style="flex:1;min-width:200px">' +
        '<button class="ohr-btn primary" type="button" data-create="arkadas">Arkadaş odası aç</button>';
    }
    if (type === "toplum") {
      return '<input class="ohr-input" data-name="toplum" maxlength="50" placeholder="Oda adı (örn. 8-A Sesli Sohbet)" style="flex:1;min-width:200px">' +
        '<button class="ohr-btn primary" type="button" data-create="toplum">Sesli oda aç</button>';
    }
    return '<input class="ohr-input" data-name="dershane" maxlength="50" placeholder="Dershane adı (örn. 8-A Matematik görüntülü)" style="flex:1;min-width:200px">' +
      '<select class="ohr-input" data-subject style="min-width:150px">' + SUBJECTS.map((s) => "<option>" + esc(s) + "</option>").join("") + "</select>" +
      '<button class="ohr-btn primary" type="button" data-create="dershane">Dershane aç</button>';
  }

  function panelHtml() {
    let h = '<div class="ohr-tabs">' +
      '<button class="ohr-tab' + (tab === "rooms" ? " active" : "") + '" type="button" data-tab="rooms">🎙️ Sesli &amp; Görüntülü Odalar</button>' +
      '<button class="ohr-tab' + (tab === "classroom" ? " active" : "") + '" type="button" data-tab="classroom">🎥 Görüntülü Dershane</button>' +
      "</div>";
    if (tab === "classroom") {
      h += '<div class="ohr-note">Görüntülü dershane: öğretmen ya da bir öğrenci dershane açar, diğerleri <b>Katıl</b> der. Kamera ve ekran paylaşımı açılabilir; ✋ el kaldırılır. Ses/görüntü tarayıcılar arasında (WebRTC) kurulur, kaydedilmez.</div>';
      h += listHtml("dershane");
      h += '<div class="ohr-row">' + formHtml("dershane") + "</div>";
    } else {
      h += '<div class="ohr-note">Ses ve görüntü doğrudan tarayıcılar arasında (WebRTC) kurulur, hiçbir yerde saklanmaz. Arkadaş odası özeldir (davet kodu), toplum sesli sohbet herkese açıktır. Başka bir cihazdaki arkadaşınla bağlanmak için <b>iki tarafın da giriş yapmış</b> olması gerekir; aynı cihazdaki pencereler de birbirine bağlanır. Kamera yoksa oda izleyici modunda açılır.</div>';
      h += '<h3 class="ohr-h">👥 Arkadaş Odaları <small>— sesli + görüntülü, özel (davet kodu)</small></h3>';
      h += listHtml("arkadas");
      h += '<div class="ohr-row">' + formHtml("arkadas") + "</div>";
      h += '<div class="ohr-row"><input class="ohr-input" id="ohrCode" maxlength="8" placeholder="Davet kodu (örn. K7M2Q)" style="max-width:200px"><button class="ohr-btn" type="button" data-code="1">Kodla katıl</button></div>';
      h += '<h3 class="ohr-h">🔊 Toplum Sesli Toplu Sohbet <small>— herkese açık, kamera yok</small></h3>';
      h += listHtml("toplum");
      h += '<div class="ohr-row">' + formHtml("toplum") + "</div>";
    }
    h += '<p class="ohr-info">Odaya girince: 🎤 Mikrofon · 📷 Kamera · 🖥️ Ekran (dershane) · ✋ El kaldır · Ayrıl · ⛔ Bitir (odayı kuran).</p>';
    return h;
  }

  function renderPanel() {
    if (!root) return;
    root.innerHTML = panelHtml();
    bindPanel();
  }

  function bindPanel() {
    root.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { tab = b.getAttribute("data-tab"); renderPanel(); }));
    root.querySelectorAll("[data-join]").forEach((b) => b.addEventListener("click", () => { const r = findRoom(b.getAttribute("data-join")); if (r) joinRoom(r); }));
    root.querySelectorAll("[data-end]").forEach((b) => b.addEventListener("click", () => { const r = findRoom(b.getAttribute("data-end")); if (r) endRoom(r); }));
    root.querySelectorAll("[data-create]").forEach((b) => b.addEventListener("click", () => {
      const type = b.getAttribute("data-create");
      const row = b.closest(".ohr-row") || root;
      const inp = row.querySelector('[data-name="' + type + '"]');
      const subj = row.querySelector("[data-subject]");
      createRoom(type, inp ? inp.value : "", subj ? subj.value : "").then((room) => {
        if (!room) return;
        notify(type === "dershane" ? "Görüntülü dershane açıldı." : "Oda açıldı." + (room.code ? " Davet kodu: " + room.code : ""));
        renderPanel();
        joinRoom(room);
      });
    }));
    root.querySelectorAll("[data-code]").forEach((b) => b.addEventListener("click", () => {
      const inp = root.querySelector("#ohrCode");
      joinByCode(inp ? inp.value : "");
    }));
  }

  /* ---------------- oturum (WebRTC) ---------------- */
  function sendSig(kind, data, to) {
    if (!S.active || !S.room) return;
    const msg = { from: myId(), to: to || "", name: meName, kind, data: data || null };
    if (S.bc) { try { S.bc.postMessage(msg); } catch (e) {} }
    if (S.cloud) { try { sendSignalDoc(S.room.id, msg).catch(() => {}); } catch (e) {} }
  }

  function handleSig(msg) {
    if (!S.active || !msg || !S.room) return;
    if (!msg.from || msg.from === myId()) return;
    if (msg.to && msg.to !== myId()) return;
    const p = S.peers[msg.from] || addPeer(msg.from, msg);
    if (msg.name) p.name = msg.name;
    p.seen = Date.now();
    if (msg.kind === "hi") { if (myId() < msg.from) makeOffer(p); }
    else if (msg.kind === "offer") handleOffer(p, msg.data);
    else if (msg.kind === "answer") handleAnswer(p, msg.data);
    else if (msg.kind === "ice") addIce(p, msg.data);
    else if (msg.kind === "bye") { dropPeer(p); notify(p.name + " odadan ayrıldı."); }
    renderStage();
  }

  function addPeer(id, info) {
    if (S.peers[id]) return S.peers[id];
    const p = { id, name: (info && info.name) || "Öğrenci", seen: Date.now(), stream: null, pc: null, ice: [], making: false, remoteSet: false };
    if (typeof window.RTCPeerConnection === "function") {
      try {
        const pc = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] });
        pc.onicecandidate = (e) => { if (e && e.candidate) sendSig("ice", { candidate: e.candidate }, id); };
        pc.ontrack = (e) => { p.stream = (e.streams && e.streams[0]) ? e.streams[0] : new MediaStream([e.track]); renderStage(); };
        p.pc = pc;
        addTracks(p);
      } catch (e) { p.pc = null; }
    }
    S.peers[id] = p;
    return p;
  }

  function addTracks(p) {
    if (!p.pc || !S.stream) return;
    try {
      S.stream.getTracks().forEach((t) => {
        const have = p.pc.getSenders().some((s) => s.track === t);
        if (!have) p.pc.addTrack(t, S.stream);
      });
    } catch (e) {}
  }

  function makeOffer(p) {
    if (!p.pc || p.making) return;
    p.making = true;
    p.pc.createOffer().then((offer) => p.pc.setLocalDescription(offer))
      .then(() => sendSig("offer", { sdp: p.pc.localDescription }, p.id))
      .catch(() => {}).then(() => { p.making = false; });
  }
  function handleOffer(p, data) {
    if (!p.pc || !data || !data.sdp) return;
    try {
      p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp)).then(() => {
        p.remoteSet = true; flushIce(p); return p.pc.createAnswer();
      }).then((ans) => p.pc.setLocalDescription(ans))
        .then(() => sendSig("answer", { sdp: p.pc.localDescription }, p.id)).catch(() => {});
    } catch (e) {}
  }
  function handleAnswer(p, data) {
    if (!p.pc || !data || !data.sdp) return;
    try {
      p.pc.setRemoteDescription(new RTCSessionDescription(data.sdp)).then(() => { p.remoteSet = true; flushIce(p); }).catch(() => {});
    } catch (e) {}
  }
  function addIce(p, data) {
    if (!data || !data.candidate || !p.pc) return;
    if (!p.remoteSet) { p.ice.push(data.candidate); return; }
    try { p.pc.addIceCandidate(new RTCIceCandidate(data.candidate)).catch(() => {}); } catch (e) {}
  }
  function flushIce(p) {
    if (!p.pc || !p.remoteSet) return;
    p.ice.splice(0).forEach((c) => { try { p.pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {}); } catch (e) {} });
  }
  function dropPeer(p) {
    if (!p) return;
    try { if (p.pc) p.pc.close(); } catch (e) {}
    delete S.peers[p.id];
    renderStage();
  }

  function joinRoom(room) {
    if (!room) return;
    if (S.active) leaveRoom(true);
    S.active = true; S.room = room; S.peers = {}; S.hand = false; S.cloud = cloudOn(); S.viewer = false;
    try {
      S.bc = new BroadcastChannel("oh_rtc_" + room.id);
      S.bc.onmessage = (e) => handleSig(e.data);
    } catch (e) { S.bc = null; }
    if (S.cloud) {
      try { S.unsub = listenSignalDocs(room.id, (msg) => handleSig(msg)); } catch (e) {}
    }
    openStage();
    startMedia(room);
    S.timer = setInterval(() => {
      sendSig("hi", null);
      const now = Date.now();
      Object.keys(S.peers).forEach((id) => { if (now - S.peers[id].seen > 9000) dropPeer(S.peers[id]); });
    }, 2500);
    sendSig("hi", null);
    renderPanel();
  }

  function startMedia(room) {
    const wantVideo = (TYPES[room.type] || {}).media === "video";
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      S.viewer = true; notify("Bu cihaz kamera/mikrofon erişimini desteklemiyor; odaya izleyici olarak girdin."); renderStage(); return;
    }
    navigator.mediaDevices.getUserMedia(wantVideo ? { audio: true, video: true } : { audio: true }).then((stream) => {
      S.stream = stream; S.viewer = false;
      Object.keys(S.peers).forEach((id) => { const p = S.peers[id]; addTracks(p); if (myId() < p.id) makeOffer(p); });
      renderStage();
    }, () => {
      if (!wantVideo) { S.viewer = true; notify("Mikrofon izni verilmedi; odaya izleyici olarak girdin."); renderStage(); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
        S.stream = stream; S.viewer = false; notify("Kamera açılamadı; yalnızca sesle bağlandın."); renderStage();
      }, () => { S.viewer = true; notify("Mikrofon/kamera izni verilmedi; odaya izleyici olarak girdin."); renderStage(); });
    });
  }

  function leaveRoom(silent) {
    if (!S.active) return;
    S.active = false;
    try { sendSig("bye", null); } catch (e) {}
    Object.keys(S.peers).forEach((id) => { try { if (S.peers[id].pc) S.peers[id].pc.close(); } catch (e) {} });
    S.peers = {};
    if (S.timer) { clearInterval(S.timer); S.timer = null; }
    if (S.bc) { try { S.bc.close(); } catch (e) {} S.bc = null; }
    if (S.unsub) { try { S.unsub(); } catch (e) {} S.unsub = null; }
    if (S.screenTrack) { try { S.screenTrack.stop(); } catch (e) {} S.screenTrack = null; }
    if (S.stream) { try { S.stream.getTracks().forEach((t) => t.stop()); } catch (e) {} S.stream = null; }
    S.hand = false; S.viewer = false; S.room = null;
    const m = S.overlay; S.overlay = null;
    if (m && m.parentNode) m.parentNode.removeChild(m);
    if (!silent) notify("Odadan ayrıldın; mikrofon ve kamera kapatıldı.");
    if (tab === "stage") tab = opts.initialTab === "classroom" ? "classroom" : "rooms";
    renderPanel();
  }

  function tileHtml(id, name, stream, local, status) {
    const initial = esc(String(name || "?").trim().charAt(0).toUpperCase() || "?");
    if (stream) {
      return '<div class="ohr-tile' + (local ? " local" : "") + '"><video muted playsinline autoplay data-video="' + esc(id) + '"></video><span class="ohr-name">' + esc(name) + (local ? " (sen)" : "") + "</span></div>";
    }
    return '<div class="ohr-tile' + (local ? " local" : "") + '"><div class="ohr-avatar">' + initial + '</div><span class="ohr-name">' + esc(name) + (local ? " (sen)" : "") + "</span>" +
      (status ? '<span class="ohr-status">' + esc(status) + "</span>" : "") + "</div>";
  }

  function openStage() {
    const room = S.room;
    const t = TYPES[room.type] || TYPES.arkadas;
    const overlay = document.createElement("div");
    overlay.className = "ohr-overlay";
    overlay.innerHTML = '<div class="ohr-modal" role="dialog" aria-modal="true" aria-label="' + esc(room.name) + '">' +
      '<div class="ohr-modal-head"><h3>' + t.icon + " " + esc(room.name) + '</h3><button class="ohr-close" type="button" data-close aria-label="Kapat">✕</button></div>' +
      '<div class="ohr-statusline" id="ohrInfo"></div>' +
      '<div class="ohr-tiles" id="ohrTiles"></div>' +
      '<div class="ohr-row" id="ohrCtrls">' +
        '<button class="ohr-btn sm" id="ohrMic" type="button">🎤 Mikrofon</button>' +
        '<button class="ohr-btn sm" id="ohrCam" type="button">📷 Kamera</button>' +
        '<button class="ohr-btn sm" id="ohrScreen" type="button">🖥️ Ekran</button>' +
        '<button class="ohr-btn sm" id="ohrHand" type="button">✋ El Kaldır</button>' +
        '<button class="ohr-btn sm danger" id="ohrLeave" type="button">Ayrıl</button>' +
        '<button class="ohr-btn sm danger" id="ohrEnd" type="button" hidden>⛔ Bitir (odayı kapat)</button>' +
      "</div>" +
      '<div class="ohr-people" id="ohrPeople"></div>' +
      '<p class="ohr-info">Ses/görüntü tarayıcılar arasında doğrudan (WebRTC) akar; kaydedilmez. “Ayrıl” mikrofon ve kamerayı kapatır. “Bitir” odayı herkes için kapatır (yalnızca kuran).</p>' +
      "</div>";
    document.body.appendChild(overlay);
    S.overlay = overlay;
    overlay.addEventListener("click", (e) => { if (e.target === overlay) leaveRoom(false); });
    const q = (id) => overlay.querySelector("#" + id);
    overlay.querySelector("[data-close]").addEventListener("click", () => leaveRoom(false));
    q("ohrMic").addEventListener("click", () => toggleTrack("audio"));
    q("ohrCam").addEventListener("click", () => toggleTrack("video"));
    q("ohrScreen").addEventListener("click", () => toggleScreen());
    q("ohrHand").addEventListener("click", () => { S.hand = !S.hand; notify(S.hand ? "✋ El kaldırdın; öğretmen görecek." : "Elini indirdin."); renderStage(); });
    q("ohrLeave").addEventListener("click", () => leaveRoom(false));
    q("ohrEnd").addEventListener("click", () => endRoom(S.room));
    renderStage();
  }

  function toggleTrack(kind) {
    if (!S.stream) { notify("Mikrofon/kamera açık değil (izleyici modu)."); return; }
    const track = kind === "audio" ? S.stream.getAudioTracks()[0] : S.stream.getVideoTracks()[0];
    if (!track) { notify(kind === "audio" ? "Bu cihazda mikrofon yok." : "Bu cihazda kamera yok."); return; }
    track.enabled = !track.enabled;
    notify((kind === "audio" ? "Mikrofon " : "Kamera ") + (track.enabled ? "açıldı." : "kapatıldı."));
    renderStage();
  }

  function toggleScreen() {
    if (S.screenTrack) { try { S.screenTrack.stop(); } catch (e) {} S.screenTrack = null; notify("Ekran paylaşımı durduruldu."); renderStage(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { notify("Bu tarayıcı ekran paylaşımını desteklemiyor."); return; }
    navigator.mediaDevices.getDisplayMedia({ video: true }).then((st) => {
      const track = st.getVideoTracks()[0];
      S.screenTrack = track;
      track.addEventListener("ended", () => { S.screenTrack = null; renderStage(); });
      Object.keys(S.peers).forEach((id) => {
        const p = S.peers[id]; if (!p.pc) return;
        const snd = p.pc.getSenders().filter((x) => x.track && x.track.kind === "video")[0];
        if (snd) { snd.replaceTrack(track).catch(() => {}); }
        else { try { p.pc.addTrack(track, st); } catch (e) {} makeOffer(p); }
      });
      notify("Ekran paylaşımı başladı."); renderStage();
    }, () => notify("Ekran paylaşımı iptal edildi."));
  }

  function renderStage() {
    const ov = S.overlay;
    if (!ov || !S.room || !ov.isConnected) return;
    const info = ov.querySelector("#ohrInfo");
    const tiles = ov.querySelector("#ohrTiles");
    const people = ov.querySelector("#ohrPeople");
    if (!info || !tiles || !people) return;
    const room = S.room;
    const t = TYPES[room.type] || TYPES.arkadas;
    const ids = Object.keys(S.peers);
    const micOn = S.stream && S.stream.getAudioTracks()[0] && S.stream.getAudioTracks()[0].enabled;
    const camOn = S.stream && S.stream.getVideoTracks()[0] && S.stream.getVideoTracks()[0].enabled;

    info.innerHTML = (S.viewer ? "👁️ İzleyici modundasın (mikrofon/kamera kapalı)." :
      "🟢 Odadasın · Mikrofon: " + (micOn ? "açık" : "kapalı") + (t.media === "video" ? " · Kamera: " + (camOn ? "açık" : "kapalı") : "")) +
      " · Katılımcı: <b>" + (ids.length + 1) + "</b>" + (S.hand ? " · ✋ Elin havada" : "") +
      '<br><span style="color:#93a3c2">' + (S.cloud ? "Sinyal: bulut (Firestore) + bu cihaz" : "Sinyal: yalnızca bu cihazdaki pencereler · başka cihazlar için giriş yap") + "</span>";

    let html = tileHtml(myId(), meName + (S.hand ? " ✋" : ""), S.stream, true, S.viewer ? "izleyici" : "");
    ids.forEach((id) => { const p = S.peers[id]; html += tileHtml(id, p.name, p.stream, false, p.pc ? "bağlanıyor…" : "sinyal yok"); });
    tiles.innerHTML = html;

    const lv = tiles.querySelector('video[data-video="' + myId() + '"]');
    if (lv && S.stream) { try { lv.srcObject = S.stream; lv.play && lv.play(); } catch (e) {} }
    ids.forEach((id) => {
      const v = tiles.querySelector('video[data-video="' + id + '"]');
      if (v && S.peers[id].stream) { try { v.srcObject = S.peers[id].stream; v.play && v.play(); } catch (e) {} }
    });

    let ph = '<span>Katılımcılar:</span><span class="p">' + esc(meName) + " (sen)</span>";
    ids.forEach((id) => { ph += '<span class="p">' + esc(S.peers[id].name) + "</span>"; });
    people.innerHTML = ph;

    const mic = ov.querySelector("#ohrMic"), cam = ov.querySelector("#ohrCam"), scr = ov.querySelector("#ohrScreen"),
      hand = ov.querySelector("#ohrHand"), end = ov.querySelector("#ohrEnd");
    if (mic) { mic.textContent = (!S.stream ? "🎤 Mikrofon" : (micOn ? "🎤 Mikrofonu kapat" : "🎤 Mikrofonu aç")); mic.disabled = !S.stream; }
    if (cam) { cam.hidden = t.media !== "video"; cam.textContent = (!S.stream ? "📷 Kamera" : (camOn ? "📷 Kamerayı kapat" : "📷 Kamerayı aç")); cam.disabled = !S.stream; }
    if (scr) { scr.hidden = room.type !== "dershane"; scr.textContent = S.screenTrack ? "🖥️ Paylaşımı durdur" : "🖥️ Ekran paylaş"; }
    if (hand) hand.textContent = S.hand ? "✋ El indir" : "✋ El kaldır";
    if (end) { end.hidden = !isHost(room) || room.demo; }
  }

  function onKey(e) { if (e.key === "Escape" && S.active) leaveRoom(false); }
  document.addEventListener("keydown", onKey);

  startCloud();
  renderPanel();

  return function dispose() {
    document.removeEventListener("keydown", onKey);
    leaveRoom(true);
    if (cloudStop) { try { cloudStop(); } catch (e) {} cloudStop = null; }
    cloudListening = false;
    if (root) root.innerHTML = "";
  };
}
