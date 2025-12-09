# Supabase Local Development & CI/CD Setup

This guide will help you set up local Supabase development and automated migrations via GitHub Actions.

## Prerequisites

1. **Docker Desktop** - [Download here](https://www.docker.com/products/docker-desktop/)
2. **Node.js** (v18+) - Already installed for this project
3. **Supabase CLI** - We'll install this next

## Step 1: Install Supabase CLI

### Windows (PowerShell)
```powershell
# Using npm (recommended)
npm install -g supabase

# Or using Scoop
scoop bucket add supabase https://github.com/supabase/scoop-bucket.git
scoop install supabase
```

### macOS
```bash
brew install supabase/tap/supabase
```

### Linux
```bash
npm install -g supabase
```

Verify installation:
```bash
supabase --version
```

## Step 2: Start Docker Desktop

Make sure Docker Desktop is running before proceeding.

## Step 3: Initialize Local Supabase (First Time Only)

```bash
# Navigate to project root
cd D:\infinite-canvas

# Initialize Supabase (if not already done)
supabase init

# Start local Supabase instance
supabase start
```

This will:
- Start local PostgreSQL database
- Start local Supabase Studio (dashboard)
- Create local API endpoints
- Apply existing migrations

**Local Supabase URLs:**
- API URL: `http://localhost:54321`
- Studio URL: `http://localhost:54323`
- DB URL: `postgresql://postgres:postgres@localhost:54322/postgres`

## Step 4: Configure Local Environment

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
```

**Note:** The local publishable key is a demo key that works with local Supabase.

## Step 5: Working with Migrations

### Create a New Migration

```bash
# Create a new migration file
supabase migration new add_new_table

# This creates: supabase/migrations/YYYYMMDDHHMMSS_add_new_table.sql
```

### Edit Migration File

Open the created migration file and add your SQL:

```sql
-- Example: Create a new table
CREATE TABLE IF NOT EXISTS example_table (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Apply Migrations Locally

```bash
# Reset local database and apply all migrations
supabase db reset

# Or apply only new migrations
supabase migration up
```

### Check Migration Status

```bash
# List all migrations
supabase migration list

# Check database diff
supabase db diff
```

### Generate Migration from Database Changes

If you made changes directly in Supabase Studio:

```bash
# Generate migration from diff
supabase db diff -f migration_name

# This creates a new migration file with your changes
```

## Step 6: Test Locally

```bash
# Start your app
npm run dev

# Your app will connect to local Supabase
# Visit: http://localhost:8080
```

## Step 7: Stop Local Supabase

```bash
# Stop all local services
supabase stop

# Stop and remove all data
supabase stop --no-backup
```

## GitHub Actions Setup

### Step 1: Get Supabase Credentials

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** (for `SUPABASE_PROJECT_REF`)
   - **Project Reference ID** (found in project settings → General)

### Step 2: Get Database Connection String

1. Go to **Settings** → **Database**
2. Under **Connection string**, select **URI**
3. Copy the connection string
4. Replace `[YOUR-PASSWORD]` with your actual database password
5. Format: `postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`

### Step 3: Get Supabase Access Token

1. Go to [Supabase Account Settings](https://app.supabase.com/account/tokens)
2. Click **Generate new token**
3. Copy the token (you won't see it again!)

### Step 4: Add GitHub Secrets

1. Go to your GitHub repository
2. Navigate to **Settings** → **Secrets and variables** → **Actions**
3. Click **New repository secret**
4. Add these secrets:

| Secret Name | Value | Description |
|------------|-------|-------------|
| `SUPABASE_PROJECT_REF` | `zvclzrzliwsgygadpcgu` | Your project reference ID |
| `SUPABASE_ACCESS_TOKEN` | `your_access_token` | From account settings |
| `SUPABASE_DB_URL` | `postgresql://postgres...` | Full database connection string with password |

### Step 5: Test GitHub Actions

1. Make a change to a migration file or create a new one
2. Commit and push to `main` branch:
   ```bash
   git add supabase/migrations/
   git commit -m "Add new migration"
   git push origin main
   ```
3. Go to **Actions** tab in GitHub
4. Watch the workflow run automatically

## Workflow Features

- ✅ **Automatic deployment** on push to `main` branch
- ✅ **Only runs when migrations change** (efficient)
- ✅ **Manual trigger** available via GitHub Actions UI
- ✅ **Secure credentials** stored in GitHub Secrets
- ✅ **Error handling** with clear status messages

## Troubleshooting

### Docker Issues
```bash
# Check Docker is running
docker ps

# Restart Docker Desktop if needed
```

### Migration Conflicts
```bash
# Check migration status
supabase migration list

# If migrations are out of sync, reset local DB
supabase db reset
```

### GitHub Actions Fails
- Check that all secrets are set correctly
- Verify Supabase project reference ID
- Ensure database password is correct in connection string
- Check Actions logs for specific error messages

## Useful Commands Reference

```bash
# Start local Supabase
supabase start

# Stop local Supabase
supabase stop

# Create new migration
supabase migration new migration_name

# Apply migrations
supabase db reset

# Check database diff
supabase db diff

# Generate migration from diff
supabase db diff -f migration_name

# Link to remote project
supabase link --project-ref your-project-ref

# Push migrations to remote
supabase db push
```

## Next Steps

1. ✅ Install Docker Desktop
2. ✅ Install Supabase CLI
3. ✅ Run `supabase start` locally
4. ✅ Configure GitHub Secrets
5. ✅ Test with a sample migration
6. ✅ Push to trigger GitHub Actions

Your migrations will now deploy automatically! 🚀

