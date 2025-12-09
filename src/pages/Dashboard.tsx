import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, LayoutList, Kanban, BarChart3, Network, Users, LogOut, Shield, Upload, FileSpreadsheet, Sparkles } from "lucide-react";
import { ListView } from "@/components/views/ListView";
import { KanbanView } from "@/components/views/KanbanView";
import { GanttView } from "@/components/views/GanttView";
import { TreeView } from "@/components/views/TreeView";
import { ProjectSelector } from "@/components/ProjectSelector";
import { CreateProjectDialog } from "@/components/dialogs/CreateProjectDialog";
import { ExportDialog } from "@/components/ExportDialog";
import { ImportDialog } from "@/components/ImportDialog";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

const Dashboard = () => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [activeView, setActiveView] = useState("list");
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleExportClick = () => {
    if (!selectedProjectId) {
      toast({ title: "Please select a project first", variant: "destructive" });
      return;
    }
    setIsExportDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-mesh">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b shadow-sm">
        <div className="container mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/20">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <h1 className="text-2xl font-bold text-gradient">
                  ProjectFlow
                </h1>
              </div>
              <div className="h-8 w-px bg-border" />
              <ProjectSelector 
                selectedProjectId={selectedProjectId}
                onSelectProject={setSelectedProjectId}
              />
            </div>
            <div className="flex items-center gap-2">
              {user?.role === "admin" && (
                <Button 
                  variant="secondary"
                  onClick={() => navigate("/admin")}
                  className="gap-2 h-10 px-4 font-medium"
                >
                  <Shield className="h-4 w-4" />
                  Admin
                </Button>
              )}
              <Button 
                variant="secondary"
                onClick={() => navigate("/teams")}
                className="gap-2 h-10 px-4 font-medium"
              >
                <Users className="h-4 w-4" />
                Teams
              </Button>
              <div className="h-8 w-px bg-border mx-1" />
              <Button 
                variant="outline"
                onClick={() => setIsImportDialogOpen(true)}
                className="gap-2 h-10 px-4 font-medium border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary"
              >
                <Upload className="h-4 w-4" />
                Import
              </Button>
              <Button 
                variant="outline"
                onClick={handleExportClick}
                className="gap-2 h-10 px-4 font-medium border-2 hover:bg-primary hover:text-primary-foreground hover:border-primary"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Export
              </Button>
              <Button 
                onClick={() => setIsCreateProjectOpen(true)}
                className="gap-2 h-10 px-5 font-semibold shadow-lg shadow-primary/30 bg-primary hover:bg-primary/90"
              >
                <Plus className="h-4 w-4" />
                New Project
              </Button>
              <div className="h-8 w-px bg-border mx-1" />
              <Button 
                variant="outline"
                size="icon"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                className="h-10 w-10 border-2 hover:bg-destructive hover:text-white hover:border-destructive"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* View Tabs */}
          {selectedProjectId && (
            <div className="mt-6">
              <Tabs value={activeView} onValueChange={setActiveView} className="w-full">
                <TabsList className="grid w-full max-w-lg grid-cols-4 mx-auto h-12 p-1.5 bg-muted/50 backdrop-blur-sm">
                  <TabsTrigger value="list" className="gap-2 text-sm font-medium data-[state=active]:shadow-md transition-all">
                    <LayoutList className="h-4 w-4" />
                    List
                  </TabsTrigger>
                  <TabsTrigger value="kanban" className="gap-2 text-sm font-medium data-[state=active]:shadow-md transition-all">
                    <Kanban className="h-4 w-4" />
                    Kanban
                  </TabsTrigger>
                  <TabsTrigger value="gantt" className="gap-2 text-sm font-medium data-[state=active]:shadow-md transition-all">
                    <BarChart3 className="h-4 w-4" />
                    Gantt
                  </TabsTrigger>
                  <TabsTrigger value="tree" className="gap-2 text-sm font-medium data-[state=active]:shadow-md transition-all">
                    <Network className="h-4 w-4" />
                    Tree Map
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {!selectedProjectId ? (
          <div className="flex flex-col items-center justify-center min-h-[70vh] text-center animate-fade-in">
            <div className="relative mb-8">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 blur-3xl rounded-full" />
              <div className="relative w-32 h-32 rounded-3xl bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center border border-primary/20">
                <BarChart3 className="h-16 w-16 text-primary/60" />
              </div>
            </div>
            <h2 className="text-4xl font-bold mb-4 text-gradient">
              Welcome to ProjectFlow
            </h2>
            <p className="text-lg text-muted-foreground max-w-lg mb-10 leading-relaxed">
              Your powerful project management solution. Create projects, track tasks, 
              and visualize progress with beautiful Gantt charts and Kanban boards.
            </p>
            <div className="flex gap-4">
              <Button 
                onClick={() => setIsCreateProjectOpen(true)} 
                size="lg" 
                className="gap-2 text-base px-8 h-14 font-semibold shadow-xl shadow-primary/30 bg-primary hover:bg-primary/90"
              >
                <Plus className="h-5 w-5" />
                Create New Project
              </Button>
              <Button 
                onClick={() => setIsImportDialogOpen(true)} 
                size="lg" 
                variant="outline" 
                className="gap-2 text-base px-8 h-14 font-semibold border-2 hover:bg-primary hover:text-white hover:border-primary"
              >
                <Upload className="h-5 w-5" />
                Import from Excel
              </Button>
            </div>
            
            {/* Feature highlights */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 max-w-4xl">
              <div className="p-6 rounded-2xl bg-card/50 backdrop-blur-sm border border-border/50 card-glow animate-slide-up stagger-1">
                <div className="w-12 h-12 rounded-xl bg-design/10 flex items-center justify-center mb-4">
                  <LayoutList className="h-6 w-6 text-design" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Task Management</h3>
                <p className="text-sm text-muted-foreground">Organize tasks with subtasks, milestones, and progress tracking</p>
              </div>
              <div className="p-6 rounded-2xl bg-card/50 backdrop-blur-sm border border-border/50 card-glow animate-slide-up stagger-2">
                <div className="w-12 h-12 rounded-xl bg-manufacture/10 flex items-center justify-center mb-4">
                  <BarChart3 className="h-6 w-6 text-manufacture" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Visual Timeline</h3>
                <p className="text-sm text-muted-foreground">See your project timeline with interactive Gantt charts</p>
              </div>
              <div className="p-6 rounded-2xl bg-card/50 backdrop-blur-sm border border-border/50 card-glow animate-slide-up stagger-3">
                <div className="w-12 h-12 rounded-xl bg-test/10 flex items-center justify-center mb-4">
                  <Network className="h-6 w-6 text-test" />
                </div>
                <h3 className="font-semibold text-lg mb-2">Hierarchy View</h3>
                <p className="text-sm text-muted-foreground">Visualize task relationships with tree maps</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in">
            <Tabs value={activeView} onValueChange={setActiveView} className="w-full">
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
          </div>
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

      <ImportDialog
        open={isImportDialogOpen}
        onOpenChange={setIsImportDialogOpen}
        onSuccess={(projectId) => {
          setSelectedProjectId(projectId);
          setIsImportDialogOpen(false);
        }}
      />

      {selectedProjectId && (
        <ExportDialog
          open={isExportDialogOpen}
          onOpenChange={setIsExportDialogOpen}
          projectId={selectedProjectId}
        />
      )}
    </div>
  );
};

export default Dashboard;
