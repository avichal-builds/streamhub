import type { MetadataRoute } from 'next';

/** Lets phones and computers install the website as an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'AviXstream',
    short_name: 'AviXstream',
    description: 'Bollywood songs, full movies and TV serials, free.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#0b0b0f',
    theme_color: '#0b0b0f',
    categories: ['entertainment', 'music'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Movies', url: '/movies', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Shows', url: '/shows', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Search', url: '/search', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
