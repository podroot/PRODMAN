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
  { id: "not-started", label: "Not Started", progressRange: [0, 0], targetProgress: 0 },
  { id: "in-progress", label: "In Progress", progressRange: [1, 49], targetProgress: 25 },
  { id: "half-done", label: "Half Done", progressRange: [50, 79], targetProgress: 50 },
  { id: "almost-done", label: "Almost Done", progressRange: [80, 99], targetProgress: 90 },
  { id: "completed", label: "Completed", progressRange: [100, 100], targetProgress: 100 },
];

const DMTMiniProgress = ({ task }: { task: Task }) => (
  <TooltipProvider>
    <div className="flex items-center gap-1 mt-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-1 h-1.5 bg-design/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-design transition-all" 
              style={{ width: `${task.design_progress || 0}%` }} 
            />
          </div>
        </TooltipTrigger>
        <TooltipContent className="flex items-center gap-1">
          <Paintbrush className="h-3 w-3" /> Design: {task.design_progress || 0}%
        </TooltipContent>
      </Tooltip>
      
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-1 h-1.5 bg-manufacture/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-manufacture transition-all" 
              style={{ width: `${task.manufacture_progress || 0}%` }} 
            />
          </div>
        </TooltipTrigger>
        <TooltipContent className="flex items-center gap-1">
          <Factory className="h-3 w-3" /> Manufacture: {task.manufacture_progress || 0}%
        </TooltipContent>
      </Tooltip>
      
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex-1 h-1.5 bg-test/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-test transition-all" 
              style={{ width: `${task.test_progress || 0}%` }} 
            />
          </div>
        </TooltipTrigger>
        <TooltipContent className="flex items-center gap-1">
          <FlaskConical className="h-3 w-3" /> Test: {task.test_progress || 0}%
        </TooltipContent>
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

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="cursor-pointer hover:shadow-md transition-shadow group"
      onClick={onClick}
    >
      <CardHeader className="p-3 pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>
          {task.is_milestone && (
            <Diamond className="h-3 w-3 text-warning fill-warning flex-shrink-0" />
          )}
          <span className="truncate">{task.name}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3 pt-0 space-y-2">
        {task.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {task.description}
          </p>
        )}
        
        <div className="flex items-center gap-2">
          <Progress value={task.progress} className="h-1.5 flex-1" />
          <span className="text-xs font-medium">{task.progress}%</span>
        </div>

        <DMTMiniProgress task={task} />

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          {task.assignee && (
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              <span className="truncate">{task.assignee}</span>
            </div>
          )}
          
          {task.end_date && (
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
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
    return tasks.filter(
      task => task.progress >= progressRange[0] && task.progress <= progressRange[1]
    );
  };

  const findStageByTaskId = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return null;
    return stages.find(s => task.progress >= s.progressRange[0] && task.progress <= s.progressRange[1]);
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

    // Check if dropped over a stage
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

    // Dropped over another task - find which stage it belongs to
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
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Kanban Board</h2>
      <p className="text-sm text-muted-foreground">Drag tasks between columns to update progress. Click a task to edit.</p>
      
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {stages.map(stage => {
            const stageTasks = getTasksByStage(stage.progressRange);
            
            return (
              <div key={stage.id} className="space-y-3">
                <div className="flex items-center justify-between px-2">
                  <h3 className="font-semibold text-sm">{stage.label}</h3>
                  <Badge variant="secondary">{stageTasks.length}</Badge>
                </div>
                
                <SortableContext
                  items={stageTasks.map(t => t.id)}
                  strategy={verticalListSortingStrategy}
                  id={stage.id}
                >
                  <div
                    className="space-y-2 min-h-[200px] bg-muted/30 rounded-lg p-2 transition-colors"
                    data-stage={stage.id}
                  >
                    {stageTasks.map(task => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onClick={() => setEditingTask(task)}
                      />
                    ))}
                    
                    {stageTasks.length === 0 && (
                      <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed border-muted rounded-lg">
                        Drop tasks here
                      </div>
                    )}
                  </div>
                </SortableContext>
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeTask && (
            <Card className="cursor-grabbing shadow-lg rotate-3">
              <CardHeader className="p-3 pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  {activeTask.is_milestone && (
                    <Diamond className="h-3 w-3 text-warning fill-warning" />
                  )}
                  <span className="truncate">{activeTask.name}</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 pt-0">
                <div className="flex items-center gap-2">
                  <Progress value={activeTask.progress} className="h-1.5 flex-1" />
                  <span className="text-xs font-medium">{activeTask.progress}%</span>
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