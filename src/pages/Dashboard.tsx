import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, LayoutList, Kanban, BarChart3, Network, Users } from "lucide-react";
import { ListView } from "@/components/views/ListView";
import { KanbanView } from "@/components/views/KanbanView";
import { GanttView } from "@/components/views/GanttView";
import { TreeView } from "@/components/views/TreeView";
import { ProjectSelector } from "@/components/ProjectSelector";
import { CreateProjectDialog } from "@/components/dialogs/CreateProjectDialog";
import { useNavigate } from "react-router-dom";

const Dashboard = () => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
                ProjectFlow
              </h1>
              <ProjectSelector 
                selectedProjectId={selectedProjectId}
                onSelectProject={setSelectedProjectId}
              />
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline"
                onClick={() => navigate("/teams")}
                className="gap-2"
              >
                <Users className="h-4 w-4" />
                Teams
              </Button>
              <Button 
                onClick={() => setIsCreateProjectOpen(true)}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                New Project
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {!selectedProjectId ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
            <div className="mb-6">
              <BarChart3 className="h-24 w-24 text-muted-foreground mx-auto mb-4" />
              <h2 className="text-2xl font-semibold mb-2">Welcome to ProjectFlow</h2>
              <p className="text-muted-foreground max-w-md">
                Create your first project or select an existing one to get started with task management
              </p>
            </div>
            <Button onClick={() => setIsCreateProjectOpen(true)} size="lg" className="gap-2">
              <Plus className="h-5 w-5" />
              Create Your First Project
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="list" className="w-full">
            <TabsList className="grid w-full max-w-md grid-cols-4">
              <TabsTrigger value="list" className="gap-2">
                <LayoutList className="h-4 w-4" />
                List
              </TabsTrigger>
              <TabsTrigger value="kanban" className="gap-2">
                <Kanban className="h-4 w-4" />
                Kanban
              </TabsTrigger>
              <TabsTrigger value="gantt" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                Gantt
              </TabsTrigger>
              <TabsTrigger value="tree" className="gap-2">
                <Network className="h-4 w-4" />
                Tree
              </TabsTrigger>
            </TabsList>

            <TabsContent value="list" className="mt-6">
              <ListView projectId={selectedProjectId} />
            </TabsContent>

            <TabsContent value="kanban" className="mt-6">
              <KanbanView projectId={selectedProjectId} />
            </TabsContent>

            <TabsContent value="gantt" className="mt-6">
              <GanttView projectId={selectedProjectId} />
            </TabsContent>

            <TabsContent value="tree" className="mt-6">
              <TreeView projectId={selectedProjectId} />
            </TabsContent>
          </Tabs>
        )}
      </main>

      <CreateProjectDialog 
        open={isCreateProjectOpen}
        onOpenChange={setIsCreateProjectOpen}
        onSuccess={(projectId) => {
          setSelectedProjectId(projectId);
          setIsCreateProjectOpen(false);
        }}
      />
    </div>
  );
};

export default Dashboard;
