'use client';

import { Search, X } from 'lucide-react';
import { type KeyboardEvent, type Ref, useEffect, useId, useRef, useState } from 'react';
import { useSuggestions } from '@/lib/songs';

/** Search field with suggestions. Arrow keys choose one, Enter searches, Escape closes the list. */
export function SearchBox({
  ref,
  value,
  onChange,
  onSearch,
}: {
  ref?: Ref<HTMLInputElement>;
  value: string;
  onChange: (text: string) => void;
  onSearch: (text: string) => void;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const text = value.trim().toLowerCase();

  const [settled, setSettled] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 100);
    return () => clearTimeout(timer);
  }, [text]);
  const { data = [], isPlaceholderData } = useSuggestions(settled, open);
  // Until the answer for this text arrives, keep only the earlier suggestions that still fit.
  const current = settled === text && !isPlaceholderData;
  const terms = open && text ? data.filter((term) => current || term.startsWith(text)) : [];

  const type = (next: string) => {
    onChange(next);
    setActive(-1);
    setOpen(true);
  };
  const search = (next: string) => {
    setOpen(false);
    setActive(-1);
    if (!next.trim()) return;
    onChange(next);
    onSearch(next.trim());
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Enter and arrows belong to the keyboard while it composes Hindi letters.
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') setOpen(false);
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (!open) return setOpen(true);
    // Position -1 is the text field itself.
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const places = terms.length + 1;
    setActive(((active + 1 + step + places) % places) - 1);
  };

  return (
    <form
      ref={form}
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        search(terms[active] ?? value);
      }}
      onBlur={(event) => {
        if (!form.current?.contains(event.relatedTarget)) setOpen(false);
      }}
      className="relative z-20 mx-auto max-w-2xl"
    >
      <Search className="pointer-events-none absolute top-4 left-5 size-5 text-muted" aria-hidden />
      <input
        ref={ref}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        role="combobox"
        aria-expanded={terms.length > 0}
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={terms[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={80}
        value={value}
        onChange={(event) => type(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder="Search songs, movies, singers or actors"
        aria-label="Search songs, movies, singers or actors"
        className="h-13 w-full rounded-full bg-raised pr-14 pl-13 text-lg placeholder:text-muted"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            type('');
            form.current?.querySelector('input')?.focus();
          }}
          aria-label="Clear search"
          className="absolute top-1 right-1 grid size-11 place-items-center rounded-full hover:bg-lifted"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
      <ul
        id={id}
        role="listbox"
        aria-label="Suggestions"
        hidden={terms.length === 0}
        className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl border border-line bg-raised py-2 shadow-2xl shadow-black"
      >
        {terms.map((term, i) => (
          <li
            key={term}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            // Keeps focus in the field, so the list is still open when the click arrives.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => search(term)}
            className="flex h-11 cursor-pointer items-center gap-4 px-5 text-lg hover:bg-lifted aria-selected:bg-lifted"
          >
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <span className="truncate">
              {term.startsWith(text) ? (
                <>
                  {text}
                  <b>{term.slice(text.length)}</b>
                </>
              ) : (
                <b>{term}</b>
              )}
            </span>
          </li>
        ))}
      </ul>
    </form>
  );
}
