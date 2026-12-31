'use client';

import { useState } from 'react';
import type { BrandProduct, GlazeOption } from '@/features/brand/catalog';
import { BrandHeader } from './BrandHeader';
import { BrandHero } from './BrandHero';
import { BrandCraftStory } from './BrandCraftStory';
import { BrandCollection } from './BrandCollection';
import { BrandFooter } from './BrandFooter';
import { BrandBagDrawer, type BagLine } from './BrandBagDrawer';

export function BrandShowcase() {
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState<BagLine[]>([]);

  const totalCount = bag.reduce((s, item) => s + item.quantity, 0);

  const handleAdd = (product: BrandProduct, glaze: GlazeOption) => {
    const key = `${product.id}_${glaze.id}`;
    setBag((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { key, product, glaze, quantity: 1 }];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setBag((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  return (
    <>
      <BrandHeader bagCount={totalCount} onOpenBag={() => setBagOpen(true)} />
      <main>
        <BrandHero />
        <BrandCollection onAddToBag={handleAdd} />
        <BrandCraftStory />
      </main>
      <BrandFooter />
      <BrandBagDrawer
        open={bagOpen}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClear={() => setBag([])}
      />
    </>
  );
}
