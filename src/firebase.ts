import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase SDK
console.log('Initializing Firebase with config:', { ...firebaseConfig, apiKey: '***' });
const app = initializeApp(firebaseConfig);
const databaseId = (firebaseConfig as any).firestoreDatabaseId || '(default)';

export const db = getFirestore(app, databaseId);

export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Connection to Firestore
async function testConnection() {
  console.log('Testing Firestore connection for database:', databaseId);
  try {
    // Try to get a non-existent doc to test connectivity
    const testDoc = doc(db, 'test', 'connection');
    console.log('Attempting getDocFromServer on:', testDoc.path);
    await getDocFromServer(testDoc);
    console.log('Firestore connection test successful (reached backend).');
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    if(errorMessage.includes('the client is offline')) {
      console.error("Firestore connection failed: The client is offline. This often happens if the databaseId is incorrect or the network is blocked.");
    } else if (errorMessage.includes('permission-denied') || errorMessage.includes('Missing or insufficient permissions.')) {
      console.log('Firestore connection test reached backend but was denied (this is expected if rules are active).');
    } else {
      console.error('Firestore connection test failed with error:', errorMessage);
    }
  }
}
testConnection();

export { signInWithPopup, onAuthStateChanged, signOut };
export type { FirebaseUser };
