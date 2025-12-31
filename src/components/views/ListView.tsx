import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, ChevronDown, Calendar, User, Diamond, Paintbrush, Factory, FlaskConical, TreePine, Plus } from "lucide-react";
import { CreateTaskDialog } from "../dialogs/CreateTaskDialog";
import { TaskDetailDialog } from "../dialogs/TaskDetailDialog";
import { format } from "date-fns";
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
  task_name?: string;
  task_position?: number;
  description: string | null;
  assignee: string | null;
  progress: number;
  design_progress?: number;
  manufacture_progress?: number;
  manufacturing_progress?: number;
  test_progress?: number;
  testing_progress?: number;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  parent_id: string | null;
  parent_task?: string | null;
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
  const { data: project, error: projectError } = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();
      
      if (error) {
        console.error("Error fetching project:", error);
        throw error;
      }
      console.log("Fetched project:", data);
      return data;
    },
    enabled: !!projectId,
    retry: 1,
  });

  // Get all tasks for this project (tasks where parent_task = project name or project_id matches)
  const { data: tasks = [], isLoading, error: tasksError } = useQuery({
    queryKey: ["tasks", projectId, project?.task_name, project?.id],
    queryFn: async () => {
      if (!project) {
        console.log("No project, returning empty array");
        return [];
      }
      
      // Try to get tasks using project_id first (new approach)
      // Then fallback to parent_task = project.task_name (old approach)
      let directTasks: any[] = [];
      let directError: any = null;
      
      // Method 1: Use project_id if available
      if (project.id) {
        const { data, error } = await supabase
          .from("tasks")
          .select("*")
          .eq("project_id", project.id)
          .order("task_position", { ascending: true });
        
        if (!error && data && data.length > 0) {
          directTasks = data;
          console.log(`Found ${data.length} tasks using project_id`);
        } else {
          directError = error;
        }
      }
      
      // Method 2: Fallback to parent_task = project.task_name
      if (directTasks.length === 0 && project.task_name) {
        const { data, error } = await supabase
          .from("tasks")
          .select("*")
          .eq("parent_task", project.task_name)
          .order("task_position", { ascending: true });
        
        if (!error && data) {
          directTasks = data;
          console.log(`Found ${data.length} tasks using parent_task`);
        } else if (error) {
          directError = error;
        }
      }
      
      if (directError && directTasks.length === 0) {
        console.error("Error fetching direct tasks:", directError);
        // Don't throw if we have no tasks - that's a valid state
        if (directError.code !== 'PGRST116') { // PGRST116 = no rows returned
          throw directError;
        }
      }
      
      // Collect all task names to find nested subtasks
      const allTaskNames = new Set<string>();
      const allTasks: any[] = [...(directTasks || [])];
      
      // Add all direct task names
      directTasks?.forEach(task => {
        if (task.task_name) {
          allTaskNames.add(task.task_name);
        }
      });
      
      // Recursively fetch all subtasks
      let foundNewTasks = true;
      let iterations = 0;
      const maxIterations = 100; // Safety limit
      
      while (foundNewTasks && iterations < maxIterations) {
        foundNewTasks = false;
        iterations++;
        const currentTaskNames = Array.from(allTaskNames);
        
        if (currentTaskNames.length > 0) {
          // Fetch all subtasks of current tasks
          const { data: subtasks, error: subtasksError } = await supabase
            .from("tasks")
            .select("*")
            .in("parent_task", currentTaskNames)
            .order("task_position", { ascending: true });
          
          if (subtasksError) {
            console.error("Error fetching subtasks:", subtasksError);
            // Don't throw - just log and continue with what we have
            break;
          }
          
          if (subtasks && subtasks.length > 0) {
            for (const subtask of subtasks) {
              // Only add if not already in allTasks
              if (!allTasks.find(t => t.id === subtask.id)) {
                allTasks.push(subtask);
                if (subtask.task_name && !allTaskNames.has(subtask.task_name)) {
                  allTaskNames.add(subtask.task_name);
                  foundNewTasks = true;
                }
              }
            }
          }
        }
      }
      
      console.log("Fetched tasks (including subtasks):", allTasks.length);
      return allTasks;
    },
    enabled: !!projectId && !!project,
    retry: 1,
  });

  const buildTaskTree = (flatTasks: any[]): Task[] => {
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];
    let projectTask: Task | null = null;

    // Add project as root task (position = 0, appears first)
    if (project) {
      projectTask = {
        id: project.id,
        name: project.task_name || project.name,
        description: project.description,
        assignee: project.task_assignee,
        progress: 0, // Progress is calculated separately
        design_progress: project.design_progress || 0,
        manufacture_progress: project.manufacturing_progress || 0,
        test_progress: project.testing_progress || 0,
        start_date: project.start_date,
        end_date: project.end_date,
        team_id: null,
        is_milestone: project.is_milestone || false,
        parent_id: null,
        parent_task: null,
        children: []
      };
      rootTasks.push(projectTask);
      taskMap.set(project.id, projectTask);
    }

    // Process all tasks
    flatTasks.forEach(task => {
      taskMap.set(task.id, { 
        ...task, 
        name: task.task_name || task.name,
        children: [] 
      });
    });

    flatTasks.forEach(task => {
      const taskNode = taskMap.get(task.id)!;
      // Check if task has parent_task (text field) instead of parent_id
      if (task.parent_task) {
        // Find parent by task_name
        const parent = Array.from(taskMap.values()).find(t => t.name === task.parent_task);
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(taskNode);
        } else if (projectTask && task.parent_task === (project.task_name || project.name)) {
          // Task's parent_task matches project name
          projectTask.children = projectTask.children || [];
          projectTask.children.push(taskNode);
        }
      } else {
        // If task has no parent_task, it should be a child of project task
        if (projectTask) {
          projectTask.children = projectTask.children || [];
          projectTask.children.push(taskNode);
        } else {
          rootTasks.push(taskNode);
        }
      }
    });

    // Sort children by created_at (oldest first) instead of alphabetical
    const sortChildren = (task: Task) => {
      if (task.children && task.children.length > 0) {
        task.children.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateA - dateB; // Oldest first
        });
        // Recursively sort children's children
        task.children.forEach(sortChildren);
      }
    };

    // Sort all children recursively
    if (projectTask && taskMap.has(projectTask.id)) {
      sortChildren(taskMap.get(projectTask.id)!);
      return [taskMap.get(projectTask.id)!];
    }
    rootTasks.forEach(sortChildren);
    return rootTasks;
  };

  const displayTasks = useMemo(() => {
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];

    // Add project as root task (position = 0, appears first)
    if (project) {
      const projectTask: Task = {
        id: project.id,
        name: project.task_name || project.name,
        description: project.description,
        assignee: project.task_assignee,
        progress: 0, // Progress is calculated separately
        design_progress: project.design_progress || 0,
        manufacturing_progress: project.manufacturing_progress || 0,
        testing_progress: project.testing_progress || 0,
        start_date: project.start_date,
        end_date: project.end_date,
        team_id: null,
        is_milestone: project.is_milestone || false,
        parent_id: null,
        task_position: -1, // Projects have position -1
        children: []
      };
      rootTasks.push(projectTask);
      taskMap.set(project.id, projectTask);
    }

    // Process all tasks
    tasks.forEach(task => {
      taskMap.set(task.id, { 
        ...task, 
        name: task.task_name || task.name,
        children: [] 
      });
    });

    // First pass: link all tasks to their parents
    tasks.forEach(task => {
      const taskNode = taskMap.get(task.id)!;
      
      // Skip if this is the project itself
      if (task.id === project?.id) {
        return;
      }
      
      // Link tasks by parent_task (text field)
      if (task.parent_task) {
        // Find parent by task_name - check both name and task_name fields
        const parent = Array.from(taskMap.values()).find(
          t => {
            const parentName = t.name || t.task_name || '';
            const taskParentName = task.parent_task || '';
            return parentName === taskParentName;
          }
        );
        
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(taskNode);
          console.log(`Linked task "${task.task_name || task.name}" to parent "${parent.name || parent.task_name}"`);
        } else {
          // If parent not found, check if it's the project
          const projectName = project?.task_name || project?.name || '';
          if (project && task.parent_task === projectName) {
            const projectTask = taskMap.get(project.id);
            if (projectTask) {
              projectTask.children = projectTask.children || [];
              projectTask.children.push(taskNode);
              console.log(`Linked task "${task.task_name || task.name}" to project`);
            }
          } else {
            // Parent not found - this might be a data inconsistency
            // For now, add to root or project as fallback
            console.warn(`Parent task "${task.parent_task}" not found for task "${task.task_name || task.name}". Available tasks:`, Array.from(taskMap.values()).map(t => t.name || t.task_name));
            if (project) {
              const projectTask = taskMap.get(project.id);
              if (projectTask) {
                projectTask.children = projectTask.children || [];
                projectTask.children.push(taskNode);
              }
            } else {
              rootTasks.push(taskNode);
            }
          }
        }
      } else {
        // Tasks with no parent_task are direct children of project
        if (project) {
          const projectTask = taskMap.get(project.id);
          if (projectTask) {
            projectTask.children = projectTask.children || [];
            projectTask.children.push(taskNode);
            console.log(`Linked root task "${task.task_name || task.name}" to project`);
          }
        } else {
          rootTasks.push(taskNode);
        }
      }
    });

    // Sort children by created_at (oldest first) instead of alphabetical
    const sortChildren = (task: Task) => {
      if (task.children && task.children.length > 0) {
        task.children.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateA - dateB; // Oldest first
        });
        // Recursively sort children's children
        task.children.forEach(sortChildren);
      }
    };

    // Return project as root if it exists, otherwise return root tasks
    const result = project && taskMap.has(project.id) 
      ? [taskMap.get(project.id)!] 
      : rootTasks;
    
    // Sort all children recursively by created_at
    result.forEach(sortChildren);
    
    console.log("Final task tree - Project:", project?.task_name || project?.name);
    console.log("Final task tree - Total tasks:", result.length);
    if (result.length > 0 && result[0].children) {
      console.log("Final task tree - Children count:", result[0].children.length);
    }
    
    return result;
  }, [tasks, project]);

  const deleteTask = useMutation({
    mutationFn: async (taskId: string) => {
      // First, get the task to find its task_name
      const { data: taskToDelete, error: fetchError } = await supabase
        .from("tasks")
        .select("task_name")
        .eq("id", taskId)
        .single();
      
      if (fetchError) {
        throw new Error(`Failed to fetch task: ${fetchError.message}`);
      }
      
      if (!taskToDelete || !taskToDelete.task_name) {
        throw new Error("Task not found or missing task_name");
      }
      
      const taskName = taskToDelete.task_name;
      
      // Collect all subtask names to delete (recursively)
      const taskNamesToDelete = new Set<string>();
      taskNamesToDelete.add(taskName); // Include the task itself
      
      // Recursively find all subtasks
      let foundNewTasks = true;
      let iterations = 0;
      const maxIterations = 100; // Safety limit
      
      while (foundNewTasks && iterations < maxIterations) {
        foundNewTasks = false;
        iterations++;
        const currentTaskNames = Array.from(taskNamesToDelete);
        
        // Fetch all subtasks in one query
        const { data: allSubtasks } = await supabase
          .from("tasks")
          .select("task_name")
          .in("parent_task", currentTaskNames);
        
        if (allSubtasks && allSubtasks.length > 0) {
          for (const subtask of allSubtasks) {
            if (subtask.task_name && !taskNamesToDelete.has(subtask.task_name)) {
              taskNamesToDelete.add(subtask.task_name);
              foundNewTasks = true;
            }
          }
        }
      }
      
      // Delete all tasks (including the original and all subtasks)
      if (taskNamesToDelete.size > 0) {
        const taskNamesArray = Array.from(taskNamesToDelete);
        
        // Delete in batches to avoid query size limits
        const batchSize = 100;
        for (let i = 0; i < taskNamesArray.length; i += batchSize) {
          const batch = taskNamesArray.slice(i, i + batchSize);
          const { error: deleteError } = await supabase
            .from("tasks")
            .delete()
            .in("task_name", batch);
          
          if (deleteError) {
            throw new Error(`Failed to delete tasks: ${deleteError.message}`);
          }
        }
      }
      
      return { deletedCount: taskNamesToDelete.size };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      const message = result.deletedCount > 1 
        ? `Task and ${result.deletedCount - 1} subtask(s) deleted successfully`
        : "Task deleted successfully";
      toast.success(message);
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "Unknown error occurred";
      toast.error(`Failed to delete task: ${errorMessage}`);
      console.error("Delete task error:", error);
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
                  <ChevronRight className="h-4 w-4 text-red-500" />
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

  // Show loading state
  if (isLoading || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-muted shimmer" />
        <div className="text-muted-foreground">
          {isLoading ? "Loading tasks..." : "Loading project..."}
        </div>
      </div>
    );
  }

  // Show error states
  if (tasksError) {
    console.error("Tasks query error:", tasksError);
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="text-destructive font-semibold">Error loading tasks</div>
        <div className="text-sm text-muted-foreground">
          {tasksError instanceof Error ? tasksError.message : String(tasksError)}
        </div>
        <Button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ["tasks", projectId] })}
          variant="outline"
        >
          Retry
        </Button>
      </div>
    );
  }

  if (projectError) {
    console.error("Project query error:", projectError);
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="text-destructive font-semibold">Error loading project</div>
        <div className="text-sm text-muted-foreground">
          {projectError instanceof Error ? projectError.message : String(projectError)}
        </div>
        <Button 
          onClick={() => queryClient.invalidateQueries({ queryKey: ["project", projectId] })}
          variant="outline"
        >
          Retry
        </Button>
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
        
        {(!tasks || tasks.length === 0) ? (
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
