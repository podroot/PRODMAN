import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { User, Calendar, Diamond, GripVertical, Paintbrush, Factory, FlaskConical } from "lucide-react";
import { format } from "date-fns";
import { EditTaskDialog } from "../dialogs/EditTaskDialog";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface KanbanViewProps {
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
  is_milestone: boolean;
  project_id: string;
  position: number;
  team_id: string | null;
  parent_id: string | null;
}

const stages = [
  { id: "not-started", label: "Not Started", progressRange: [0, 0], targetProgress: 0, color: "bg-slate-500" },
  { id: "in-progress", label: "In Progress", progressRange: [1, 49], targetProgress: 25, color: "bg-blue-500" },
  { id: "half-done", label: "Half Done", progressRange: [50, 79], targetProgress: 50, color: "bg-amber-500" },
  { id: "almost-done", label: "Almost Done", progressRange: [80, 99], targetProgress: 90, color: "bg-violet-500" },
  { id: "completed", label: "Completed", progressRange: [100, 100], targetProgress: 100, color: "bg-emerald-500" },
];

// Calculate average progress from D, M, T percentages (same as Gantt view)
const calculateAverageProgress = (task: Task): number => {
  const design = task.design_progress || 0;
  const manufacture = task.manufacture_progress || 0;
  const test = task.test_progress || 0;
  
  // Calculate average of the three percentages
  const avg = Math.round((design + manufacture + test) / 3);
  return Math.max(0, Math.min(100, avg));
};

const DMTMiniProgress = ({ task }: { task: Task }) => (
  <TooltipProvider>
    <div className="flex items-center gap-1.5 mt-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-1">
            <div className="flex items-center gap-1 mb-1">
              <div className="w-6 h-6 rounded-md bg-design flex items-center justify-center shadow-sm shadow-design/20">
                <span className="text-[10px] font-bold text-design-foreground">D</span>
              </div>
              <span className="text-[9px] font-medium text-muted-foreground">{task.design_progress || 0}%</span>
            </div>
            <div className="h-1.5 bg-design/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-design transition-all duration-500" 
                style={{ width: `${task.design_progress || 0}%` }} 
              />
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>Design: {task.design_progress || 0}%</TooltipContent>
      </Tooltip>
      
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-1">
            <div className="flex items-center gap-1 mb-1">
              <div className="w-6 h-6 rounded-md bg-manufacture flex items-center justify-center shadow-sm shadow-manufacture/20">
                <span className="text-[10px] font-bold text-manufacture-foreground">M</span>
              </div>
              <span className="text-[9px] font-medium text-muted-foreground">{task.manufacture_progress || 0}%</span>
            </div>
            <div className="h-1.5 bg-manufacture/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-manufacture transition-all duration-500" 
                style={{ width: `${task.manufacture_progress || 0}%` }} 
              />
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>Manufacture: {task.manufacture_progress || 0}%</TooltipContent>
      </Tooltip>
      
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-1">
            <div className="flex items-center gap-1 mb-1">
              <div className="w-6 h-6 rounded-md bg-test flex items-center justify-center shadow-sm shadow-test/20">
                <span className="text-[10px] font-bold text-test-foreground">T</span>
              </div>
              <span className="text-[9px] font-medium text-muted-foreground">{task.test_progress || 0}%</span>
            </div>
            <div className="h-1.5 bg-test/20 rounded-full overflow-hidden">
              <div 
                className="h-full bg-test transition-all duration-500" 
                style={{ width: `${task.test_progress || 0}%` }} 
              />
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent>Test: {task.test_progress || 0}%</TooltipContent>
      </Tooltip>
    </div>
  </TooltipProvider>
);

