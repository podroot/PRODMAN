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

  const DMTMiniProgress = ({ task }: { task: Task }) => (
    <TooltipProvider>
      <div className="flex items-center gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-design/10 flex items-center justify-center">
                <Paintbrush className="h-4 w-4 text-design" />
              </div>
              <div className="w-20">
                <div className="h-2 bg-design/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-design transition-all duration-500 ease-out"
                    style={{ width: `${task.design_progress || 0}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground mt-0.5 block">{task.design_progress || 0}%</span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>Design Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-manufacture/10 flex items-center justify-center">
                <Factory className="h-4 w-4 text-manufacture" />
              </div>
              <div className="w-20">
                <div className="h-2 bg-manufacture/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-manufacture transition-all duration-500 ease-out"
                    style={{ width: `${task.manufacture_progress || 0}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground mt-0.5 block">{task.manufacture_progress || 0}%</span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>Manufacture Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-test/10 flex items-center justify-center">
                <FlaskConical className="h-4 w-4 text-test" />
              </div>
              <div className="w-20">
                <div className="h-2 bg-test/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-test transition-all duration-500 ease-out"
                    style={{ width: `${task.test_progress || 0}%` }}
                  />
                </div>
                <span className="text-xs text-muted-foreground mt-0.5 block">{task.test_progress || 0}%</span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>Test Progress</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );

  const renderTask = (task: Task, level: number = 0, index: number = 0) => {
    const hasChildren = task.children && task.children.length > 0;
    const isExpanded = expandedTasks.has(task.id);

    return (
      <div key={task.id} className="animate-fade-in" style={{ animationDelay: `${index * 0.03}s` }}>
        <div
          className={`
            flex items-center gap-4 p-5 
            hover:bg-muted/50 transition-all duration-200 
            border-b border-border/50 group cursor-pointer
            ${level === 0 ? 'bg-card' : 'bg-card/50'}
          `}
          style={{ paddingLeft: `${level * 2 + 1.5}rem` }}
          onClick={() => setSelectedTask(task)}
        >
          {/* Expand/Collapse button */}
          <div className="w-8 flex-shrink-0">
            {hasChildren ? (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 rounded-lg hover:bg-primary/10"
                onClick={(e) => toggleExpand(task.id, e)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-primary" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-muted/30" />
            )}
          </div>

          {/* Milestone indicator */}
          {task.is_milestone && (
            <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center flex-shrink-0">
              <Diamond className="h-5 w-5 text-warning fill-warning" />
            </div>
          )}

          {/* Task Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-1">
              <span className="font-semibold text-base truncate">{task.name}</span>
              {hasChildren && (
                <Badge variant="secondary" className="text-xs font-medium">
                  {task.children!.length} subtask{task.children!.length !== 1 ? 's' : ''}
                </Badge>
              )}
            </div>
            {task.description && (
              <p className="text-sm text-muted-foreground truncate max-w-md">
                {task.description}
              </p>
            )}
          </div>

          {/* DMT Progress */}
          <DMTMiniProgress task={task} />

          {/* Dates */}
          {task.is_milestone && task.end_date ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-warning/10 text-warning flex-shrink-0">
              <Calendar className="h-4 w-4" />
              <span className="text-sm font-medium">{format(new Date(task.end_date), "MMM d, yyyy")}</span>
            </div>
          ) : task.start_date && task.end_date ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 text-muted-foreground flex-shrink-0">
              <Calendar className="h-4 w-4" />
              <span className="text-sm">
                {format(new Date(task.start_date), "MMM d")} - {format(new Date(task.end_date), "MMM d")}
              </span>
            </div>
          ) : null}

          {/* Assignee */}
          {task.assignee && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 flex-shrink-0">
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="h-3 w-3 text-primary" />
              </div>
              <span className="text-sm font-medium">{task.assignee}</span>
            </div>
          )}

          {/* Menu */}
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-10 w-10 p-0 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => setSelectedTask(task)}>
                  Edit Task
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => {
                  setParentTaskId(task.id);
                  setIsCreateDialogOpen(true);
                }}>
                  Add Subtask
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => deleteTask.mutate(task.id)}
                  className="text-destructive focus:text-destructive"
                >
                  Delete Task
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Children */}
        {isExpanded && hasChildren && (
          <div className="bg-muted/20">
            {task.children!.map((child, idx) => renderTask(child, level + 1, idx))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-muted shimmer" />
        <div className="text-muted-foreground">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Task List</h2>
          <p className="text-muted-foreground mt-1">
            {tasks.length} root task{tasks.length !== 1 ? 's' : ''} in this project
          </p>
        </div>
        <Button 
          onClick={() => {
            setParentTaskId(null);
            setIsCreateDialogOpen(true);
          }} 
          className="gap-2 h-11 px-6 font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/30"
        >
          <Plus className="h-5 w-5" />
          Add Task
        </Button>
      </div>

      {/* Task List */}
      <div className="border rounded-2xl bg-card/50 backdrop-blur-sm overflow-hidden shadow-sm">
        {/* Header row */}
        <div className="flex items-center gap-4 p-5 bg-muted/30 border-b text-sm font-medium text-muted-foreground">
          <div className="w-8" />
          <div className="flex-1">Task Details</div>
          <div className="w-[340px] text-center">DMT Progress</div>
          <div className="w-[140px]">Timeline</div>
          <div className="w-[140px]">Assignee</div>
          <div className="w-10" />
        </div>
        
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
              <Plus className="h-10 w-10 text-muted-foreground/50" />
            </div>
            <h3 className="font-semibold text-lg mb-2">No tasks yet</h3>
            <p className="text-muted-foreground mb-6 max-w-sm">
              Create your first task to start managing your project
            </p>
            <Button 
              onClick={() => {
                setParentTaskId(null);
                setIsCreateDialogOpen(true);
              }}
              className="gap-2 h-11 px-6 font-semibold bg-primary hover:bg-primary/90 shadow-lg"
            >
              <Plus className="h-5 w-5" />
              Create First Task
            </Button>
          </div>
        ) : (
          tasks.map((task, idx) => renderTask(task, 0, idx))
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
