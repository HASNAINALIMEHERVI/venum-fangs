import { useMemo } from 'react';
import template from './hoodie-rail.html?raw';

const artwork = import.meta.glob('./hoodie-rail-assets/*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});

export default function HoodieRail({ products }) {
  const document = useMemo(() => {
    const pieces = products.flatMap(product => {
      const id = product.originalId || product.id;
      const images = Object.fromEntries(['side', 'mid', 'face', 'reverse'].map(angle => [
        angle, artwork[`./hoodie-rail-assets/${id}.${angle}.webp`],
      ]));
      if (!images.side || !images.mid || !images.face || !images.reverse) return [];
      return [{
        id,
        title: product.title,
        price: product.salePrice || product.price,
        color: product.initialColor || product.colors?.[0] || '',
        ...images,
      }];
    });
    if (!pieces.length) return null;
    const catalog = JSON.stringify(pieces).replaceAll('<', '\\u003c');
    return template.replace('/*HOODIE_RAIL_CATALOG*/', () => catalog);
  }, [products]);

  if (!document) return null;
  return (
    <iframe
      title="On the rail — interactive hoodie collection"
      srcDoc={document}
      loading="lazy"
      style={{ display: 'block', width: '100%', height: 'clamp(560px, 90svh, 1050px)', border: 0, background: '#fff' }}
    />
  );
}
