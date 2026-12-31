export type AssistantIntent =
  | 'STOCKOUT_RISK'
  | 'PENDING_ABOVE'
  | 'LOW_STOCK'
  | 'WAREHOUSE_STOCK'
  | 'TOP_PRODUCTS'
  | 'ORDER_SUMMARY'
  | 'UNSUPPORTED';

export interface GroundedTable {
  title: string;
  columns: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface AssistantUsageRecord {
  id: string;
  requestId: string;
  mode: 'openrouter' | 'fallback';
  selectedModel: string;
  intent: string;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  status: 'SUCCESS' | 'FALLBACK' | 'RATE_LIMITED' | 'ERROR';
  durationMs: number;
  createdAt: string;
}

export interface AssistantSseEvent {
  type: 'meta' | 'delta' | 'table' | 'usage' | 'done' | 'error';
  payload: Record<string, unknown>;
}
