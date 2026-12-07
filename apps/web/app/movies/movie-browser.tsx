'use client';

import { useState } from 'react';
import { Poster } from '@/components/cards';
import { genres, titles } from '@/lib/sample-data';

const filters = ['All', ...genres];

export function MovieBrowser() {
  const [genre, setGenre] = useState('All');
  const shown = titles.filter((t) => genre === 'All' || t.genre === genre);
  return (
    <>
      <div role="group" aria-label="Genre" className="mt-7 mb-8 flex flex-wrap gap-2">
        {filters.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === genre}
            onClick={() => setGenre(name)}
            className="h-11 rounded-full bg-raised px-5 font-medium hover:bg-lifted aria-pressed:bg-text aria-pressed:text-ink"
          >
            {name}
          </button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {shown.map((title) => (
          <li key={title.id}>
            <Poster title={title} />
          </li>
        ))}
      </ul>
    </>
  );
}
