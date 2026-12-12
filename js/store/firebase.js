// Firebase backend: Google sign-in + Firestore. Every document keeps ONE JSON string in `data`
// (avoids Firestore's nested-array and special-character-in-key limits).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  signOut as fbSignOut, onAuthStateChanged,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, getDocs, collection, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { FIREBASE_CONFIG } from '../config.js';

export const name = 'firebase';

const app = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(app);
const db = getFirestore(app);

const toUser = u => u && ({
  uid: u.uid,
  email: (u.email || '').toLowerCase(),
  name: u.displayName || (u.email || '').split('@')[0],
  photo: u.photoURL || '',
});

export function onAuthChange(cb) {
  getRedirectResult(auth).catch(e => console.warn('redirect sign-in failed', e));
  return onAuthStateChanged(auth, u => cb(toUser(u)));
}

export async function signIn() {
  const provider = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, provider);
  } catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider);
    } else if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') {
      throw e;
    }
  }
}
export const signOut = () => fbSignOut(auth);

async function readJson(path) {
  const snap = await getDoc(doc(db, ...path));
  if (!snap.exists()) return null;
  const s = snap.data().data;
  return s ? JSON.parse(s) : null;
}
const writeJson = (path, obj) => setDoc(doc(db, ...path), { data: JSON.stringify(obj), updatedAt: serverTimestamp() });

export const saveProfile = u => setDoc(doc(db, 'users', u.uid),
  { email: u.email, name: u.name, lastSignIn: serverTimestamp() }, { merge: true });

export async function listProfiles() {
  const snap = await getDocs(collection(db, 'users'));
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }))
    .sort((a, b) => (a.email || '').localeCompare(b.email || ''));
}
export const getPlan = uid => readJson(['plans', uid]);
export const savePlan = (uid, plan) => writeJson(['plans', uid], plan);
export const getLog = uid => readJson(['logs', uid]);
export const saveLog = (uid, log) => writeJson(['logs', uid], log);
// Roles live in Firestore (admins/<user id>), so no email address is ever stored in the app's public code.
export async function getRoles(user) {
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    const d = snap.exists() ? snap.data() : {};
    return { admin: d.admin === true, owner: d.owner === true, pullups: d.pullups === true };
  } catch { return { admin: false, owner: false, pullups: false }; }
}
export const getLibrary = () => readJson(['config', 'library']);
export const saveLibrary = lib => writeJson(['config', 'library'], lib);
