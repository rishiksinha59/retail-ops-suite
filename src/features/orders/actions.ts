'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthContext } from '@/lib/auth/session';
import { isAppError } from '@/lib/utils/errors';
import { parseZodError } from '@/lib/validation/common';
import {
  createCustomerSchema,
  createOrderSchema,
  transitionOrderSchema,
} from '@/lib/validation/orders';
import {
  createCustomer,
  createOrder,
} from '@/services/orders/order-mutations';
import { transitionOrder } from '@/services/orders/order-transitions';
import type { ActionResult } from '@/features/inventory/actions';

export async function createCustomerAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const ctx = await requireAuthContext('customer:write');
    const parsed = createCustomerSchema.safeParse({
      name: formData.get('name'),
      contactName: formData.get('contactName'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      city: formData.get('city'),
      state: formData.get('state'),
      gstin: formData.get('gstin') ?? '',
    });

    if (!parsed.success) {
      return {
        ok: false,
        message: 'Please fix the highlighted customer fields.',
        fieldErrors: parseZodError(parsed.error),
      };
    }

    const created = await createCustomer(ctx, parsed.data);
    revalidatePath('/orders/customers');
    revalidatePath('/orders/new');
    return {
      ok: true,
      message: `Added customer ${created.name}.`,
      data: { id: created.id },
    };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.message : 'Unable to create customer.',
    };
  }
}

export async function createOrderAction(payload: {
  customerId: string;
  notes: string;
  submitImmediately: boolean;
  idempotencyKey: string;
  items: Array<{ productId: string; warehouseId: string; quantity: number }>;
}): Promise<ActionResult<{ id: string; orderNumber: string }>> {
  try {
    const ctx = await requireAuthContext('order:create');
    const parsed = createOrderSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        message: 'Please complete all required order fields.',
        fieldErrors: parseZodError(parsed.error),
      };
    }

    const created = await createOrder(ctx, parsed.data);
    revalidatePath('/orders');
    revalidatePath('/dashboard');
    return {
      ok: true,
      message: `Order ${created.orderNumber} saved (${created.status}).`,
      data: { id: created.id, orderNumber: created.orderNumber },
    };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.message : 'Unable to create order.',
    };
  }
}

export async function transitionOrderAction(
  orderId: string,
  payload: { action: string; notes: string; idempotencyKey: string }
): Promise<ActionResult> {
  try {
    const ctx = await requireAuthContext('order:read');
    const parsed = transitionOrderSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        message: 'Invalid order action request.',
        fieldErrors: parseZodError(parsed.error),
      };
    }

    const result = await transitionOrder(ctx, orderId, parsed.data);
    revalidatePath('/orders');
    revalidatePath(`/orders/${orderId}`);
    revalidatePath('/inventory');
    revalidatePath('/inventory/history');
    revalidatePath('/dashboard');
    return { ok: true, message: result.message };
  } catch (error) {
    return {
      ok: false,
      message: isAppError(error) ? error.message : 'Unable to update order status.',
    };
  }
}
