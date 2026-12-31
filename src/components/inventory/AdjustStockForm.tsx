'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { adjustStockAction } from '@/features/inventory/actions';
import type { WarehouseStockBreakdown } from '@/types/inventory';

export function AdjustStockForm({
  productId,
  warehouses,
}: {
  productId: string;
  warehouses: readonly WarehouseStockBreakdown[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await adjustStockAction(formData);
      setFeedback({ ok: res.ok, message: res.message });
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <form action={handleSubmit} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />

      {feedback && (
        <p
          role={feedback.ok ? 'status' : 'alert'}
          className={
            feedback.ok
              ? 'rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800'
              : 'rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700'
          }
        >
          {feedback.message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="field-group">
          <Label htmlFor="adj-wh">Warehouse</Label>
          <select
            id="adj-wh"
            name="warehouseId"
            required
            className="h-10 rounded-md border border-input bg-card px-3 text-sm"
            defaultValue={warehouses[0]?.warehouseId}
          >
            {warehouses.map((w) => (
              <option key={w.warehouseId} value={w.warehouseId}>
                {w.warehouseCode} (Avail: {w.available} / Res: {w.reserved})
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <Label htmlFor="adj-delta">Quantity change (+ or -)</Label>
          <Input
            id="adj-delta"
            name="delta"
            type="number"
            placeholder="e.g. 25 or -5"
            required
          />
        </div>
      </div>

      <div className="field-group">
        <Label htmlFor="adj-reason">Reason (recorded in audit ledger)</Label>
        <Input
          id="adj-reason"
          name="reason"
          placeholder="e.g. Supplier restock GRN-442 or damaged carton write-off"
          required
          minLength={3}
        />
      </div>

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? 'Recording adjustment…' : 'Apply stock adjustment'}
      </Button>
    </form>
  );
}
