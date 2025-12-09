# ProjectFlow - Project Management System

A powerful project management application built with React, TypeScript, Vite, and Supabase.

## Features

- 📊 **Multiple Views**: List, Kanban, Gantt Chart, and Tree Map
- 📥 **Import/Export**: Excel import/export with full project structure
- 🎯 **Task Management**: Hierarchical tasks with subtasks
- 📈 **Progress Tracking**: DMT (Design, Manufacture, Test) progress tracking
- 👥 **Team Collaboration**: Team and user management
- 🔐 **Authentication**: Secure user authentication
- 🎨 **Modern UI**: Beautiful, spacious, and captivating interface

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Docker Desktop (for local Supabase)
- Supabase CLI (for database management)

### Installation

```bash
# Clone the repository
git clone https://github.com/pranav-sheshendra/infinite-canvas.git
cd infinite-canvas

# Install dependencies
npm install

# Set up environment variables
# Copy .env.example to .env.local and fill in your Supabase credentials
# See SUPABASE_SETUP.md for detailed instructions

# Start local Supabase (requires Docker)
supabase start

# Start development server
npm run dev
```

Visit `http://localhost:8080` to see your app!

## Local Development with Supabase

See [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for complete instructions on:
- Installing Supabase CLI
- Setting up local Supabase instance
- Working with migrations
- Testing locally

## Deployment

### Vercel Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step Vercel deployment instructions.

### Automated Migrations

This project includes GitHub Actions for automated database migrations:
- Migrations deploy automatically on push to `main` branch
- See `.github/workflows/deploy-migrations.yml` for configuration
- Requires GitHub Secrets setup (see SUPABASE_SETUP.md)

## Project Structure

```
infinite-canvas/
├── src/
│   ├── components/      # React components
│   │   ├── views/       # List, Kanban, Gantt, Tree views
│   │   ├── dialogs/     # Modal dialogs
│   │   └── ui/          # shadcn/ui components
│   ├── pages/           # Page components
│   ├── contexts/        # React contexts
│   └── integrations/    # Supabase client
├── supabase/
│   ├── migrations/      # Database migration files
│   └── config.toml      # Supabase configuration
└── .github/
    └── workflows/       # GitHub Actions workflows
```

## Technologies

- **Frontend**: React 18, TypeScript, Vite
- **UI**: Tailwind CSS, shadcn/ui, Radix UI
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router
- **Drag & Drop**: dnd-kit
- **Charts**: Recharts
- **Date Handling**: date-fns

## Environment Variables

Required environment variables:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
```

For local development, use:
```env
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_PUBLISHABLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0
```

## Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test locally with `supabase start`
5. Commit and push
6. Create a Pull Request

## License

MIT License

## Support

For issues and questions:
- Check [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) for Supabase setup
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment help
- Open an issue on GitHub

---

Built with ❤️ using Lovable.dev
