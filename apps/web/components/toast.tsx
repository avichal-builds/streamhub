'use client';

import { useEffect } from 'react';
import { create } from 'zustand';

const useToast = create<{ message: string; stamp: number }>(() => ({ message: '', stamp: 0 }));
export const showToast = (message: string) => useToast.setState({ message, stamp: Date.now() });

export function Toast() {
  const { message, stamp } = useToast();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => useToast.setState({ message: '' }), 3500);
    return () => clearTimeout(timer);
  }, [message, stamp]);
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-40 z-40 flex justify-center md:bottom-28"
    >
      {message && <p className="rounded-lg bg-text px-4 py-2.5 font-medium text-ink">{message}</p>}
    </div>
  );
}
