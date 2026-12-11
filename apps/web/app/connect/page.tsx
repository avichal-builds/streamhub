import type { Metadata } from 'next';
import { ConnectView } from './connect-view';
import './connect.css';

export const metadata: Metadata = {
  title: 'Connect with Avichal',
  description: 'Avichal Tiwari, AI developer and the maker of AviStream.',
};

export default function ConnectPage() {
  return <ConnectView />;
}
