// Public Firebase web config (identifiers, not secrets). Reuses the owner's existing free Spark-plan Firebase project
// (the same one as the German app), so Gemini via Firebase AI Logic works without a new setup — App Check's reCAPTCHA
// key is bound to the GitHub Pages domain, so the AI only answers on the deployed site (or with ?mock on localhost).
// Note: both apps share the free daily AI quota. Set FIREBASE = null to disable the AI features.
export const FIREBASE = {
  apiKey: 'AIzaSyApsH9lskh_fQDE06E8S2dLGpWlc96FZZc',
  authDomain: 'deutsch-detektiv.firebaseapp.com',
  projectId: 'deutsch-detektiv',
  appId: '1:497550466670:web:d49c0d39605ea2d620d07f',
};
// Firebase AI Logic additions (Verhör tab). Fill FIREBASE.appId from Firebase console → Project settings → Your apps
// (Web app) once AI Logic is enabled; it is also a public identifier, not a secret.

// Verhör (AI chat): Gemini Developer API via Firebase AI Logic, free tier. Models are tried in order; one that hits its
// daily limit is skipped for an hour. recaptchaSiteKey: App Check (reCAPTCHA v3) site key — protects the free
// quota from other sites. dailyLimit: what the free tier allows per day for the first model (shown in the app; Google
// sets the real limit — check console → AI Logic → Usage).
export const AI_CONFIG = {
  models: ['gemini-3.5-flash-lite', 'gemini-3.5-flash'],
  recaptchaSiteKey: '6Lc2D0AuAAAAAK8KQlKxK-kh0Kj7OpaLbitaR_5-',     // reCAPTCHA v3 site key (google.com/recaptcha/admin) — public
  recaptchaEnterprise: true,   // true only if the key is a reCAPTCHA Enterprise key
  dailyLimit: null,
};
