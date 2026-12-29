// The organizer's own small mark of a division, beside its name (which says what it is, so the
// picture has no text). A small copy of the upload: the originals are photographs' size.

import { medalSource } from './image-copies';
import { ResizedImage } from './resized-image';

export const Medal = ({ src }: { src: string }) => <ResizedImage source={medalSource(src)} alt="" width={32} height={32} loading="lazy" decoding="async" className="h-8 w-8 object-contain" />;
