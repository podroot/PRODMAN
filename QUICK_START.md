# 🚀 Quick Start - Deploy to Vercel in 5 Minutes

## Prerequisites Checklist

- [x] ✅ Code is pushed to GitHub (`pranav-sheshendra/infinite-canvas`)
- [ ] ⏳ Get Supabase credentials (2 minutes)
- [ ] ⏳ Deploy to Vercel (3 minutes)

---

## Step 1: Get Supabase Credentials (2 min)

1. Go to [app.supabase.com](https://app.supabase.com) → Your Project
2. **Settings** → **API**
3. Copy these two values:

   **Project URL:**
   ```
   https://zvclzrzliwsgygadpcgu.supabase.co
   ```

   **Anon Public Key:**
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (long string)
   ```

📖 **Detailed guide:** See [GET_SUPABASE_CREDENTIALS.md](./GET_SUPABASE_CREDENTIALS.md)

---

## Step 2: Deploy to Vercel (3 min)

1. Go to [vercel.com](https://vercel.com) → Sign in with GitHub
2. Click **Add New Project**
3. Import: `pranav-sheshendra/infinite-canvas`
4. **Add Environment Variables** (before deploying):

   **Variable 1:**
   - Name: `VITE_SUPABASE_URL`
   - Value: `https://zvclzrzliwsgygadpcgu.supabase.co` (your URL)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

   **Variable 2:**
   - Name: `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Value: `eyJhbGciOiJIUzI1NiIs...` (your anon key)
   - Environments: ✅ Production, ✅ Preview, ✅ Development

5. Click **Deploy**
6. Wait 2-3 minutes
7. Your app is live! 🎉

📖 **Detailed guide:** See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md)

---

## Step 3: Verify It Works

1. Visit your Vercel URL (e.g., `https://infinite-canvas-xxxxx.vercel.app`)
2. Open browser console (F12)
3. You should see: `✅ Supabase connected successfully!`
4. Test the app:
   - Login page loads
   - Can create projects
   - Can add tasks

---

## Your Environment Variables Summary

```env
VITE_SUPABASE_URL=https://zvclzrzliwsgygadpcgu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
```

**Important:**
- ✅ Both must start with `VITE_`
- ✅ Use **anon/public** key (NOT service_role)
- ✅ No quotes needed in Vercel

---

## Troubleshooting

### Build Fails
- Check environment variables are set
- Verify variable names are exact: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

### App Loads But Shows Errors
- Check browser console for specific errors
- Verify Supabase project is active (not paused)
- Double-check environment variable values

### Connection Errors
- Verify you're using the **anon/public** key (not service_role)
- Check Supabase project is not paused
- Verify URL has no typos

---

## What Happens Next?

✅ **Auto-deployments:** Every push to `main` branch automatically deploys
✅ **Preview deployments:** Pull requests get preview URLs
✅ **Production:** Your main branch is always live

---

## Need More Help?

- 📖 **Supabase Setup:** [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)
- 📖 **Get Credentials:** [GET_SUPABASE_CREDENTIALS.md](./GET_SUPABASE_CREDENTIALS.md)
- 📖 **Vercel Deployment:** [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md)
- 📖 **Alternative Backends:** [ALTERNATIVE_BACKENDS.md](./ALTERNATIVE_BACKENDS.md)
- 📖 **Environment Variables:** [VERCEL_ENV_SETUP.md](./VERCEL_ENV_SETUP.md)

---

**You're all set! Just get your Supabase credentials and deploy! 🚀**

