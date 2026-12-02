import { doc, runTransaction } from 'firebase/firestore';

async function saveLaunchInventory(db, launch, existingId, inventory) {
    const id = existingId || launch.slug;
    const payload = { ...launch, id, updatedAt: new Date().toISOString() };
    await runTransaction(db, async transaction => {
      const ids = [...new Set(inventory.map(item => item.productId))];
      const snapshots = await Promise.all(ids.map(key => transaction.get(doc(db, 'products', key))));
      snapshots.forEach(snapshot => {
        if (!snapshot.exists()) throw new Error('Product removed. Refresh before saving.');
        const product = snapshot.data();
        const stock = { ...product.stock };
        const sizes = new Set(product.sizes);
        for (const item of inventory.filter(entry => entry.productId === snapshot.id)) {
          if (!Number.isSafeInteger(item.quantity) || item.quantity < 0) throw new Error('Enter a whole stock quantity.');
          if ((stock[item.size] ?? null) !== item.previous && stock[item.size] !== item.quantity) {
            throw new Error('Stock changed for ' + product.title + '. Refresh before saving.');
          }
          sizes.add(item.size);
          stock[item.size] = item.quantity;
        }
        const changes = { sizes: [...sizes], stock };
        transaction.update(snapshot.ref, changes);
      });
      transaction.set(doc(db, 'launches', id), payload);
    });
  localStorage.removeItem('black_loom_products_timestamp');
}

export default saveLaunchInventory;
