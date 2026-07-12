# START HERE - Production Deployment Guide

Welcome! You're ready to deploy Scholar LMS to production. This document will guide you through the process.

## What You Need (5 minutes to gather)

Before starting, gather these items:

1. **Google Cloud Project** (free)
   - Go to https://console.cloud.google.com
   - Create new project or select existing
   - Keep tab open

2. **Email Service Account** (choose one)
   - **Resend** (recommended): https://resend.com
   - **SendGrid**: https://sendgrid.com
   - **AWS SES**: Already in your AWS account
   - Keep tab open

3. **GitHub Account** (you already have this)
   - Your Scholar LMS repository
   - Should be connected to Vercel

4. **Vercel Account** (free, takes 2 minutes)
   - Go to https://vercel.com
   - Sign up with GitHub

That's it! You're ready.

---

## The 5-Step Process (30-45 minutes total)

### Step 1: Get Google OAuth Credentials (10 min)

1. In Google Cloud Console tab:
   - Select your project
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth 2.0 Web Application"

2. Configure the credential:
   - Name it: "Scholar LMS"
   - Authorized redirect URIs (add all of these):
     ```
     http://localhost:3001
     https://yourdomain.com
     https://your-project.vercel.app
     ```
   - Click "Create"

3. Save your Client ID:
   - Copy the "Client ID" value
   - Paste into a text file temporarily
   - Example: `123456789.apps.googleusercontent.com`

4. Note your admin email(s):
   - Which email(s) should have admin access?
   - Example: `admin@yourcompany.com`

✓ **Step 1 Complete**

---

### Step 2: Set Up Email Service (5-15 minutes)

**Recommended: Resend** (takes 5 min)

1. Go to https://resend.com
2. Click "Sign Up"
3. Create account
4. Go to "API Keys"
5. Copy your API key
6. Paste into your text file temporarily

**Alternative: SendGrid** (takes 10 min)

1. Go to https://sendgrid.com
2. Sign up
3. Verify your domain (follow instructions)
4. Go to Settings → API Keys
5. Create new key
6. Copy and save

**Alternative: AWS SES** (takes 15 min)

1. Go to AWS Console
2. Search for "SES"
3. Verify domain (DNS records)
4. Create SMTP credentials
5. Save credentials

✓ **Step 2 Complete**

---

### Step 3: Set Up Vercel (5 minutes)

1. Go to https://vercel.com
2. Click "Sign Up"
3. Choose "GitHub" and authorize
4. Authorize Vercel to access GitHub

5. Click "New Project"
6. Select your Scholar LMS repository
7. Select "main" branch
8. Click "Import"

**Wait for Vercel to configure** (1-2 minutes)

✓ **Step 3 Complete**

---

### Step 4: Add Environment Variables (5 minutes)

In Vercel dashboard (while project is importing):

1. You'll see "Environment Variables" section
2. Add these three variables:

**Variable 1:**
```
Name: VITE_GOOGLE_CLIENT_ID
Value: [Your Google Client ID from Step 1]
```

**Variable 2:**
```
Name: VITE_GOOGLE_ADMIN_EMAILS
Value: admin@yourcompany.com,other.admin@company.com
```

**Variable 3 (Choose One):**

If using Resend:
```
Name: RESEND_API_KEY
Value: [Your Resend API key from Step 2]
```

If using SendGrid:
```
Name: SENDGRID_API_KEY
Value: [Your SendGrid API key from Step 2]
```

If using AWS SES:
```
Name: AWS_SES_USER
Value: [Your SES SMTP username]

Name: AWS_SES_PASSWORD
Value: [Your SES SMTP password]
```

3. For each variable, select "Production"
4. Click "Save"

✓ **Step 4 Complete**

---

### Step 5: Deploy & Test (10 minutes)

**Vercel Auto-Deploys:**
- Click "Deploy" button (or Vercel auto-deploys)
- Wait 2-3 minutes for deployment
- Check for green "Ready" status

**Test It:**

1. Click your project name in Vercel
2. Copy the production URL (like `https://scholar-lms-tau.vercel.app`)
3. Open URL in browser
4. Click "Sign in with Google"
5. Sign in with your admin email from Step 1
6. You should see the admin dashboard

**Test Email Registration:**

1. Click "Register" tab
2. Fill out form:
   - Email: test@example.com
   - Full Name: Test User
   - Password: TestPass123 (must have uppercase + number)
   - Role: Teacher
   - School: Any school listed
3. Click Register
4. Go to your email service dashboard (Resend/SendGrid)
5. Find the verification email
6. Click verification link in email
7. Should automatically login to app

✓ **Step 5 Complete - You're Live! 🎉**

---

## Troubleshooting Quick Fixes

### "Can't sign in with Google"
- Check Google Cloud Console → OAuth credential → Authorized redirect URIs
- Your Vercel URL must be in the list
- Wait 5-10 minutes for Google to process
- Hard refresh browser: `Ctrl+Shift+R`

### "Can't see verification email"
- Check email service dashboard (Resend/SendGrid)
- Look in email spam folder
- Make sure sender email is verified in email service

### "Environment variables not working"
- Check spelling is EXACT (case-sensitive)
- No extra spaces in values
- Variables set to "Production" environment
- Redeploy after adding variables

### Need more help?
- See `PRODUCTION_TROUBLESHOOTING.md` for detailed solutions
- Check `PRODUCTION_SETUP.md` for complete reference

---

## What Happens Now?

Your production app:
- **Is live** at your Vercel URL (or custom domain)
- **Can auto-redeploy** when you push to main branch
- **Uses SSL/HTTPS** automatically
- **Has monitoring** through Vercel dashboard

To add more admins later:
1. Update `VITE_GOOGLE_ADMIN_EMAILS` in Vercel Settings
2. Redeploy
3. New admins can login immediately

---

## Documentation Reference

For detailed information, read:

1. **PRODUCTION_SETUP.md** (524 lines)
   - Complete 6-phase guide
   - All options explained
   - Performance testing

2. **DEPLOYMENT_CHECKLIST.md** (350 lines)
   - Pre-deployment checklist
   - Phase-by-phase verification
   - Sign-off template

3. **PRODUCTION_TROUBLESHOOTING.md** (542 lines)
   - Common issues and solutions
   - Debug procedures
   - Emergency fixes

4. **AUTHENTICATION_SETUP.md** (404 lines)
   - How the auth system works
   - Architecture overview

---

## Next Steps After Launch

**Day 1:**
- Monitor for errors
- Test all features
- Verify emails are sending

**Week 1:**
- Invite first users
- Share `USER_REGISTRATION_GUIDE.md` with team
- Gather feedback

**Month 1:**
- Add more admins as needed
- Monitor email delivery rates
- Plan next features

---

## One More Thing

Your app stores data in browser localStorage (5-10MB capacity). For production scale:
- Consider migrating to Supabase or Neon
- Add automatic backups
- Set up error tracking (Sentry)

But for now, you're ready to launch!

---

## Questions?

- Check the troubleshooting guides above
- Review PRODUCTION_SETUP.md for detailed information
- Contact Vercel support: https://vercel.com/help

---

**You've got this! 🚀**

Your Scholar LMS is production-ready. Follow the 5 steps above to go live in 30-45 minutes.

---

Last Updated: 2026-07-12
Scholar LMS Production Deployment
