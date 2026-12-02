import { useState } from 'react';

export default function CatalogueImage({ src, sizes = '(max-width: 760px) 50vw, 25vw', ...props }) {
  const [failed, setFailed] = useState('');
  const supported = import.meta.env.PROD && typeof src === 'string' && (
    src.startsWith('/images/') || src.startsWith('https://i.ibb.co/') ||
    src.startsWith('https://firebasestorage.googleapis.com/v0/b/black-loom.firebasestorage.app/')
  );
  const srcSet = supported && src !== failed
    ? [384, 640, 960, 1440].map(width =>
        `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=75 ${width}w`
      ).join(', ')
    : undefined;
  return <img {...props} src={src} srcSet={srcSet} sizes={srcSet ? sizes : undefined}
    onError={() => { if (srcSet) setFailed(src); }} />;
}
