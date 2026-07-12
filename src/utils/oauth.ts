import { AppUser } from '../types';

/**
 * Get authorized admin emails from localStorage (set during initialization)
 */
const getAuthorizedEmails = (): string[] => {
  try {
    const env = localStorage.getItem('scholar_admin_emails');
    if (env) {
      return env.split(',').map(e => e.trim()).filter(e => e.length > 0);
    }
  } catch {
    console.error('[v0] Failed to read admin emails from storage');
  }
  return [];
};

/**
 * Verify if an email is authorized to sign in as super admin via Google OAuth
 */
export const isAuthorizedAdminEmail = (email: string): boolean => {
  const authorizedEmails = getAuthorizedEmails();
  return authorizedEmails.length > 0 && authorizedEmails.includes(email);
};

/**
 * Create admin user from Google OAuth profile
 */
export const createAdminFromGoogleProfile = (profile: {
  email: string;
  name: string;
  picture?: string;
  sub: string;
}): AppUser => {
  return {
    id: `user-${profile.sub}`,
    email: profile.email,
    fullName: profile.name,
    role: 'admin',
    googleId: profile.sub,
    emailVerified: true // Google emails are pre-verified
  };
};

/**
 * Get Google OAuth user from localStorage
 */
export const getGoogleAuthUser = (): AppUser | null => {
  const saved = localStorage.getItem('scholar_google_oauth_user');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  }
  return null;
};

/**
 * Save Google OAuth user to localStorage
 */
export const saveGoogleAuthUser = (user: AppUser): void => {
  localStorage.setItem('scholar_google_oauth_user', JSON.stringify(user));
};

/**
 * Clear Google OAuth user from localStorage
 */
export const clearGoogleAuthUser = (): void => {
  localStorage.removeItem('scholar_google_oauth_user');
};
