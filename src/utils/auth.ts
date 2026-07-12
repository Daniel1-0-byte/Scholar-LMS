import bcryptjs from 'bcryptjs';

/**
 * Security-focused authentication utilities
 * Implements password hashing, validation, and safe JSON parsing
 */

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Hash a password with bcryptjs
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }
  
  try {
    const salt = await bcryptjs.genSalt(SALT_ROUNDS);
    return await bcryptjs.hash(password, salt);
  } catch (error) {
    throw new Error('Failed to hash password');
  }
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  
  try {
    return await bcryptjs.compare(password, hash);
  } catch (error) {
    return false;
  }
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Validate password strength
 */
export function validatePassword(password: string): { valid: boolean; error?: string } {
  if (!password) {
    return { valid: false, error: 'Password is required' };
  }
  
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { valid: false, error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }
  
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one uppercase letter' };
  }
  
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must contain at least one number' };
  }
  
  return { valid: true };
}

/**
 * Safe JSON parse with error handling
 */
export function safeJsonParse<T>(jsonString: string, fallback: T): T {
  if (!jsonString || typeof jsonString !== 'string') {
    return fallback;
  }
  
  try {
    const parsed = JSON.parse(jsonString);
    return typeof parsed === 'object' && parsed !== null ? parsed : fallback;
  } catch (error) {
    console.error('[v0] JSON parse error - returning fallback');
    return fallback;
  }
}

/**
 * Sanitize user input to prevent injection attacks
 */
export function sanitizeInput(input: string, maxLength: number = 255): string {
  if (typeof input !== 'string') return '';
  
  return input
    .trim()
    .slice(0, maxLength)
    .replace(/[<>]/g, ''); // Remove potential HTML/injection chars
}

/**
 * Initialize Google OAuth configuration from environment variables
 */
export function initializeGoogleAuthConfig(): void {
  try {
    // Try to get from import.meta.env (Vite environment)
    const clientId = (import.meta as any).env?.VITE_GOOGLE_CLIENT_ID || '';
    const adminEmails = (import.meta as any).env?.VITE_GOOGLE_ADMIN_EMAILS || '';
    
    if (clientId) localStorage.setItem('scholar_google_client_id', clientId);
    if (adminEmails) localStorage.setItem('scholar_admin_emails', adminEmails);
  } catch (error) {
    console.error('[v0] Failed to initialize Google Auth config:', error);
  }
}
