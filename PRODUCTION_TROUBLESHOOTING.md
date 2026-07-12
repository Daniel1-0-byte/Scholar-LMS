# Production Troubleshooting Guide

This guide covers common issues that arise during production deployment and how to fix them.

---

## OAuth Issues

### Problem: "redirect_uri_mismatch" Error

**When it happens:** User clicks "Sign in with Google" and gets error about redirect URI not matching.

**Cause:** Google OAuth Client ID is configured for different URLs than what's being used.

**Solution:**

1. **Check your production URL:**
   - If using Vercel: `https://your-project.vercel.app`
   - If using custom domain: `https://yourdomain.com`

2. **Update Google Cloud Console:**
   - Go to https://console.cloud.google.com
   - Select your project
   - APIs & Services → Credentials
   - Click on your OAuth credential
   - Under "Authorized redirect URIs", add:
     ```
     https://yourdomain.com
     https://yourdomain.com/
     https://your-project.vercel.app
     https://your-project.vercel.app/
     ```
   - Save changes

3. **Wait 5-10 minutes** for changes to propagate

4. **Clear browser cache:**
   ```
   Ctrl+Shift+Delete (Windows)
   Cmd+Shift+Delete (Mac)
   ```

5. **Test again**

**If still not working:**
- Check that `VITE_GOOGLE_CLIENT_ID` matches the credentials in Google Console
- Verify no extra spaces in environment variable
- Try incognito window (no browser cache)

---

### Problem: "Failed to Load Client Configuration"

**When it happens:** OAuth button shows but error on click

**Cause:** Client ID missing or invalid

**Solution:**

1. **Verify environment variable is set:**
   - In Vercel: Settings → Environment Variables
   - Check `VITE_GOOGLE_CLIENT_ID` exists
   - Verify it's not empty
   - Check for extra spaces (even leading/trailing)

2. **Verify it's set for Production environment:**
   - In Vercel: Each env var has environment selectors
   - Ensure "Production" is selected

3. **Redeploy:**
   - Go to Deployments
   - Click "Redeploy" on latest deployment
   - Wait for deployment to complete
   - Test again

4. **Check browser console:**
   - Open DevTools → Console
   - Look for `[v0]` messages with Google Client ID
   - Should show the Client ID value

**If still not working:**
- Generate new OAuth credentials in Google Cloud
- Copy new Client ID and update in Vercel
- Redeploy

---

### Problem: "Unauthorized Email" or Can't Login

**When it happens:** Google OAuth works but login fails with unauthorized email message

**Cause:** Email not in authorized admin list

**Solution:**

1. **Check authorized emails:**
   - Verify your email is in `VITE_GOOGLE_ADMIN_EMAILS`
   - Should be comma-separated: `admin1@company.com,admin2@company.com`

2. **Update authorized emails:**
   - In Vercel: Settings → Environment Variables
   - Edit `VITE_GOOGLE_ADMIN_EMAILS`
   - Add your email
   - Save

3. **Redeploy:**
   - Go to Deployments → Redeploy
   - Wait 1-2 minutes

4. **Test:**
   - Sign out
   - Try signing in again

**To add more admins later:**
- Update `VITE_GOOGLE_ADMIN_EMAILS` with comma-separated list
- Redeploy
- New admins can login immediately after redeploy

---

## Email Verification Issues

### Problem: "Verification Email Not Received"

**When it happens:** User registers but never receives verification email

**Cause:** Multiple possible causes

**Step 1: Check Email Service Dashboard**

**For Resend:**
- Go to https://resend.com → Emails
- Look for sent emails
- Check status (should be "sent" or "delivered")
- Check "from" address is correct

**For SendGrid:**
- Go to Mail Send → Activity
- Look for email to user's address
- Check delivery status

**For AWS SES:**
- Go to AWS Console → SES → Sent
- Look for email
- Check status

**Step 2: If email service shows sent but user didn't receive:**

1. **Check spam folder** - Most common issue
2. **Verify sender email** - Check it matches verified domain in email service
3. **Check recipient email** - User might have typo

**Step 3: If email service shows error:**

1. **Check API key:**
   - Verify it's valid in email service dashboard
   - Not expired or revoked
   - Has correct permissions

2. **Check sender domain:**
   - Verify domain is fully verified in email service
   - Check DNS records (for SendGrid/SES)
   - May take 24-48 hours for full verification

3. **Check quota:**
   - Resend: Free tier 100/day
   - SendGrid: Check plan limits
   - AWS SES: Check quota in console

