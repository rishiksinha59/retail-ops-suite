import { NextResponse } from 'next/server';
import { toApiErrorBody } from './errors';

export function jsonOk<T>(data: T, status = 200, meta?: Record<string, unknown>) {
  return NextResponse.json(
    meta ? { data, meta } : { data },
    {
      status,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}

export function jsonError(error: unknown) {
  const { status, body } = toApiErrorBody(error);
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
