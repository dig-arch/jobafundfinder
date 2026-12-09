// Storage layer. Two backends with the same interface: Firebase (real) and Demo (this browser only).
import { firebaseConfig as cfg } from "./config.js";
export const DEMO = cfg.apiKey === "PASTE_API_KEY";
const V = "10.12.2";

function demoStore() {
  const KEY = "diglife-grants-demo";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  let data = load();
  const subs = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };
  const emit = c => (subs[c] || []).forEach(f => f(Object.entries(data[c] || {}).map(([id, v]) => ({ id, ...v }))));
  const me = { email: "demo@jobaunlimited.example", name: "Demo Admin", role: "admin" };
  data.team = data.team || { [me.email]: { name: me.name, role: "admin" }, "writer@example.org": { name: "Demo Writer", role: "writer" } };
  return {
    async init(onUser) { setTimeout(() => onUser(me), 0); },
    async signIn() {}, async signOut() { location.reload(); },
    subscribe(c, cb) { (subs[c] = subs[c] || []).push(cb); emit(c); },
    async set(c, id, v) { (data[c] = data[c] || {})[id] = v; save(); emit(c); },
    async merge(c, id, v) { (data[c] = data[c] || {})[id] = { ...(data[c][id] || {}), ...v }; save(); emit(c); },
    async del(c, id) { if (data[c]) delete data[c][id]; save(); emit(c); },
    async batchSet(c, rows) { data[c] = data[c] || {}; rows.forEach(r => { const { id, ...v } = r; data[c][id] = v; }); save(); emit(c); }
  };
}

function firebaseStore() {
  let fb = {}, db, auth;
  return {
    async init(onUser, onDenied) {
      const base = `https://www.gstatic.com/firebasejs/${V}/`;
      const [{ initializeApp }, A, F] = await Promise.all([import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-firestore.js")]);
      fb = { ...A, ...F };
      const app = initializeApp(cfg);
      auth = fb.getAuth(app); db = fb.getFirestore(app);
      fb.onAuthStateChanged(auth, async u => {
        if (!u) return onUser(null);
        try {
          const snap = await fb.getDoc(fb.doc(db, "team", u.email.toLowerCase()));
          if (!snap.exists()) return onDenied(u.email);
          onUser({ email: u.email.toLowerCase(), name: snap.data().name || u.displayName || u.email, role: snap.data().role || "writer" });
        } catch (e) { onDenied(u.email); }
      });
    },
    async signIn() { await fb.signInWithPopup(auth, new fb.GoogleAuthProvider()); },
    async signOut() { await fb.signOut(auth); },
    subscribe(c, cb) { fb.onSnapshot(fb.collection(db, c), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => console.error(c, e)); },
    async set(c, id, v) { await fb.setDoc(fb.doc(db, c, id), v); },
    async merge(c, id, v) { await fb.setDoc(fb.doc(db, c, id), v, { merge: true }); },
    async del(c, id) { await fb.deleteDoc(fb.doc(db, c, id)); },
    async batchSet(c, rows) {
      for (let i = 0; i < rows.length; i += 400) {
        const b = fb.writeBatch(db);
        rows.slice(i, i + 400).forEach(r => { const { id, ...v } = r; b.set(fb.doc(db, c, id), v); });
        await b.commit();
      }
    }
  };
}
export const store = DEMO ? demoStore() : firebaseStore();
