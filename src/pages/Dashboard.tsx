import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, LayoutList, Kanban, BarChart3, Network, Users, LogOut, Shield, Download, Upload } from "lucide-react";
import { ListView } from "@/components/views/ListView";
import { KanbanView } from "@/components/views/KanbanView";
import { GanttView } from "@/components/views/GanttView";
import { TreeView } from "@/components/views/TreeView";
import { ProjectSelector } from "@/components/ProjectSelector";
import { CreateProjectDialog } from "@/components/dialogs/CreateProjectDialog";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

const Dashboard = () => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleExport = async () => {
    if (!selectedProjectId) {
      toast({ title: "Please select a project first", variant: "destructive" });
      return;
    }

    try {
      const { data: project } = await supabase
        .from("projects")
        .select("*")
        .eq("id", selectedProjectId)
        .single();

      const { data: tasks } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", selectedProjectId);

      const exportData = {
        project,
        tasks,
        exportedAt: new Date().toISOString(),
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${project?.name || "project"}-export.json`;
      a.click();
      toast({ title: "Project exported successfully" });
    } catch (error) {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e: any) => {
      const file = e.target.files[0];
      if (!file) return;

      try {
        const text = await file.text();
        const data = JSON.parse(text);

        const { data: newProject, error: projectError } = await supabase
          .from("projects")
          .insert({ 
            name: `${data.project.name} (Imported)`,
            description: data.project.description,
            team_id: data.project.team_id,
          })
          .select()
          .single();

        if (projectError) throw projectError;

        const tasksToImport = data.tasks.map((task: any) => ({
          ...task,
          id: undefined,
          project_id: newProject.id,
          created_at: undefined,
          updated_at: undefined,
        }));

        const { error: tasksError } = await supabase
          .from("tasks")
          .insert(tasksToImport);

        if (tasksError) throw tasksError;

        toast({ title: "Project imported successfully" });
        setSelectedProjectId(newProject.id);
      } catch (error) {
        toast({ title: "Import failed", variant: "destructive" });
      }
    };
    input.click();
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-50 shadow-sm">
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
              {user?.role === "admin" && (
                <Button 
                  variant="outline"
                  onClick={() => navigate("/admin")}
                  className="gap-2"
                >
                  <Shield className="h-4 w-4" />
                  Admin
                </Button>
              )}
              <Button 
                variant="outline"
                onClick={() => navigate("/teams")}
                className="gap-2"
              >
                <Users className="h-4 w-4" />
                Teams
              </Button>
              <Button 
                variant="outline"
                onClick={handleImport}
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                Import
              </Button>
              <Button 
                variant="outline"
                onClick={handleExport}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export
              </Button>
              <Button 
                onClick={() => setIsCreateProjectOpen(true)}
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                New Project
              </Button>
              <Button 
                variant="ghost"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="gap-2"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {selectedProjectId && (
            <div className="mt-4">
              <Tabs defaultValue="list" className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-4 mx-auto">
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
              </Tabs>
            </div>
          )}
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
            <TabsContent value="list" className="mt-0">
              <ListView projectId={selectedProjectId} />
            </TabsContent>

            <TabsContent value="kanban" className="mt-0">
              <KanbanView projectId={selectedProjectId} />
            </TabsContent>

            <TabsContent value="gantt" className="mt-0">
              <GanttView projectId={selectedProjectId} />
            </TabsContent>

            <TabsContent value="tree" className="mt-0">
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
