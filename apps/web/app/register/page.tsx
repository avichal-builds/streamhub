import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';
import { getTitle } from '@/lib/sample-data';

export const metadata: Metadata = { title: 'Create account' };

export default function RegisterPage() {
  return <AuthForm mode="register" art={getTitle('terrace-season')} />;
}
