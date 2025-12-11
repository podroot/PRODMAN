import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, ChevronRight, ChevronDown, MoreHorizontal, Calendar, User, Diamond, Paintbrush, Factory, FlaskConical, TreePine } from "lucide-react";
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

  // Get project info
  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!projectId,
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("position");
      
      if (error) throw error;
      return data;
    },
  });

  // Create or get project task
  const { data: projectTask } = useQuery({
    queryKey: ["projectTask", projectId],
    queryFn: async () => {
      // Check if project task exists (task with name matching project name and no parent)
      const { data: existing } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .is("parent_id", null)
        .eq("name", project?.name || "")
        .maybeSingle();
      
      if (existing) return existing;
      
      // Create project task if it doesn't exist
      if (project) {
        const { data: newTask, error } = await supabase
          .from("tasks")
          .insert({
            project_id: projectId,
            parent_id: null,
            name: project.name,
            description: project.description || null,
            progress: 0,
            position: -1, // Special position for project task
          })
          .select()
          .single();
        
        if (error) throw error;
        return newTask;
      }
      return null;
    },
    enabled: !!projectId && !!project,
  });

  // Calculate project progress from level 2 tasks (direct children)
  const calculatedProjectProgress = useMemo(() => {
    if (!projectTask || !tasks.length) return 0;
    
    const level2Tasks = tasks.filter(t => t.parent_id === projectTask.id);
    if (level2Tasks.length === 0) return 0;
    
    const totalProgress = level2Tasks.reduce((sum, task) => sum + (task.progress || 0), 0);
    return Math.round(totalProgress / level2Tasks.length);
  }, [projectTask, tasks]);

  // Update project task progress when level 2 tasks change
  const updateProjectProgress = useMutation({
    mutationFn: async (progress: number) => {
      if (!projectTask) return;
      const { error } = await supabase
        .from("tasks")
        .update({ progress })
        .eq("id", projectTask.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
    },
  });

  useEffect(() => {
    if (projectTask && calculatedProjectProgress !== projectTask.progress) {
      updateProjectProgress.mutate(calculatedProjectProgress);
    }
  }, [calculatedProjectProgress, projectTask]);

  const buildTaskTree = (flatTasks: any[]): Task[] => {
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];

    // Filter out project task from regular tasks
    const projectTaskId = projectTask?.id;
    const regularTasks = flatTasks.filter(t => t.id !== projectTaskId);

    regularTasks.forEach(task => {
      taskMap.set(task.id, { ...task, children: [] });
    });

    regularTasks.forEach(task => {
      const taskNode = taskMap.get(task.id)!;
      if (task.parent_id) {
        const parent = taskMap.get(task.parent_id);
        if (parent) {
          parent.children!.push(taskNode);
        }
      } else {
        // If task has no parent, it should be a child of project task
        if (projectTask) {
          if (!taskMap.has(projectTask.id)) {
            taskMap.set(projectTask.id, { ...projectTask, children: [] });
          }
          taskMap.get(projectTask.id)!.children!.push(taskNode);
      } else {
        rootTasks.push(taskNode);
        }
      }
    });

    // Return project task as root if it exists, otherwise return root tasks
    if (projectTask && taskMap.has(projectTask.id)) {
      return [taskMap.get(projectTask.id)!];
    }
    return rootTasks;
  };

  const displayTasks = useMemo(() => {
    if (!tasks.length) return [];
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];

    // Filter out project task from regular tasks
    const projectTaskId = projectTask?.id;
    const regularTasks = tasks.filter(t => t.id !== projectTaskId);

    regularTasks.forEach(task => {
      taskMap.set(task.id, { ...task, children: [] });
    });

    regularTasks.forEach(task => {
      const taskNode = taskMap.get(task.id)!;
      if (task.parent_id) {
        const parent = taskMap.get(task.parent_id);
        if (parent) {
          parent.children!.push(taskNode);
        }
      } else {
        // If task has no parent, it should be a child of project task
        if (projectTask) {
          if (!taskMap.has(projectTask.id)) {
            taskMap.set(projectTask.id, { ...projectTask, children: [] });
          }
          taskMap.get(projectTask.id)!.children!.push(taskNode);
        } else {
          rootTasks.push(taskNode);
        }
      }
    });

    // Return project task as root if it exists, otherwise return root tasks
    if (projectTask && taskMap.has(projectTask.id)) {
      return [taskMap.get(projectTask.id)!];
    }
    return rootTasks;
  }, [tasks, projectTask]);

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
      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 rounded-md bg-design flex items-center justify-center shadow-sm shadow-design/20">
                <span className="text-xs font-bold text-design-foreground">D</span>
              </div>
              <div className="w-16">
                <div className="h-2 bg-design/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-design transition-all duration-500 ease-out water-flow"
                    style={{ width: `${task.design_progress || 0}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-muted-foreground mt-0.5 block">{task.design_progress || 0}%</span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>Design Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 rounded-md bg-manufacture flex items-center justify-center shadow-sm shadow-manufacture/20">
                <span className="text-xs font-bold text-manufacture-foreground">M</span>
              </div>
              <div className="w-16">
                <div className="h-2 bg-manufacture/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-manufacture transition-all duration-500 ease-out water-flow"
                    style={{ width: `${task.manufacture_progress || 0}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-muted-foreground mt-0.5 block">{task.manufacture_progress || 0}%</span>
              </div>
            </div>
          </TooltipTrigger>
          <TooltipContent>Manufacture Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1.5">
              <div className="w-7 h-7 rounded-md bg-test flex items-center justify-center shadow-sm shadow-test/20">
                <span className="text-xs font-bold text-test-foreground">T</span>
              </div>
              <div className="w-16">
                <div className="h-2 bg-test/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-test transition-all duration-500 ease-out water-flow"
                    style={{ width: `${task.test_progress || 0}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-muted-foreground mt-0.5 block">{task.test_progress || 0}%</span>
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
            border-b border-border group cursor-pointer rounded-none
            ${level === 0 ? 'bg-card shadow-sm' : 'bg-muted/30'}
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
                className="h-8 w-8 p-0 rounded-lg hover:bg-primary/10 border border-border/50"
                onClick={(e) => toggleExpand(task.id, e)}
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4 text-primary" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-muted border border-border flex items-center justify-center">
                {level === 0 ? (
                  <span className="text-[10px] font-semibold text-foreground">node</span>
                ) : (
                  <TreePine className="h-4 w-4 text-foreground" />
                )}
              </div>
            )}
          </div>

          {/* Milestone indicator */}
          {task.is_milestone && (
            <div className="w-5 h-5 rounded-md bg-warning/15 border border-warning/30 flex items-center justify-center flex-shrink-0 shadow-sm">
              <Diamond className="h-3 w-3 text-warning fill-warning" />
            </div>
          )}

          {/* Task Info - Better segregated */}
          <div className="flex-1 min-w-0 pr-8 border-r border-border/30">
            <div className="flex flex-col gap-2">
              <h3 className="font-semibold text-base text-foreground leading-tight break-words">{task.name}</h3>
              {hasChildren && (
                <div className="flex items-center mt-1">
                  <Badge variant="secondary" className="text-xs font-medium px-2.5 py-1 h-6 rounded-full border border-border/50">
                    {task.children!.length} subtask{task.children!.length !== 1 ? 's' : ''}
                  </Badge>
                </div>
              )}
              {task.description && (
                <p className="text-sm text-muted-foreground leading-relaxed break-words max-w-2xl mt-1.5">
                  {task.description}
                </p>
              )}
            </div>
          </div>

          {/* DMT Progress - Better segregated with more spacing */}
          <div className="pl-8 pr-6 border-r border-border/30 flex-shrink-0">
            <DMTMiniProgress task={task} />
          </div>

          {/* Dates - Better segregated */}
          <div className="flex flex-col gap-2 px-3">
            {task.is_milestone && task.end_date ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-warning/10 border border-warning/20 text-warning flex-shrink-0">
                <Calendar className="h-3.5 w-3.5" />
                <span className="text-xs font-medium whitespace-nowrap">{format(new Date(task.end_date), "MMM d, yyyy")}</span>
              </div>
            ) : task.start_date && task.end_date ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/60 border border-border/50 text-muted-foreground flex-shrink-0">
                <Calendar className="h-3.5 w-3.5" />
                <span className="text-xs font-medium whitespace-nowrap">
                  {format(new Date(task.start_date), "MMM d")} - {format(new Date(task.end_date), "MMM d")}
                </span>
              </div>
            ) : null}

            {/* Assignee */}
            {task.assignee && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/5 border border-primary/20 flex-shrink-0">
                <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center">
                  <User className="h-3 w-3 text-primary" />
                </div>
                <span className="text-xs font-medium whitespace-nowrap">{task.assignee}</span>
              </div>
            )}
          </div>

          {/* Menu - Always visible */}
          <div className="ml-4 mr-2" onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-9 w-9 p-0 opacity-100 hover:opacity-100 transition-opacity rounded-lg border border-border/30 animated-bg hover:animated-bg"
                >
                  <MoreHorizontal className="h-5 w-5 text-white relative z-10" />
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
          <div className="bg-muted/20 rounded-none">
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
            {displayTasks.length > 0 && displayTasks[0]?.children ? displayTasks[0].children.length : 0} task{displayTasks.length > 0 && displayTasks[0]?.children && displayTasks[0].children.length !== 1 ? 's' : ''} in this project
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
      <div className="border-2 rounded-none bg-card/50 backdrop-blur-sm overflow-hidden shadow-lg w-full">
        {/* Header row */}
        <div className="flex items-center gap-4 p-4 bg-muted/40 border-b-2 border-border/50 text-sm font-bold text-foreground">
          <div className="w-8" />
          <div className="flex-1 text-sm">Task Details</div>
          <div className="w-[280px] text-center text-sm px-4 border-x border-border/30">DMT Progress</div>
          <div className="w-[180px] text-sm px-3">Timeline & Assignee</div>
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
          displayTasks.map((task, idx) => renderTask(task, 0, idx))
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