**Step 4: Temporary workaround:**

During debugging, check email service logs directly:

1. Get verification token from email service logs
2. Manually construct verification URL:
   ```
   https://yourdomain.com/verify?token=XXXXX
   ```
3. Share with user for testing
4. Fix email service and try again

---

### Problem: "Invalid Verification Token" Error

**When it happens:** User clicks verification link but gets error

**Cause:** Token expired or invalid

**Solution:**

1. **Check token expiration:** Tokens valid for 24 hours only
   - If user waited > 24 hours, need new link
   - Send new registration/verification email

2. **Check if token was corrupted:**
   - Verify link wasn't shortened/modified
   - Check URL bar shows full token
   - Look for "&" instead of proper URL encoding

3. **Resend verification email:**
   - Have user register again
   - Use different email if same one keeps failing
   - Test with your own email first

4. **Check logs:**
   - Browser console → Look for token errors
   - Production logs → Check email service logs

---

### Problem: "Email Already Registered"

**When it happens:** User tries to register with email that already exists

**Cause:** Email already has account

**Solution:**

1. **Suggest password reset:**
   - If they forgot password: "Try logging in with Google OAuth"
   - If they remember: "Sign in with existing account"

2. **Use different email:**
   - Register with different email address
   - Verify that email

3. **Delete old account (if needed):**
   - Currently manual (localStorage based)
   - Open browser DevTools → Application → Local Storage
   - Find `scholar_auth_users`
   - Edit JSON to remove old user
   - Save
   - Try registering again

**Future improvement:** Add password reset functionality

---

## Performance Issues

### Problem: "App Loads Slowly" or "Takes > 3 seconds"

**When it happens:** Users report slow loading

**Cause:** Multiple possible causes

**Step 1: Check build size:**

```bash
# On your local machine
pnpm build

# Check size
du -sh dist/
```

Should be < 500KB. If larger:
- Check for unnecessary dependencies
- Remove unused code
- Check for large images

**Step 2: Verify CDN performance:**

- Vercel auto-optimizes with CDN
- Check that files are being served from CDN (look at response headers)
- May need to clear Vercel cache

**Step 3: Check Third-party Scripts:**

- If added Google Analytics or similar, disable temporarily
- Check if email service API calls are blocking
- Verify OAuth library isn't causing delays

**Step 4: Monitor in browser:**

1. Open DevTools → Network tab
2. Reload page
3. Look at each request:
   - HTML: Should be < 100ms
   - JavaScript: Should be < 500ms total
   - CSS: Should be < 100ms
   - Images: Should be < 200ms each

**If JavaScript is slow:**
- Check for missing `.env` variables (causes retries)
- Look for console errors that might be causing delays

---

### Problem: "High Memory Usage" or "App Crashes"

**When it happens:** App becomes unresponsive or crashes

**Cause:** Memory leak or too much data

**Solution:**

1. **Check localStorage size:**
   ```javascript
   // In browser console
   Object.keys(localStorage).reduce((sum, key) => {
     return sum + localStorage[key].length;
   }, 0) / 1024 / 1024 // Size in MB
   ```
   Should be < 5MB. If more:
   - Clear old demo data
   - Limit grade records stored
   - Limit attendance records stored

2. **Check for memory leaks:**
   - Look for event listeners not being removed
   - Check for setInterval/setTimeout without cleanup
   - Verify useEffect cleanup functions exist

3. **Restart app:**
   - Refresh browser page
   - Clear localStorage if corrupted:
     ```javascript
     localStorage.clear()
     location.reload()
     ```

4. **Monitor with DevTools:**
   - Open Performance tab
   - Start recording
   - Perform actions (register, login, etc.)
   - Check for growing memory heap (red flags)

---

## Database/Storage Issues

### Problem: "Data Lost After Refresh"

**When it happens:** User adds data, refreshes, and it's gone

**Cause:** Data not saved to localStorage properly

**Solution:**

1. **Check for errors:**
   - Open DevTools → Console
   - Look for red errors about localStorage
   - Note error messages

2. **Verify localStorage is enabled:**
   ```javascript
   // In console
   try {
     localStorage.setItem('test', 'test');
     localStorage.removeItem('test');
     console.log('localStorage works');
   } catch(e) {
     console.log('localStorage disabled:', e);
   }
   ```

3. **Check storage quota:**
   - Most browsers: 5-10MB per domain
   - If hitting limit, data won't save
   - Current app should use < 1MB

