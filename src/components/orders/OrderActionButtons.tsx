'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { transitionOrderAction } from '@/features/orders/actions';
import type { OrderAction } from '@/types/orders';

export interface AvailableActionItem {
  action: OrderAction;
  label: string;
}

const BUTTON_VARIANT: Record<OrderAction, 'default' | 'outline' | 'destructive'> = {
  SUBMIT: 'default',
  APPROVE: 'default',
  PACK: 'default',
  DISPATCH: 'default',
  DELIVER: 'default',
  REJECT: 'destructive',
  CANCEL: 'outline',
};

export function OrderActionButtons({
  orderId,
  actions,
}: {
  orderId: string;
  actions: readonly AvailableActionItem[];
}) {
  const router = useRouter();
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  if (actions.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        No workflow actions available for your role at this order stage.
      </p>
    );
  }

  const runAction = (action: OrderAction) => {
    setFeedback(null);
    const idempotencyKey = crypto.randomUUID();

    startTransition(async () => {
      const res = await transitionOrderAction(orderId, {
        action,
        notes: notes.trim(),
        idempotencyKey,
      });
      setFeedback({ ok: res.ok, message: res.message });
      if (res.ok) {
        setNotes('');
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-3">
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

      <div className="field-group">
        <Label htmlFor="transition-notes">Optional action note (saved in timeline)</Label>
        <Input
          id="transition-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Verified stock, carrier AWB #1234, or rejection reason"
          disabled={isPending}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {actions.map((item) => (
          <Button
            key={item.action}
            type="button"
            variant={BUTTON_VARIANT[item.action]}
            size="sm"
            disabled={isPending}
            onClick={() => runAction(item.action)}
          >
            {isPending ? 'Processing…' : item.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
