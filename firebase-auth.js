import { firebaseConfig, firebaseConfigured } from "./firebase-config.js";

const sdkBase = "https://www.gstatic.com/firebasejs/13.5.0";
let authServicesPromise;

async function getAuthServices() {
  if (!firebaseConfigured) throw new Error("Firebase Web App 尚未設定，請先填入 firebase-config.js 的專案設定。");
  if (!authServicesPromise) {
    authServicesPromise = (async () => {
      const [appSdk, authSdk] = await Promise.all([
        import(`${sdkBase}/firebase-app.js`),
        import(`${sdkBase}/firebase-auth.js`),
      ]);
      const app = appSdk.initializeApp(firebaseConfig);
      const auth = authSdk.getAuth(app);
      await authSdk.setPersistence(auth, authSdk.browserLocalPersistence);
      return { authSdk, auth };
    })().catch((error) => {
      authServicesPromise = null;
      throw error;
    });
  }
  return authServicesPromise;
}

export async function subscribeToAuthState(onUser, onError) {
  if (!firebaseConfigured) {
    onUser(null);
    return () => {};
  }
  const { authSdk, auth } = await getAuthServices();
  return authSdk.onAuthStateChanged(auth, onUser, onError);
}

export async function signInWithGoogle() {
  const { authSdk, auth } = await getAuthServices();
  const provider = new authSdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await authSdk.signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutFirebaseUser() {
  if (!firebaseConfigured) return;
  const { authSdk, auth } = await getAuthServices();
  await authSdk.signOut(auth);
}
