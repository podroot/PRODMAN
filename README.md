# ProdMan - Project Management System

A powerful project management application built with React, TypeScript, Vite, and Supabase.

## Features

- 📊 **Multiple Views**: List, Kanban, Gantt Chart, and Tree Map
- 📥 **Import/Export**: Excel import/export with full project structure
- 🎯 **Task Management**: Hierarchical tasks with subtasks
- 📈 **Progress Tracking**: DMT (Design, Manufacture, Test) progress tracking with automatic color coding
- 👥 **Team Collaboration**: Team and user management
- 🔐 **Authentication**: Secure user authentication
- 🎨 **Modern UI**: Beautiful beige-themed interface with space animations

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- Supabase account (or Docker Desktop for local Supabase)

### Installation

```bash
# Clone the repository
git clone https://github.com/pranav-sheshendra/ProdMan.git
cd ProdMan

# Install dependencies
npm install

# Set up environment variables
# Create a .env file with your Supabase credentials:
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key

# Start development server
npm run dev
```

Visit `http://localhost:5173` to see your app!

## Technologies

- **Frontend**: React 18, TypeScript, Vite
- **UI**: Tailwind CSS, shadcn/ui, Radix UI
- **Backend**: Supabase (PostgreSQL, Auth, Storage)
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router
- **Drag & Drop**: dnd-kit

## Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

## License

MIT License

---

Built with ❤️ for ProdMan
