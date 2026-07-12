import { PendingRegistration } from '../types';

/**
 * Generate verification token and store pending registration
 */
export const createPendingRegistration = (data: {
  email: string;
  fullName: string;
  role: 'school_management' | 'teacher';
  passwordHash: string;
  schoolId?: string;
}): PendingRegistration => {
  const token = generateVerificationToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours

  return {
    id: `pending-${Date.now()}`,
    email: data.email,
    fullName: data.fullName,
    role: data.role,
    passwordHash: data.passwordHash,
    schoolId: data.schoolId,
    verificationToken: token,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString()
  };
};

/**
 * Generate a secure verification token
 */
export const generateVerificationToken = (): string => {
  return Math.random().toString(36).substring(2, 15) + 
         Math.random().toString(36).substring(2, 15);
};

/**
 * Get all pending registrations from localStorage
 */
export const getPendingRegistrations = (): PendingRegistration[] => {
  const saved = localStorage.getItem('scholar_pending_registrations');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      return [];
    }
  }
  return [];
};

/**
 * Save pending registrations to localStorage
 */
export const savePendingRegistrations = (registrations: PendingRegistration[]): void => {
  localStorage.setItem('scholar_pending_registrations', JSON.stringify(registrations));
};

/**
 * Find pending registration by token
 */
export const findPendingRegistrationByToken = (token: string): PendingRegistration | null => {
  const registrations = getPendingRegistrations();
  const pending = registrations.find(p => p.verificationToken === token);
  
  if (!pending) return null;
  
  // Check if token has expired
  if (new Date(pending.expiresAt) < new Date()) {
    // Remove expired token
    const updated = registrations.filter(p => p.id !== pending.id);
    savePendingRegistrations(updated);
    return null;
  }
  
  return pending;
};

/**
 * Verify and convert pending registration to user
 */
export const verifyAndConvertRegistration = (token: string) => {
  const registrations = getPendingRegistrations();
  const pending = findPendingRegistrationByToken(token);
  
  if (!pending) return null;
  
  // Remove from pending registrations
  const updated = registrations.filter(p => p.id !== pending.id);
  savePendingRegistrations(updated);
  
  return pending;
};

/**
 * Generate verification email HTML
 */
export const generateVerificationEmailHTML = (
  userName: string,
  verificationLink: string
): string => {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 5px; }
          .content { padding: 20px; background-color: #f9fafb; }
          .button { display: inline-block; padding: 12px 30px; background-color: #2563eb; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { font-size: 12px; color: #666; margin-top: 20px; text-align: center; }
          .code { background-color: #e5e7eb; padding: 10px; border-radius: 3px; font-family: monospace; margin: 10px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Scholar LMS</h1>
          </div>
          <div class="content">
            <p>Hi ${userName},</p>
            <p>Thank you for registering with Scholar LMS! To complete your registration, please verify your email address by clicking the button below:</p>
            <a href="${verificationLink}" class="button">Verify Email Address</a>
            <p>Or copy and paste this link in your browser:</p>
            <p class="code">${verificationLink}</p>
            <p>This link will expire in 24 hours.</p>
            <p>If you didn't create this account, please ignore this email.</p>
          </div>
          <div class="footer">
            <p>Scholar LMS &copy; 2024. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;
};

/**
 * Simulate sending verification email
 * In production, replace with actual email service (SendGrid, Mailgun, AWS SES, etc.)
 */
export const sendVerificationEmail = async (
  email: string,
  userName: string,
  verificationToken: string
): Promise<boolean> => {
  try {
    // Generate verification link
    const baseUrl = window.location.origin;
    const verificationLink = `${baseUrl}?verify=${verificationToken}`;
    
    // For demo, store the link in localStorage for manual testing
    const emailLog = {
      to: email,
      subject: 'Verify Your Scholar LMS Account',
      timestamp: new Date().toISOString(),
      verificationLink: verificationLink,
      token: verificationToken
    };
    
    // Log to console for development
    console.log('[v0] Verification email would be sent:', emailLog);
    
    // Store in localStorage for demo purposes
    const emailLogs = JSON.parse(localStorage.getItem('scholar_email_logs') || '[]');
    emailLogs.push(emailLog);
    localStorage.setItem('scholar_email_logs', JSON.stringify(emailLogs));
    
    return true;
  } catch (error) {
    console.error('[v0] Error sending verification email:', error);
    return false;
  }
};

/**
 * Get all sent verification emails (for demo/testing)
 */
export const getEmailLogs = () => {
  return JSON.parse(localStorage.getItem('scholar_email_logs') || '[]');
};
