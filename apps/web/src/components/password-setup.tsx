'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { finishPasswordSetup } from '../lib/api';

const schema = z.object({
  password: z.string().min(12, 'Use at least 12 characters.').max(128, 'Use no more than 128 characters.'),
  confirmation: z.string(),
}).refine(value => value.password === value.confirmation, { path: ['confirmation'], message: 'The passwords do not match.' });
type Values = z.infer<typeof schema>;

export function PasswordSetup({ token, onBack }: { token: string; onBack: () => void }) {
  const [complete, setComplete] = useState(false);
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { password: '', confirmation: '' } });
  const mutation = useMutation({
    mutationFn: (values: Values) => finishPasswordSetup(token, values.password),
    onSuccess: () => {
      form.reset();
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setComplete(true);
    },
  });
  return <main className="password-setup-shell"><section className="password-setup-card"><Image src="/socsync-logo.png" alt="SocSync — Society Management Platform" width={2172} height={724} className="password-setup-logo" loading="eager"/>
    {complete ? <div className="password-setup-complete" role="status"><span className="eyebrow">ACCESS READY</span><h1>Password saved</h1><p>Your password is ready. Sign in with your email address and new password.</p><button className="button button-primary" onClick={onBack}>Continue to sign in</button></div> : <><span className="eyebrow">YOUR ACCOUNT</span><h1>Set your password</h1><p className="people-help">Choose a password only you know. This one-time link works until its expiry, unless your manager has replaced it or changed your access.</p><form className="form-grid" onSubmit={form.handleSubmit(values => mutation.mutate(values))}>
      <label className="field" htmlFor="setup-password"><span>New password</span><input id="setup-password" className="input" type="password" autoComplete="new-password" minLength={12} maxLength={128} required aria-invalid={Boolean(form.formState.errors.password)} aria-describedby="setup-password-help" {...form.register('password')}/><small id="setup-password-help">Use 12–128 characters. A longer, unique passphrase is a good choice.</small>{form.formState.errors.password && <small className="inline-error" role="alert">{form.formState.errors.password.message}</small>}</label>
      <label className="field" htmlFor="setup-confirmation"><span>Confirm password</span><input id="setup-confirmation" className="input" type="password" autoComplete="new-password" minLength={12} maxLength={128} required aria-invalid={Boolean(form.formState.errors.confirmation)} {...form.register('confirmation')}/>{form.formState.errors.confirmation && <small className="inline-error" role="alert">{form.formState.errors.confirmation.message}</small>}</label>
      {mutation.isError && <p className="inline-error" role="alert">{mutation.error.message} If this link has expired or was already used, ask your society manager for a new one.</p>}
      <button className="button button-primary" type="submit" disabled={mutation.isPending}>{mutation.isPending ? 'Saving password…' : 'Save password'}</button><button className="button button-ghost" type="button" disabled={mutation.isPending} onClick={onBack}>Back to sign in</button>
    </form><p className="people-help">Your manager can help reset access, but cannot view your password.</p></>}
  </section></main>;
}