4. **Clear and restart:**
   - Clear localStorage: `localStorage.clear()`
   - Refresh page: `F5` or `Cmd+R`
   - Log back in
   - Try again

**Long-term solution:** Consider migrating to database (Supabase, Neon) for production scale

---

## Security Issues

### Problem: "Suspicious Login Activity" or "Unauthorized Access"

**When it happens:** Someone else's account appears logged in

**Cause:** Compromised credentials or session hijacking

**Solution:**

1. **For affected user:**
   - Clear browser cache
   - Log out: `localStorage.clear()` then refresh
   - Don't share verification email links

2. **Prevent in future:**
   - Use HTTPS only (automatic with Vercel)
   - Educate users about phishing
   - Never share verification links

3. **If credentials compromised:**
   - No current password reset - guide them to register new account with different email
   - Consider adding password reset feature

### Problem: "CORS Errors" or "API Blocked"

**When it happens:** Requests to email service or OAuth fail silently

**Cause:** CORS policy violation

**Solution:**

1. **For OAuth:**
   - CORS not needed (Google handles this)
   - Check Client ID is correct

2. **For Email Service:**
   - Check if requests are being blocked
   - Verify API key in headers is correct
   - Some email services require Origin header

3. **Check browser console:**
   - Look for "CORS policy" errors
   - Check affected request method (POST, GET, etc.)

4. **Verify endpoint URL:**
   - SendGrid: `https://api.sendgrid.com/v3/mail/send`
   - Resend: `https://api.resend.com/emails`
   - AWS SES: Use nodemailer (no CORS)

---

## Deployment Issues

### Problem: "Vercel Deployment Failed"

**When it happens:** Push to main but deployment shows error

**Solution:**

1. **Check build logs:**
   - In Vercel: Deployments → Click failed deployment → Logs
   - Look for red error messages
   - Common: Missing environment variables, dependency errors

2. **Fix common errors:**

   **"Cannot find module":**
   - Run `pnpm install` locally
   - Verify all imports exist
   - Check for typos

   **"Environment variable not found":**
   - Verify env var name spelling
   - Check it's set in Vercel Settings
   - Verify correct environment (Production vs Preview)

   **"TypeScript errors":**
   - Run `pnpm tsc --noEmit` locally
   - Fix errors
   - Commit and push again

3. **Redeploy manually:**
   - In Vercel: Deployments
   - Click "Redeploy" on previous good deployment
   - Fix issues locally
   - Push again

4. **Check git history:**
   ```bash
   git log --oneline | head -5
   ```
   - Verify latest commit is what you expect
   - If needed, revert: `git revert <hash>`

---

### Problem: "Environment Variables Not Updating"

**When it happens:** Changed env var but app still shows old value

**Cause:** Vercel caches at deployment time

**Solution:**

1. **Add environment variable:**
   - In Vercel: Settings → Environment Variables
   - Add or edit variable
   - Click Save

2. **Redeploy:**
   - Go to Deployments
   - Click "Redeploy"
   - Choose latest deployment
   - Click "Redeploy"
   - Wait 1-2 minutes

3. **Verify:**
   - Go to production URL
   - Refresh browser (Ctrl+Shift+R for hard refresh)
   - Test feature depending on env var

---

## Getting Help

### Check These First

1. **Console Logs:** `[v0]` prefixed messages have helpful info
2. **Production Logs:** Vercel dashboard → Logs
3. **Email Service Logs:** Resend/SendGrid/AWS dashboard
4. **Browser DevTools:** Console, Network, Application tabs

### Common Debug Steps

1. Try in incognito window (no browser cache)
2. Clear localStorage: `localStorage.clear()`
3. Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
4. Check environment variables in Vercel
5. Verify DNS pointing to Vercel (if custom domain)
6. Wait 5-10 minutes (DNS/propagation delays)

### Escalation

If you can't fix an issue:

1. **Collect information:**
   - Error message (exact text)
   - Screenshot
   - Steps to reproduce
   - Browser console logs
   - Email service dashboard screenshot (if relevant)

2. **Check support channels:**
   - Vercel: https://vercel.com/help
   - Email service support
   - GitHub Issues (if code-related)

3. **Provide detailed report:**
   - What were you doing?
   - What happened?
   - What should have happened?
   - Any error messages?

---

Last Updated: 2026-07-12
Scholar LMS Production Troubleshooting Guide
