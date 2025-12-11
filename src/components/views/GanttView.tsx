import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Diamond } from "lucide-react";
import { format, differenceInDays, startOfMonth, endOfMonth, eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval } from "date-fns";
import { TaskDetailDialog } from "../dialogs/TaskDetailDialog";

interface GanttViewProps {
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
  children?: Task[];
}

export const GanttView = ({ projectId }: GanttViewProps) => {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const { data: allTasks = [], isLoading } = useQuery({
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

  // Build task tree and filter tasks with dates
  const { tasks, taskMap } = useMemo(() => {
    const map = new Map<string, Task>();
    const tasksWithDates: Task[] = [];

    allTasks.forEach(task => {
      map.set(task.id, { ...task, children: [] });
    });

    allTasks.forEach(task => {
      const taskNode = map.get(task.id)!;
      if (task.parent_id) {
        const parent = map.get(task.parent_id);
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(taskNode);
        }
      }
      
      // Only include tasks with both start and end dates
      if (task.start_date && task.end_date) {
        tasksWithDates.push(taskNode);
      }
    });

    // Sort by start date
    tasksWithDates.sort((a, b) => {
      const dateA = new Date(a.start_date!).getTime();
      const dateB = new Date(b.start_date!).getTime();
      return dateA - dateB;
    });

    return { tasks: tasksWithDates, taskMap: map };
  }, [allTasks]);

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

  // Calculate average progress from D, M, T percentages
  const calculateAverageProgress = (task: Task): number => {
    const design = task.design_progress || 0;
    const manufacture = task.manufacture_progress || 0;
    const test = task.test_progress || 0;
    
    // Calculate average of the three percentages
    const avg = Math.round((design + manufacture + test) / 3);
    return Math.max(0, Math.min(100, avg));
  };

  // Check if task has started (today is on or after start_date)
  const hasTaskStarted = (task: Task): boolean => {
    if (!task.start_date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = new Date(task.start_date);
    startDate.setHours(0, 0, 0, 0);
    return today >= startDate;
  };

  const getProgressGradient = (task: Task) => {
    const progress = calculateAverageProgress(task);
    const hasStarted = hasTaskStarted(task);
    
    // If task hasn't started yet and progress is 0, show "not started" color
    if (!hasStarted && progress === 0) {
      return "from-slate-400 to-slate-500";
    }
    
    // If task has started but progress is 0, show a different color (in-progress but no progress yet)
    if (hasStarted && progress === 0) {
      return "from-rose-400 to-rose-500"; // Show as started (red/pink)
    }
    
    // Otherwise use progress-based colors
    if (progress < 30) return "from-rose-400 to-rose-500";
    if (progress < 60) return "from-amber-400 to-amber-500";
    if (progress < 100) return "from-sky-400 to-sky-500";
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
      <div className="border rounded-2xl bg-card/50 backdrop-blur-sm overflow-hidden shadow-sm w-full">
        <div className="overflow-x-auto w-full">
          <div style={{ minWidth: `${300 + timelineMinWidth}px`, width: '100%' }}>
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
              const hasParent = task.parent_id && taskMap.has(task.parent_id);
              const parent = hasParent ? taskMap.get(task.parent_id!) : null;
              const parentPosition = parent && parent.start_date && parent.end_date ? getTaskPosition(parent) : null;
              
              return (
                <div 
                  key={task.id} 
                  className="flex border-b border-border/30 hover:bg-muted/30 transition-all duration-200 cursor-pointer group animate-fade-in"
                  style={{ animationDelay: `${idx * 0.03}s` }}
                  onClick={() => setSelectedTask(task)}
                >
                  {/* Task name column */}
                  <div className="w-[350px] flex-shrink-0 p-6 border-r-2 border-border/40 bg-card shadow-sm">
                    <div className="flex items-start gap-4">
                      {task.is_milestone && (
                        <Diamond className="h-5 w-5 text-warning fill-warning flex-shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-base text-foreground leading-tight truncate mb-1.5">{task.name}</h3>
                        <div className="text-sm font-semibold text-muted-foreground">
                          {calculateAverageProgress(task)}% complete
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Timeline column */}
                  <div className="flex-1 relative h-[60px]">
                    {/* Grid lines */}
                    {dateLabels.map((item, i) => (
                      <div
                        key={i}
                        className="absolute top-0 bottom-0 border-l border-border/10"
                        style={{ left: `${item.position}%` }}
                      />
                    ))}
                    
                    {/* Connection line from parent */}
                    {hasParent && parentPosition && (
                      <>
                        {/* Horizontal line from parent end to child start */}
                        <div
                          className="absolute top-1/2 -translate-y-1/2 pointer-events-none z-0 border-t border-dashed border-muted-foreground/30"
                          style={{
                            left: `${parseFloat(parentPosition.left) + parseFloat(parentPosition.width)}%`,
                            width: `${Math.max(0, parseFloat(position.left) - parseFloat(parentPosition.left) - parseFloat(parentPosition.width))}%`,
                            height: '1px',
                          }}
                        />
                        {/* Vertical line down to child */}
                        <div
                          className="absolute top-0 pointer-events-none z-0 border-l border-dashed border-muted-foreground/30"
                          style={{
                            left: `${position.left}`,
                            width: '1px',
                            height: '30px',
                          }}
                        />
                      </>
                    )}
                    
                    {task.is_milestone ? (
                      <div
                        className="absolute top-1/2 -translate-y-1/2 h-6 rounded-lg overflow-hidden shadow-md group-hover:shadow-lg group-hover:h-7 transition-all duration-300 z-10 flex items-center"
                        style={position}
                      >
                        {(() => {
                          const progress = calculateAverageProgress(task);
                          return (
                            <div className={`h-full bg-gradient-to-r ${getProgressGradient(task)} relative flex-1`}>
                              {/* Progress fill - shows completed portion */}
                              <div 
                                className="absolute inset-y-0 left-0 bg-white/30"
                                style={{ width: `${progress}%` }}
                              />
                              {/* Shine effect */}
                              <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
                            </div>
                          );
                        })()}
                        {/* Small rhombus at the end - no background */}
                        <Diamond className="h-3 w-3 text-warning fill-warning flex-shrink-0 ml-1" />
                      </div>
                    ) : (
                      <div
                        className="absolute top-1/2 -translate-y-1/2 h-6 rounded-lg overflow-hidden shadow-md group-hover:shadow-lg group-hover:h-7 transition-all duration-300 z-10"
                        style={position}
                      >
                        {(() => {
                          const progress = calculateAverageProgress(task);
                          return (
                            <>
                              <div className={`h-full bg-gradient-to-r ${getProgressGradient(task)} relative`}>
                                {/* Progress fill - shows completed portion */}
                                <div 
                                  className="absolute inset-y-0 left-0 bg-white/30"
                                  style={{ width: `${progress}%` }}
                                />
                                {/* Shine effect */}
                                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
                              </div>
                              {/* Task name overlay */}
                              <div className="absolute inset-0 flex items-center px-3">
                                <span className="text-xs font-semibold text-white truncate drop-shadow-sm">
                                  {task.name}
                                </span>
                              </div>
                            </>
                          );
                        })()}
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
      <div className="flex items-center gap-6 text-sm text-muted-foreground px-2 flex-wrap">
        <span className="font-medium text-foreground">Progress:</span>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-slate-400 to-slate-500" />
          <span>0%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-rose-400 to-rose-500" />
          <span>&lt;30%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-amber-400 to-amber-500" />
          <span>&lt;60%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-sky-400 to-sky-500" />
          <span>&lt;100%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-gradient-to-r from-emerald-400 to-emerald-500" />
          <span>100%</span>
        </div>
        <div className="flex items-center gap-2 ml-4">
          <Diamond className="h-4 w-4 text-warning fill-warning" />
          <span>Milestone</span>
        </div>
      </div>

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
