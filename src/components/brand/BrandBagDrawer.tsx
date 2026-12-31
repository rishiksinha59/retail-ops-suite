'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { HiOutlineMinus, HiOutlinePlus, HiOutlineXMark } from 'react-icons/hi2';
import type { BrandProduct, GlazeOption } from '@/features/brand/catalog';

export interface BagLine {
  key: string;
  product: BrandProduct;
  glaze: GlazeOption;
  quantity: number;
}

export function BrandBagDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onClear,
}: {
  open: boolean;
  items: readonly BagLine[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onClear: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const subtotal = items.reduce((s, item) => s + item.product.price * item.quantity, 0);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Shopping bag"
      onClose={onClose}
      onClick={(e) => {
        if (sheetRef.current && !sheetRef.current.contains(e.target as Node)) {
          onClose();
        }
      }}
      className="ml-auto mr-0 my-0 h-full max-h-none w-[min(420px,100vw)] max-w-none border-l border-[#dfd6c8] bg-[#fbf9f5] p-0 text-[#1c1814] shadow-2xl backdrop:bg-[#1c1814]/45 backdrop:backdrop-blur-[2px]"
    >
      <div ref={sheetRef} className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-[#dfd6c8] px-6 py-5">
          <h2 className="soraia-serif text-2xl font-medium">Your Bag</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="rounded-full p-2 text-[#655b50] hover:bg-[#ebe4d8] hover:text-[#1c1814] cursor-pointer"
          >
            <HiOutlineXMark className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <p className="py-16 text-center text-sm text-[#655b50]">
              Your bag is empty. Select a stoneware piece from the collection to preview your order.
            </p>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-3.5 rounded-xl border border-[#dfd6c8] bg-[#f6f2eb]/70 p-3"
                >
                  <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg bg-[#ebe4d8]">
                    <Image
                      src={item.product.image}
                      alt={item.product.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <p className="soraia-serif truncate text-lg leading-tight font-medium">
                        {item.product.name}
                      </p>
                      <p className="text-xs text-[#655b50]">{item.glaze.label}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <div className="inline-flex items-center gap-2 rounded-full border border-[#dfd6c8] bg-white px-2 py-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, -1)}
                          aria-label={`Decrease ${item.product.name} quantity`}
                          className="p-0.5 text-[#3d362f] cursor-pointer"
                        >
                          <HiOutlineMinus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.key, 1)}
                          aria-label={`Increase ${item.product.name} quantity`}
                          className="p-0.5 text-[#3d362f] cursor-pointer"
                        >
                          <HiOutlinePlus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-xs font-semibold tabular-nums">
                        ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-[#dfd6c8] px-6 py-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-[#655b50]">Estimated subtotal</span>
            <span className="font-semibold tabular-nums">
              ₹{subtotal.toLocaleString('en-IN')}
            </span>
          </div>
          <p className="text-[11px] text-[#84786b]">
            Demo showcase storefront — checkout is disabled. Wholesale supply runs inside the Cadence Ops Suite.
          </p>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="soraia-btn-ghost w-full"
            >
              Clear bag
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
