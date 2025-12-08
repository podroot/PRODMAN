import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Diamond } from "lucide-react";
import { format, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";
import { EditTaskDialog } from "../dialogs/EditTaskDialog";

interface GanttViewProps {
  projectId: string;
}

interface Task {
  id: string;
  name: string;
  description: string | null;
  assignee: string | null;
  progress: number;
  start_date: string | null;
  end_date: string | null;
  is_milestone: boolean;
  project_id: string;
  position: number;
  team_id: string | null;
  parent_id: string | null;
}

export const GanttView = ({ projectId }: GanttViewProps) => {
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .not("start_date", "is", null)
        .not("end_date", "is", null)
        .order("start_date");
      
      if (error) throw error;
      return data as Task[];
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading Gantt chart...</div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No tasks with dates available for Gantt view
      </div>
    );
  }

  const allDates = tasks.flatMap(t => [new Date(t.start_date!), new Date(t.end_date!)]);
  const minDate = startOfMonth(new Date(Math.min(...allDates.map(d => d.getTime()))));
  const maxDate = endOfMonth(new Date(Math.max(...allDates.map(d => d.getTime()))));
  const dateRange = eachDayOfInterval({ start: minDate, end: maxDate });
  const totalDays = dateRange.length;

  const getTaskPosition = (task: Task) => {
    const taskStart = new Date(task.start_date!);
    const taskEnd = new Date(task.end_date!);
    const startOffset = differenceInDays(taskStart, minDate);
    const duration = differenceInDays(taskEnd, taskStart) + 1;
    
    return {
      left: `${(startOffset / totalDays) * 100}%`,
      width: `${(duration / totalDays) * 100}%`,
    };
  };

  const getProgressColor = (progress: number) => {
    if (progress === 0) return "bg-muted";
    if (progress < 50) return "bg-warning";
    if (progress < 100) return "bg-info";
    return "bg-success";
  };

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Gantt Chart</h2>
      <p className="text-sm text-muted-foreground">Click on a task bar to edit details.</p>
      
      <div className="border rounded-lg bg-card overflow-auto">
        <div className="min-w-[800px]">
          {/* Timeline header */}
          <div className="flex border-b bg-muted/50 sticky top-0 z-10">
            <div className="w-64 p-3 font-semibold border-r">Task Name</div>
            <div className="flex-1 relative h-12">
              {dateRange.filter((_, i) => i % Math.ceil(totalDays / 30) === 0).map((date, i) => (
                <div
                  key={i}
                  className="absolute top-0 h-full flex items-center px-2 text-xs text-muted-foreground"
                  style={{ left: `${(differenceInDays(date, minDate) / totalDays) * 100}%` }}
                >
                  {format(date, "MMM d")}
                </div>
              ))}
            </div>
          </div>

          {/* Task rows */}
          {tasks.map((task) => {
            const position = getTaskPosition(task);
            
            return (
              <div 
                key={task.id} 
                className="flex border-b hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => setEditingTask(task)}
              >
                <div className="w-64 p-3 border-r">
                  <div className="flex items-center gap-2">
                    {task.is_milestone && (
                      <Diamond className="h-4 w-4 text-warning fill-warning flex-shrink-0" />
                    )}
                    <span className="font-medium truncate">{task.name}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {task.progress}% complete
                  </div>
                </div>
                
                <div className="flex-1 relative p-3">
                  {task.is_milestone ? (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 hover:scale-125 transition-transform"
                      style={{ left: position.left }}
                    >
                      <Diamond className="h-5 w-5 text-warning fill-warning" />
                    </div>
                  ) : (
                    <div
                      className="absolute top-1/2 -translate-y-1/2 h-6 rounded overflow-hidden shadow-sm hover:shadow-md hover:h-7 transition-all cursor-pointer"
                      style={position}
                    >
                      <div className={`h-full ${getProgressColor(task.progress)}`}>
                        <div 
                          className="h-full bg-foreground/20"
                          style={{ width: `${task.progress}%` }}
                        />
                      </div>
                      <div className="absolute inset-0 flex items-center px-2 text-xs font-medium text-foreground">
                        <span className="truncate">{task.name}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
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
