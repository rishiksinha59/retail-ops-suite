'use client';

import { useActionState, useRef, useState } from 'react';
import {
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineExclamationCircle,
} from 'react-icons/hi2';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RoleBadge } from '@/components/shared/StatusBadge';
import { loginAction, type LoginActionState } from '@/features/auth/actions';
import { DEMO_ACCOUNTS } from '@/features/auth/demo-accounts';

const INITIAL_STATE: LoginActionState = { status: 'idle' };

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, INITIAL_STATE);
  const [showPassword, setShowPassword] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);

  const fillDemoAccount = (email: string) => {
    if (emailRef.current) {
      emailRef.current.value = email;
      setEmailInvalid(false);
    }
    if (passwordRef.current) {
      passwordRef.current.value = 'Cadence@2026!';
      setPasswordInvalid(false);
    }
  };

  return (
    <div className="w-full max-w-[440px]">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Sign in to Cadence
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Access your company&apos;s Inventory, Orders, and AI Operations workspace.
        </p>
      </div>

      <form action={formAction} className="suite-card p-6 space-y-5">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />

        {state.status === 'error' && state.message && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            <HiOutlineExclamationCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{state.message}</span>
          </div>
        )}

        <div className="field-group">
          <Label htmlFor="login-email">Work email</Label>
          <span id="login-email-hint" className="field-hint">
            Format: role@company.demo
          </span>
          <Input
            ref={emailRef}
            id="login-email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            required
            aria-invalid={emailInvalid || Boolean(state.fieldErrors?.email)}
            aria-describedby={
              emailInvalid || state.fieldErrors?.email
                ? 'login-email-hint login-email-error'
                : 'login-email-hint'
            }
            placeholder="admin@meridian.demo"
            className="validated-input"
            onBlur={(e) => setEmailInvalid(!e.currentTarget.validity.valid)}
            onInput={(e) => {
              if (emailInvalid && e.currentTarget.validity.valid) {
                setEmailInvalid(false);
              }
            }}
          />
          <p id="login-email-error" className="field-error-text">
            Error: Enter an email address in the format name@company.com.
          </p>
          {state.fieldErrors?.email && !emailInvalid && (
            <p className="text-xs font-medium text-red-700">{state.fieldErrors.email}</p>
          )}
        </div>

        <div className="field-group">
          <Label htmlFor="login-password">Password</Label>
          <div className="relative">
            <Input
              ref={passwordRef}
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              enterKeyHint="done"
              required
              aria-invalid={passwordInvalid || Boolean(state.fieldErrors?.password)}
              aria-describedby={
                passwordInvalid || state.fieldErrors?.password
                  ? 'login-password-error'
                  : undefined
              }
              placeholder="Enter your password"
              className="validated-input pr-10"
              onBlur={(e) => setPasswordInvalid(!e.currentTarget.validity.valid)}
              onInput={(e) => {
                if (passwordInvalid && e.currentTarget.validity.valid) {
                  setPasswordInvalid(false);
                }
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              {showPassword ? (
                <HiOutlineEyeSlash className="h-4 w-4" />
              ) : (
                <HiOutlineEye className="h-4 w-4" />
              )}
            </button>
          </div>
          <p id="login-password-error" className="field-error-text">
            Error: Password is required to sign in.
          </p>
        </div>

        <Button type="submit" className="w-full h-10" disabled={isPending}>
          {isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <section className="mt-6" aria-label="Demo accounts">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">
            Seeded demo accounts
          </h2>
          <span className="font-mono text-[11px] text-slate-500">
            Cadence@2026!
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => fillDemoAccount(account.email)}
              className="flex flex-col items-start gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="truncate text-xs font-semibold text-slate-800">
                  {account.companySlug === 'meridian' ? 'Meridian' : 'Northstar'}
                </span>
                <RoleBadge role={account.role} />
              </div>
              <span className="truncate font-mono text-[11px] text-slate-500 w-full">
                {account.email}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
