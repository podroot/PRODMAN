# Complete Vercel Deployment Guide with Supabase

This guide will help you get your Supabase credentials and deploy to Vercel.

## Step 1: Get Your Supabase Credentials

### 1.1 Go to Supabase Dashboard
1. Visit [https://app.supabase.com](https://app.supabase.com)
2. Sign in or create an account
3. Select your project (or create a new one)

### 1.2 Get Project URL and API Key
1. In your Supabase project, click **Settings** (gear icon in left sidebar)
2. Click **API** in the settings menu
3. You'll see two important values:

   **Project URL:**
   ```
   https://zvclzrzliwsgygadpcgu.supabase.co
   ```
   - Copy the **Project URL** (starts with `https://`)

   **API Keys:**
   - **anon/public key** - This is what you need for `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Copy the **anon public** key (starts with `eyJ...`)

### 1.3 Verify Database Connection
1. Go to **Settings** → **Database**
2. Check that your database is active
3. Note your database password (you may need to reset it if you don't have it)

---

## Step 2: Verify Your Environment Variables

Your app needs these two environment variables:

```env
VITE_SUPABASE_URL=https://zvclzrzliwsgygadpcgu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Important:**
- ✅ Both must start with `VITE_` (required by Vite)
- ✅ Use the **anon/public** key, NOT the service_role key
- ✅ No quotes needed when adding to Vercel

---

## Step 3: Deploy to Vercel

### 3.1 Import Project to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign in with GitHub
3. Click **Add New Project**
4. Find and select: `pranav-sheshendra/infinite-canvas`
5. Click **Import**

### 3.2 Configure Environment Variables
**Before clicking Deploy**, add your environment variables:

1. In the **Environment Variables** section, click **Add**
2. Add first variable:
   - **Name:** `VITE_SUPABASE_URL`
   - **Value:** `https://zvclzrzliwsgygadpcgu.supabase.co` (your actual URL)
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development
   - Click **Add**

3. Add second variable:
   - **Name:** `VITE_SUPABASE_PUBLISHABLE_KEY`
   - **Value:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` (your actual anon key)
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development
   - Click **Add**

### 3.3 Configure Build Settings
Vercel should auto-detect:
- **Framework Preset:** Vite ✅
- **Build Command:** `npm run build` ✅
- **Output Directory:** `dist` ✅
- **Install Command:** `npm install` ✅

If not auto-detected, set them manually.

### 3.4 Deploy
1. Click **Deploy** button
2. Wait 2-3 minutes for build to complete
3. Your app will be live at: `https://infinite-canvas-xxxxx.vercel.app`

---

## Step 4: Verify Deployment

### 4.1 Test Your App
1. Visit your Vercel deployment URL
2. Try to:
   - ✅ Load the login page
   - ✅ Create a user (if admin)
   - ✅ Create a project
   - ✅ Add tasks

### 4.2 Check for Errors
1. Open browser console (F12)
2. Check for any errors
3. If you see connection errors, verify:
   - Environment variables are set correctly
   - Supabase project is active
   - API keys are correct

---

## Step 5: Update Environment Variables Later

If you need to update variables:

1. Go to Vercel → Your Project → **Settings** → **Environment Variables**
2. Click on the variable to edit
3. Update the value
4. Go to **Deployments** → Click **⋯** → **Redeploy**

---

## Troubleshooting

### Build Fails
- ✅ Check that all environment variables are set
- ✅ Verify variable names start with `VITE_`
- ✅ Check build logs in Vercel dashboard

### App Loads But Can't Connect to Database
- ✅ Verify `VITE_SUPABASE_URL` is correct
- ✅ Verify `VITE_SUPABASE_PUBLISHABLE_KEY` is the anon key (not service_role)
- ✅ Check Supabase project is active
- ✅ Check browser console for specific errors

### 401 Unauthorized Errors
- ✅ You're using the wrong API key (should be anon/public, not service_role)
- ✅ Check Supabase project settings → API → anon key

### Database Connection Errors
- ✅ Verify Supabase project is not paused
- ✅ Check database password is set
- ✅ Verify RLS (Row Level Security) policies allow access

---

## Quick Checklist

Before deploying, make sure:

- [ ] Supabase project is created and active
- [ ] You have the Project URL from Settings → API
- [ ] You have the anon/public key from Settings → API
- [ ] Environment variables are added in Vercel
- [ ] Both variables start with `VITE_`
- [ ] Variables are set for Production, Preview, and Development
- [ ] Build settings are correct (Vite, dist output)

---

## Your Supabase Project Info

Based on your config:
- **Project ID:** `zvclzrzliwsgygadpcgu`
- **Project URL:** `https://zvclzrzliwsgygadpcgu.supabase.co`

You just need to get the **anon/public key** from your Supabase dashboard.

---

## Next Steps After Deployment

1. ✅ Test all features
2. ✅ Set up custom domain (optional)
3. ✅ Configure auto-deployments (already set up)
4. ✅ Monitor usage in Supabase dashboard

Your app will automatically deploy on every push to `main` branch! 🚀

