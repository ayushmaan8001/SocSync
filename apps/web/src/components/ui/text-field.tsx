import * as Label from '@radix-ui/react-label';
import type { InputHTMLAttributes } from 'react';

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
};

export function TextField({ id, label, error, className = '', ...props }: TextFieldProps) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className="grid gap-2">
      <Label.Root htmlFor={id} className="text-sm font-semibold text-slate-800">
        {label}
      </Label.Root>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={errorId}
        className={`min-h-11 w-full rounded-lg border border-[var(--border)] bg-white px-3 text-slate-900 shadow-sm ${className}`}
        {...props}
      />
      {error ? <p id={errorId} role="alert" className="text-sm text-red-800">{error}</p> : null}
    </div>
  );
}
