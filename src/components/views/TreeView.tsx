// src/views/TreeView.tsx
import React, { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import EditTaskDialog from "@/components/dialogs/EditTaskDialog";
import TaskDetailsPanel from "@/components/TaskDetailsPanel";
import { MoreHorizontal } from "lucide-react";

/**
 * A simple hierarchical tree view rendering tasks grouped by parent_id.
 * If your app has a different tree structure, adapt accordingly.
 */
export function TreeView({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<any[]>([]);
  const [tree, setTree] = useState<any[]>([]);
  const [selectedTask, setSelectedTask] = useState<any | null>(null);
  const [editTask, setEditTask] = useState<any | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    load();
  }, [projectId]);

  const load = async () => {
    const { data } = await supabase.from("tasks").select("*").eq("project_id", projectId);
    if (!data) return;
    setTasks(data);
    buildTree(data);
  };

  const buildTree = (flat: any[]) => {
    const map = new Map(flat.map((t) => [t.id, { ...t, children: [] }]));
    const roots: any[] = [];
    for (const item of map.values()) {
      if (item.parent_id && map.get(item.parent_id)) {
        map.get(item.parent_id).children.push(item);
      } else {
        roots.push(item);
      }
    }
    setTree(roots);
  };

  const openEdit = (task: any) => {
    setEditTask(task);
    setEditOpen(true);
  };

  const renderNode = (node: any, depth = 0) => (
    <div key={node.id} className="pl-4">
      <div
        className="flex items-center justify-between p-2 rounded hover:bg-muted cursor-pointer"
        onClick={() => setSelectedTask(node)}
      >
        <div>
          <div className="font-medium">{node.title}</div>
          <div className="text-xs text-muted-foreground">{node.short_description ?? node.description}</div>
        </div>

        <div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              openEdit(node);
            }}
            className="p-1 rounded hover:bg-muted"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </div>

      {node.children?.length > 0 && (
        <div className="ml-4">
          {node.children.map((c: any) => renderNode(c, depth + 1))}
        </div>
      )}
    </div>
  );

  return (
    <div className="flex gap-6">
      <div className="flex-1 bg-card border rounded-md p-3 overflow-auto max-h-[70vh]">
        <h4 className="font-semibold mb-3">Hierarchy</h4>
        {tree.length === 0 ? <div className="text-sm text-muted-foreground">No nodes</div> : tree.map((r) => renderNode(r))}
      </div>

      <aside className="w-1/3">
        {selectedTask ? (
          <TaskDetailsPanel task={selectedTask} />
        ) : (
          <div className="p-4 bg-card border rounded-md text-sm text-muted-foreground">Select a node to view details</div>
        )}
      </aside>

      <EditTaskDialog
        open={editOpen}
        onOpenChange={(v) => {
          setEditOpen(v);
          if (!v) setEditTask(null);
          if (v) load();
        }}
        task={editTask}
      />
    </div>
  );
}

export default TreeView;
