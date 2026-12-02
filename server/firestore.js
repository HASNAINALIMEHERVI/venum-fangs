import process from 'node:process';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

export function serverFirestore() {
  const credentials = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const app = getApps()[0] || initializeApp({
    projectId: 'black-loom',
    credential: credentials ? cert(JSON.parse(credentials)) : applicationDefault(),
  });
  return getFirestore(app);
}
