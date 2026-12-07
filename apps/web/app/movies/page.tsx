import type { Metadata } from 'next';
import { MovieBrowser } from './movie-browser';

export const metadata: Metadata = { title: 'Movies and series' };

export default function MoviesPage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Movies and series</h1>
      <MovieBrowser />
    </div>
  );
}
