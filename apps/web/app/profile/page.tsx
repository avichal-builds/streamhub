import type { Metadata } from 'next';
import Link from 'next/link';
import { InstallSection } from '@/components/install-app';
import { ProfileView } from './profile-view';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Profile</h1>
      <ProfileView />
      <InstallSection />
      <p className="mt-14 max-w-[60ch] text-muted">
        Your liked songs and movies are saved in this browser only for now.{' '}
        <Link href="/privacy" className="underline underline-offset-4">
          Terms and privacy
        </Link>
      </p>
    </div>
  );
}
