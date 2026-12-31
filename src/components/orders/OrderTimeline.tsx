import { HiOutlineCheck, HiOutlineXMark } from 'react-icons/hi2';
import { ORDER_TIMELINE_STEPS } from '@/services/orders/order-rules';
import { formatDateTime } from '@/lib/utils/format';
import type { OrderStatus } from '@/types/domain';
import type { OrderEventItem } from '@/types/orders';

const STEP_LABELS: Record<OrderStatus, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  PACKED: 'Packed',
  DISPATCHED: 'Dispatched',
  DELIVERED: 'Delivered',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export function OrderTimeline({
  status,
  events,
}: {
  status: OrderStatus;
  events: readonly OrderEventItem[];
}) {
  const isTerminalExit = status === 'REJECTED' || status === 'CANCELLED';
  const currentIdx = ORDER_TIMELINE_STEPS.indexOf(status);
  const byStatus = new Map<OrderStatus, OrderEventItem>();
  for (const ev of events) {
    byStatus.set(ev.newStatus, ev);
  }

  return (
    <div className="space-y-4">
      <ol
        aria-label="Order fulfillment timeline"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {ORDER_TIMELINE_STEPS.map((step, idx) => {
          const event = byStatus.get(step);
          const completed = Boolean(event) || (!isTerminalExit && currentIdx > idx);
          const isCurrent = !isTerminalExit && status === step;
          return (
            <li
              key={step}
              className={`rounded-xl border p-3 transition-colors ${
                isCurrent
                  ? 'border-indigo-400 bg-indigo-50/70'
                  : completed
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                    isCurrent
                      ? 'bg-indigo-600 text-white'
                      : completed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {completed && !isCurrent ? (
                    <HiOutlineCheck className="h-3.5 w-3.5" />
                  ) : (
                    idx + 1
                  )}
                </span>
                {isCurrent && (
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                    Current
                  </span>
                )}
              </div>
              <p className="mt-2 text-xs font-semibold text-slate-900">
                {STEP_LABELS[step]}
              </p>
              {event ? (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {formatDateTime(event.createdAt)}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-slate-400">Pending</p>
              )}
            </li>
          );
        })}
      </ol>

      {isTerminalExit && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          <HiOutlineXMark className="h-4 w-4 shrink-0 text-red-600" />
          <span>
            This order was <strong>{STEP_LABELS[status]}</strong>
            {byStatus.get(status)
              ? ` by ${byStatus.get(status)!.performedByName} on ${formatDateTime(byStatus.get(status)!.createdAt)}.`
              : '.'}
          </span>
        </div>
      )}
    </div>
  );
}
