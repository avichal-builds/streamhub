import type { Metadata } from 'next';
import { HistoryView } from './history-view';

export const metadata: Metadata = { title: 'History' };

export default function HistoryPage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">History</h1>
      <HistoryView />
    </div>
  );
}
