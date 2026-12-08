import { z } from 'zod';

/** Older entries are dropped. */
export const MAX_HISTORY = 500;

export const progressSchema = z.object({ position: z.int().min(0).max(86_400) });

export interface HistoryItem {
  /** YouTube video id */
  id: string;
  /** Seconds into a film or episode where watching stopped. 0 for songs and finished ones. */
  position: number;
  watchedAt: string;
}
