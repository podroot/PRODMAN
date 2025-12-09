import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, ChevronRight, ChevronDown, MoreHorizontal, Calendar, User, Diamond, Paintbrush, Factory, FlaskConical } from "lucide-react";
import { CreateTaskDialog } from "../dialogs/CreateTaskDialog";
import { TaskDetailDialog } from "../dialogs/TaskDetailDialog";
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
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  parent_id: string | null;
  parts_bom?: any;
  children?: Task[];
}

export const ListView = ({ projectId }: ListViewProps) => {
  const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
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

  const toggleExpand = (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newExpanded = new Set(expandedTasks);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedTasks(newExpanded);
  };

  // Calculate quantity from BOM
  const getQuantity = (task: Task) => {
    if (!task.parts_bom) return null;
    try {
      const bom = typeof task.parts_bom === 'string' ? JSON.parse(task.parts_bom) : task.parts_bom;
      if (Array.isArray(bom)) {
        return bom.reduce((sum: number, part: any) => sum + (part.quantity || 0), 0);
      }
    } catch {
      return null;
    }
    return null;
  };

  const DMTMiniProgress = ({ task }: { task: Task }) => (
    <TooltipProvider>
      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <Paintbrush className="h-3 w-3 text-design" />
              <div className="w-12 h-1.5 bg-design/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-design transition-all"
                  style={{ width: `${task.design_progress || 0}%` }}
                />
              </div>
              <span className="text-xs text-design font-medium w-8">{task.design_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Design Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <Factory className="h-3 w-3 text-manufacture" />
              <div className="w-12 h-1.5 bg-manufacture/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-manufacture transition-all"
                  style={{ width: `${task.manufacture_progress || 0}%` }}
                />
              </div>
              <span className="text-xs text-manufacture font-medium w-8">{task.manufacture_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Manufacture Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <FlaskConical className="h-3 w-3 text-test" />
              <div className="w-12 h-1.5 bg-test/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-test transition-all"
                  style={{ width: `${task.test_progress || 0}%` }}
                />
              </div>
              <span className="text-xs text-test font-medium w-8">{task.test_progress || 0}%</span>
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
    const quantity = getQuantity(task);

    return (
      <div key={task.id}>
        <div
          className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors border-b group cursor-pointer"
          style={{ paddingLeft: `${level * 1.5 + 0.75}rem` }}
          onClick={() => setSelectedTask(task)}
        >
          {/* Expand/Collapse button */}
          <div className="w-6 flex-shrink-0">
            {hasChildren ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={(e) => toggleExpand(task.id, e)}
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
            <Diamond className="h-4 w-4 text-warning fill-warning flex-shrink-0" />
          )}

          {/* Name + Quantity */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium truncate">{task.name}</span>
              {quantity !== null && quantity > 0 && (
                <Badge variant="secondary" className="text-xs">
                  Qty: {quantity}
                </Badge>
              )}
              {hasChildren && (
                <Badge variant="outline" className="text-xs">
                  {task.children!.length} subtask{task.children!.length !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
          </div>

          {/* DMT Progress Bars */}
          <DMTMiniProgress task={task} />

          {/* Dates - show end date for milestones, date range for regular tasks */}
          {task.is_milestone && task.end_date ? (
            <div className="flex items-center gap-1 text-xs text-warning flex-shrink-0">
              <Calendar className="h-3 w-3" />
              <span>{format(new Date(task.end_date), "MMM d, yyyy")}</span>
            </div>
          ) : task.start_date && task.end_date ? (
            <div className="flex items-center gap-1 text-xs text-muted-foreground flex-shrink-0">
              <Calendar className="h-3 w-3" />
              <span>
                {format(new Date(task.start_date), "MMM d")} - {format(new Date(task.end_date), "MMM d")}
              </span>
            </div>
          ) : null}

          {/* Assignee */}
          {task.assignee && (
            <Badge variant="outline" className="gap-1 flex-shrink-0">
              <User className="h-3 w-3" />
              {task.assignee}
            </Badge>
          )}

          {/* 3-dot menu */}
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                  <MoreHorizontal className="h-4 w-4" />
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
        {/* Header row */}
        <div className="flex items-center gap-3 p-3 bg-muted/50 border-b text-sm font-medium text-muted-foreground">
          <div className="w-6" />
          <div className="flex-1">Name</div>
          <div className="w-[280px] text-center">DMT Progress</div>
          <div className="w-[100px]">Dates</div>
          <div className="w-[100px]">Assignee</div>
          <div className="w-8" />
        </div>
        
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
