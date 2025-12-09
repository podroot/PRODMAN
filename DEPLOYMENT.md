# Vercel Deployment Guide

## Quick Deploy to Vercel

Your app is ready to deploy! Follow these steps:

### Option 1: Deploy via Vercel Dashboard (Recommended)

1. **Go to [vercel.com](https://vercel.com)** and sign in with GitHub
2. **Click "Add New Project"**
3. **Import your repository**: `pranav-sheshendra/infinite-canvas`
4. **Configure Environment Variables**:
   - Go to Project Settings → Environment Variables
   - Add these variables:
     ```
     VITE_SUPABASE_URL=your_supabase_url
     VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
     ```
5. **Deploy Settings**:
   - Framework Preset: **Vite**
   - Build Command: `npm run build` (auto-detected)
   - Output Directory: `dist` (auto-detected)
   - Install Command: `npm install`
6. **Click "Deploy"**

### Option 2: Deploy via Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login to Vercel
vercel login

# Deploy (from project root)
vercel

# For production deployment
vercel --prod
```

### Environment Variables Required

Make sure to set these in Vercel Dashboard → Settings → Environment Variables:

- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` - Your Supabase anon/public key

### Post-Deployment

After deployment:
1. Your app will be live at: `https://your-project-name.vercel.app`
2. Vercel will automatically deploy on every push to `main` branch
3. You can add a custom domain in Project Settings → Domains

### Troubleshooting

- **Build fails?** Check that all environment variables are set
- **App not loading?** Verify Supabase URL and keys are correct
- **Slow first load?** This is normal - Vercel optimizes subsequent loads

### Performance Tips

- Vercel automatically optimizes your app with:
  - Edge Network (CDN)
  - Automatic HTTPS
  - Serverless Functions (if needed)
  - Automatic deployments on git push

Your app is configured with `vercel.json` for optimal routing and build settings.

