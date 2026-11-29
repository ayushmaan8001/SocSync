'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiBaseUrlSchema, healthResponseSchema, type ApiBaseUrlInput } from '@socsync/validation';
import type { HealthResponse } from '@socsync/shared';
import { Button } from '../ui/button';
import { TextField } from '../ui/text-field';

const defaultApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000/api/v1';

async function readReadiness(apiBaseUrl: string): Promise<HealthResponse> {
  const response = await fetch(`${apiBaseUrl.replace(/\/$/, '')}/health/ready`, { cache: 'no-store' });
  const body: unknown = await response.json();
  const parsed = healthResponseSchema.parse(body);
  if (!response.ok && parsed.status !== 'unavailable') {
    throw new Error(`API returned HTTP ${response.status}`);
  }
  return parsed;
}

export function BackendConnection() {
  const [apiBaseUrl, setApiBaseUrl] = useState(defaultApiBaseUrl);
  const queryClient = useQueryClient();
  const form = useForm<ApiBaseUrlInput>({
    resolver: zodResolver(apiBaseUrlSchema),
    defaultValues: { apiBaseUrl: defaultApiBaseUrl },
  });
  const query = useQuery({
    queryKey: ['development-readiness', apiBaseUrl],
    queryFn: () => readReadiness(apiBaseUrl),
  });

  const submit = form.handleSubmit(async (values) => {
    setApiBaseUrl(values.apiBaseUrl.replace(/\/$/, ''));
    await queryClient.invalidateQueries({ queryKey: ['development-readiness'] });
  });

  return (
    <section aria-labelledby="connection-title" className="grid gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="connection-title" className="text-xl font-bold">Backend readiness</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Checks the API, PostgreSQL and Valkey. This is a local developer diagnostic.</p>
        </div>
        <span
          role="status"
          className={`rounded-full px-3 py-1 text-sm font-semibold ${query.data?.status === 'ready' ? 'bg-emerald-100 text-emerald-900' : query.isError || query.data?.status === 'unavailable' ? 'bg-red-100 text-red-900' : 'bg-slate-100 text-slate-800'}`}
        >
          {query.isPending ? 'Checking' : query.data?.status === 'ready' ? 'Ready' : 'Unavailable'}
        </span>
      </div>

      {query.data ? (
        <ul className="grid gap-2 text-sm sm:grid-cols-2" aria-label="Dependency status">
          <li className="rounded-lg bg-slate-50 p-3">API: {query.data.status}</li>
          <li className="rounded-lg bg-slate-50 p-3">PostgreSQL: {query.data.checks.database}</li>
          <li className="rounded-lg bg-slate-50 p-3">Valkey: {query.data.checks.valkey}</li>
          <li className="rounded-lg bg-slate-50 p-3">Endpoint: <code className="break-all">{apiBaseUrl}</code></li>
        </ul>
      ) : null}

      {query.isError ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-900">
          Could not reach the readiness endpoint. Start the API and local dependencies, then retry.
        </p>
      ) : null}

      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <TextField
          id="api-base-url"
          label="API base URL"
          autoComplete="url"
          {...form.register('apiBaseUrl')}
          {...(form.formState.errors.apiBaseUrl?.message
            ? { error: form.formState.errors.apiBaseUrl.message }
            : {})}
        />
        <Button type="submit" disabled={form.formState.isSubmitting || query.isFetching}>
          {query.isFetching ? 'Checking…' : 'Check connection'}
        </Button>
      </form>
    </section>
  );
}
