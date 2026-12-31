'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { BrandProduct, GlazeOption } from '@/features/brand/catalog';
import { BrandBagDrawer, type BagLine } from './BrandBagDrawer';

interface BrandBagContextValue {
  bagCount: number;
  openBag: () => void;
  addToBag: (product: BrandProduct, glaze: GlazeOption) => void;
}

const BrandBagContext = createContext<BrandBagContextValue | null>(null);

export function useBrandBag(): BrandBagContextValue {
  const ctx = useContext(BrandBagContext);
  if (!ctx) {
    throw new Error('useBrandBag must be used inside BrandBagProvider.');
  }
  return ctx;
}

export function BrandBagProvider({ children }: { children: ReactNode }) {
  const [bagOpen, setBagOpen] = useState(false);
  const [bag, setBag] = useState<BagLine[]>([]);

  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  const addToBag = (product: BrandProduct, glaze: GlazeOption) => {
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
    <BrandBagContext.Provider
      value={{ bagCount, openBag: () => setBagOpen(true), addToBag }}
    >
      {children}
      <BrandBagDrawer
        open={bagOpen}
        items={bag}
        onClose={() => setBagOpen(false)}
        onUpdateQty={handleUpdateQty}
        onClear={() => setBag([])}
      />
    </BrandBagContext.Provider>
  );
}
