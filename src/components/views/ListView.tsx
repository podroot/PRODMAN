// src/views/ListView.tsx

import React, { useEffect, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import EditTaskDialog from "@/components/dialogs/EditTaskDialog";
import TaskDetailsPanel from "@/components/TaskDetailsPanel";

export function ListView({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [editTask, setEditTask] = useState<any | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    fetchTasks();
  }, [projectId]);

  const fetchTasks = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (!error && data) setTasks(data);
    setLoading(false);
  };

  const openEdit = (task: any) => {
    setEditTask(task);
    setEditOpen(true);
  };

  return (
    <div className="w-full">
      <div className="bg-card border rounded-md p-2">
        <h3 className="font-semibold mb-2">Tasks</h3>

        {loading ? (
          <div>Loading...</div>
        ) : (
          <div className="space-y-2">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-3 bg-background rounded-md border hover:shadow-sm cursor-pointer"
                onClick={() => setSelectedTask(task)} // clicking shows details, not edit
              >
                <div>
                  <div className="font-medium">{task.title}</div>
                  <div className="text-sm text-muted-foreground">{task.short_description ?? task.description}</div>
                </div>

                <div className="flex items-center gap-2">
                  {/* 3-dots / context menu: edit only from here */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      openEdit(task);
                    }}
                    className="p-2 rounded hover:bg-muted"
                    title="Options"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Details panel */}
      {selectedTask && <TaskDetailsPanel task={selectedTask} />}

      {/* Edit dialog only via 3-dots */}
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

export default ListView;
