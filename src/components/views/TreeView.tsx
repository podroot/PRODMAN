import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Diamond, User, ChevronRight, ChevronDown, MoreHorizontal, Paintbrush, Factory, FlaskConical } from "lucide-react";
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
}

export const TreeView = ({ projectId }: TreeViewProps) => {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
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
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(taskId)) {
      newExpanded.delete(taskId);
    } else {
      newExpanded.add(taskId);
    }
    setExpandedNodes(newExpanded);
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
      <div className="flex items-center gap-3 mt-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <Paintbrush className="h-3 w-3 text-design" />
              <div className="w-16 h-1.5 bg-design/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-design transition-all"
                  style={{ width: `${task.design_progress || 0}%` }}
                />
              </div>
              <span className="text-xs text-design font-medium">{task.design_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Design Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <Factory className="h-3 w-3 text-manufacture" />
              <div className="w-16 h-1.5 bg-manufacture/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-manufacture transition-all"
                  style={{ width: `${task.manufacture_progress || 0}%` }}
                />
              </div>
              <span className="text-xs text-manufacture font-medium">{task.manufacture_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Manufacture Progress</TooltipContent>
        </Tooltip>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <FlaskConical className="h-3 w-3 text-test" />
              <div className="w-16 h-1.5 bg-test/20 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-test transition-all"
                  style={{ width: `${task.test_progress || 0}%` }}
                />
              </div>
              <span className="text-xs text-test font-medium">{task.test_progress || 0}%</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>Test Progress</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );

  const renderNode = (task: Task, level: number = 0) => {
    const hasChildren = task.children && task.children.length > 0;
    const isExpanded = expandedNodes.has(task.id);
    const quantity = getQuantity(task);
    
    return (
      <div key={task.id} className="relative">
        {/* Connection lines */}
        {level > 0 && (
          <>
            <div 
              className="absolute left-0 top-0 bottom-1/2 w-px bg-border" 
              style={{ left: `${(level - 1) * 2 + 0.5}rem` }} 
            />
            <div 
              className="absolute top-1/2 w-4 h-px bg-border" 
              style={{ left: `${(level - 1) * 2 + 0.5}rem` }} 
            />
          </>
        )}
        
        <div
          className="mb-2"
          style={{ marginLeft: `${level * 2}rem` }}
        >
          <div 
            className="p-3 rounded-lg border bg-card hover:shadow-md transition-all cursor-pointer group"
            onClick={() => setSelectedTask(task)}
          >
            <div className="flex items-start gap-2">
              {/* Expand/Collapse */}
              <div className="w-5 flex-shrink-0 mt-0.5">
                {hasChildren ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-5 w-5 p-0"
                    onClick={(e) => toggleExpand(task.id, e)}
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronRight className="h-3 w-3" />
                    )}
                  </Button>
                ) : null}
              </div>

              {task.is_milestone && (
                <Diamond className="h-4 w-4 text-warning fill-warning flex-shrink-0 mt-0.5" />
              )}
              
              <div className="flex-1 min-w-0">
                {/* Name + Quantity */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold">{task.name}</span>
                  {quantity !== null && quantity > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      Qty: {quantity}
                    </Badge>
                  )}
                  {task.assignee && (
                    <Badge variant="outline" className="gap-1 text-xs">
                      <User className="h-2.5 w-2.5" />
                      {task.assignee}
                    </Badge>
                  )}
                  {hasChildren && (
                    <Badge variant="outline" className="text-xs">
                      {task.children!.length} subtask{task.children!.length !== 1 ? 's' : ''}
                    </Badge>
                  )}
                </div>

                {/* DMT Progress */}
                <DMTMiniProgress task={task} />
              </div>

              {/* 3-dot menu */}
              <div onClick={(e) => e.stopPropagation()}>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100">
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
          </div>
        </div>

        {isExpanded && hasChildren && (
          <div>
            {task.children!.map(child => renderNode(child, level + 1))}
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
      <p className="text-sm text-muted-foreground">Click on any task to view details and edit.</p>
      
      <div className="space-y-2">
        {tasks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No tasks available
          </div>
        ) : (
          tasks.map(task => renderNode(task))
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
