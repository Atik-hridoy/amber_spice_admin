import { initializeApp } from 'firebase/app'
import {
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
} from 'firebase/auth'

const firebaseApp = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})

export const firebaseAuth = getAuth(firebaseApp)

export async function firebaseAdminLogin(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(firebaseAuth, email, password)
  return credential.user
}

export async function firebaseAdminLogout() {
  await signOut(firebaseAuth)
}

export { onAuthStateChanged }

export async function changeFirebaseAdminPassword(currentPassword: string, newPassword: string) {
  const user = firebaseAuth.currentUser
  if (!user?.email) throw new Error('You must be signed in to change your password.')
  const credential = EmailAuthProvider.credential(user.email, currentPassword)
  await reauthenticateWithCredential(user, credential)
  await updatePassword(user, newPassword)
}

export async function getFirebaseAdminIdToken(forceRefresh = false): Promise<string | null> {
  return firebaseAuth.currentUser
    ? firebaseAuth.currentUser.getIdToken(forceRefresh)
    : null
}
