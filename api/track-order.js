import { getFirestoreDocument } from '../server/firebaseAdminAccess.js';
import { serverFirestore } from '../server/firestore.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const id = typeof req.body?.id === 'string' ? req.body.id.trim().toUpperCase() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const missing = () => res.status(404).json({ error: 'Order not found. Check your order reference and email.' });
  if (!/^BL-(?:[2-9A-HJ-NP-Z]{8}|[A-F0-9]{32}|[0-9]{8}-[0-9]{3})$/.test(id) || !email || email.length > 254) return missing();
  try {
    if (/^BL-[0-9]{8}-[0-9]{3}$/.test(id)) {
      const bearer = req.headers.authorization;
      if (!bearer?.startsWith('Bearer ') || !await getFirestoreDocument(`orders/${id}`, bearer.slice(7))) return missing();
    }
    const order = (await serverFirestore().collection('orders').doc(id).get()).data();
    if (order?.customer?.email?.trim().toLowerCase() !== email) return missing();
    return res.status(200).json({ order: {
      id: order.id,
      date: order.date,
      status: order.status,
      paymentStatus: order.paymentStatus,
      trackingNum: order.trackingNum,
      courierName: order.courierName,
      total: order.total,
      items: (order.items || []).map(({ title, qty, selectedSize, orderType, expectedDispatchAt, price, salePrice }) =>
        ({ title, qty, selectedSize, orderType, expectedDispatchAt, price, salePrice })),
    } });
  } catch {
    return res.status(503).json({ error: 'Tracking is temporarily unavailable.' });
  }
}
