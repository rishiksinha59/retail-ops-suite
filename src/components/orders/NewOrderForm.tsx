'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { HiOutlinePlus, HiOutlineTrash } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createOrderAction } from '@/features/orders/actions';
import { formatCurrency } from '@/lib/utils/format';
import type { CustomerItem } from '@/types/orders';
import type { SafeWarehouse } from '@/lib/dal/tenant';

export interface OrderableProduct {
  id: string;
  sku: string;
  name: string;
  unitPrice: number;
  stockByWarehouse: Record<string, number>;
}

interface DraftLine {
  rowId: string;
  productId: string;
  warehouseId: string;
  quantity: number;
}

export function NewOrderForm({
  customers,
  warehouses,
  products,
  currency,
}: {
  customers: readonly CustomerItem[];
  warehouses: readonly SafeWarehouse[];
  products: readonly OrderableProduct[];
  currency: string;
}) {
  const router = useRouter();
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? '');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([
    {
      rowId: 'line_1',
      productId: products[0]?.id ?? '',
      warehouseId: warehouses[0]?.id ?? '',
      quantity: 2,
    },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const estimatedTotal = lines.reduce((sum, line) => {
    const p = productMap.get(line.productId);
    return sum + (p ? p.unitPrice * Math.max(0, line.quantity) : 0);
  }, 0);

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        rowId: `line_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        productId: products[0]?.id ?? '',
        warehouseId: warehouses[0]?.id ?? '',
        quantity: 1,
      },
    ]);
  };

  const updateLine = (rowId: string, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
  };

  const removeLine = (rowId: string) => {
    setLines((prev) => (prev.length > 1 ? prev.filter((r) => r.rowId !== rowId) : prev));
  };

  const submitOrder = (submitImmediately: boolean) => {
    setError(null);
    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `new_ord_${Date.now()}`;

    startTransition(async () => {
      const res = await createOrderAction({
        customerId,
        notes,
        submitImmediately,
        idempotencyKey,
        items: lines.map((l) => ({
          productId: l.productId,
          warehouseId: l.warehouseId,
          quantity: Number(l.quantity),
        })),
      });
      if (!res.ok || !res.data?.id) {
        setError(res.message);
        return;
      }
      router.push(`/orders/${res.data.id}`);
    });
  };

  const selectClass =
    'h-10 w-full rounded-md border border-input bg-card px-2.5 text-sm text-foreground';

  return (
    <div className="space-y-5">
      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Order Header</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="field-group">
            <Label htmlFor="order-customer">Retail Store Customer</Label>
            <select
              id="order-customer"
              className={selectClass}
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>
          <div className="field-group">
            <Label htmlFor="order-notes">Notes (optional)</Label>
            <Input
              id="order-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Delivery instructions or PO reference"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>Order Line Items</CardTitle>
          <Button type="button" variant="outline" size="sm" onClick={addLine}>
            <HiOutlinePlus className="h-4 w-4" />
            Add product
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {lines.map((line) => {
            const prod = productMap.get(line.productId);
            const avail = prod?.stockByWarehouse[line.warehouseId] ?? 0;
            const lineTotal = (prod?.unitPrice ?? 0) * Math.max(0, line.quantity);
            return (
              <div
                key={line.rowId}
                className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 lg:grid-cols-[2fr_1.2fr_0.7fr_1fr_auto] lg:items-end"
              >
                <div className="field-group">
                  <Label>Product</Label>
                  <select
                    aria-label="Product"
                    className={selectClass}
                    value={line.productId}
                    onChange={(e) => updateLine(line.rowId, { productId: e.target.value })}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} — {p.name} ({formatCurrency(p.unitPrice, currency)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <Label>Warehouse (avail: {avail})</Label>
                  <select
                    aria-label="Warehouse"
                    className={selectClass}
                    value={line.warehouseId}
                    onChange={(e) => updateLine(line.rowId, { warehouseId: e.target.value })}
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.code} (avail: {prod?.stockByWarehouse[w.id] ?? 0})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field-group">
                  <Label>Qty</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100000}
                    value={line.quantity}
                    onChange={(e) =>
                      updateLine(line.rowId, { quantity: Number(e.target.value) || 1 })
                    }
                  />
                </div>

                <div className="flex h-10 items-center justify-end font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(lineTotal, currency)}
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={lines.length <= 1}
                  onClick={() => removeLine(line.rowId)}
                  aria-label="Remove line item"
                  className="text-slate-500 hover:text-red-600"
                >
                  <HiOutlineTrash className="h-4 w-4" />
                </Button>
              </div>
            );
          })}

          <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-slate-500">
                Prices are re-computed authoritatively on the server from your catalog.
              </p>
              <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                Estimated total: {formatCurrency(estimatedTotal, currency)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isPending || !customerId}
                onClick={() => submitOrder(false)}
              >
                {isPending ? 'Saving…' : 'Save as Draft'}
              </Button>
              <Button
                type="button"
                disabled={isPending || !customerId}
                onClick={() => submitOrder(true)}
              >
                {isPending ? 'Submitting…' : 'Create & Submit Order'}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
