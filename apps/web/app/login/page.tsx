import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';
import type { SceneArt } from '@/lib/types';

const art: SceneArt = {
  scene: 'sea',
  palette: { sky: ['#4a1230', '#c2373f', '#ffb15c'], ink: '#24081d', glow: '#ffe3a6' },
};
export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return <AuthForm mode="login" art={art} />;
}
