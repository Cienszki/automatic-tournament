// platform/files: files in Firebase Storage (ADR-04, ADR-07).
// Owns: upload addresses, signed URLs for one PUT of one allowed file to a path the platform
// chooses, issued by a command after its permission check. The Firebase Admin SDK is loaded here,
// on first use, and nowhere else in new code except platform/auth. Does not own: who may upload
// (the command's action) or where the stored path is kept (the feature's row).

import 'server-only';
import { signWithFirebaseStorage } from './signer';
import { createUploadAddresses } from './upload';

export { createUploadAddresses, UPLOAD_KINDS, UPLOAD_TTL_MINUTES } from './upload';
export type { SignWrite, SignWriteRequest, UploadAddress, UploadKindName, UploadRequest } from './upload';

export const uploadAddress = createUploadAddresses(signWithFirebaseStorage);
