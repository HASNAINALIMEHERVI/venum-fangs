import { DROP_PRODUCT_TEMPLATES, HOODIE_DROP_PRODUCT_TEMPLATES } from './dropProductTemplates';

const isoFromNow = days => new Date(Date.now() + days * 86400000).toISOString();

export const DEMO_PRODUCTS = DROP_PRODUCT_TEMPLATES.map(product => ({ ...product, price: 3490 }));

export const DEMO_LAUNCH = {
  id: 'local-preview-drop',
  name: 'The Bandana Visor Drop',
  slug: 'local-preview-drop',
  description: 'Five bandana designs. Two brim finishes. Made in limited numbers for BLACK LOOM.',
  heroTitle: 'TIE THE LOOK',
  heroSubtitle: 'Select the bandana. Choose Camel or Black. Reserve yours before the production window closes.',
  published: true,
  showCountdown: true,
  timezone: 'Asia/Karachi',
  announceAt: isoFromNow(-2),
  preorderStartsAt: isoFromNow(-1),
  preorderEndsAt: isoFromNow(5),
  liveAt: isoFromNow(12),
  endsAt: isoFromNow(20),
  expectedDispatchAt: isoFromNow(18),
  desktopBanner: '/images/brimdana-drop-v2/design-01-view-01-camel.png',
  mobileBanner: '/images/brimdana-drop-v2/design-01-view-01-camel.png',
  productIds: DEMO_PRODUCTS.map(product => product.id),
  featuredProductId: DEMO_PRODUCTS[0].id
};

// Hoodie demo launch, alongside the Brimdana demo above. Templates already carry
// real prices matching the seed catalog, so no price override is needed here.
// Banners are the generated hoodie campaign images in public/images/campaign
// (landscape desktop + portrait mobile).
export const DEMO_HOODIE_PRODUCTS = HOODIE_DROP_PRODUCT_TEMPLATES.map(product => ({ ...product }));

export const DEMO_HOODIE_LAUNCH = {
  id: 'local-preview-hoodie-drop',
  name: 'The Loom Fleece Drop',
  slug: 'hoodie-drop',
  description: 'Heavyweight fleece hoodies, crewnecks and sweatshirts. Five pieces, made in limited numbers for BLACK LOOM.',
  heroTitle: 'BUILT FOR THE COLD',
  heroSubtitle: 'Heavyweight brushed fleece. Pick your piece and your size before the production window closes.',
  published: true,
  showCountdown: true,
  timezone: 'Asia/Karachi',
  announceAt: isoFromNow(-2),
  preorderStartsAt: isoFromNow(-1),
  preorderEndsAt: isoFromNow(5),
  liveAt: isoFromNow(12),
  endsAt: isoFromNow(20),
  expectedDispatchAt: isoFromNow(18),
  desktopBanner: '/images/campaign/media-generation-black-loom-hoodie-hero-banner-0-bb127a7e-f563-4893-a039-84b8fb91f92c.webp',
  mobileBanner: '/images/campaign/media-generation-black-loom-hoodie-hero-banner-0-3cdf43e7-7e5f-4f55-aa6a-80817d33c37c.webp',
  productIds: DEMO_HOODIE_PRODUCTS.map(product => product.id),
  featuredProductId: DEMO_HOODIE_PRODUCTS[0].id
};
