import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';
import type { SceneArt } from '@/lib/types';

const art: SceneArt = {
  scene: 'kites',
  palette: { sky: ['#3f6fb0', '#f08a8a', '#ffd0a1'], ink: '#2b1b3d', glow: '#ffe96b' },
};
export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return <AuthForm mode="register" art={art} />;
}
