'use client';

import { Download, Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { create } from 'zustand';

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** 'ready' when the browser can install the app, 'ios' when it must be done from Safari's Share menu. */
const useInstall = create<{ state: 'no' | 'ready' | 'ios' | 'installed'; event?: InstallEvent }>(
  () => ({ state: 'no' }),
);

const HIDE_KEY = 'install-hidden-until';
const HIDE_DAYS = 14;

/** Registers the service worker and listens for the browser's install offer. Mounted once. */
export function InstallWatcher() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    if (matchMedia('(display-mode: standalone)').matches) {
      useInstall.setState({ state: 'installed' });
      return;
    }
    // Newer iPads call themselves a Mac, but a Mac has no touch screen.
    const iPhone =
      /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iPhone) useInstall.setState({ state: 'ios' });
    const offer = (event: Event) => {
      event.preventDefault();
      useInstall.setState({ state: 'ready', event: event as InstallEvent });
    };
    const done = () => useInstall.setState({ state: 'installed', event: undefined });
    window.addEventListener('beforeinstallprompt', offer);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('beforeinstallprompt', offer);
      window.removeEventListener('appinstalled', done);
    };
  }, []);
  return null;
}

async function install() {
  const { event } = useInstall.getState();
  if (!event) return;
  await event.prompt();
  const { outcome } = await event.userChoice;
  useInstall.setState(
    outcome === 'accepted'
      ? { state: 'installed', event: undefined }
      : { event: undefined, state: 'no' },
  );
}

const button =
  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-play px-5 font-semibold text-ink';

/** A slim card at the top of the home page, until it is closed (then hidden for two weeks). */
export function InstallBanner() {
  const { state } = useInstall();
  const [hidden, setHidden] = useState(true);
  useEffect(() => setHidden(Number(localStorage.getItem(HIDE_KEY)) > Date.now()), []);
  if (hidden || (state !== 'ready' && state !== 'ios')) return null;
  const close = () => {
    localStorage.setItem(HIDE_KEY, String(Date.now() + HIDE_DAYS * 86_400_000));
    setHidden(true);
  };
  return (
    <aside
      aria-label="Install the app"
      className="mb-4 flex items-center gap-3 rounded-2xl border border-line bg-raised p-3 pl-4"
    >
      <img src="/icon-192.png" alt="" className="size-11 shrink-0 rounded-xl" />
      <p className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold">AviStream app</span>
        <span className="block text-sm text-muted">
          {state === 'ios' ? (
            <>
              Tap <Share className="inline size-4 align-[-2px]" aria-label="Share" /> then “Add to
              Home Screen”
            </>
          ) : (
            'Free, no app store needed'
          )}
        </span>
      </p>
      {state === 'ready' && (
        <button type="button" onClick={install} className={button}>
          <Download className="size-5" aria-hidden />
          Install
        </button>
      )}
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted hover:bg-lifted hover:text-text"
      >
        <X className="size-5" aria-hidden />
      </button>
    </aside>
  );
}

/** Always-visible install section for the profile page. */
export function InstallSection() {
  const { state } = useInstall();
  return (
    <section className="mt-10 max-w-xl rounded-2xl border border-line bg-raised p-5">
      <h2 className="text-xl font-bold">AviStream app</h2>
      {state === 'installed' ? (
        <p className="mt-2 text-muted">The app is installed on this device.</p>
      ) : state === 'ready' ? (
        <>
          <p className="mt-2 text-muted">
            Install it on this device. It opens full screen from your home screen, and needs no app
            store.
          </p>
          <button type="button" onClick={install} className={`${button} mt-4`}>
            <Download className="size-5" aria-hidden />
            Install app
          </button>
        </>
      ) : state === 'ios' ? (
        <p className="mt-2 text-muted">
          In Safari, tap <Share className="inline size-4 align-[-2px]" aria-label="Share" /> and
          then “Add to Home Screen”.
        </p>
      ) : (
        <p className="mt-2 text-muted">
          On Android, open this site in Chrome and choose “Install app” from the ⋮ menu. On iPhone,
          use Safari’s Share button and “Add to Home Screen”.
        </p>
      )}
    </section>
  );
}
