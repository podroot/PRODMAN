import { useState, useEffect } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus, LayoutList, Kanban, BarChart3, Network, Users, LogOut, Shield, Upload, FileSpreadsheet, Sparkles, Menu } from "lucide-react";
import { ListView } from "@/components/views/ListView";
import { KanbanView } from "@/components/views/KanbanView";
import { GanttView } from "@/components/views/GanttView";
import { TreeView } from "@/components/views/TreeView";
import { ProjectSelector } from "@/components/ProjectSelector";
import { CreateProjectDialog } from "@/components/dialogs/CreateProjectDialog";
import { ExportDialog } from "@/components/ExportDialog";
import { ImportDialog } from "@/components/ImportDialog";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

const Dashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    (location.state as any)?.selectedProjectId || null
  );
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);
  const [isExportDialogOpen, setIsExportDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState("list");
  const { user, logout } = useAuth();

  // Restore selected project when navigating back from other pages
  useEffect(() => {
    const projectId = (location.state as any)?.selectedProjectId;
    if (projectId) {
      setSelectedProjectId(projectId);
    }
  }, [location.state]);

  const handleExportClick = () => {
    if (!selectedProjectId) {
      toast({ title: "Please select a project first", variant: "destructive" });
      return;
    }
    setIsExportDialogOpen(true);
    setIsMenuOpen(false);
  };

  const handleMenuAction = (action: () => void) => {
    action();
    setIsMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-mesh">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b shadow-sm relative">
        <div className="absolute inset-0 fluid-brown-bg-header" />
        <div className="absolute inset-0 asteroids-planets-bg-header overflow-hidden">
          {/* Brown asteroids */}
          <div className="asteroid-header asteroid-header-1" />
          <div className="asteroid-header asteroid-header-2" />
          <div className="asteroid-header asteroid-header-3" />
          <div className="asteroid-header asteroid-header-4" />
          <div className="asteroid-header asteroid-header-5" />
          <div className="asteroid-header asteroid-header-6" />
          {/* Planets */}
          <div className="planet-header planet-header-1" />
          <div className="planet-header planet-header-2" />
          <div className="planet-header planet-header-3" />
          <div className="planet-header planet-header-4" />
        </div>
        <div className="container mx-auto px-6 py-5 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsMenuOpen(true)}
                  className="h-10 w-10 rounded-lg hover:bg-muted/50 transition-all relative overflow-hidden"
                >
                  <div className="absolute inset-0 space-stars-bg opacity-40" />
                  <Menu className="h-5 w-5 relative z-10" />
                </Button>
                <SheetContent side="left" className="w-[300px] sm:w-[350px]">
                  <SheetHeader>
                    <SheetTitle 
                      className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => {
                        setSelectedProjectId(null);
                        navigate("/");
                        setIsMenuOpen(false);
                      }}
                    >
                      <div className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-primary/30">
                        <img 
                          src="/logo.jpg" 
                          alt="ProdMan Logo" 
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="text-xl font-bold">Main Menu</span>
                    </SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 space-y-2">
                    {user?.role === "admin" && (
                    <Button 
                      variant="ghost"
                      onClick={() => handleMenuAction(() => navigate("/admin", { state: { selectedProjectId } }))}
                      className="w-full justify-start gap-3 h-12 text-base font-medium hover:bg-primary/10 hover:text-primary"
                    >
                      <Shield className="h-5 w-5" />
                      Admin Panel
                    </Button>
                    )}
                    <Button 
                      variant="ghost"
                      onClick={() => handleMenuAction(() => navigate("/teams", { state: { selectedProjectId } }))}
                      className="w-full justify-start gap-3 h-12 text-base font-medium hover:bg-primary/10 hover:text-primary"
                    >
                      <Users className="h-5 w-5" />
                      Teams
                    </Button>
                    <Separator className="my-3" />
                    <Button 
                      variant="ghost"
                      onClick={() => handleMenuAction(() => setIsImportDialogOpen(true))}
                      className="w-full justify-start gap-3 h-12 text-base font-medium hover:bg-primary/10 hover:text-primary"
                    >
                      <Upload className="h-5 w-5" />
                      Import Project
                    </Button>
                    <Button 
                      variant="ghost"
                      onClick={() => handleMenuAction(handleExportClick)}
                      className="w-full justify-start gap-3 h-12 text-base font-medium hover:bg-primary/10 hover:text-primary"
                    >
                      <FileSpreadsheet className="h-5 w-5" />
                      Export Project
                    </Button>
                    <Button 
                      onClick={() => handleMenuAction(() => setIsCreateProjectOpen(true))}
                      className="w-full justify-start gap-3 h-12 text-base font-semibold bg-primary hover:bg-primary/90 shadow-lg"
                    >
                      <Plus className="h-5 w-5" />
                      New Project
                    </Button>
                    <Separator className="my-3" />
                    <Button 
                      variant="ghost"
                      onClick={() => handleMenuAction(() => {
                        logout();
                        navigate("/login");
                      })}
                      className="w-full justify-start gap-3 h-12 text-base font-medium hover:bg-destructive/10 hover:text-destructive"
                    >
                      <LogOut className="h-5 w-5" />
                      Logout
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
              {/* Left: Vertical Rocket with burning tail (sharp and glossy) */}
              <div className="flex-shrink-0 flex items-center">
                <svg 
                  width="40" 
                  height="60" 
                  viewBox="0 0 16 24" 
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                  className="glossy-rocket"
                >
                  <defs>
                    <linearGradient id="rocketGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="1" />
                      <stop offset="50%" stopColor="hsl(var(--primary))" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.6" />
                    </linearGradient>
                    <filter id="glow">
                      <feGaussianBlur stdDeviation="1" result="coloredBlur"/>
                      <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                      </feMerge>
                    </filter>
                  </defs>
                  {/* Rocket body - smooth and glossy */}
                  <path 
                    d="M8 2 L6 6 L10 6 Z" 
                    fill="url(#rocketGradient)"
                    filter="url(#glow)"
                    className="rocket-head"
                  />
                  <rect 
                    x="5" 
                    y="6" 
                    width="6" 
                    height="10" 
                    rx="1" 
                    fill="url(#rocketGradient)"
                    filter="url(#glow)"
                    className="rocket-body"
                  />
                  {/* Rocket window - glossy */}
                  <circle 
                    cx="8" 
                    cy="11" 
                    r="1.5" 
                    fill="hsl(var(--background))"
                    className="rocket-window"
                  />
                  <circle 
                    cx="8" 
                    cy="11" 
                    r="1" 
                    fill="hsl(var(--primary))"
                    opacity="0.3"
                  />
                  {/* Rocket fins */}
                  <path d="M4 14 L5 14 L5 16 L4 16 Z" fill="url(#rocketGradient)" />
                  <path d="M11 14 L12 14 L12 16 L11 16 Z" fill="url(#rocketGradient)" />
                  {/* Fire tail - animated pixelated, positioned under rocket (below y=16) */}
                  <g className="pixel-fire">
                    <rect x="5" y="17" width="2" height="4" fill="#FF6B00" className="fire-animation-1" style={{ imageRendering: 'pixelated' }} />
                    <rect x="9" y="17" width="2" height="4" fill="#FF6B00" className="fire-animation-1" style={{ imageRendering: 'pixelated' }} />
                    <rect x="6" y="18" width="4" height="3" fill="#FFA500" className="fire-animation-2" style={{ imageRendering: 'pixelated' }} />
                    <rect x="7" y="19" width="2" height="2" fill="#FFFF00" className="fire-animation-3" style={{ imageRendering: 'pixelated' }} />
                    <rect x="6" y="20" width="1" height="3" fill="#FF6B00" className="fire-animation-1" style={{ imageRendering: 'pixelated' }} />
                    <rect x="9" y="20" width="1" height="3" fill="#FF6B00" className="fire-animation-1" style={{ imageRendering: 'pixelated' }} />
                    <rect x="7" y="21" width="2" height="2" fill="#FFA500" className="fire-animation-2" style={{ imageRendering: 'pixelated' }} />
                  </g>
                </svg>
              </div>

              {/* Center: ProdMan */}
              <div className="flex items-center gap-3 flex-1 justify-center relative">
                <h1 className={`${selectedProjectId 
                  ? 'text-4xl font-bold prodman-selected relative z-10' 
                  : 'text-5xl font-extrabold uppercase tracking-tight prodman-text'
                }`}>
                  {selectedProjectId ? 'ProdMan' : 'PRODMAN'}
                </h1>
              </div>

              {/* Center-Right: Project Selector with Edit */}
              <div className="flex items-center gap-2 flex-1 justify-center">
                <ProjectSelector 
                  selectedProjectId={selectedProjectId}
                  onSelectProject={setSelectedProjectId}
                />
              </div>

              {/* Right: SKYROOT text with rotating orbit ring and satellites - rightmost end */}
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <div className="relative px-2 py-1 rounded-lg overflow-visible flex items-center justify-center" style={{ minWidth: '160px', minHeight: '80px' }}>
                  {/* Fixed satellites around SKYROOT text */}
                  <div className="skyroot-orbit-container">
                    <div className="skyroot-orbit-ring">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <div key={i} className="skyroot-satellite">
                          <svg
                            width="10"
                            height="10"
                            viewBox="0 0 8 8"
                            style={{ imageRendering: 'pixelated' }}
                            className="pixelated-satellite"
                          >
                            {/* Satellite body - pixelated cube in black and white */}
                            <rect x="2" y="2" width="4" height="4" fill="#ffffff" />
                            <rect x="3" y="1" width="2" height="1" fill="#ffffff" />
                            <rect x="2.5" y="2.5" width="3" height="3" fill="#000000" />
                            {/* Solar panels */}
                            <rect x="1" y="3" width="1" height="2" fill="#000000" />
                            <rect x="6" y="3" width="1" height="2" fill="#000000" />
                          </svg>
                        </div>
                      ))}
                    </div>
                  </div>
                  <span className="relative text-lg font-extrabold text-foreground uppercase tracking-widest drop-shadow-lg z-10">
                    SKYROOT
                  </span>
                </div>
              </div>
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
              Welcome to ProdMan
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
