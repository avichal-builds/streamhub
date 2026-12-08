'use client';

import { playlistNameSchema } from '@streamhub/shared';
import { type FormEvent, useId, useState } from 'react';

/** A name field with a button. `onSave` returns false when saving failed, which keeps the text. */
export function PlaylistForm({
  label,
  action,
  initial = '',
  autoFocus,
  onSave,
}: {
  label: string;
  action: string;
  initial?: string;
  autoFocus?: boolean;
  onSave: (name: string) => Promise<boolean> | boolean;
}) {
  const id = useId();
  const [name, setName] = useState(initial);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const parsed = playlistNameSchema.safeParse(name);
    setProblem(parsed.error?.issues[0]?.message ?? '');
    if (!parsed.success) return;
    setBusy(true);
    if (await onSave(parsed.data)) setName('');
    setBusy(false);
  }

  return (
    <form noValidate onSubmit={submit} className="max-w-md">
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={name}
          onChange={(event) => setName(event.target.value)}
          autoFocus={autoFocus}
          autoComplete="off"
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-note` : undefined}
          className="h-11 min-w-0 flex-1 rounded-lg border border-[#6b6878] bg-ink px-3.5 aria-invalid:border-coral"
        />
        <button
          type="submit"
          aria-disabled={busy}
          className="h-11 shrink-0 rounded-full bg-text px-5 font-semibold text-ink hover:bg-white aria-disabled:opacity-60"
        >
          {action}
        </button>
      </div>
      {problem && (
        <p id={`${id}-note`} role="alert" className="mt-1.5 text-coral">
          {problem}
        </p>
      )}
    </form>
  );
}
