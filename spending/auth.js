// Sign-in for Personal Finances, using Firebase Authentication (email + password, or Google).
// Firebase stores and checks passwords; this site never sees or keeps one. The backend re-checks
// every request with Google, so a signed-in account alone isn't enough: it must be on the household list.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup,
  GoogleAuthProvider, sendEmailVerification, sendPasswordResetEmail, signOut, setPersistence, browserLocalPersistence
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const cfg = (window.APP_CONFIG || {}).firebase;
const MESSAGES = {
  'auth/invalid-credential': 'That email and password don’t match an account.',
  'auth/wrong-password': 'That email and password don’t match an account.',
  'auth/user-not-found': 'That email and password don’t match an account.',
  'auth/invalid-email': 'That doesn’t look like an email address.',
  'auth/email-already-in-use': 'There’s already an account with that email. Sign in instead.',
  'auth/weak-password': 'Pick a stronger password.',
  'auth/password-does-not-meet-requirements': 'Pick a stronger password (12+ characters).',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, or reset your password.',
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
  'auth/unauthorized-domain': 'This website isn’t approved in Firebase yet (Authorized domains).',
  'auth/operation-not-allowed': 'That sign-in method isn’t turned on in Firebase yet.',
  'auth/user-disabled': 'This account has been turned off.',
  'auth/account-exists-with-different-credential': 'That email already has an account. Sign in with your password first.'
};
function nice(e) {
  const m = MESSAGES[e && e.code];
  if (m !== undefined) return new Error(m);
  return new Error((e && e.message || 'Sign-in failed').replace(/^Firebase: /, '').replace(/ \(auth\/.*\)\.?$/, ''));
}
const wrap = (p) => p.catch((e) => { throw nice(e); });

if (!cfg || !cfg.apiKey) {
  window.FA = { missing: true };
} else {
  const app = initializeApp({ apiKey: cfg.apiKey, authDomain: cfg.authDomain, projectId: cfg.projectId, appId: cfg.appId });
  const auth = getAuth(app);
  auth.useDeviceLanguage();
  const ready = setPersistence(auth, browserLocalPersistence).catch(() => {});
  const google = new GoogleAuthProvider();
  google.setCustomParameters({ prompt: 'select_account' });
  const back = () => ({ url: location.origin + location.pathname });
  window.FA = {
    onChange: (cb) => ready.then(() => onAuthStateChanged(auth, cb)),
    user: () => auth.currentUser,
    token: (force) => auth.currentUser ? auth.currentUser.getIdToken(!!force) : Promise.reject(new Error('SIGNEDOUT')),
    signIn: (email, pw) => wrap(signInWithEmailAndPassword(auth, email, pw)),
    signUp: (email, pw) => wrap(createUserWithEmailAndPassword(auth, email, pw).then((c) => sendEmailVerification(c.user, back()).then(() => c))),
    google: () => wrap(signInWithPopup(auth, google)),
    reset: (email) => wrap(sendPasswordResetEmail(auth, email, back())),
    resend: () => wrap(sendEmailVerification(auth.currentUser, back())),
    reload: () => wrap(auth.currentUser.reload().then(() => auth.currentUser.getIdToken(true)).then(() => auth.currentUser)),
    signOut: () => signOut(auth)
  };
}
window.dispatchEvent(new Event('fa-ready'));
