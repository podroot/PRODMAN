import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Diamond } from "lucide-react";
import { format, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval } from "date-fns";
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

  const { minDate, totalDays, dateLabels } = useMemo(() => {
    if (tasks.length === 0) {
      return { minDate: new Date(), maxDate: new Date(), totalDays: 0, dateLabels: [], dayWidth: 0 };
    }

    const allDates = tasks.flatMap(t => [new Date(t.start_date!), new Date(t.end_date!)]);
    const min = startOfMonth(new Date(Math.min(...allDates.map(d => d.getTime()))));
    const max = endOfMonth(new Date(Math.max(...allDates.map(d => d.getTime()))));
    const days = differenceInDays(max, min) + 1;
    const timelineWidth = Math.max(800 - 256, days * 3);
    
    let labels: { date: Date; label: string; position: number }[] = [];
    
    if (days <= 14) {
      const dateRange = eachDayOfInterval({ start: min, end: max });
      labels = dateRange.map(date => ({
        date,
        label: format(date, "MMM d"),
        position: (differenceInDays(date, min) / days) * 100
      }));
    } else if (days <= 60) {
      const weeks = eachWeekOfInterval({ start: min, end: max });
      labels = weeks.map(date => ({
        date,
        label: format(date, "MMM d"),
        position: (differenceInDays(date, min) / days) * 100
      }));
    } else {
      const months = eachMonthOfInterval({ start: min, end: max });
      labels = months.map(date => ({
        date,
        label: format(date, "MMM yyyy"),
        position: (differenceInDays(date, min) / days) * 100
      }));
    }

    return {
      minDate: min,
      maxDate: max,
      totalDays: days,
      dateLabels: labels,
      dayWidth: timelineWidth / days
    };
  }, [tasks]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-16 h-16 rounded-2xl bg-muted shimmer" />
        <div className="text-muted-foreground">Loading Gantt chart...</div>
      </div>
    );
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-20 h-20 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
          <Diamond className="h-10 w-10 text-muted-foreground/50" />
        </div>
        <h3 className="font-semibold text-lg mb-2">No timeline data</h3>
        <p className="text-muted-foreground max-w-sm">
          Add start and end dates to your tasks to see them on the Gantt chart
        </p>
      </div>
    );
  }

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

  const getProgressGradient = (progress: number) => {
    if (progress === 0) return "from-slate-400 to-slate-500";
    if (progress < 50) return "from-rose-400 to-rose-500";
    if (progress < 100) return "from-amber-400 to-amber-500";
    return "from-emerald-400 to-emerald-500";
  };

  const timelineMinWidth = Math.max(700, totalDays * 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Gantt Chart</h2>
        <p className="text-muted-foreground mt-1">
          Click on a task bar to edit details. {tasks.length} task{tasks.length !== 1 ? 's' : ''} with dates.
        </p>
      </div>
      
      {/* Chart Container */}
      <div className="border rounded-2xl bg-card/50 backdrop-blur-sm overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <div style={{ minWidth: `${300 + timelineMinWidth}px` }}>
            {/* Timeline header */}
            <div className="flex border-b bg-muted/30 sticky top-0 z-10">
              <div className="w-[300px] flex-shrink-0 p-5 font-semibold border-r bg-muted/50 backdrop-blur-sm">
                Task Name
              </div>
              <div className="flex-1 relative">
                {/* Month headers row */}
                <div className="flex border-b h-12">
                  {dateLabels.map((item, i) => {
                    const nextItem = dateLabels[i + 1];
                    const width = nextItem 
                      ? nextItem.position - item.position 
                      : 100 - item.position;
                    
                    return (
                      <div
                        key={i}
                        className="flex-shrink-0 border-r border-border/30 flex items-center justify-center text-sm font-medium text-muted-foreground"
                        style={{ 
                          width: `${width}%`,
                          minWidth: '80px'
                        }}
                      >
                        {item.label}
                      </div>
                    );
                  })}
                </div>
                {/* Grid markers */}
                <div className="h-8 relative bg-muted/10">
                  {dateLabels.map((item, i) => (
                    <div
                      key={i}
                      className="absolute top-0 bottom-0 border-l border-border/20"
                      style={{ left: `${item.position}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Task rows */}
            {tasks.map((task, idx) => {
              const position = getTaskPosition(task);
              
              return (
                <div 
                  key={task.id} 
                  className="flex border-b border-border/30 hover:bg-muted/30 transition-all duration-200 cursor-pointer group animate-fade-in"
                  style={{ animationDelay: `${idx * 0.03}s` }}
                  onClick={() => setEditingTask(task)}
                >
                  {/* Task name column */}
                  <div className="w-[300px] flex-shrink-0 p-5 border-r border-border/30 bg-card/80">
                    <div className="flex items-center gap-3">
                      {task.is_milestone && (
                        <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center flex-shrink-0">
                          <Diamond className="h-4 w-4 text-warning fill-warning" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="font-medium truncate block">{task.name}</span>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {task.progress}% complete
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Timeline column */}
                  <div className="flex-1 relative h-[80px]">
                    {/* Grid lines */}
                    {dateLabels.map((item, i) => (
                      <div
                        key={i}
                        className="absolute top-0 bottom-0 border-l border-border/10"
                        style={{ left: `${item.position}%` }}
                      />
                    ))}
                    
                    {task.is_milestone ? (
                      <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 group-hover:scale-125 transition-transform z-10"
                        style={{ left: position.left }}
                      >
                        <div className="w-10 h-10 bg-warning/20 rounded-lg flex items-center justify-center shadow-lg shadow-warning/20">
                          <Diamond className="h-6 w-6 text-warning fill-warning" />
                        </div>
                      </div>
                    ) : (
                      <div
                        className="absolute top-1/2 -translate-y-1/2 h-12 rounded-xl overflow-hidden shadow-md group-hover:shadow-xl group-hover:h-14 transition-all duration-300 z-10"
                        style={position}
                      >
                        <div className={`h-full bg-gradient-to-r ${getProgressGradient(task.progress)} relative`}>
                          {/* Progress fill */}
                          <div 
                            className="absolute inset-y-0 left-0 bg-white/30"
                            style={{ width: `${task.progress}%` }}
                          />
                          {/* Shine effect */}
                          <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
                        </div>
                        {/* Task name overlay */}
                        <div className="absolute inset-0 flex items-center px-4">
                          <span className="text-sm font-semibold text-white truncate drop-shadow-sm">
                            {task.name}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-6 text-sm text-muted-foreground px-2">
        <span className="font-medium text-foreground">Progress:</span>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-slate-400 to-slate-500" />
          <span>Not Started</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-rose-400 to-rose-500" />
          <span>&lt;50%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-amber-400 to-amber-500" />
          <span>&lt;100%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-emerald-400 to-emerald-500" />
          <span>Complete</span>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <Diamond className="h-4 w-4 text-warning fill-warning" />
          <span>Milestone</span>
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
