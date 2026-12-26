import { serverFirestore } from '../server/firestore.js';
import { createHash } from 'node:crypto';
import { Buffer } from 'node:buffer';

const clean = v => typeof v === 'string' ? v.trim() : '';
const validId = s => s && s.length <= 180 && !s.includes('/');
const publicFields = (r, id) => ({
  name: r.name, text: r.text, rating: r.rating,
  date: r.createdAt?.toMillis?.() || null,
  verified: r.source === 'delivered-v1',
  photo: r.hasPhoto && /^[a-f0-9]{64}$/.test(id) ? '/api/reviews?photo=' + id : null
});

export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  const fail = (status,error) => res.status(status).json({error});
  try {
    const db = serverFirestore();
    const reviews = db.collection('reviews');
    if (req.method === 'GET') {
      const photo = clean(req.query.photo);
      if (photo) {
        if (!/^[a-f0-9]{64}$/.test(photo)) return fail(404,'Photo unavailable');
        const ref = reviews.doc(photo);
        const record = (await ref.get()).data();
        if (!record?.hasPhoto || record.hidden) return fail(404,'Photo unavailable');
        const image = (await ref.collection('media').doc('photo').get()).data()?.jpeg;
        if (!image) return fail(404,'Photo unavailable');
        res.setHeader('Content-Type','image/jpeg');
        res.setHeader('X-Content-Type-Options','nosniff');
        return res.status(200).send(image);
      }
      const product = clean(req.query.product);
      if (!validId(product)) return fail(400,'Invalid product');
      const snap = await reviews.where('productId','==',product).get();
      const rows = snap.docs.filter(d => {
        const r = d.data();
        return !r.hidden && Number.isInteger(r.rating) && r.rating>=1 && r.rating<=5 &&
          typeof r.name==='string' && typeof r.text==='string';
      }).map(d=>publicFields(d.data(),d.id)).sort((a,b)=>b.date-a.date);
      return res.status(200).json(rows);
    }
    if (req.method !== 'POST') return fail(405,'Unsupported method');
    const b = req.body || {};
    const productId = clean(b.product), name = clean(b.name), text = clean(b.text);
    const id = clean(b.order).toUpperCase(), email = clean(b.email).toLowerCase();
    const rating = b.rating;
    if (!validId(productId) || !name || name.length>50 || !text || text.length>1200 ||
      !Number.isInteger(rating) || rating<1 || rating>5) return fail(400,'Check your name, rating and review.');
    const denied = () => fail(403,'Check your order reference and email. Only delivered items with a BL- reference followed by 32 characters qualify.');
    if (!/^BL-[0-9A-F]{32}$/.test(id) || !email || email.length>254) return denied();
    const jpeg = b.photo ? Buffer.from(clean(b.photo),'base64') : null;
    if (jpeg && (jpeg.length>350000 || jpeg.length<100 || jpeg[0]!==255 || jpeg[1]!==216 ||
      jpeg[2]!==255 || jpeg.at(-2)!==255 || jpeg.at(-1)!==217)) return fail(400,'Choose a smaller JPEG photo.');
    const ref = reviews.doc(createHash('sha256').update(JSON.stringify([id,productId])).digest('hex'));
    const result = await db.runTransaction(async tx=>{
      const order = (await tx.get(db.collection('orders').doc(id))).data();
      if (order?.status!=='DELIVERED' || clean(order.customer?.email).toLowerCase()!==email ||
        !order.items?.some(i=>String(i.productId ?? i.id)===productId)) return 403;
      if ((await tx.get(ref)).exists) return 409;
      tx.create(ref,{productId,name,text,rating,createdAt:new Date(),source:'delivered-v1',hasPhoto:!!jpeg});
      if (jpeg) tx.create(ref.collection('media').doc('photo'),{jpeg});
      return 201;
    });
    if (result===403) return denied();
    if (result===409) return fail(409,'This item has already been reviewed for this order.');
    return res.status(201).json({ok:true});
  } catch {
    return fail(503,'Reviews are temporarily unavailable. Please try again.');
  }
}
