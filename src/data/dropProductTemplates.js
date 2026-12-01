import { BRIMDANA_NAMES } from './brimdanaNames';

const variantImages = (design, color) => [1, 2, 3].map(view =>
  `/images/brimdana-drop-v2/${design}-view-${String(view).padStart(2, '0')}-${color.toLowerCase()}.png`
);

const colors = design => ([
  { id: `${design}-camel`, sku: `BL-${design.toUpperCase()}-CAMEL`, color: 'Camel', sizes: ['ONE SIZE'], stock: 25, preorderLimit: 25, preordersSold: 0, images: variantImages(design, 'Camel') },
  { id: `${design}-black`, sku: `BL-${design.toUpperCase()}-BLACK`, color: 'Black', sizes: ['ONE SIZE'], stock: 25, preorderLimit: 25, preordersSold: 0, images: variantImages(design, 'Black') }
]);

export const DROP_PRODUCT_TEMPLATES = Array.from({ length: 5 }, (_, index) => {
  const number = String(index + 1).padStart(2, '0');
  const slug = `design-${number}`;
  const variants = colors(slug);
  return {
    id: `black-loom-${slug}`,
    title: `${BRIMDANA_NAMES[index]} Brimdana`,
    category: 'Headwear',
    subCategory: 'Limited Drops',
    description: 'Limited BLACK LOOM bandana cap. Select a design and choose a Camel or Black brim.',
    price: 0,
    salePrice: null,
    colors: ['Camel', 'Black'],
    sizes: ['ONE SIZE'],
    variants,
    images: variants.flatMap(variant => variant.images),
    imageColors: ['Camel', 'Camel', 'Camel', 'Black', 'Black', 'Black'],
    drop: 'limited-headwear',
    isPreorderEligible: true,
    draft: true,
    showInNewIn: true
  };
});

// Hoodie / crewneck / sweatshirt drop templates. Prices match the seed catalog in
// src/App.jsx DEFAULT_PRODUCTS (real prices — a price of 0 blocks publishing in
// LaunchManager, which requires every selected product's price to be above zero).
// These pieces have no colour variants in the seed data, so they carry a single
// 'Default' variant holding the size range; the storefront hides the colour
// selector for them and uses 'Default' as the colour.
const hoodieTemplate = ({ id, title, category, description, price, salePrice, sizes, images }) => {
  const variant = {
    id: `${id}-default`,
    sku: `BL-${id.toUpperCase().replace(/[^A-Z0-9]+/g, '-')}-DEFAULT`,
    color: 'Default',
    sizes,
    stock: 25,
    preorderLimit: 25,
    preordersSold: 0,
    images
  };
  return {
    id,
    title,
    category,
    subCategory: 'Limited Drops',
    description,
    price,
    salePrice,
    colors: [],
    sizes,
    variants: [variant],
    images,
    imageColors: [],
    drop: 'limited-fleece',
    isPreorderEligible: true,
    draft: true,
    showInNewIn: true
  };
};

export const HOODIE_DROP_PRODUCT_TEMPLATES = [
  hoodieTemplate({
    id: 'loom-fleece-hoodie',
    title: 'LOOM FLEECE HOODIE',
    category: 'Hoodies',
    description: 'BUILT FROM 350 GSM HEAVYWEIGHT BRUSHED FLEECE. THE BACK FEATURES THE INDUSTRIAL BLACK LOOM METALLIC EMBLEM EMBROIDERED METICULOUSLY FOR A SHARP VISUAL ATTITUDE.',
    price: 5490,
    salePrice: 4290,
    sizes: ['S', 'M', 'L', 'XL'],
    images: ['/images/loom_hoodie_front.png', '/images/loom_hoodie_back.png']
  }),
  hoodieTemplate({
    id: 'monochrome-smoke-hoodie',
    title: 'MONOCHROME SMOKE HOODIE',
    category: 'Hoodies',
    description: 'CRAFTED FROM A PREMIUM 400 GSM BRUSHED COTTON FLEECE. EMBELLISHED WITH ELEGANT GREYISH WHITE SMOKE TEXTURES RISING FROM THE BOTTOM HEM.',
    price: 5990,
    salePrice: 4990,
    sizes: ['S', 'M', 'L', 'XL'],
    images: ['/images/smoke_hoodie.png', '/images/smoke_hoodie.png']
  }),
  hoodieTemplate({
    id: 'loom-woven-crewneck',
    title: 'LOOM WOVEN CREWNECK',
    category: 'Sweatshirts',
    description: 'DEEP BLACK ACID WASH SWEATSHIRT FEATURING A TOXIC PURPLE LOOM TEXTURE PATTERN ALONG BOTH SLEEVES AND A COMPACT BRASS-EMBOSSED BLACK LOOM SCRIPT ON THE FRONT CREWNECK COLLAR.',
    price: 4980,
    salePrice: null,
    sizes: ['M', 'L', 'XL'],
    images: ['/images/loom_crewneck.png', '/images/loom_crewneck.png']
  }),
  hoodieTemplate({
    id: 'acid-loom-sweatshirt',
    title: 'ACID LOOM SWEATSHIRT',
    category: 'Sweatshirts',
    description: 'FEATURING TOXIC GREEN SPLATTERS SCATTERED OVER AN INTENSE BRUSHED CHARCOAL SWEATSHIRT BASE. COMFORTABLE DOUBLE NEEDLE SEAMS AND DURABLE COLLAR RIBS.',
    price: 4500,
    salePrice: 3200,
    sizes: ['S', 'M', 'L', 'XL'],
    images: ['/images/loom_crewneck.png', '/images/loom_crewneck.png']
  }),
  hoodieTemplate({
    id: 'coal-ash-sweatshirt',
    title: 'COAL ASH SIGNATURE SWEATSHIRT',
    category: 'Sweatshirts',
    description: 'FINISHED IN A DISTRESSED ACID-WASHED COAL GREY. DECORATED WITH A SLIGHT TEXTURED SMOKY DESIGN THROUGHOUT THE BACK PANELS.',
    price: 4800,
    salePrice: 3990,
    sizes: ['S', 'M', 'L', 'XL'],
    images: ['/images/coal_ash_sweatshirt.png', '/images/coal_ash_sweatshirt.png']
  })
];
