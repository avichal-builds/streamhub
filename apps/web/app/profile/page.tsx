import type { Metadata } from 'next';
import { ProfileView } from './profile-view';

export const metadata: Metadata = { title: 'Profile' };

export default function ProfilePage() {
  return (
    <div className="gutter pt-8 md:pt-12">
      <h1 className="display text-5xl md:text-6xl">Profile</h1>
      <ProfileView />
      <p className="mt-14 max-w-[60ch] text-muted">
        Your watchlist and liked songs are saved in this browser only for now. The movies, series
        and creator videos are fictional samples.
      </p>
    </div>
  );
}
