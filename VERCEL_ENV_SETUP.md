# Vercel Environment Variables Setup Guide

Complete guide for configuring environment variables in Vercel for any backend platform.

## Quick Setup (5 Minutes)

### Step 1: Access Environment Variables
1. Go to [vercel.com](https://vercel.com)
2. Select your project: **infinite-canvas**
3. Click **Settings** (top navigation)
4. Click **Environment Variables** (left sidebar)

### Step 2: Add Variables
For each variable:
1. Click **Add New**
2. Enter **Name** (e.g., `VITE_SUPABASE_URL`)
3. Enter **Value** (your actual value)
4. Select environments:
   - ✅ **Production** (for production deployments)
   - ✅ **Preview** (for pull request previews)
   - ✅ **Development** (optional, for local dev)
5. Click **Save**

### Step 3: Redeploy
After adding variables:
1. Go to **Deployments** tab
2. Find your latest deployment
3. Click **⋯** (three dots menu)
4. Click **Redeploy**
5. Select **Use existing Build Cache** (optional)
6. Click **Redeploy**

---

## Environment Variables by Platform

### Supabase (Current)
```env
VITE_SUPABASE_URL=https://zvclzrzliwsgygadpcgu.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
```

**Where to find:**
- Supabase Dashboard → Your Project → Settings → API

---

### Firebase
```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
```

**Where to find:**
- Firebase Console → Project Settings → General → Your apps

---

### Custom API + Database
```env
VITE_API_ENDPOINT=https://your-api.vercel.app/api
VITE_DATABASE_URL=postgresql://user:password@host:port/db
```

**Where to find:**
- Database: Your database provider dashboard
- API: Your Vercel API routes URL

---

### PlanetScale
```env
VITE_DATABASE_URL=mysql://username:password@host:port/database
VITE_API_ENDPOINT=https://your-app.vercel.app/api
```

**Where to find:**
- PlanetScale Dashboard → Your Database → Connect → Connection strings

---

### Neon
```env
VITE_DATABASE_URL=postgresql://user:password@host/database
VITE_API_ENDPOINT=https://your-app.vercel.app/api
```

**Where to find:**
- Neon Dashboard → Your Project → Connection Details

---

## Important Notes

### ⚠️ Security Best Practices

1. **Never commit `.env` files** - They're in `.gitignore`
2. **Use Vercel Secrets** - Store sensitive data in Vercel, not in code
3. **Different values per environment** - You can set different values for Production/Preview/Development
4. **Rotate keys regularly** - Update credentials periodically

### 🔄 Variable Naming

- **Vite requires `VITE_` prefix** - All frontend variables must start with `VITE_`
- **Case sensitive** - `VITE_API_URL` ≠ `VITE_api_url`
- **No spaces** - Use underscores: `VITE_API_KEY`

### 📝 Example Variable Names

✅ **Correct:**
```
VITE_SUPABASE_URL
VITE_API_ENDPOINT
VITE_FIREBASE_API_KEY
```

❌ **Wrong:**
```
SUPABASE_URL (missing VITE_ prefix)
VITE_API URL (has space)
vite_api_key (wrong case)
```

---

## Testing Environment Variables

### Check in Browser Console
```javascript
// In browser console (after deployment)
console.log(import.meta.env.VITE_SUPABASE_URL);
```

### Check in Code
```typescript
// In your component
const apiUrl = import.meta.env.VITE_API_ENDPOINT;
console.log('API URL:', apiUrl);
```

---

## Troubleshooting

### Variables Not Working?

1. **Check prefix** - Must start with `VITE_`
2. **Redeploy** - Variables only load on new deployments
3. **Check spelling** - Exact match required
4. **Check environment** - Make sure variable is set for correct environment

### Variables Not Updating?

1. **Redeploy** - Old deployments use old variables
2. **Clear cache** - Try redeploying without cache
3. **Check value** - Verify the value in Vercel dashboard

### Build Fails?

1. **Check required variables** - All required vars must be set
2. **Check format** - No quotes needed in Vercel (adds them automatically)
3. **Check logs** - View build logs for specific errors

---

## Quick Reference

| Action | Location |
|--------|----------|
| Add Variable | Settings → Environment Variables → Add New |
| Edit Variable | Settings → Environment Variables → Click variable → Edit |
| Delete Variable | Settings → Environment Variables → Click variable → Delete |
| View Variables | Settings → Environment Variables |
| Redeploy | Deployments → ⋯ → Redeploy |

---

## Pro Tips

1. **Use different values per environment**
   - Production: Real production database
   - Preview: Test/staging database
   - Development: Local database

2. **Group related variables**
   - Use consistent naming: `VITE_SUPABASE_*`, `VITE_FIREBASE_*`

3. **Document your variables**
   - Keep a list in your README or docs
   - Note which are required vs optional

4. **Test after changes**
   - Always test after adding/updating variables
   - Check both production and preview deployments

---

Your app is ready! Just add your environment variables in Vercel and redeploy. 🚀

