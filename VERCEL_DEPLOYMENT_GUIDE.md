# Vercel Deployment Guide for ProdMan

## Prerequisites
- ✅ Code pushed to GitHub repository: `https://github.com/podroot/ProdMan`
- ✅ Supabase project created and credentials ready

## Step 1: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard (Recommended)

1. **Go to [vercel.com](https://vercel.com)** and sign in with GitHub
2. **Click "Add New Project"**
3. **Import your repository**: Select `podroot/ProdMan`
4. **Configure Project Settings**:
   - **Framework Preset**: Vite (auto-detected)
   - **Root Directory**: `./` (default)
   - **Build Command**: `npm run build` (auto-detected)
   - **Output Directory**: `dist` (auto-detected)
   - **Install Command**: `npm install` (auto-detected)

5. **Add Environment Variables**:
   Click "Environment Variables" and add:
   ```
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
   ```
   
   **Where to find these:**
   - Go to your Supabase project dashboard
   - Settings → API
   - Copy **Project URL** → `VITE_SUPABASE_URL`
   - Copy **anon public** key → `VITE_SUPABASE_PUBLISHABLE_KEY`

6. **Select Environments**:
   - ✅ Production
   - ✅ Preview
   - ✅ Development (optional)

7. **Click "Deploy"**

### Option B: Deploy via Vercel CLI

```bash
# Install Vercel CLI globally
npm install -g vercel

# Login to Vercel
vercel login

# Deploy (from project root)
vercel

# Follow the prompts:
# - Link to existing project? No
# - Project name: prodman (or your choice)
# - Directory: ./
# - Override settings? No

# Add environment variables
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_PUBLISHABLE_KEY

# Deploy to production
vercel --prod
```

## Step 2: Verify Deployment

1. After deployment, Vercel will provide a URL like: `https://prodman.vercel.app`
2. Visit the URL to verify the app is working
3. Test login functionality with your Supabase credentials

## Step 3: Configure Custom Domain (Optional)

1. Go to your project in Vercel dashboard
2. Click **Settings** → **Domains**
3. Add your custom domain
4. Follow DNS configuration instructions

## Step 4: Set Up Automatic Deployments

Vercel automatically deploys:
- **Production**: Every push to `main` branch
- **Preview**: Every push to other branches or pull requests

## Troubleshooting

### Build Fails
- Check that all environment variables are set correctly
- Verify `package.json` has correct build scripts
- Check Vercel build logs for specific errors

### App Shows Blank Page
- Verify environment variables are set in Vercel dashboard
- Check browser console for errors
- Ensure Supabase RLS policies allow public access (for development)

### Database Connection Issues
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are correct
- Check Supabase project is active
- Verify network requests in browser DevTools

## Environment Variables Reference

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Next Steps

1. ✅ Deploy to Vercel
2. ✅ Test the application
3. ✅ Configure custom domain (if needed)
4. ✅ Set up monitoring and analytics
5. ✅ Review and update Supabase RLS policies for production

## Support

- Vercel Docs: https://vercel.com/docs
- Supabase Docs: https://supabase.com/docs

