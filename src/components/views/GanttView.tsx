// src/views/GanttView.tsx
import React, { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import EditTaskDialog from "@/components/dialogs/EditTaskDialog";
import TaskDetailsPanel from "@/components/TaskDetailsPanel";
import { MoreHorizontal } from "lucide-react";

/**
 * Simple Gantt-like list. Each task shows start/end and a visual bar.
 * For a full interactive Gantt consider integrating a library (like frappe-gantt or react-gantt).
 */
export function GanttView({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [editTask, setEditTask] = useState<any | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    fetchTasks();
  }, [projectId]);

  const fetchTasks = async () => {
    const { data } = await supabase.from("tasks").select("*").eq("project_id", projectId).order("start_date", { ascending: true });
    if (data) setTasks(data);
  };

  const openEdit = (task: any) => {
    setEditTask(task);
    setEditOpen(true);
  };

  // compute min/max date for rudimentary scaling
  const minDate = tasks.reduce((acc, t) => {
    const s = t.start_date ? new Date(t.start_date) : null;
    return s && (!acc || s < acc) ? s : acc;
  }, null as Date | null);

  const maxDate = tasks.reduce((acc, t) => {
    const e = t.end_date ? new Date(t.end_date) : null;
    return e && (!acc || e > acc) ? e : acc;
  }, null as Date | null);

  const totalDays = minDate && maxDate ? Math.max(1, Math.ceil((maxDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24))) : 1;

  return (
    <div className="flex gap-6">
      <div className="flex-1 bg-card border rounded-md p-3 overflow-auto max-h-[70vh]">
        <h4 className="font-semibold mb-3">Gantt</h4>

        <div className="space-y-3">
          {tasks.map((task) => {
            const s = task.start_date ? new Date(task.start_date) : null;
            const e = task.end_date ? new Date(task.end_date) : null;
            const leftPercent = s && minDate ? ( (s.getTime() - (minDate!.getTime())) / (totalDays * 24 * 60 * 60 * 1000) ) * 100 : 0;
            const widthPercent =
              s && e && minDate
                ? Math.max(2, ((e.getTime() - s.getTime()) / (totalDays * 24 * 60 * 60 * 1000)) * 100)
                : 10;

            return (
              <div key={task.id} className="p-2 rounded-md border bg-background cursor-pointer" onClick={() => setSelectedTask(task)}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{task.title}</div>
                    <div className="text-xs text-muted-foreground">{task.start_date ? new Date(task.start_date).toLocaleDateString() : "—"} → {task.end_date ? new Date(task.end_date).toLocaleDateString() : "—"}</div>
                  </div>

                  <div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(task);
                      }}
                      className="p-2 rounded hover:bg-muted"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Visual bar */}
                <div className="mt-2 relative h-6 bg-muted rounded overflow-hidden">
                  <div className="absolute inset-0 flex">
                    <div style={{ width: `${leftPercent}%` }} />
                    <div style={{ width: `${widthPercent}%` }} className="bg-primary/80 transition-all" />
                    <div style={{ width: `${100 - leftPercent - widthPercent}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <aside className="w-1/3">
        {selectedTask ? <TaskDetailsPanel task={selectedTask} /> : <div className="p-4 bg-card border rounded-md text-sm text-muted-foreground">Select a task to view details</div>}
      </aside>

      <EditTaskDialog
        open={editOpen}
        onOpenChange={(v) => {
          setEditOpen(v);
          if (!v) setEditTask(null);
          if (v) fetchTasks();
        }}
        task={editTask}
      />
    </div>
  );
}

export default GanttView;
