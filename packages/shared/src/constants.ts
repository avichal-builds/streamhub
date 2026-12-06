/** User roles, ordered from least to most privileged. */
export const ROLES = ['user', 'creator', 'moderator', 'admin'] as const;
export type Role = (typeof ROLES)[number];

/** Every kind of content StreamHub can show, whatever its source. */
export const MEDIA_TYPES = ['track', 'movie', 'series', 'episode', 'video'] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

/** Where a media item comes from. */
export const MEDIA_SOURCES = [
  'internal',
  'youtube',
  'jamendo',
  'audius',
  'archive',
  'tmdb',
] as const;
export type MediaSource = (typeof MEDIA_SOURCES)[number];

/** Returns true when `role` has at least the privileges of `required`. */
export function hasRole(role: Role, required: Role): boolean {
  return ROLES.indexOf(role) >= ROLES.indexOf(required);
}
