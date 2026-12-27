import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

// Firebase Web config is public client configuration. Provider keys stay on the server.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDw8ZEgoMtJluo6-7b0XucwQ6_-_HCLJ7g",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "hersey-dahil-ba45c.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "hersey-dahil-ba45c",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "hersey-dahil-ba45c.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "479089642654",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:479089642654:web:4d29ffe5f11b018788ff8f",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-2HFVKTP5YG",
};

const firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = (() => {
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    // Hot reload or an older browser may already have initialized Firestore.
    return getFirestore(firebaseApp);
  }
})();
