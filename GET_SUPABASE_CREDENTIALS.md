# How to Get Your Supabase Credentials for Vercel

Follow these steps to get your Supabase environment variables.

## Step-by-Step Guide

### Step 1: Access Supabase Dashboard

1. Go to [https://app.supabase.com](https://app.supabase.com)
2. Sign in with your account
3. Select your project (or create a new one if needed)

### Step 2: Get Project URL

1. In your Supabase project dashboard, click **Settings** (⚙️ icon in left sidebar)
2. Click **API** in the settings menu
3. Find **Project URL** section
4. Copy the URL - it looks like:
   ```
   https://zvclzrzliwsgygadpcgu.supabase.co
   ```
5. This is your `VITE_SUPABASE_URL` value

### Step 3: Get API Key (Anon/Public Key)

1. Still in **Settings** → **API**
2. Scroll down to **Project API keys** section
3. Find the **anon public** key (NOT the service_role key!)
4. Click the **eye icon** to reveal it
5. Click **Copy** to copy the key
6. It looks like:
   ```
   eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
   ```
7. This is your `VITE_SUPABASE_PUBLISHABLE_KEY` value

### Step 4: Verify Your Database

1. Go to **Settings** → **Database**
2. Make sure your database is **Active** (not paused)
3. If paused, click **Resume** to activate it

---

## Your Environment Variables

After getting the values, you'll have:

```env
VITE_SUPABASE_URL=https://zvclzrzliwsgygadpcgu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Add to Vercel

### Option 1: During Initial Deployment

1. When importing project to Vercel
2. In the **Environment Variables** section
3. Add both variables before clicking Deploy

### Option 2: After Deployment

1. Go to Vercel → Your Project
2. **Settings** → **Environment Variables**
3. Click **Add New**
4. Add each variable:
   - Name: `VITE_SUPABASE_URL`
   - Value: `https://zvclzrzliwsgygadpcgu.supabase.co`
   - Environments: ✅ Production, ✅ Preview, ✅ Development
5. Repeat for `VITE_SUPABASE_PUBLISHABLE_KEY`
6. Go to **Deployments** → **Redeploy**

---

## Important Notes

### ⚠️ Security

- ✅ Use the **anon/public** key (safe for frontend)
- ❌ Never use the **service_role** key (backend only, very powerful)
- ✅ The anon key is safe to expose in frontend code
- ✅ It's protected by Row Level Security (RLS) policies

### ✅ Verification

After adding variables in Vercel:
1. Redeploy your app
2. Open the deployed URL
3. Check browser console (F12)
4. You should see: `✅ Supabase connected successfully!`
5. If you see errors, double-check your values

---

## Troubleshooting

### "Missing VITE_SUPABASE_URL" Error

- ✅ Variable not set in Vercel
- ✅ Variable name is wrong (must be exactly `VITE_SUPABASE_URL`)
- ✅ Variable not set for the correct environment (Production/Preview)

### "Missing VITE_SUPABASE_PUBLISHABLE_KEY" Error

- ✅ Variable not set in Vercel
- ✅ You used service_role key instead of anon key
- ✅ Variable name is wrong (must be exactly `VITE_SUPABASE_PUBLISHABLE_KEY`)

### Connection Errors

- ✅ Check Supabase project is not paused
- ✅ Verify URL is correct (no typos)
- ✅ Verify anon key is correct (full key, not truncated)
- ✅ Check browser console for specific error messages

---

## Quick Reference

| Variable Name | Where to Find | Example Value |
|--------------|---------------|---------------|
| `VITE_SUPABASE_URL` | Settings → API → Project URL | `https://xxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Settings → API → anon public | `eyJhbGciOiJIUzI1NiIs...` |

---

## Next Steps

1. ✅ Get your credentials from Supabase
2. ✅ Add them to Vercel environment variables
3. ✅ Deploy or redeploy your app
4. ✅ Test the connection
5. ✅ Verify everything works!

Your app is ready to deploy! 🚀

