// ---- Training Week configuration -------------------------------------------
// 'firebase' = the live app (Google sign-in + Firestore). Use 'local' only for offline testing.
// 'local'    = data in this browser's localStorage, Google sign-in faked with an email prompt (dev/tests)
// 'firebase' = real Google sign-in + Firestore
export const BACKEND = 'firebase';

// LOCAL TEST MODE ONLY. In the live app (BACKEND = 'firebase') nobody is identified by email here:
// roles come from the Firestore document admins/<user id> (see DEPLOY-STEPS.md), so no email address
// is stored in this public code. Leave these placeholders as they are.
export const ADMIN_EMAILS = ['owner@example.com'];
// Owners get the full personal plan on first sign-in (normally the same as the admins).
export const OWNER_EMAILS = ['owner@example.com'];

// Accounts that get the daily supinated pull-up counter in the Log tab (lower-case emails).
export const PULLUP_COUNTER_EMAILS = ['owner@example.com'];

// Firebase console -> Project settings -> Your apps -> Web app -> config.
// If sign-in fails on iPhone, set authDomain to your Hosting domain (<project>.web.app).
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCEZxuuMkscip14wFDZ5DRF2WasVnzG1Rw',
  authDomain: 'training-week-c5760.firebaseapp.com',
  projectId: 'training-week-c5760',
  storageBucket: 'training-week-c5760.firebasestorage.app',
  messagingSenderId: '793992137443',
  appId: '1:793992137443:web:0ecc859a7e8efa6d0a13d6',
};
