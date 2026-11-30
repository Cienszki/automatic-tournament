// The default `SignWrite`: a V4 signed URL from Firebase Storage, through the Firebase Admin SDK.
// One of the two places the Admin SDK may be imported (ADR-06; the other is platform/auth, for
// custom sign-in tokens). It is loaded on first use, never at import time, so a build and every
// request that uploads nothing stay free of it. Credentials: FIREBASE_SERVICE_ACCOUNT_BASE64 and
// the bucket NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, as the old site reads them; the app gets its own
// name so it never collides with the old code's.

import type { SignWrite } from './upload';

const APP_NAME = 'platform-files';

async function bucket() {
  const { cert, getApps, initializeApp } = await import('firebase-admin/app');
  const { getStorage } = await import('firebase-admin/storage');
  const encoded = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64?.trim();
  const name = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();
  if (!encoded || !name) throw new Error('uploads need FIREBASE_SERVICE_ACCOUNT_BASE64 and NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET');
  const app = getApps().find((a) => a.name === APP_NAME)
    ?? initializeApp({ credential: cert(JSON.parse(Buffer.from(encoded, 'base64').toString('utf8')) as object), storageBucket: name }, APP_NAME);
  return getStorage(app).bucket(name);
}

export const signWithFirebaseStorage: SignWrite = async ({ path, contentType, maxBytes, expiresAt }) => {
  const [url] = await (await bucket()).file(path).getSignedUrl({
    version: 'v4',
    action: 'write',
    expires: expiresAt,
    contentType,
    extensionHeaders: { 'x-goog-content-length-range': `0,${maxBytes}` },
  });
  return url;
};