const TaskCard = ({ task, onClick }: { task: Task; onClick: () => void }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const avgProgress = calculateAverageProgress(task);

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group border-2 border-border/50 bg-card w-full"
      onClick={onClick}
    >
      <CardHeader className="p-4 pb-3 border-b border-border/30">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 leading-tight w-full">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
          {task.is_milestone && (
            <div className="w-6 h-6 rounded-lg bg-warning/15 border border-warning/30 flex items-center justify-center flex-shrink-0">
              <Diamond className="h-3 w-3 text-warning fill-warning" />
            </div>
          )}
          <span className="font-semibold text-foreground flex-1 min-w-0 text-left line-clamp-2">{task.name}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 space-y-4">
        {/* Description */}
        {task.description && (
          <div className="w-full">
            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          </div>
        )}

        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground">Overall Progress</span>
            <span className="text-xs font-bold text-foreground">{avgProgress}%</span>
          </div>
          <Progress value={avgProgress} className="h-3 w-full" />
        </div>

        {/* DMT Progress */}
        <div className="pt-2 border-t border-border/30">
          <div className="space-y-3">
            <span className="text-xs font-semibold text-muted-foreground block mb-1">DMT Progress</span>
            <DMTMiniProgress task={task} />
          </div>
        </div>

        {/* Footer: Assignee and Date */}
        <div className="flex items-center gap-3 pt-2 border-t border-border/30">
          {task.assignee && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 flex-1 min-w-0">
              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                <User className="h-4 w-4 text-primary" />
              </div>
              <span className="text-xs font-semibold truncate">{task.assignee}</span>
            </div>
          )}
          
          {task.end_date && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border/30 text-xs font-medium text-muted-foreground whitespace-nowrap">
              <Calendar className="h-4 w-4" />
              <span>{format(new Date(task.end_date), "MMM d")}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const KanbanView = ({ projectId }: KanbanViewProps) => {
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const queryClient = useQueryClient();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("position");
      
      if (error) throw error;
      return data as Task[];
    },
  });

  const updateTaskProgress = useMutation({
    mutationFn: async ({ taskId, progress }: { taskId: string; progress: number }) => {
      const { error } = await supabase
        .from("tasks")
        .update({ progress })
        .eq("id", taskId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task moved successfully");
    },
    onError: () => {
      toast.error("Failed to move task");
    },
  });

  const getTasksByStage = (progressRange: number[]) => {
    return tasks.filter(task => {
      const avgProgress = calculateAverageProgress(task);
      return avgProgress >= progressRange[0] && avgProgress <= progressRange[1];
    });
  };

  const findStageByTaskId = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return null;
    const avgProgress = calculateAverageProgress(task);
    return stages.find(s => avgProgress >= s.progressRange[0] && avgProgress <= s.progressRange[1]);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find(t => t.id === event.active.id);
    setActiveTask(task || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const activeTaskId = active.id as string;
    const overId = over.id as string;

    const targetStage = stages.find(s => s.id === overId);
    if (targetStage) {
      const currentStage = findStageByTaskId(activeTaskId);
      if (currentStage?.id !== targetStage.id) {
        updateTaskProgress.mutate({
          taskId: activeTaskId,
          progress: targetStage.targetProgress,
        });
      }
      return;
    }

    const overTask = tasks.find(t => t.id === overId);
    if (overTask) {
      const overStage = findStageByTaskId(overId);
      const activeStage = findStageByTaskId(activeTaskId);
      if (overStage && activeStage?.id !== overStage.id) {
        updateTaskProgress.mutate({
          taskId: activeTaskId,
          progress: overStage.targetProgress,
        });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-muted shimmer" />
        <div className="text-muted-foreground">Loading board...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Kanban Board</h2>
        <p className="text-muted-foreground mt-1">
          Drag tasks between columns to update progress. Click a task to edit.
        </p>
      </div>
      
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 w-full">
          {stages.map((stage, stageIdx) => {
            const stageTasks = getTasksByStage(stage.progressRange);
            
            return (
              <div 
                key={stage.id} 
                className="space-y-4 animate-fade-in"
                style={{ animationDelay: `${stageIdx * 0.05}s` }}
              >
                {/* Column Header */}
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${stage.color}`} />
                    <h3 className="font-semibold">{stage.label}</h3>
                  </div>
                  <Badge variant="secondary" className="font-semibold">
                    {stageTasks.length}
                  </Badge>
                </div>
                
                {/* Column Content */}
                <SortableContext
                  items={stageTasks.map(t => t.id)}
                  strategy={verticalListSortingStrategy}
                  id={stage.id}
                >
                  <div
                    className="space-y-4 min-h-[300px] bg-muted/30 rounded-2xl p-4 transition-colors border border-border/30"
                    data-stage={stage.id}
                  >
                    {stageTasks.map((task, idx) => (
                      <div 
                        key={task.id}
                        className="animate-scale-in"
                        style={{ animationDelay: `${idx * 0.03}s` }}
                      >
                        <TaskCard
                          task={task}
                          onClick={() => setEditingTask(task)}
                        />
                      </div>
                    ))}
                    
                  </div>
                </SortableContext>
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeTask && (
            <Card className="cursor-grabbing shadow-2xl rotate-3 border-primary/50">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  {activeTask.is_milestone && (
                    <Diamond className="h-3 w-3 text-warning fill-warning" />
                  )}
                  <span className="truncate">{activeTask.name}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="flex items-center gap-2">
                  <Progress value={calculateAverageProgress(activeTask)} className="h-2 flex-1" />
                  <span className="text-xs font-semibold">{calculateAverageProgress(activeTask)}%</span>
                </div>
              </CardContent>
            </Card>
          )}
        </DragOverlay>
      </DndContext>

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
