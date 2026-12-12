// Local backend: everything lives in localStorage; Google sign-in is faked with an email prompt.
export const name = 'local';
import { ADMIN_EMAILS, OWNER_EMAILS, PULLUP_COUNTER_EMAILS } from '../config.js';

// Local test mode only: roles come from the email lists in config.js.
const has = (list, email) => list.map(x => x.toLowerCase()).includes(email);
export async function getRoles(user) {
  return { admin: has(ADMIN_EMAILS, user.email), owner: has(OWNER_EMAILS, user.email), pullups: has(PULLUP_COUNTER_EMAILS, user.email) };
}

const K = { session: 'wpa.session', profiles: 'wpa.profiles', plan: u => 'wpa.plan.' + u, log: u => 'wpa.log.' + u, library: 'wpa.library' };
const read = (k, d = null) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

const listeners = new Set();
const notify = () => { const u = read(K.session); listeners.forEach(cb => cb(u)); };

export function onAuthChange(cb) {
  listeners.add(cb);
  Promise.resolve().then(() => cb(read(K.session)));
  return () => listeners.delete(cb);
}

export async function signIn() {
  const raw = prompt('Local test mode - Google sign-in is faked. Sign in as (email):');
  const email = (raw || '').trim().toLowerCase();
  if (!email) return;
  const nm = email.split('@')[0];
  write(K.session, {
    uid: 'local-' + email.replace(/[^a-z0-9]/gi, '-'), email,
    name: nm.charAt(0).toUpperCase() + nm.slice(1), photo: '',
  });
  notify();
}

export async function signOut() { localStorage.removeItem(K.session); notify(); }

export async function saveProfile(user) {
  const p = read(K.profiles, {});
  p[user.uid] = { uid: user.uid, email: user.email, name: user.name, lastSignIn: new Date().toISOString() };
  write(K.profiles, p);
}
export async function listProfiles() {
  return Object.values(read(K.profiles, {})).sort((a, b) => a.email.localeCompare(b.email));
}
export async function getPlan(uid) { return read(K.plan(uid)); }
export async function savePlan(uid, plan) { write(K.plan(uid), plan); }
export async function getLog(uid) { return read(K.log(uid)); }
export async function saveLog(uid, log) { write(K.log(uid), log); }
export async function getLibrary() { return read(K.library); }
export async function saveLibrary(lib) { write(K.library, lib); }
