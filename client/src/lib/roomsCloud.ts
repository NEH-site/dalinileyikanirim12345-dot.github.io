/* Sesli / görüntülü odalar için Firestore yardımcıları (rooms + rooms/{id}/signal) */
// @ts-nocheck
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export function roomsCloudEnabled() {
  try { return !!(auth && auth.currentUser); } catch { return false; }
}

export function roomsMyUid() {
  try { return auth?.currentUser?.uid || ""; } catch { return ""; }
}

export function listenRooms(cb) {
  const q = query(collection(db, "rooms"), limit(40));
  return onSnapshot(q, (snap) => {
    const list = [];
    snap.forEach((d) => { const v = d.data() || {}; v.id = d.id; list.push(v); });
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    cb(list);
  }, () => cb([]));
}

export async function createRoomDoc(room) {
  await setDoc(doc(db, "rooms", room.id), {
    type: room.type,
    name: String(room.name || "").slice(0, 60),
    subject: String(room.subject || "").slice(0, 40),
    code: String(room.code || "").slice(0, 8),
    hostUid: roomsMyUid(),
    hostName: String(room.hostName || "Kurucu").slice(0, 40),
    hostRole: "ogrenci",
    cap: Number(room.cap) || 16,
    createdAt: Date.now(),
    closed: false,
  });
}

export async function deleteRoomDoc(id) {
  await deleteDoc(doc(db, "rooms", id));
}

export async function sendSignalDoc(roomId, msg) {
  await addDoc(collection(db, "rooms", roomId, "signal"), {
    from: roomsMyUid(),
    to: String(msg.to || ""),
    name: String(msg.name || "").slice(0, 30),
    kind: String(msg.kind || ""),
    data: msg.data || null,
    at: serverTimestamp(),
  });
}

export function listenSignalDocs(roomId, cb) {
  const seen = {};
  const q = query(collection(db, "rooms", roomId, "signal"), orderBy("at", "desc"), limit(30));
  return onSnapshot(q, (snap) => {
    snap.docChanges().forEach((ch) => {
      const id = ch.doc.id;
      if (seen[id]) return;
      const d = ch.doc.data() || {};
      if (!d.at) return;              // sunucu zaman damgası henüz gelmedi
      seen[id] = true;
      if (d.from === roomsMyUid()) return;   // kendi mesajını işleme
      cb({ from: d.from, to: d.to, name: d.name, kind: d.kind, data: d.data });
    });
  }, () => {});
}
