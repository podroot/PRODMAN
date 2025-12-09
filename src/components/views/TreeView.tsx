import { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Diamond, User, MoreHorizontal, Paintbrush, Factory, FlaskConical, ZoomIn, ZoomOut, Home } from "lucide-react";
import { TaskDetailDialog } from "../dialogs/TaskDetailDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { CreateTaskDialog } from "../dialogs/CreateTaskDialog";

interface TreeViewProps {
  projectId: string;
}

interface Task {
  id: string;
  name: string;
  description: string | null;
  assignee: string | null;
  progress: number;
  design_progress?: number;
  manufacture_progress?: number;
  test_progress?: number;
  is_milestone: boolean;
  parent_id: string | null;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  project_id: string;
  position: number;
  parts_bom?: any;
  children?: Task[];
  weight?: number;
}

interface TreeMapNode {
  task: Task;
  x: number;
  y: number;
  width: number;
  height: number;
  children?: TreeMapNode[];
}

export const TreeView = ({ projectId }: TreeViewProps) => {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [parentTaskId, setParentTaskId] = useState<string | null>(null);
  const [zoomedTask, setZoomedTask] = useState<Task | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<Task[]>([]);
  const queryClient = useQueryClient();

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("position");
      
      if (error) throw error;
      return buildTaskTree(data);
    },
  });

  const buildTaskTree = (flatTasks: any[]): Task[] => {
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];

    flatTasks.forEach(task => {
      taskMap.set(task.id, { ...task, children: [], weight: 1 });
    });

    flatTasks.forEach(task => {
      const taskNode = taskMap.get(task.id)!;
      if (task.parent_id) {
        const parent = taskMap.get(task.parent_id);
        if (parent) {
          parent.children!.push(taskNode);
        }
      } else {
        rootTasks.push(taskNode);
      }
    });

    // Calculate weights (recursive)
    const calculateWeight = (task: Task): number => {
      if (!task.children || task.children.length === 0) {
        task.weight = 1;
        return 1;
      }
      task.weight = task.children.reduce((sum, child) => sum + calculateWeight(child), 0);
      return task.weight;
    };

    rootTasks.forEach(calculateWeight);
    return rootTasks;
  };

  const deleteTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task deleted successfully");
    },
  });

  // Squarified treemap layout algorithm
  const squarify = useCallback((
    tasks: Task[],
    x: number,
    y: number,
    width: number,
    height: number
  ): TreeMapNode[] => {
    if (tasks.length === 0) return [];
    
    const totalWeight = tasks.reduce((sum, t) => sum + (t.weight || 1), 0);
    const nodes: TreeMapNode[] = [];
    
    let currentX = x;
    let currentY = y;
    let remainingWidth = width;
    let remainingHeight = height;
    let remainingTasks = [...tasks];
    
    while (remainingTasks.length > 0) {
      const isHorizontal = remainingWidth >= remainingHeight;
      const side = isHorizontal ? remainingHeight : remainingWidth;
      
      // Find best row
      let row: Task[] = [];
      let rowWeight = 0;
      let bestRatio = Infinity;
      
      for (let i = 0; i < remainingTasks.length; i++) {
        const task = remainingTasks[i];
        const testRow = [...row, task];
        const testWeight = rowWeight + (task.weight || 1);
        
        // Calculate aspect ratio for this configuration
        const rowArea = (testWeight / totalWeight) * width * height;
        const rowSide = rowArea / side;
        
        let worstRatio = 0;
        for (const t of testRow) {
          const taskArea = ((t.weight || 1) / testWeight) * rowArea;
          const taskSide = taskArea / rowSide;
          const ratio = Math.max(rowSide / taskSide, taskSide / rowSide);
          worstRatio = Math.max(worstRatio, ratio);
        }
        
        if (worstRatio <= bestRatio) {
          bestRatio = worstRatio;
          row = testRow;
          rowWeight = testWeight;
        } else {
          break;
        }
      }
      
      // Layout the row
      const rowArea = (rowWeight / totalWeight) * width * height;
      const rowSide = rowArea / side;
      
      let offsetX = currentX;
      let offsetY = currentY;
      
      for (const task of row) {
        const taskWeight = task.weight || 1;
        const taskArea = (taskWeight / rowWeight) * rowArea;
        const taskSide = taskArea / rowSide;
        
        let nodeX: number, nodeY: number, nodeW: number, nodeH: number;
        
        if (isHorizontal) {
          nodeX = offsetX;
          nodeY = offsetY;
          nodeW = rowSide;
          nodeH = taskSide;
          offsetY += taskSide;
        } else {
          nodeX = offsetX;
          nodeY = offsetY;
          nodeW = taskSide;
          nodeH = rowSide;
          offsetX += taskSide;
        }
        
        const node: TreeMapNode = {
          task,
          x: nodeX,
          y: nodeY,
          width: nodeW,
          height: nodeH,
        };
        
        // Recursively layout children
        if (task.children && task.children.length > 0) {
          const padding = 4;
          const headerHeight = 28;
          node.children = squarify(
            task.children,
            nodeX + padding,
            nodeY + headerHeight,
            Math.max(0, nodeW - padding * 2),
            Math.max(0, nodeH - headerHeight - padding)
          );
        }
        
        nodes.push(node);
      }
      
      // Update remaining space
      if (isHorizontal) {
        currentX += rowSide;
        remainingWidth -= rowSide;
      } else {
        currentY += rowSide;
        remainingHeight -= rowSide;
      }
      
      remainingTasks = remainingTasks.filter(t => !row.includes(t));
    }
    
    return nodes;
  }, []);

  const treemapNodes = useMemo(() => {
    const displayTasks = zoomedTask ? (zoomedTask.children || []) : tasks;
    if (displayTasks.length === 0) return [];
    return squarify(displayTasks, 0, 0, 100, 100);
  }, [tasks, zoomedTask, squarify]);

  const getProgressColor = (progress: number) => {
    if (progress === 0) return "from-slate-600 to-slate-700";
    if (progress < 30) return "from-rose-500 to-rose-600";
    if (progress < 60) return "from-amber-500 to-amber-600";
    if (progress < 100) return "from-sky-500 to-sky-600";
    return "from-emerald-500 to-emerald-600";
  };

  const getProgressBorder = (progress: number) => {
    if (progress === 0) return "border-slate-500";
    if (progress < 30) return "border-rose-400";
    if (progress < 60) return "border-amber-400";
    if (progress < 100) return "border-sky-400";
    return "border-emerald-400";
  };

  const handleZoomIn = (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    if (task.children && task.children.length > 0) {
      setBreadcrumbs(prev => [...prev, task]);
      setZoomedTask(task);
    }
  };

  const handleZoomOut = () => {
    if (breadcrumbs.length > 0) {
      const newBreadcrumbs = [...breadcrumbs];
      newBreadcrumbs.pop();
      setBreadcrumbs(newBreadcrumbs);
      setZoomedTask(newBreadcrumbs.length > 0 ? newBreadcrumbs[newBreadcrumbs.length - 1] : null);
    }
  };

  const handleGoHome = () => {
    setBreadcrumbs([]);
    setZoomedTask(null);
  };

  const renderTreeMapNode = (node: TreeMapNode, depth: number = 0) => {
    const { task, x, y, width, height } = node;
    const hasChildren = task.children && task.children.length > 0;
    const isSmall = width < 15 || height < 12;
    const isTiny = width < 8 || height < 8;
    
    return (
      <div
        key={task.id}
        className={`absolute transition-all duration-300 ease-out group/node ${getProgressBorder(task.progress)}`}
        style={{
          left: `${x}%`,
          top: `${y}%`,
          width: `${width}%`,
          height: `${height}%`,
          padding: '2px',
        }}
      >
        <div
          className={`
            w-full h-full rounded-lg overflow-hidden cursor-pointer
            bg-gradient-to-br ${getProgressColor(task.progress)}
            border-2 ${getProgressBorder(task.progress)}
            shadow-lg hover:shadow-xl hover:scale-[1.02] hover:z-50
            transition-all duration-200
          `}
          onClick={() => setSelectedTask(task)}
        >
          {/* Header */}
          {!isTiny && (
            <div className="relative h-7 px-2 flex items-center gap-1 bg-black/20 backdrop-blur-sm">
              {task.is_milestone && (
                <Diamond className="h-3 w-3 text-yellow-300 fill-yellow-300 flex-shrink-0" />
              )}
              <span className={`font-semibold text-white truncate ${isSmall ? 'text-[10px]' : 'text-xs'}`}>
                {task.name}
              </span>
              
              {/* Actions */}
              <div className="ml-auto flex items-center gap-0.5 opacity-0 group-hover/node:opacity-100 transition-opacity">
                {hasChildren && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0 text-white/80 hover:text-white hover:bg-white/20"
                    onClick={(e) => handleZoomIn(task, e)}
                  >
                    <ZoomIn className="h-3 w-3" />
                  </Button>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="sm" className="h-5 w-5 p-0 text-white/80 hover:text-white hover:bg-white/20">
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-popover">
                    <DropdownMenuItem onClick={() => setSelectedTask(task)}>
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => {
                      setParentTaskId(task.id);
                      setIsCreateDialogOpen(true);
                    }}>
                      Add Subtask
                    </DropdownMenuItem>
                    <DropdownMenuItem 
                      onClick={() => deleteTask.mutate(task.id)}
                      className="text-destructive"
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          )}
          
          {/* Content / Children area */}
          <div className="relative" style={{ height: isTiny ? '100%' : 'calc(100% - 28px)' }}>
            {/* Progress indicator bar at bottom */}
            {!isTiny && (
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                <div 
                  className="h-full bg-white/60 transition-all"
                  style={{ width: `${task.progress}%` }}
                />
              </div>
            )}
            
            {/* Nested children */}
            {node.children && node.children.length > 0 && (
              <div className="absolute inset-1 bottom-2">
                {node.children.map(child => renderTreeMapNode(child, depth + 1))}
              </div>
            )}
            
            {/* Show info when no children */}
            {(!hasChildren || !node.children) && !isSmall && (
              <div className="absolute inset-2 flex flex-col justify-center items-center text-white/90">
                <TooltipProvider>
                  <div className="flex items-center gap-2 flex-wrap justify-center">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-1 bg-black/20 rounded px-1.5 py-0.5">
                          <Paintbrush className="h-3 w-3" />
                          <span className="text-[10px] font-medium">{task.design_progress || 0}%</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>Design Progress</TooltipContent>
                    </Tooltip>
                    
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-1 bg-black/20 rounded px-1.5 py-0.5">
                          <Factory className="h-3 w-3" />
                          <span className="text-[10px] font-medium">{task.manufacture_progress || 0}%</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>Manufacture Progress</TooltipContent>
                    </Tooltip>
                    
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="flex items-center gap-1 bg-black/20 rounded px-1.5 py-0.5">
                          <FlaskConical className="h-3 w-3" />
                          <span className="text-[10px] font-medium">{task.test_progress || 0}%</span>
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>Test Progress</TooltipContent>
                    </Tooltip>
                  </div>
                </TooltipProvider>
                
                {task.assignee && (
                  <Badge variant="secondary" className="mt-2 text-[10px] bg-black/20 text-white border-0">
                    <User className="h-2.5 w-2.5 mr-1" />
                    {task.assignee}
                  </Badge>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-muted shimmer" />
        <div className="text-muted-foreground">Loading tree map...</div>
      </div>
    );
  }

  const displayTasks = zoomedTask ? (zoomedTask.children || []) : tasks;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tree Map</h2>
          <p className="text-muted-foreground mt-1">
            Hierarchical view • Size = subtask weight • Color = progress
          </p>
        </div>
        
        {/* Breadcrumb navigation */}
        {breadcrumbs.length > 0 && (
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleGoHome}
              className="gap-2 hover-lift"
            >
              <Home className="h-4 w-4" />
              Root
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleZoomOut}
              className="gap-2 hover-lift"
            >
              <ZoomOut className="h-4 w-4" />
              Back
            </Button>
            <div className="h-6 w-px bg-border" />
            <div className="text-sm text-muted-foreground">
              {breadcrumbs.map((b, i) => (
                <span key={b.id}>
                  {i > 0 && <span className="mx-2 text-border">/</span>}
                  <span className="font-medium text-foreground">{b.name}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-sm text-muted-foreground px-2">
        <span className="font-medium text-foreground">Progress:</span>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-br from-slate-600 to-slate-700 shadow-sm" />
          <span>0%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-br from-rose-500 to-rose-600 shadow-sm" />
          <span>&lt;30%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-br from-amber-500 to-amber-600 shadow-sm" />
          <span>&lt;60%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-br from-sky-500 to-sky-600 shadow-sm" />
          <span>&lt;100%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-sm" />
          <span>100%</span>
        </div>
      </div>
      
      {/* TreeMap container */}
      <div className="border rounded-2xl bg-card/50 backdrop-blur-sm overflow-hidden shadow-sm">
        {displayTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
              <ZoomIn className="h-10 w-10 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold text-lg mb-2">
              {zoomedTask ? "No subtasks" : "No tasks available"}
            </h3>
            <p className="text-muted-foreground max-w-sm">
              {zoomedTask 
                ? "This task has no subtasks to display" 
                : "Create tasks with subtasks to see them visualized here"}
            </p>
          </div>
        ) : (
          <div className="relative w-full" style={{ paddingBottom: '55%' }}>
            <div className="absolute inset-2">
              {treemapNodes.map(node => renderTreeMapNode(node))}
            </div>
          </div>
        )}
      </div>

      <CreateTaskDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        projectId={projectId}
        parentTaskId={parentTaskId}
      />

      {selectedTask && (
        <TaskDetailDialog
          task={selectedTask}
          open={!!selectedTask}
          onOpenChange={(open) => !open && setSelectedTask(null)}
          projectId={projectId}
        />
      )}
    </div>
  );
};
