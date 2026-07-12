# Deployment Checklist - Scholar LMS

Use this checklist to ensure nothing is missed during your production deployment.

---

## Pre-Deployment (Before Pushing Code)

### Code Quality
- [ ] Run TypeScript check: `pnpm tsc --noEmit` (should pass with 0 errors)
- [ ] Run build: `pnpm build` (should complete successfully)
- [ ] Test locally: `pnpm dev` (no crashes on startup)
- [ ] No console errors in browser DevTools
- [ ] No hardcoded credentials in code
- [ ] All `import.meta.env` variables have fallbacks

### Git & Version Control
- [ ] All changes committed: `git status` (should be clean)
- [ ] Code pushed to main branch: `git log --oneline origin/main` (verify latest commit)
- [ ] No uncommitted sensitive data
- [ ] .env files in .gitignore (verify they are not in git)

### Testing
- [ ] Admin OAuth login tested locally
- [ ] User registration tested locally
- [ ] Email verification tested (check console logs)
- [ ] Demo data loading tested
- [ ] All UI pages load without errors
- [ ] Responsive design on mobile (use Chrome DevTools)

---

## Phase 1: Google OAuth Setup

### Google Cloud Console
- [ ] Project created in Google Cloud Console
- [ ] OAuth 2.0 credentials (Web application) created
- [ ] Client ID copied and noted
- [ ] Client Secret saved securely (won't be used, but keep safe)
- [ ] Test staging URL added to authorized redirect URIs
  - Example: `http://localhost:3001`

### Local Testing
- [ ] Created `.env.development.local` with:
  - `VITE_GOOGLE_CLIENT_ID=your_test_client_id`
  - `VITE_GOOGLE_ADMIN_EMAILS=your.email@gmail.com`
- [ ] `pnpm dev` runs without errors
- [ ] Google OAuth button appears on auth screen
- [ ] Can successfully sign in with authorized email
- [ ] Unauthorized email shows error message
- [ ] Redirect after login works correctly

---

## Phase 2: Email Service Selection & Setup

### Choose Service
- [ ] Resend selected (easiest)
  - OR SendGrid selected
  - OR AWS SES selected
  - OR other service selected: ___________

### Resend (if chosen)
- [ ] Account created at https://resend.com
- [ ] Domain verified (or using @resend.dev)
- [ ] API key generated
- [ ] API key saved in secure location (not in git)
- [ ] Test email sent successfully

### SendGrid (if chosen)
- [ ] Account created at https://sendgrid.com
- [ ] Domain verified
- [ ] API key created with Mail Send permission
- [ ] API key saved in secure location

### AWS SES (if chosen)
- [ ] SES enabled in AWS Console
- [ ] Domain verified in SES
- [ ] SMTP credentials created
- [ ] Verified production quota (removed from sandbox if needed)
- [ ] Credentials saved in secure location

### Email Template Testing
- [ ] Updated email.ts with production email service code
- [ ] Tested email sending locally
- [ ] Email appears in production email service
- [ ] Email template displays correctly
- [ ] Verification link is clickable
- [ ] No sensitive data in email

---

## Phase 3: Hosting Setup (Vercel Example)

### Vercel Account
- [ ] Vercel account created (https://vercel.com)
- [ ] GitHub account connected
- [ ] Repository selected/created

### Project Import
- [ ] Project imported into Vercel
- [ ] Main branch selected as default
- [ ] Build settings verified (should auto-detect Next.js or Vite)
- [ ] No build errors in preview

### Environment Variables
- [ ] Added to Vercel → Project Settings → Environment Variables:
  - [ ] `VITE_GOOGLE_CLIENT_ID` (production value)
  - [ ] `VITE_GOOGLE_ADMIN_EMAILS` (production values)
  - [ ] Email service key (RESEND_API_KEY or SENDGRID_API_KEY)
- [ ] Variables set for Production environment
- [ ] Variables do NOT contain leading/trailing spaces
- [ ] Variables do NOT use quotes in values

### Domain Setup (if using custom domain)
- [ ] Domain added to Vercel
- [ ] DNS records configured as shown in Vercel
- [ ] DNS propagation verified (5-15 minutes typically)
- [ ] HTTPS working (automatic with Vercel)

---

## Phase 4: Production Configuration

### Google Cloud Console - Update for Production
- [ ] Google Cloud project still open
- [ ] OAuth credential updated with production URL:
  - [ ] `https://yourdomain.com`
  - [ ] `https://yourdomain.com/callback` (if applicable)
  - [ ] `https://your-project.vercel.app` (Vercel URL)
- [ ] Changes saved
- [ ] **Wait 5-10 minutes** for changes to propagate

### Email Service - Production Setup
- [ ] Production API key created (never reuse test keys)
- [ ] API key added to Vercel environment variables
- [ ] Sender domain verified in email service
- [ ] Email rate limits checked (should be sufficient for your users)
- [ ] Bounce rate monitoring enabled

### First Deployment
- [ ] Committed all email service code changes
- [ ] Pushed to main branch: `git push origin main`
- [ ] **Wait 2-3 minutes** for Vercel deployment
- [ ] Vercel deployment shows "Ready" status
- [ ] Check deployment logs for any errors

---

## Phase 5: Production Testing

### Verify Deployment
- [ ] Visit production URL in browser
- [ ] Page loads completely (no blank screen)
- [ ] No JavaScript errors in console
- [ ] AuthScreen displays correctly

### Test Admin OAuth Login
- [ ] Click "Sign in with Google" button
- [ ] Redirected to Google login
- [ ] Sign in with authorized admin email
- [ ] Redirected back to app successfully
- [ ] Logged in as admin role
- [ ] Logout works
- [ ] Test with unauthorized email (should show error)

### Test User Registration
- [ ] Click "Register" tab
- [ ] Email field accepts valid email
- [ ] Password field accepts strong password (8+, uppercase, number)
- [ ] Password validation shows helpful errors
- [ ] School selection available
- [ ] Submit registration form
- [ ] Success message appears
- [ ] Check email service logs for sent email
- [ ] Verification link visible in email service
- [ ] Click verification link
- [ ] Account activated and logged in
- [ ] User can access dashboard

### Test Edge Cases
- [ ] Try expired verification link (wait 24+ hours or modify token)
- [ ] Try invalid verification link
- [ ] Try duplicate email registration
- [ ] Try weak password
- [ ] Try unmatched passwords
- [ ] Try missing required fields

---

## Phase 6: Security & Performance

### Security Checks
- [ ] HTTPS enabled (should be automatic)
- [ ] Check security headers (optional, but good to have):
  - Use https://securityheaders.com on your URL
  - Verify X-Frame-Options, X-Content-Type-Options present
- [ ] Test with browser privacy mode (delete cookies)
- [ ] Verify session tokens in localStorage are hashed/secure
- [ ] Check that passwords are never in localStorage
- [ ] Verify email verification tokens expire

### Performance Checks
- [ ] Page load time < 3 seconds
- [ ] Lighthouse score in DevTools:
  - Performance: 75+
  - Accessibility: 90+
  - Best Practices: 90+
  - SEO: 90+
- [ ] No large unoptimized images
- [ ] JavaScript bundle size reasonable

### Mobile Testing
- [ ] Test on iOS Safari
- [ ] Test on Android Chrome
- [ ] Responsive layout on small screens
- [ ] Touch interactions work (not just hover)
- [ ] Forms are easy to fill on mobile

---

## Phase 7: Monitoring & Post-Deployment

### Set Up Monitoring
- [ ] Error tracking (optional: connect Sentry)
- [ ] Email delivery monitoring enabled in email service
- [ ] Check email service dashboard for:
  - [ ] Delivery rate (should be 95%+)
  - [ ] Bounce rate (should be < 5%)
  - [ ] Open rate (for future optimization)

### Day 1 After Deploy
- [ ] Check production logs regularly
- [ ] Verify no error emails
- [ ] Test one more registration flow end-to-end
- [ ] Monitor for any unusual activity

### Week 1 After Deploy
- [ ] Review analytics (if enabled)
- [ ] Check error logs and fix any issues
- [ ] Invite first batch of actual users
- [ ] Share USER_REGISTRATION_GUIDE.md with team
- [ ] Get initial feedback

### Ongoing
- [ ] Weekly check of error logs
- [ ] Monthly dependency updates: `pnpm update`
- [ ] Monthly security audit: `pnpm audit`
- [ ] Monitor email service quota usage
- [ ] Rotate API keys every 90 days (security best practice)

---

## Troubleshooting During Deployment

### Build Fails
- [ ] Check Vercel build logs
- [ ] Verify environment variables are set
- [ ] Run `pnpm build` locally to reproduce
- [ ] Check for missing dependencies

### OAuth Not Working
- [ ] Verify Client ID matches Google Console
- [ ] Verify authorized redirect URI matches exactly (including https://)
- [ ] Check browser console for error details
- [ ] Wait 10 minutes for Google changes to propagate

### Emails Not Sending
- [ ] Check email service dashboard for errors
- [ ] Verify API key is correct and not expired
- [ ] Check sender email is verified in email service
- [ ] Check email quota not exceeded
- [ ] Review email service logs for detailed errors

### Users Locked Out
- [ ] Verify email addresses are correct
- [ ] Check if verification token expired (24 hours)
- [ ] Send new verification email
- [ ] Verify email landing in spam folder

---

## Rollback Plan (If Issues Arise)

### For Code Issues
```bash
# Find last working commit
git log --oneline | head -5

# Revert to previous version
git revert <commit-hash>
git push origin main

# Vercel auto-deploys within 1-2 minutes
```

### For Environment Variable Issues
1. Go to Vercel Dashboard
2. Project Settings → Environment Variables
3. Fix the problematic variable
4. Click "Save"
5. Go to Deployments → Redeploy latest commit

### For Email Service Issues
1. Temporarily switch to mock email (dev-only)
2. Fix email service configuration
3. Redeploy with new configuration
4. Test in staging before re-deploying to production

---

## Final Verification

Before declaring deployment complete:

- [ ] Admin can login with Google
- [ ] New users can register
- [ ] Verification emails sent successfully
- [ ] Users can access app after verification
- [ ] Demo data loads without errors
- [ ] No errors in browser console
- [ ] No errors in production logs
- [ ] Mobile layout works correctly
- [ ] All navigation links work
- [ ] Database/localStorage not corrupted

---

## Sign-Off

Deployment Checklist Completed: __________ (Date)

Completed By: __________ (Name)

Notes/Issues: 

---

## Contact Information

For issues during deployment:
- Vercel Support: https://vercel.com/help
- Email Service Support: (check your provider)
- Documentation: See PRODUCTION_SETUP.md

---

Last Updated: 2026-07-12
Scholar LMS Deployment Checklist
