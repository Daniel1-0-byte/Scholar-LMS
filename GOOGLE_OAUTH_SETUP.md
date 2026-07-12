# Google OAuth Setup Guide for Scholar LMS

This guide walks you through setting up Google OAuth 2.0 authentication for the super admin role in Scholar LMS.

## Overview

- **Super Admin**: Authenticate via Google OAuth (no email verification needed)
- **School Management & Teachers**: Simple email + password registration with email verification
- **Demo Data**: Optional sample data can be loaded via admin panel

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click on the project dropdown at the top
3. Click "NEW PROJECT"
4. Enter project name: `Scholar LMS` (or your preferred name)
5. Click "CREATE"
6. Wait for the project to be created

## Step 2: Enable Google+ API

1. In the Google Cloud Console, go to "APIs & Services" → "Library"
2. Search for "Google+ API"
3. Click on "Google+ API"
4. Click the "ENABLE" button
5. Wait for the API to be enabled

## Step 3: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" → "Credentials"
2. Click on "Create Credentials" → "OAuth client ID"
3. If prompted, configure the OAuth consent screen first:
   - Select "External" as the user type
   - Fill in the required fields:
     - App name: `Scholar LMS`
     - User support email: Your email
     - Developer contact: Your email
   - Click "SAVE AND CONTINUE"
   - On scopes page, click "SAVE AND CONTINUE"
   - Click "SAVE AND CONTINUE" on summary page
4. Back on credentials page, click "Create Credentials" → "OAuth client ID" again
5. Select "Web application"
6. Name it: `Scholar LMS Web Client`
7. Under "Authorized JavaScript origins", add:
   - `http://localhost:3001` (for local development)
   - `http://localhost:5173` (if using Vite default port)
   - Your production URL (e.g., `https://scholar-lms-tau.vercel.app`)
8. Under "Authorized redirect URIs", add the same URLs
9. Click "CREATE"
10. Copy the **Client ID** - you'll need this next

## Step 4: Configure Environment Variables

1. In your project root, create a `.env.development.local` file:

```env
# Google OAuth Configuration
VITE_GOOGLE_CLIENT_ID="YOUR_CLIENT_ID_HERE"
VITE_GOOGLE_ADMIN_EMAILS="admin@example.com,superadmin@example.com"
```

Replace:
- `YOUR_CLIENT_ID_HERE` with the Client ID from Step 3
- `admin@example.com,superadmin@example.com` with comma-separated list of Google emails authorized to sign in as super admin

2. For production (e.g., Vercel), add these as environment variables in your deployment settings.

## Step 5: Test Local Setup

1. Start the development server:
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

2. Navigate to `http://localhost:3001` (or your dev port)

3. You should see the Scholar LMS authentication screen with two tabs:
   - **Admin Login**: Google OAuth button
   - **Register**: Email/password registration form

4. Click "Sign in with Google" to test the OAuth flow
   - You'll be redirected to Google login
   - After authentication, if your email is in `VITE_GOOGLE_ADMIN_EMAILS`, you'll be logged in as admin

## Email Verification for Other Roles

When users register as School Management or Teacher:

1. They enter their email and create a password
2. A verification email is "sent" (in development, check the browser console or localStorage)
3. They receive a verification link in the email
4. Clicking the link verifies their account and logs them in

### Development Email Testing

Since email isn't actually sent in development mode, verification links are stored locally:

1. Click "View Email Logs" button in bottom-right of auth screen
2. Check browser console for email details
3. Copy the verification link manually and add `?verify=TOKEN` to the URL

Example:
```
http://localhost:3001?verify=a1b2c3d4e5f6
```

## Production Deployment

For production, you'll need to:

1. **Add Real Email Service**: Replace the mock email sender in `src/utils/email.ts` with a real service:
   - SendGrid
   - Mailgun
   - AWS SES
   - Resend
   - etc.

