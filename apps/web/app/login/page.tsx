import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';
import { getTitle } from '@/lib/sample-data';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return <AuthForm mode="login" art={getTitle('saltwater-kings')} />;
}
