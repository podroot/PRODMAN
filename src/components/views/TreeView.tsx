import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Diamond, User, Pencil, Paintbrush, Factory, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditTaskDialog } from "../dialogs/EditTaskDialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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
  ed_stage?: string | null;
  mes_l1?: string | null;
  mes_l2?: string | null;
  mes_l3?: string | null;
  mes_l4?: string | null;
  is_milestone: boolean;
  parent_id: string | null;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  project_id: string;
  position: number;
  children?: Task[];
}

// ED Stage options
const ED_STAGES = ["DES", "SIM", "TES", "I-DEP"];

export const TreeView = ({ projectId }: TreeViewProps) => {
  const [editingTask, setEditingTask] = useState<Task | null>(null);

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
      taskMap.set(task.id, { ...task, children: [] });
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

    return rootTasks;
  };

  // Calculate ED Stage progress
  const calculateEdProgress = (edStage: string | null | undefined) => {
    if (!edStage) return 0;
    const stages = edStage.split(",").map(s => s.trim()).filter(Boolean);
    return Math.round((stages.length / ED_STAGES.length) * 100);
  };

  // Calculate MES Stage progress
  const calculateMesProgress = (task: Task) => {
    let filled = 0;
    if (task.mes_l1 && task.mes_l1 !== "--") filled++;
    if (task.mes_l2 && task.mes_l2 !== "--") filled++;
    if (task.mes_l3 && task.mes_l3 !== "--") filled++;
    if (task.mes_l4 && task.mes_l4 !== "--") filled++;
    return Math.round((filled / 4) * 100);
  };

  const StageProgressBars = ({ task }: { task: Task }) => {
    const edProgress = calculateEdProgress(task.ed_stage);
    const mesProgress = calculateMesProgress(task);
    
    return (
      <TooltipProvider>
        <div className="grid grid-cols-2 gap-3 mt-2 p-2 bg-muted/30 rounded-lg">
          {/* ED Stage (PLM) */}
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-purple-600">ED Stage (PLM)</span>
                  <span className="text-purple-600">{edProgress}%</span>
                </div>
                <div className="h-2 bg-purple-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all"
                    style={{ width: `${edProgress}%` }}
                  />
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {task.ed_stage || "None"}
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent>ED Stage: {task.ed_stage || "None"}</TooltipContent>
          </Tooltip>
          
          {/* MES Stage */}
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-amber-600">MES Stage</span>
                  <span className="text-amber-600">{mesProgress}%</span>
                </div>
                <div className="h-2 bg-amber-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all"
                    style={{ width: `${mesProgress}%` }}
                  />
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {[task.mes_l1, task.mes_l2, task.mes_l3, task.mes_l4].filter(Boolean).join(" | ") || "None"}
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-xs">
                <div>L1: {task.mes_l1 || "--"}</div>
                <div>L2: {task.mes_l2 || "--"}</div>
                <div>L3: {task.mes_l3 || "--"}</div>
                <div>L4: {task.mes_l4 || "--"}</div>
              </div>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    );
  };

  const DMTProgressBars = ({ task }: { task: Task }) => (
    <TooltipProvider>
      <div className="grid grid-cols-3 gap-2 mt-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-xs text-design">
                <Paintbrush className="h-3 w-3" />
                <span>{task.design_progress || 0}%</span>
              </div>
              <Progress 
                value={task.design_progress || 0} 
                className="h-1.5 bg-design/20 [&>div]:bg-design" 
              />
            </div>
          </TooltipTrigger>
          <TooltipContent>Design Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-xs text-manufacture">
                <Factory className="h-3 w-3" />
                <span>{task.manufacture_progress || 0}%</span>
              </div>
              <Progress 
                value={task.manufacture_progress || 0} 
                className="h-1.5 bg-manufacture/20 [&>div]:bg-manufacture" 
              />
            </div>
          </TooltipTrigger>
          <TooltipContent>Manufacture Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="space-y-1">
              <div className="flex items-center gap-1 text-xs text-test">
                <FlaskConical className="h-3 w-3" />
                <span>{task.test_progress || 0}%</span>
              </div>
              <Progress 
                value={task.test_progress || 0} 
                className="h-1.5 bg-test/20 [&>div]:bg-test" 
              />
            </div>
          </TooltipTrigger>
          <TooltipContent>Test Progress</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );

  const renderTree = (task: Task, level: number = 0) => {
    const hasChildren = task.children && task.children.length > 0;
    
    return (
      <div key={task.id} className="relative">
        {/* Connection lines */}
        {level > 0 && (
          <>
            <div className="absolute left-0 top-0 bottom-1/2 w-px bg-border" style={{ left: `${(level - 1) * 3}rem` }} />
            <div className="absolute top-1/2 w-8 h-px bg-border" style={{ left: `${(level - 1) * 3}rem` }} />
          </>
        )}
        
        <div
          className="mb-4"
          style={{ marginLeft: `${level * 3}rem` }}
        >
          <Card 
            className="hover:shadow-md transition-shadow cursor-pointer group border-l-4 border-l-primary"
            onClick={() => setEditingTask(task)}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {task.is_milestone && (
                  <Diamond className="h-5 w-5 text-warning fill-warning flex-shrink-0 mt-1" />
                )}
                
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">{task.name}</h4>
                    <div className="flex items-center gap-2">
                      {task.assignee && (
                        <Badge variant="outline" className="gap-1">
                          <User className="h-3 w-3" />
                          {task.assignee}
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTask(task);
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  
                  {task.description && (
                    <p className="text-sm text-muted-foreground">{task.description}</p>
                  )}
                  
                  <div className="flex items-center gap-3">
                    <Progress value={task.progress} className="h-2 flex-1" />
                    <span className="text-sm font-medium">{task.progress}%</span>
                  </div>

                  <StageProgressBars task={task} />
                  <DMTProgressBars task={task} />

                  {hasChildren && (
                    <div className="text-xs text-muted-foreground mt-2">
                      {task.children!.length} subtask{task.children!.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {hasChildren && (
          <div className="space-y-2">
            {task.children!.map(child => renderTree(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading tree view...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Hierarchy Tree</h2>
      <p className="text-sm text-muted-foreground">Click on any task card to edit it.</p>
      
      <div className="space-y-4">
        {tasks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No tasks available
          </div>
        ) : (
          tasks.map(task => renderTree(task))
        )}
      </div>

      {editingTask && (
        <EditTaskDialog
          task={editingTask}
          open={!!editingTask}
          onOpenChange={(open) => !open && setEditingTask(null)}
          projectId={projectId}
        />
      )}
    </div>
  );
};