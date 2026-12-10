'use client';

import { useSearchParams } from 'next/navigation';
import { VideoBrowser } from '../video-browser';
import { HomeView } from './home-view';

/** One list when `?show=` names it ("See all"), otherwise the full home page. */
export function HomePage() {
  return useSearchParams().get('show') ? <VideoBrowser page="home" /> : <HomeView />;
}
