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

interface TreeNode {
  task: Task;
  x: number;
  y: number;
  children?: TreeNode[];
  level: number;
}

export const TreeView = ({ projectId }: TreeViewProps) => {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [parentTaskId, setParentTaskId] = useState<string | null>(null);
  const [zoomedTask, setZoomedTask] = useState<Task | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<Task[]>([]);
  const [menuTask, setMenuTask] = useState<Task | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ x: number; y: number } | null>(null);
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

  // Create or get project task (root node)
  const { data: projectTask } = useQuery({
    queryKey: ["projectTask", projectId],
    queryFn: async () => {
      if (!project) return null;
      
      // Check if project task exists (task with name matching project name and no parent)
      const { data: existing } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .is("parent_id", null)
        .eq("name", project.name)
        .maybeSingle();
      
      if (existing) return existing;
      
      // Create project task if it doesn't exist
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
    },
    enabled: !!projectId && !!project,
  });

  const buildTaskTree = (flatTasks: any[], projectTask: Task | null): Task[] => {
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];

    // Filter out project task from regular tasks
    const projectTaskId = projectTask?.id;
    const regularTasks = flatTasks.filter(t => t.id !== projectTaskId);

    regularTasks.forEach(task => {
      taskMap.set(task.id, { ...task, children: [], weight: 1 });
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
            taskMap.set(projectTask.id, { ...projectTask, children: [], weight: 1 });
          }
          taskMap.get(projectTask.id)!.children!.push(taskNode);
        } else {
          rootTasks.push(taskNode);
        }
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

    // Return project task as root if it exists, otherwise return root tasks
    if (projectTask && taskMap.has(projectTask.id)) {
      const projectTaskNode = taskMap.get(projectTask.id)!;
      calculateWeight(projectTaskNode);
      return [projectTaskNode];
    }
    
    rootTasks.forEach(calculateWeight);
    return rootTasks;
  };

  const displayTasks = useMemo(() => {
    if (!tasks.length && !projectTask) return [];
    return buildTaskTree(tasks, projectTask);
  }, [tasks, projectTask]);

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

  // Binary tree layout algorithm - hierarchical tree structure
  const buildBinaryTreeLayout = useCallback((
    tasks: Task[],
    level: number = 0,
    minX: number = 5,
    maxX: number = 95,
    startY: number = 12,
    levelHeight: number = 18
  ): TreeNode[] => {
    if (tasks.length === 0) return [];
    
    const nodes: TreeNode[] = [];
    const availableWidth = maxX - minX;
    const spacing = tasks.length > 1 ? availableWidth / (tasks.length + 1) : availableWidth / 2;
    
    tasks.forEach((task, index) => {
      // Position node at calculated x position (centered if single node)
      const nodeX = tasks.length === 1 
        ? minX + (availableWidth / 2)
        : minX + spacing * (index + 1);
      const nodeY = startY + (level * levelHeight);
      
      // Ensure coordinates are within viewBox bounds (0-100)
      const clampedX = Math.max(8, Math.min(92, nodeX));
      const clampedY = Math.max(8, Math.min(92, nodeY));
      
      // Recursively build children if they exist
      let childrenNodes: TreeNode[] | undefined;
      if (task.children && task.children.length > 0) {
        // Calculate width for children - distribute evenly below parent
        const childWidth = spacing * 1.5; // Give children some width
        const childMinX = tasks.length === 1
          ? clampedX - (childWidth / 2)
          : (index === 0 
              ? minX 
              : minX + spacing * index);
        const childMaxX = tasks.length === 1
          ? clampedX + (childWidth / 2)
          : (index === tasks.length - 1
              ? maxX
              : minX + spacing * (index + 2));
        
        const childAvailableWidth = childMaxX - childMinX;
        const childSpacing = task.children.length > 1 
          ? childAvailableWidth / (task.children.length + 1)
          : childAvailableWidth / 2;
        
        childrenNodes = task.children.map((child, childIndex) => {
          const childX = task.children!.length === 1
            ? clampedX
            : childMinX + childSpacing * (childIndex + 1);
          const childY = clampedY + levelHeight;
          const clampedChildX = Math.max(8, Math.min(92, childX));
          const clampedChildY = Math.max(8, Math.min(92, childY));
          
          const childNode: TreeNode = {
            task: child,
            x: clampedChildX,
            y: clampedChildY,
            level: level + 1,
          };
          
          // Recursively add grandchildren
          if (child.children && child.children.length > 0) {
            const grandChildMinX = childIndex === 0
              ? childMinX
              : childMinX + (childSpacing * childIndex);
            const grandChildMaxX = childIndex === task.children!.length - 1
              ? childMaxX
              : childMinX + (childSpacing * (childIndex + 2));
            
            childNode.children = buildBinaryTreeLayout(
              child.children,
              level + 2,
              grandChildMinX,
              grandChildMaxX,
              startY,
              levelHeight
            );
          }
          
          return childNode;
        });
      }
      
      const node: TreeNode = {
        task,
        x: clampedX,
        y: clampedY,
        level,
        children: childrenNodes,
      };
      
      nodes.push(node);
    });
    
    return nodes;
  }, []);

  const treeNodes = useMemo(() => {
    const tasksToDisplay = zoomedTask ? (zoomedTask.children || []) : displayTasks;
    if (tasksToDisplay.length === 0) return [];
    
    return buildBinaryTreeLayout(tasksToDisplay);
  }, [displayTasks, zoomedTask, buildBinaryTreeLayout]);
  
  // Flatten nodes for rendering
  const flattenNodes = useCallback((nodes: TreeNode[]): TreeNode[] => {
    const result: TreeNode[] = [];
    nodes.forEach(node => {
      result.push(node);
      if (node.children) {
        result.push(...flattenNodes(node.children));
      }
    });
    return result;
  }, []);

  const allNodes = useMemo(() => flattenNodes(treeNodes), [treeNodes, flattenNodes]);
  

  const getProgressColor = (progress: number, isRoot: boolean = false) => {
    // Root node has distinct purple/indigo color
    if (isRoot) {
      return "from-purple-600 to-indigo-700";
    }
    
    if (progress === 0) return "from-slate-600 to-slate-700";
    if (progress < 30) return "from-rose-500 to-rose-600";
    if (progress < 60) return "from-amber-500 to-amber-600";
    if (progress < 100) return "from-sky-500 to-sky-600";
    return "from-emerald-500 to-emerald-600";
  };

  const getProgressBorder = (progress: number, isRoot: boolean = false) => {
    // Root node has distinct purple border
    if (isRoot) {
      return "border-purple-400";
    }
    
    if (progress === 0) return "border-slate-500";
    if (progress < 30) return "border-rose-400";
    if (progress < 60) return "border-amber-400";
    if (progress < 100) return "border-sky-400";
    return "border-emerald-400";
  };
  
  const getProgressColorRGB = (progress: number, isRoot: boolean = false): [string, string] => {
    if (isRoot) {
      return ['#9333ea', '#6366f1']; // purple to indigo
    }
    
    if (progress === 0) return ['#475569', '#334155'];
    if (progress < 30) return ['#f43f5e', '#e11d48'];
    if (progress < 60) return ['#f59e0b', '#d97706'];
    if (progress < 100) return ['#0ea5e9', '#0284c7'];
    return ['#10b981', '#059669'];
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

  // Calculate path from parent to child (binary tree connection)
  const getParentChildPath = (parent: TreeNode, child: TreeNode): string => {
    const nodeRadius = 4; // In viewBox coordinates (0-100 scale)
    const parentX = parent.x;
    const parentY = parent.y + nodeRadius; // Bottom of parent circle
    const childX = child.x;
    const childY = child.y - nodeRadius; // Top of child circle
    
    // Create a path with slight curve or straight line
    const midY = parentY + (childY - parentY) / 2;
    
    return `M ${parentX} ${parentY} L ${parentX} ${midY} L ${childX} ${midY} L ${childX} ${childY}`;
  };

  const renderTreeConnections = () => {
    const paths: JSX.Element[] = [];
    
    const renderConnections = (nodes: TreeNode[]) => {
      nodes.forEach(node => {
        if (node.children && node.children.length > 0) {
          node.children.forEach(child => {
            const pathData = getParentChildPath(node, child);
            paths.push(
              <path
                key={`${node.task.id}-${child.task.id}`}
                d={pathData}
                fill="none"
                stroke="hsl(var(--muted-foreground))"
                strokeWidth="1.2"
                strokeOpacity="0.35"
                className="transition-opacity hover:opacity-60"
              />
            );
            // Recursively render connections for children
            if (child.children && child.children.length > 0) {
              renderConnections([child]);
            }
          });
        }
      });
    };
    
    renderConnections(treeNodes);
    return paths;
  };

  const renderCircularNode = (node: TreeNode, index: number, totalNodes: number) => {
    const { task, x, y, level } = node;
    const isRoot = level === 0; // Root level nodes
    const nodeRadius = 4; // In viewBox coordinates (0-100 scale)
    const [fromColor, toColor] = getProgressColorRGB(task.progress, isRoot);
    const borderColor = isRoot ? '#a855f7' : 
                       task.progress === 0 ? '#64748b' :
                       task.progress < 30 ? '#f43f5e' :
                       task.progress < 60 ? '#f59e0b' :
                       task.progress < 100 ? '#0ea5e9' : '#10b981';
    
    return (
      <g key={task.id} className="group/node">
        {/* Circular button */}
        <circle
          cx={x}
          cy={y}
          r={nodeRadius}
          className="cursor-pointer transition-all duration-300 ease-out hover:r-[4.5] hover:opacity-90 drop-shadow-lg"
          style={{
            fill: `url(#gradient-${task.id})`,
            stroke: borderColor,
            strokeWidth: isRoot ? 3.5 : 3,
          }}
          onClick={() => setSelectedTask(task)}
        />
        
        {/* Progress ring */}
        <circle
          cx={x}
          cy={y}
          r={nodeRadius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.3)"
          strokeWidth="0.4"
          strokeDasharray={`${2 * Math.PI * nodeRadius}`}
          strokeDashoffset={`${2 * Math.PI * nodeRadius * (1 - task.progress / 100)}`}
          transform={`rotate(-90 ${x} ${y})`}
          className="pointer-events-none"
        />
        
        {/* Root node indicator */}
        {isRoot && (
          <circle
            cx={x}
            cy={y - nodeRadius - 1}
            r={0.8}
            fill="#fbbf24"
            stroke="#f59e0b"
            strokeWidth="0.1"
            className="pointer-events-none"
          />
        )}
        
        {/* Task name text */}
        <text
          x={x}
          y={y - 0.6}
          textAnchor="middle"
          className="pointer-events-none select-none fill-white font-semibold"
          style={{ fontSize: '0.9px' }}
        >
          {task.name.length > 12 ? task.name.substring(0, 12) + '...' : task.name}
        </text>
        
        {/* Progress percentage */}
        <text
          x={x}
          y={y + 0.6}
          textAnchor="middle"
          className="pointer-events-none select-none fill-white font-bold"
          style={{ fontSize: '1px' }}
        >
          {task.progress}%
        </text>
        
        {/* Milestone indicator (diamond shape) */}
        {task.is_milestone && !isRoot && (
          <polygon
            points={`${x + nodeRadius - 1},${y - nodeRadius + 1 - 0.5} ${x + nodeRadius - 1 + 0.5},${y - nodeRadius + 1} ${x + nodeRadius - 1},${y - nodeRadius + 1 + 0.5} ${x + nodeRadius - 1 - 0.5},${y - nodeRadius + 1}`}
            fill="#fbbf24"
            stroke="#f59e0b"
            strokeWidth="0.1"
            className="pointer-events-none"
          />
        )}
        
        {/* Menu trigger circle */}
        <g className="opacity-0 group-hover/node:opacity-100 transition-opacity">
          <circle
            cx={x - nodeRadius + 1.2}
            cy={y + nodeRadius - 1.2}
            r={1.2}
            fill="rgba(0, 0, 0, 0.6)"
            className="cursor-pointer hover:fill-black/80"
            onClick={(e) => {
              e.stopPropagation();
              const svgElement = e.currentTarget.ownerSVGElement;
              if (svgElement) {
                const svgRect = svgElement.getBoundingClientRect();
                const point = svgElement.createSVGPoint();
                point.x = x - nodeRadius + 1.2;
                point.y = y + nodeRadius - 1.2;
                const screenPoint = point.matrixTransform(svgElement.getScreenCTM());
                setMenuPosition({ x: screenPoint.x, y: screenPoint.y });
                setMenuTask(task);
              }
            }}
          />
          <text
            x={x - nodeRadius + 1.2}
            y={y + nodeRadius - 1.2}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-white text-[1.5px] font-bold pointer-events-none"
          >
            ⋯
          </text>
        </g>
      </g>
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


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Tree View</h2>
          <p className="text-muted-foreground mt-1">
            Hierarchical task tree visualization • Root nodes highlighted in purple • Click nodes to view details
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
      <div className="flex items-center gap-6 text-sm text-muted-foreground px-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-purple-600 to-indigo-700 shadow-sm border-2 border-purple-400" />
          <span className="font-medium">Root Node</span>
        </div>
        <div className="h-4 w-px bg-border" />
        <span className="font-medium text-foreground">Progress:</span>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 shadow-sm" />
          <span>0%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-rose-500 to-rose-600 shadow-sm" />
          <span>&lt;30%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 shadow-sm" />
          <span>&lt;60%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-sky-500 to-sky-600 shadow-sm" />
          <span>&lt;100%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-sm" />
          <span>100%</span>
        </div>
      </div>
      
      {/* Tree container */}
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
          <div className="relative w-full" style={{ paddingBottom: '80%', minHeight: '600px' }}>
            <svg 
              className="absolute inset-0 w-full h-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="xMidYMin meet"
            >
              {/* Define gradients for each task */}
              <defs>
                {allNodes.map((node) => {
                  const isRoot = node.level === 0;
                  const [fromColor, toColor] = getProgressColorRGB(node.task.progress, isRoot);
                  return (
                    <radialGradient key={`gradient-${node.task.id}`} id={`gradient-${node.task.id}`}>
                      <stop offset="0%" stopColor={fromColor} stopOpacity="1" />
                      <stop offset="100%" stopColor={toColor} stopOpacity="1" />
                    </radialGradient>
                  );
                })}
                {/* Arrow marker for paths */}
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="10"
                  refX="9"
                  refY="3"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 10 3, 0 6"
                    fill="hsl(var(--muted-foreground))"
                    fillOpacity="0.3"
                  />
                </marker>
              </defs>
              
              {/* Render tree connections (parent to children) */}
              {renderTreeConnections()}
              
              {/* Render circular nodes */}
              {allNodes.map((node, index) => renderCircularNode(node, index, allNodes.length))}
            </svg>
          </div>
        )}
      </div>

      {/* Floating menu for task actions - rendered outside SVG */}
      {menuTask && menuPosition && (
        <>
          <div
            className="fixed z-50 bg-popover border rounded-lg shadow-lg"
            style={{
              left: `${menuPosition.x}px`,
              top: `${menuPosition.y + 25}px`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-1">
              <div
                className="px-2 py-1.5 text-sm cursor-pointer hover:bg-accent rounded-sm"
                onClick={() => {
                  setSelectedTask(menuTask);
                  setMenuTask(null);
                }}
              >
                Edit
              </div>
              <div
                className="px-2 py-1.5 text-sm cursor-pointer hover:bg-accent rounded-sm text-destructive"
                onClick={() => {
                  deleteTask.mutate(menuTask.id);
                  setMenuTask(null);
                }}
              >
                Delete
              </div>
            </div>
          </div>
          {/* Click outside to close */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuTask(null)}
          />
        </>
      )}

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
