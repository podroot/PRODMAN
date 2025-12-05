// src/views/KanbanView.tsx
import React, { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import EditTaskDialog from "@/components/dialogs/EditTaskDialog";
import TaskDetailsPanel from "@/components/TaskDetailsPanel";
import { MoreHorizontal } from "lucide-react";

/**
 * Simple Kanban: columns based on status: todo, in_progress, done
 * Adjust your task.status values if different.
 */
export function KanbanView({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [editTask, setEditTask] = useState<any | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    fetchTasks();
  }, [projectId]);

  const fetchTasks = async () => {
    const { data } = await supabase.from("tasks").select("*").eq("project_id", projectId);
    if (data) setTasks(data);
  };

  const openEdit = (task: any) => {
    setEditTask(task);
    setEditOpen(true);
  };

  const columns = [
    { id: "todo", title: "To Do" },
    { id: "in_progress", title: "In Progress" },
    { id: "done", title: "Done" },
  ];

  const byStatus = (status: string) => tasks.filter((t) => (t.status ?? "todo") === status);

  return (
    <div className="w-full flex gap-4">
      {columns.map((col) => (
        <div key={col.id} className="flex-1 bg-card p-3 rounded-md border">
          <h4 className="font-semibold mb-3">{col.title} ({byStatus(col.id).length})</h4>

          <div className="space-y-3">
            {byStatus(col.id).map((task) => (
              <div
                key={task.id}
                className="p-3 bg-background rounded-md border hover:shadow-sm cursor-pointer"
              >
                <div className="flex justify-between items-start" onClick={() => setSelectedTask(task)}>
                  <div>
                    <div className="font-medium">{task.title}</div>
                    <div className="text-sm text-muted-foreground">{task.short_description ?? task.description}</div>
                  </div>

                  <div className="ml-2">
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
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Right side detail panel */}
      <div className="w-1/3">
        {selectedTask ? (
          <TaskDetailsPanel task={selectedTask} />
        ) : (
          <div className="p-4 bg-card border rounded-md text-sm text-muted-foreground">Click a card to view details</div>
        )}
      </div>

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

export default KanbanView;
