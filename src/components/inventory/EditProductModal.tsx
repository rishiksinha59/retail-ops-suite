'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { HiOutlinePencilSquare } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { updateProductAction } from '@/features/inventory/actions';
import type { ProductDetail } from '@/types/inventory';

export function EditProductModal({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await updateProductAction(product.id, formData);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <HiOutlinePencilSquare className="h-4 w-4" />
        Edit product
      </Button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Edit ${product.sku}`}
        description="Update pricing, reorder threshold, or catalog metadata."
      >
        <form action={handleSubmit} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          <div className="field-group">
            <Label htmlFor="edit-name">Product name</Label>
            <Input id="edit-name" name="name" defaultValue={product.name} required />
          </div>
          <div className="field-group">
            <Label htmlFor="edit-category">Category</Label>
            <Input id="edit-category" name="category" defaultValue={product.category} required />
          </div>
          <div className="field-group">
            <Label htmlFor="edit-desc">Description</Label>
            <Input id="edit-desc" name="description" defaultValue={product.description} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="field-group">
              <Label htmlFor="edit-price">Unit price</Label>
              <Input
                id="edit-price"
                name="unitPrice"
                type="number"
                step="0.01"
                min="1"
                defaultValue={product.unitPrice}
                required
              />
            </div>
            <div className="field-group">
              <Label htmlFor="edit-reorder">Reorder level</Label>
              <Input
                id="edit-reorder"
                name="reorderLevel"
                type="number"
                min="0"
                defaultValue={product.reorderLevel}
                required
              />
            </div>
            <div className="field-group">
              <Label htmlFor="edit-unit">Unit</Label>
              <Input id="edit-unit" name="unit" defaultValue={product.unit} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
