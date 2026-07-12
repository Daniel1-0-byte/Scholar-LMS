# Production Setup Guide - Scholar LMS

## Overview

This guide walks you through deploying Scholar LMS to production with Google OAuth and email verification. The process takes approximately 30-45 minutes and involves three main components: Google OAuth configuration, email service setup, and deployment.

---

## Phase 1: Google OAuth Production Configuration (10-15 minutes)

### Step 1.1: Update Google Cloud Console

**Location:** https://console.cloud.google.com

1. Open your project in Google Cloud Console
2. Go to **APIs & Services → Credentials**
3. Click on your OAuth 2.0 Web application credential
4. Under "Authorized redirect URIs", add your production domain:
   ```
   https://yourdomain.com/callback
   https://yourdomain.com
   ```
5. Save the changes
6. Copy your **Client ID** (you'll need this in Step 2)

### Step 1.2: Configure Production OAuth in Your App

The app reads OAuth credentials from environment variables. You'll set these in your hosting platform (Vercel, AWS, etc.).

**Environment Variables to Set:**

```
VITE_GOOGLE_CLIENT_ID=your_production_client_id_here
VITE_GOOGLE_ADMIN_EMAILS=admin1@company.com,admin2@company.com,principal@school.edu
```

**Important:** 
- Never commit these to version control
- Use your hosting platform's secrets management
- Keep admin emails updated as staff changes

### Step 1.3: Test OAuth in Staging

Before deploying to production:

1. Deploy code to staging environment
2. Set staging environment variables with production Google Client ID
3. Go to `https://staging.yourdomain.com`
4. Click "Sign in with Google"
5. Verify you can login with an authorized admin email
6. Check browser console for any errors

---

## Phase 2: Email Service Setup (15-20 minutes)

Choose one of these email services. Resend is recommended for simplicity.

### Option A: Resend (Recommended - Simplest)

#### Setup (5 minutes)

1. Go to https://resend.com
2. Sign up for free account
3. Verify your domain (or use @resend.dev for testing)
4. Go to API Keys and create a new key
5. Copy the API key

#### Configuration

Update `src/utils/email.ts`:

```typescript
// Around line 140, replace the mock sendEmail function:

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'noreply@yourdomain.com',
        to,
        subject,
        html,
      }),
    });
    return response.ok;
  } catch (error) {
    console.error('[v0] Failed to send email:', error);
    return false;
  }
}
```

**Environment Variables:**
```
RESEND_API_KEY=your_resend_api_key
```

### Option B: SendGrid

#### Setup (5 minutes)

1. Go to https://sendgrid.com
2. Create account and verify domain
3. Go to Settings → API Keys
4. Create new API key with Mail Send permission
5. Copy the key

#### Configuration

Update `src/utils/email.ts`:

```typescript
async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: to }] }],
        from: { email: 'noreply@yourdomain.com' },
        subject,
        content: [{ type: 'text/html', value: html }],
      }),
    });
    return response.ok;
  } catch (error) {
    console.error('[v0] Failed to send email:', error);
    return false;
  }
}
```

**Environment Variables:**
```
SENDGRID_API_KEY=your_sendgrid_api_key
```

### Option C: AWS SES

#### Setup (10 minutes)

1. Go to AWS Console → SES
2. Verify your domain (DNS records)
3. Create SMTP credentials
4. Move out of sandbox mode (takes 1-2 business days)
5. Copy credentials

#### Configuration

Update `src/utils/email.ts` (use nodemailer's built-in SES transport):

```typescript
import nodemailer from 'nodemailer';

const sesTransport = nodemailer.createTransport({
  host: 'email-smtp.us-east-1.amazonaws.com', // Change region if needed
  port: 587,
  secure: false,
  auth: {
    user: process.env.AWS_SES_USER,
    pass: process.env.AWS_SES_PASSWORD,
  },
});

async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  try {
    await sesTransport.sendMail({
      from: 'noreply@yourdomain.com',
      to,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error('[v0] Failed to send email:', error);
    return false;
  }
}
```

**Environment Variables:**
```
AWS_SES_USER=your_smtp_username
AWS_SES_PASSWORD=your_smtp_password
AWS_SES_REGION=us-east-1
```

---

## Phase 3: Deployment (5-10 minutes)

### Step 3.1: Choose Hosting Platform

Popular options:
- **Vercel** (Recommended - Free tier available, Next.js optimized)
- AWS (EC2, Amplify)
- Heroku
- DigitalOcean
- Google Cloud Run

### Step 3.2: Deploy to Vercel (Example)

1. **Push code to GitHub:**
   ```bash
   git push origin main
   ```

2. **Connect to Vercel:**
   - Go to https://vercel.com
   - Click "New Project"
   - Import your GitHub repository
   - Select main branch

3. **Add Environment Variables:**
   - In Vercel dashboard, go to Settings → Environment Variables
   - Add all required variables:
     ```
     VITE_GOOGLE_CLIENT_ID
     VITE_GOOGLE_ADMIN_EMAILS
     RESEND_API_KEY (or SENDGRID_API_KEY)
     ```
   - Choose which environments (Production/Preview/Development)

4. **Deploy:**
   - Vercel auto-deploys on git push
   - OR manually click "Deploy" button

5. **Get Production URL:**
   - Your app is live at: `https://your-project.vercel.app`

### Step 3.3: Update Google Cloud OAuth URIs

Back in Google Cloud Console:

1. Go to APIs & Services → Credentials
2. Edit your OAuth credential
3. Add authorized redirect URIs:
   ```
   https://your-project.vercel.app
   https://yourdomain.com (if using custom domain)
   ```
4. Save

### Step 3.4: Configure Custom Domain (Optional)

If using a custom domain:

1. In Vercel, go to your project
2. Settings → Domains
3. Add your domain
4. Follow DNS configuration instructions
5. Wait 5-10 minutes for DNS propagation

---

## Phase 4: Testing in Production (10 minutes)

### Step 4.1: Verify OAuth

1. Go to your production URL
2. Click "Sign in with Google"
3. Sign in with an authorized admin email
4. Verify redirect and login works
5. Check browser console for errors

### Step 4.2: Test User Registration

1. Log out or open incognito window
2. Click "Register" tab
3. Fill form:
   - Email: `testuser@example.com`
   - Full Name: `Test User`
   - Password: `SecurePass123`
   - Role: Select a role
   - School: Select a school
4. Click Register
5. Check:
   - Success message appears
   - **Check email service logs** (Resend/SendGrid/AWS)
   - Verification email was sent
6. Find verification link in email service logs
7. Click link to verify email
8. Verify login works after verification

### Step 4.3: Load Demo Data (Optional)

For testing:

1. Log in as admin
2. Look for "Load Demo Data" button in admin panel
3. Click to populate sample schools, teachers, students
4. Verify data appears throughout app

### Step 4.4: Performance Check

```bash
# Check Lighthouse score
# In browser DevTools → Lighthouse → Generate report
# Target: 85+ on Performance, 95+ on Accessibility
```

---

## Phase 5: Security Checklist

Before going public:

### Authentication
- [ ] Google OAuth Client ID configured in production
- [ ] Admin emails list updated with actual admins
- [ ] HTTPS enabled (auto with Vercel)
- [ ] No hardcoded credentials in codebase
- [ ] Environment variables not in git history

### Email
- [ ] Email service API key in environment variables only
- [ ] Sender domain verified in email service
- [ ] Verification emails have correct "from" address
- [ ] Email templates don't expose sensitive data

### Data Security
- [ ] Passwords hashed (bcryptjs) - already configured
- [ ] Input validation enabled - already configured
- [ ] CORS headers configured for your domain only
- [ ] No demo data with sensitive information

### Monitoring
- [ ] Error tracking enabled (optional: Sentry)
- [ ] Email delivery failures logged
- [ ] OAuth failures logged and monitored
- [ ] Regular security updates for dependencies

---

## Phase 6: Post-Deployment Maintenance

### First Month

1. **Monitor daily**
   - Check email delivery rates
   - Monitor OAuth errors
   - Watch for unusual login attempts

2. **Gather feedback**
   - Get feedback from first admin users
   - Fix reported issues quickly
   - Monitor registration completion rates

3. **Update OAuth emails**
   - Add new admins as needed
   - Update VITE_GOOGLE_ADMIN_EMAILS in Vercel

### Ongoing

1. **Monthly security updates**
   ```bash
   pnpm update --latest
   pnpm audit
   ```

2. **Email service monitoring**
   - Check bounce rates
   - Monitor quota usage
   - Keep API key rotated

3. **User support**
   - Help users with registration issues
   - Guide OAuth troubleshooting
   - Password reset procedures

---

## Troubleshooting Production Issues

### Issue: OAuth "redirect_uri_mismatch"

**Solution:**
1. Check exact URL in Google Cloud Console
2. Must match your deployment URL exactly
3. Include https://
4. No trailing slashes

### Issue: Verification emails not arriving

**Solution:**
1. Check email service dashboard for delivery status
2. Verify "from" address is correct in email service
3. Check spam folder
4. Verify user email is correct
5. Check API key hasn't expired

### Issue: Users can't login after registration

**Solution:**
1. Verify email was sent (check email service logs)
2. Verify user clicked verification link
3. Check token hasn't expired (24 hours)
4. Verify browser cookies enabled

### Issue: "Client ID not found" error

**Solution:**
1. Verify VITE_GOOGLE_CLIENT_ID is set in environment
2. Wait 5 minutes after updating environment variables
3. Redeploy if environment variables changed
4. Check spelling of environment variable name

---

## Rollback Plan

If something goes wrong in production:

1. **For code issues:**
   ```bash
   git revert <commit-hash>
   git push origin main
   # Vercel auto-deploys within 1-2 minutes
   ```

2. **For environment variable issues:**
   - Go to Vercel dashboard
   - Fix environment variables
   - Click "Redeploy"

3. **For email service issues:**
   - Temporarily switch to mock email (development only)
   - Fix email service configuration
   - Redeploy with new configuration

---

## Success Indicators

Your production deployment is successful when:

✅ Users can sign in with Google (authorized admins)
✅ Users can register with email/password
✅ Verification emails deliver within 1-2 minutes
✅ Password reset works
✅ Demo data loads without errors
✅ App loads in under 3 seconds
✅ No JavaScript errors in console
✅ Mobile responsive on all devices

---

## Getting Help

If you encounter issues:

1. Check console logs: Browser DevTools → Console
2. Check email service logs: Resend/SendGrid dashboard
3. Check deployment logs: Vercel Dashboard → Deployments
4. Review AUTHENTICATION_SETUP.md for architecture details
5. Review GOOGLE_OAUTH_SETUP.md for OAuth details

---

## Next Steps After Production

1. **Invite first users**
   - Share registration link with team
   - Share USER_REGISTRATION_GUIDE.md

2. **Enable analytics** (optional)
   - Add Google Analytics
   - Track user registration flows
   - Monitor performance

3. **Set up backups** (if using database)
   - LocalStorage is limited to 5-10MB
   - Consider Supabase or similar for production scale

4. **Plan scaling**
   - As users grow, consider database
   - Add real authentication backend
   - Consider microservices

---

## Quick Reference

**Required Environment Variables (Production):**
```
VITE_GOOGLE_CLIENT_ID=xxxxxxxxx
VITE_GOOGLE_ADMIN_EMAILS=admin@example.com
RESEND_API_KEY=re_xxxxx (or equivalent for your email service)
```

**Deployment Commands:**
```bash
# Build for production
pnpm build

# Test production build locally
pnpm preview

# Push to production (with GitHub connected Vercel)
git push origin main
```

**Production URLs After Deployment:**
```
Main app: https://your-project.vercel.app
Google Console: https://console.cloud.google.com
Email Service: https://resend.com (or SendGrid/AWS)
Vercel Dashboard: https://vercel.com/dashboard
```

---

Last Updated: 2026-07-12
Scholar LMS Production Setup Guide
