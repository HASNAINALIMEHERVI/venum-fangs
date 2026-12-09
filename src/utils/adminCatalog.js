export const legacyDrops = { drop1: 'DROP I: BLACK LOOM', drop2: 'DROP II: THE ECLIPSE COLLECTION', none: 'Basics' };

export function inventoryDrop(product, launches) {
  return launches.find(launch => launch.productIds?.includes(product.id))?.id || product.drop || 'drop1';
}

// Tracked dashboard balances take priority over the initial catalog stock.
export function offlineInventory(inventory, products) {
  const rows = new Map(inventory.map(item => [String(item.id), item]));
  for (const product of products) {
    const variants = product.variants?.length ? product.variants : [null];
    for (const variant of variants) {
      const id = variant ? JSON.stringify([product.id, variant.id || variant.color]) : String(product.id);
      if (rows.has(id)) continue;
      const balance = variant?.stock ?? product.stock ?? {};
      const sizes = variant?.sizes?.length ? variant.sizes : product.sizes || [];
      const stock = typeof balance === 'number'
        ? { [sizes.length === 1 ? sizes[0] : 'ONE SIZE']: balance }
        : { ...Object.fromEntries(sizes.map(size => [size, 0])), ...balance };
      rows.set(id, { id, name: product.title, color: variant?.color || product.color || (product.colors || []).join(' / '),
        stock, unitCost: Number(product.unitCost ?? product.cost) || 0 });
    }
  }
  return [...rows.values()];
}
