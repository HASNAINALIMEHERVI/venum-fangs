import process from 'node:process';
const firestoreUrl = 'https://firestore.googleapis.com/v1/projects/black-loom/databases/(default)/documents';

export async function getFirestoreDocument(path, token) {
  const response = await fetch(`${firestoreUrl}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(5000),
  });
  if ([401, 403, 404].includes(response.status)) return null;
  if (!response.ok) throw new Error('Firestore document lookup failed');
  return response.json();
}

export async function authorizeAdmin(request) {
  const authorization = request.headers?.authorization;
  if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) return null;
  const token = authorization.slice(7).trim();
  if (!token || token.length > 5000) return null;

  const webApiKey = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyAFaHu6r78VaTdc3AZc7H7DfmEEr-dnuko';
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${webApiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken: token }),
    signal: AbortSignal.timeout(5000),
  });
  if ([400, 401, 403].includes(response.status)) return null;
  if (!response.ok) throw new Error('Firebase authentication lookup failed');
  const result = await response.json();
  const uid = result.users?.[0]?.localId;
  if (!uid || !await getFirestoreDocument(`admins/${encodeURIComponent(uid)}`, token)) return null;
  return token;
}
