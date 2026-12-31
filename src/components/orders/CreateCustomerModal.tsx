'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { HiOutlinePlus } from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { createCustomerAction } from '@/features/orders/actions';

export function CreateCustomerModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setError(null);
    startTransition(async () => {
      const res = await createCustomerAction(formData);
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
      <Button size="sm" onClick={() => setOpen(true)}>
        <HiOutlinePlus className="h-4 w-4" />
        Add customer
      </Button>

      <ModalDialog
        open={open}
        onClose={() => setOpen(false)}
        title="Add retail store customer"
        description="Creates a tenant-scoped customer account available for new orders."
      >
        <form action={handleSubmit} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          <div className="field-group">
            <Label htmlFor="cus-name">Store name</Label>
            <Input id="cus-name" name="name" placeholder="Beacon Retail Mart" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label htmlFor="cus-contact">Contact name</Label>
              <Input id="cus-contact" name="contactName" placeholder="Sneha Rao" required />
            </div>
            <div className="field-group">
              <Label htmlFor="cus-phone">Phone</Label>
              <Input id="cus-phone" name="phone" type="tel" placeholder="+91 9820012345" required />
            </div>
          </div>
          <div className="field-group">
            <Label htmlFor="cus-email">Email</Label>
            <Input id="cus-email" name="email" type="email" placeholder="orders@store.demo" required />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="field-group">
              <Label htmlFor="cus-city">City</Label>
              <Input id="cus-city" name="city" placeholder="Mumbai" required />
            </div>
            <div className="field-group">
              <Label htmlFor="cus-state">State</Label>
              <Input id="cus-state" name="state" placeholder="Maharashtra" required />
            </div>
          </div>
          <div className="field-group">
            <Label htmlFor="cus-gstin">GSTIN (optional)</Label>
            <Input id="cus-gstin" name="gstin" placeholder="27AABCU9603R1ZM" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving…' : 'Create customer'}
            </Button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}