2. **Example with Resend** (recommended):
   ```bash
   npm install resend
   ```
   
   Update `src/utils/email.ts`:
   ```typescript
   import { Resend } from 'resend';
   
   const resend = new Resend(process.env.VITE_RESEND_API_KEY);
   
   export const sendVerificationEmail = async (
     email: string,
     userName: string,
     verificationToken: string
   ): Promise<boolean> => {
     try {
       const verificationLink = `${window.location.origin}?verify=${verificationToken}`;
       
       await resend.emails.send({
         from: 'Scholar LMS <onboarding@resend.dev>',
         to: email,
         subject: 'Verify Your Scholar LMS Account',
         html: generateVerificationEmailHTML(userName, verificationLink)
       });
       
       return true;
     } catch (error) {
       console.error('Failed to send email:', error);
       return false;
     }
   };
   ```

3. **Set Environment Variables** on your deployment platform:
   - `VITE_GOOGLE_CLIENT_ID`
   - `VITE_GOOGLE_ADMIN_EMAILS`
   - Any email service API keys

4. **Update Authorized URLs** in Google Cloud Console with your production domain

## Testing Checklist

- [ ] Google OAuth login works with authorized email
- [ ] Non-authorized email shows error message
- [ ] Email/password registration form validates inputs
- [ ] Password strength validation works (8+ chars, uppercase, number)
- [ ] Verification email link is generated correctly
- [ ] Clicking verification link activates account
- [ ] Demo data can be loaded in admin panel
- [ ] Logout clears session

## Troubleshooting

### "Client ID not found" error
- Make sure `.env.development.local` exists with `VITE_GOOGLE_CLIENT_ID`
- Restart the dev server after adding env vars
- Check that the file name is exactly `.env.development.local`

### "Email not authorized" error
- Verify your email is in `VITE_GOOGLE_ADMIN_EMAILS`
- Make sure emails are comma-separated with no spaces (or trim spaces)
- Clear browser localStorage and try again

### Verification email not arriving
- In development, check browser console for email logs
- Look for "View Email Logs" button in bottom-right corner
- Copy verification link manually from console

### Google login button not showing
- Check browser console for errors
- Verify `VITE_GOOGLE_CLIENT_ID` is set correctly
- Ensure you're using HTTPS in production (Google requires it)

## Architecture Overview

```
Authentication Flow
├── Admin (Super Admin)
│   ├── Clicks "Sign in with Google"
│   ├── Redirects to Google login
│   ├── Returns with OAuth token
│   ├── Email verified against VITE_GOOGLE_ADMIN_EMAILS
│   └── Creates admin user session
│
├── Registration (School Management / Teacher)
│   ├── Fill email, password, role, school
│   ├── Submit form
│   ├── Password is hashed with bcryptjs
│   ├── Pending registration created with token
│   ├── Verification email sent with token link
│   ├── User clicks link with token in URL
│   ├── Account is verified and activated
│   └── User is logged in
│
└── Demo Data (Admin only)
    ├── Click "Load Demo Data" in Admin Panel
    ├── Sample schools, teachers, students loaded
    └── Can be used for testing
```

## Files Modified

- `src/components/AuthScreen.tsx` - Main auth UI with tabs
- `src/utils/auth.ts` - Password hashing and validation
- `src/utils/oauth.ts` - Google OAuth helpers
- `src/utils/email.ts` - Email verification system
- `src/types.ts` - Added `emailVerified`, `PendingRegistration`
- `src/initialData.ts` - Demo data now optional
- `.env.example` - Added OAuth configuration vars
- `src/App.tsx` - Integrated GoogleOAuthProvider

## Security Considerations

1. **Passwords**: Hashed with bcryptjs (10 salt rounds)
2. **Email Verification**: Prevents account takeover via registration
3. **Google OAuth**: Offloads authentication to Google
4. **Token Expiry**: Verification tokens expire after 24 hours
5. **Input Sanitization**: Prevents injection attacks
6. **No Plaintext Secrets**: All credentials stored securely

## Next Steps

1. Get Google Client ID from Google Cloud Console
2. Add to `.env.development.local`
3. Test locally
4. Deploy to production with environment variables set
5. Update authorized redirect URIs in Google Console

For questions or issues, check the [v0 documentation](https://v0.dev) or consult the troubleshooting section above.
