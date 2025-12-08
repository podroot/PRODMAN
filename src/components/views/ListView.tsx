import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Plus, ChevronRight, ChevronDown, MoreHorizontal, Calendar, User, Diamond, Paintbrush, Factory, FlaskConical } from "lucide-react";
import { CreateTaskDialog } from "../dialogs/CreateTaskDialog";
import { EditTaskDialog } from "../dialogs/EditTaskDialog";
import { format } from "date-fns";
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

interface ListViewProps {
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
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  parent_id: string | null;
  children?: Task[];
}

// ED Stage options
const ED_STAGES = ["DES", "SIM", "TES", "I-DEP"];

// MES Stage options
const MES_L1_OPTIONS = ["CUSTOM", "COTS", "COTS-CUSTOM", "COST-CUSTOM"];
const MES_L2_OPTIONS = ["WA", "NA", "P", "A", "3D", "SM", "PB", "MA", "MC"];
const MES_L3_OPTIONS = ["VE", "IN"];
const MES_L4_OPTIONS = ["TH", "--"];

export const ListView = ({ projectId }: ListViewProps) => {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [parentTaskId, setParentTaskId] = useState<string | null>(null);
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

  const toggleExpand = (taskId: string) => {
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  // Calculate ED Stage progress based on stages present
  const calculateEdProgress = (edStage: string | null | undefined) => {
    if (!edStage) return 0;
    const stages = edStage.split(",").map(s => s.trim()).filter(Boolean);
    return Math.round((stages.length / ED_STAGES.length) * 100);
  };

  // Calculate MES Stage progress based on L1-L4 filled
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
        <div className="flex items-center gap-2">
          {/* ED Stage (PLM) Progress */}
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1 min-w-[100px]">
                <span className="text-xs font-medium text-purple-600 w-8">ED</span>
                <div className="flex-1 h-2 bg-purple-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-purple-500 to-purple-600 transition-all"
                    style={{ width: `${edProgress}%` }}
                  />
                </div>
                <span className="text-xs text-purple-600 w-8">{edProgress}%</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-xs">
                <div className="font-semibold">ED Stage (PLM)</div>
                <div>{task.ed_stage || "None"}</div>
              </div>
            </TooltipContent>
          </Tooltip>
          
          {/* MES Stage Progress */}
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1 min-w-[100px]">
                <span className="text-xs font-medium text-amber-600 w-8">MES</span>
                <div className="flex-1 h-2 bg-amber-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all"
                    style={{ width: `${mesProgress}%` }}
                  />
                </div>
                <span className="text-xs text-amber-600 w-8">{mesProgress}%</span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <div className="text-xs">
                <div className="font-semibold">MES Stage</div>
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

  const DMTProgress = ({ task }: { task: Task }) => (
    <TooltipProvider>
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-design/10">
              <Paintbrush className="h-3 w-3 text-design" />
              <span className="text-xs font-medium text-design">{task.design_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Design Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-manufacture/10">
              <Factory className="h-3 w-3 text-manufacture" />
              <span className="text-xs font-medium text-manufacture">{task.manufacture_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Manufacture Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-test/10">
              <FlaskConical className="h-3 w-3 text-test" />
              <span className="text-xs font-medium text-test">{task.test_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Test Progress</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );

  const renderTask = (task: Task, level: number = 0) => {
    const hasChildren = task.children && task.children.length > 0;
    const isExpanded = expandedTasks.has(task.id);

    return (
      <div key={task.id}>
        <div
          className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors border-b group cursor-pointer"
          style={{ paddingLeft: `${level * 2 + 1}rem` }}
          onClick={() => setEditingTask(task)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            {hasChildren ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => toggleExpand(task.id)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <div className="w-6" />
            )}
          </div>

          {task.is_milestone && (
            <Diamond className="h-4 w-4 text-warning fill-warning" />
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium truncate">{task.name}</span>
              {task.assignee && (
                <Badge variant="outline" className="gap-1">
                  <User className="h-3 w-3" />
                  {task.assignee}
                </Badge>
              )}
            </div>
            {task.description && (
              <p className="text-sm text-muted-foreground truncate mt-1">
                {task.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <StageProgressBars task={task} />
            <DMTProgress task={task} />

            {task.start_date && task.end_date && (
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                <span>
                  {format(new Date(task.start_date), "MMM d")} - {format(new Date(task.end_date), "MMM d")}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 w-32">
              <Progress value={task.progress} className="h-2" />
              <span className="text-sm font-medium w-12 text-right">{task.progress}%</span>
            </div>

            <div onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => {
                    setParentTaskId(task.id);
                    setIsCreateDialogOpen(true);
                  }}>
                    Add Subtask
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setEditingTask(task)}>
                    Edit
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
        </div>

        {isExpanded && hasChildren && (
          <div>
            {task.children!.map(child => renderTask(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Task List</h2>
        <Button onClick={() => {
          setParentTaskId(null);
          setIsCreateDialogOpen(true);
        }} className="gap-2">
          <Plus className="h-4 w-4" />
          Add Task
        </Button>
      </div>

      <div className="border rounded-lg bg-card overflow-hidden">
        {tasks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No tasks yet. Create your first task to get started!
          </div>
        ) : (
          tasks.map(task => renderTask(task))
        )}
      </div>

      <CreateTaskDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        projectId={projectId}
        parentTaskId={parentTaskId}
      />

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