'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { HiOutlinePlus } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { createProductAction } from '@/features/inventory/actions';
import type { SafeWarehouse } from '@/lib/dal/tenant';

export function CreateProductModal({
  warehouses,
  categories,
}: {
  warehouses: readonly SafeWarehouse[];
  categories: readonly string[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const res = await createProductAction(formData);
      if (!res.ok) {
        setError(res.message);
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <HiOutlinePlus className="h-4 w-4" />
        New product
      </Button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add catalog product"
        description="Creates the SKU and initializes stock rows across every tenant warehouse."
      >
        <form action={handleSubmit} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label htmlFor="prod-sku">SKU</Label>
              <Input id="prod-sku" name="sku" placeholder="MER-AUD-9001" required />
              {fieldErrors.sku && <p className="text-xs text-red-600">{fieldErrors.sku}</p>}
            </div>
            <div className="field-group">
              <Label htmlFor="prod-category">Category</Label>
              <Input
                id="prod-category"
                name="category"
                list="inventory-category-options"
                placeholder="Audio"
                required
              />
              <datalist id="inventory-category-options">
                {categories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {fieldErrors.category && <p className="text-xs text-red-600">{fieldErrors.category}</p>}
            </div>
          </div>

          <div className="field-group">
            <Label htmlFor="prod-name">Product name</Label>
            <Input id="prod-name" name="name" placeholder="Studio Soundbar 400" required />
            {fieldErrors.name && <p className="text-xs text-red-600">{fieldErrors.name}</p>}
          </div>

          <div className="field-group">
            <Label htmlFor="prod-desc">Description</Label>
            <Input id="prod-desc" name="description" placeholder="Optional wholesale SKU notes" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="field-group">
              <Label htmlFor="prod-price">Unit price (INR)</Label>
              <Input id="prod-price" name="unitPrice" type="number" step="0.01" min="1" required />
              {fieldErrors.unitPrice && <p className="text-xs text-red-600">{fieldErrors.unitPrice}</p>}
            </div>
            <div className="field-group">
              <Label htmlFor="prod-reorder">Reorder level</Label>
              <Input id="prod-reorder" name="reorderLevel" type="number" min="0" defaultValue="20" required />
              {fieldErrors.reorderLevel && <p className="text-xs text-red-600">{fieldErrors.reorderLevel}</p>}
            </div>
            <div className="field-group">
              <Label htmlFor="prod-unit">Unit</Label>
              <Input id="prod-unit" name="unit" defaultValue="pcs" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label htmlFor="prod-wh">Opening warehouse</Label>
              <select
                id="prod-wh"
                name="initialWarehouseId"
                className="h-10 rounded-md border border-input bg-card px-3 text-sm"
                defaultValue={warehouses[0]?.id}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} — {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <Label htmlFor="prod-stock">Opening stock</Label>
              <Input id="prod-stock" name="initialStock" type="number" min="0" defaultValue="0" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Creating…' : 'Create product'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
