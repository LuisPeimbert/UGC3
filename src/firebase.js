import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const ADMIN_EMAIL = "luispeimbertb2@gmail.com";

export const OperationType = Object.freeze({
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
});

export function formatFirebaseError(error) {
  const code = error && typeof error === "object" && "code" in error ? error.code : "unknown";
  const message = error instanceof Error ? error.message : String(error);
  return `[${code}] ${message}`;
}

export async function verifyAdminToken(user) {
  if (!user) {
    return {
      isAdmin: false,
      uid: null,
      email: null,
      emailVerified: false,
      tokenEmail: null,
      tokenEmailVerified: false,
    };
  }
  const tokenResult = await user.getIdTokenResult(true);
  const tokenEmail = typeof tokenResult.claims?.email === "string" ? tokenResult.claims.email : null;
  const tokenEmailVerified = tokenResult.claims?.email_verified === true;
  const isAdmin = Boolean(
    tokenEmailVerified &&
    tokenEmail &&
    tokenEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  console.info("[Firebase Auth Diagnostic]", {
    uid: user.uid,
    currentUserEmail: user.email,
    currentUserEmailVerified: user.emailVerified,
    tokenEmail,
    tokenEmailVerified,
    signInProvider: tokenResult.signInProvider ?? null,
    isAdmin,
  });

  return {
    isAdmin,
    uid: user.uid,
    email: user.email,
    emailVerified: user.emailVerified,
    tokenEmail,
    tokenEmailVerified,
  };
}

export function handleFirestoreError(error, operationType, path) {
  const errorCode = error && typeof error === "object" && "code" in error ? error.code : null;
  const errorMessage = error instanceof Error ? error.message : String(error);
  const errInfo = {
    code: errorCode,
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId ?? null,
          email: provider.email ?? null,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("[Firebase Raw Error]", error);
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
