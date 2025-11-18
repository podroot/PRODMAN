# ProjectFlow - Advanced Project Management Tool

A comprehensive project management application inspired by Smartsheet, featuring infinite task hierarchy, multiple views, and full CRUD operations.

## 🚀 Features

### Core Functionality
- **Infinite Task Hierarchy**: Create projects, tasks, subtasks with unlimited nesting levels
- **Progress Tracking**: Automatic progress calculation based on subtask completion
- **Milestones**: Special milestone markers with diamond indicators in Gantt view
- **Full CRUD**: Add, edit, delete projects and tasks with ease

### 4 Powerful Views

1. **List View** 📋
   - Hierarchical task display with expand/collapse
   - Progress bars and assignee badges
   - Quick actions dropdown menu
   - Add subtasks at any level

2. **Kanban Board** 📊
   - 5 stages: Not Started, In Progress, Half Done, Almost Done, Completed
   - Auto-categorization based on progress
   - Visual progress indicators
   - Assignee and date display

3. **Gantt Chart** 📅
   - Timeline visualization with date ranges
   - Color-coded progress bars
   - Diamond markers for milestones
   - Scrollable timeline view

4. **Tree View** 🌳
   - Visual hierarchy with connection lines
   - Expandable task nodes
   - Progress and assignee display
   - Clean card-based layout

### 5 Task Attributes

Every task includes:
- **Assignee**: Person responsible
- **Progress**: 0-100% completion
- **Start Date**: Task beginning
- **End Date**: Task deadline
- **Team**: Associated team

## 🎨 Design

- **Vibrant Color Scheme**: Blue primary, green secondary, orange accents
- **Smooth Animations**: Hover effects, transitions, interactive buttons
- **Responsive Layout**: Works on desktop and mobile
- **Dark Mode Support**: Built-in theme switching
- **Modern UI**: Clean, professional design with Shadcn components

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript
- **Styling**: Tailwind CSS + Shadcn UI
- **State Management**: TanStack Query (React Query)
- **Database**: Lovable Cloud (PostgreSQL via Supabase)
- **Build Tool**: Vite
- **Date Handling**: date-fns
- **Icons**: Lucide React

## 📦 Installation & Setup

### Prerequisites
- Node.js 18+ and npm
- Git

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd <project-folder>
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start development server**
   ```bash
   npm run dev
   ```

4. **Open in browser**
   Navigate to `http://localhost:8080`

### No Additional Setup Required!
The database and backend are already configured via Lovable Cloud. No environment variables or external accounts needed!

## 🎯 How to Use

### Getting Started

1. **Create Your First Project**
   - Click "New Project" button
   - Enter project name and description
   - Project will appear in the selector

2. **Add Tasks**
   - Select a project from the dropdown
   - Click "Add Task" in any view
   - Fill in task details (only name is required)
   - Toggle milestone switch if needed

3. **Create Subtasks**
   - In List view, click the ⋮ menu on any task
   - Select "Add Subtask"
   - Subtasks can have their own subtasks (infinite levels!)

4. **Track Progress**
   - Use the progress slider when creating/editing tasks
   - Progress updates automatically in all views
   - Parent tasks can calculate progress from subtasks

5. **Switch Views**
   - Use the tabs at the top to switch between List, Kanban, Gantt, and Tree views
   - Each view offers unique insights into your project

### Tips & Tricks

- **Milestones**: Use milestones for important deadlines. They show as diamonds in Gantt view and only consider end dates.
- **Assignees**: Add assignee names to track responsibility
- **Teams**: Create teams to group related tasks
- **Dates**: Set start and end dates to visualize timelines in Gantt view
- **Hierarchy**: Use the Tree view to understand complex project structures

## 🗂️ Project Structure

```
src/
├── components/
│   ├── dialogs/
│   │   ├── CreateProjectDialog.tsx    # Project creation modal
│   │   ├── CreateTaskDialog.tsx       # Task creation modal
│   │   └── EditTaskDialog.tsx         # Task editing modal
│   ├── views/
│   │   ├── ListView.tsx               # Hierarchical list view
│   │   ├── KanbanView.tsx             # Kanban board view
│   │   ├── GanttView.tsx              # Timeline Gantt view
│   │   └── TreeView.tsx               # Tree hierarchy view
│   ├── ui/                            # Shadcn UI components
│   └── ProjectSelector.tsx            # Project dropdown selector
├── pages/
│   ├── Dashboard.tsx                  # Main application page
│   └── NotFound.tsx                   # 404 page
├── integrations/
│   └── supabase/                      # Auto-generated Supabase client
└── index.css                          # Design system & theme
```

## 🗄️ Database Schema

### Tables

**projects**
- id (UUID, PK)
- name (TEXT)
- description (TEXT)
- team_id (UUID, FK → teams)
- created_at, updated_at

**tasks**
- id (UUID, PK)
- project_id (UUID, FK → projects)
- parent_id (UUID, FK → tasks, self-referencing)
- name (TEXT)
- description (TEXT)
- assignee (TEXT)
- progress (INTEGER, 0-100)
- start_date (DATE)
- end_date (DATE)
- team_id (UUID, FK → teams)
- is_milestone (BOOLEAN)
- position (INTEGER)
- created_at, updated_at

**teams**
- id (UUID, PK)
- name (TEXT)
- color (TEXT)
- created_at

### Features
- Row Level Security (RLS) enabled
- Automatic timestamp updates via triggers
- Cascade deletes for data integrity
- Indexed foreign keys for performance

## 🎨 Customization

### Colors
Edit `src/index.css` to customize the color scheme:
```css
:root {
  --primary: 217 91% 60%;      /* Blue */
  --secondary: 142 76% 36%;    /* Green */
  --accent: 38 92% 50%;        /* Orange */
  --success: 142 76% 36%;      /* Success green */
  --warning: 38 92% 50%;       /* Warning orange */
  --info: 199 89% 48%;         /* Info blue */
}
```

### Add New Views
Create a new component in `src/components/views/` and add it to the Dashboard tabs.

### Extend Task Attributes
1. Add columns to the `tasks` table via database migration
2. Update the CreateTaskDialog and EditTaskDialog forms
3. Display new attributes in the view components

## 🚀 Deployment

### Via Lovable
1. Click the "Publish" button in Lovable
2. Your app will be deployed automatically
3. Share the generated URL

### Manual Deployment
```bash
npm run build
# Deploy the `dist` folder to your hosting service
```

## 📝 Development Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

## 🐛 Troubleshooting

### Database Issues
- All data persists in Lovable Cloud
- Check the Cloud tab in Lovable to view/edit data
- RLS policies are open for development (restrict in production!)

### Build Errors
```bash
npm install      # Reinstall dependencies
rm -rf node_modules package-lock.json
npm install      # Clean install
```

### Performance
- Task lists are optimized with indexing
- Large datasets (1000+ tasks) may need pagination
- Consider lazy loading for deep hierarchies

## 🔒 Security Notes

⚠️ **Important**: Current RLS policies allow full public access for development. Before production:

1. Implement user authentication
2. Update RLS policies to restrict access by user
3. Add authorization checks in the UI
4. Enable auth in Lovable Cloud settings

## 📚 Learn More

- [React Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com)
- [Shadcn UI](https://ui.shadcn.com)
- [TanStack Query](https://tanstack.com/query)
- [Lovable Documentation](https://docs.lovable.dev)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source and available for personal and commercial use.

## 🎉 Enjoy!

You now have a fully functional project management tool ready to use! Start creating projects, adding tasks, and organizing your work with style.

For questions or issues, refer to the Lovable documentation or check the code comments.

**Happy Project Managing! 🚀**
