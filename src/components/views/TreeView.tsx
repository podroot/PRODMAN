import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Diamond, User, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EditTaskDialog } from "../dialogs/EditTaskDialog";

interface TreeViewProps {
  projectId: string;
}

interface Task {
  id: string;
  name: string;
  description: string | null;
  assignee: string | null;
  progress: number;
  is_milestone: boolean;
  parent_id: string | null;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  project_id: string;
  position: number;
  children?: Task[];
}

export const TreeView = ({ projectId }: TreeViewProps) => {
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("position");
      
      if (error) throw error;
      return buildTaskTree(data);
    },
  });

  const buildTaskTree = (flatTasks: any[]): Task[] => {
    const taskMap = new Map<string, Task>();
    const rootTasks: Task[] = [];

    flatTasks.forEach(task => {
      taskMap.set(task.id, { ...task, children: [] });
    });

    flatTasks.forEach(task => {
      const taskNode = taskMap.get(task.id)!;
      if (task.parent_id) {
        const parent = taskMap.get(task.parent_id);
        if (parent) {
          parent.children!.push(taskNode);
        }
      } else {
        rootTasks.push(taskNode);
      }
    });

    return rootTasks;
  };

  const renderTree = (task: Task, level: number = 0) => {
    const hasChildren = task.children && task.children.length > 0;
    
    return (
      <div key={task.id} className="relative">
        {/* Connection lines */}
        {level > 0 && (
          <>
            <div className="absolute left-0 top-0 bottom-1/2 w-px bg-border" style={{ left: `${(level - 1) * 3}rem` }} />
            <div className="absolute top-1/2 w-8 h-px bg-border" style={{ left: `${(level - 1) * 3}rem` }} />
          </>
        )}
        
        <div
          className="mb-4"
          style={{ marginLeft: `${level * 3}rem` }}
        >
          <Card 
            className="hover:shadow-md transition-shadow cursor-pointer group"
            onClick={() => setEditingTask(task)}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {task.is_milestone && (
                  <Diamond className="h-5 w-5 text-warning fill-warning flex-shrink-0 mt-1" />
                )}
                
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">{task.name}</h4>
                    <div className="flex items-center gap-2">
                      {task.assignee && (
                        <Badge variant="outline" className="gap-1">
                          <User className="h-3 w-3" />
                          {task.assignee}
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingTask(task);
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  
                  {task.description && (
                    <p className="text-sm text-muted-foreground">{task.description}</p>
                  )}
                  
                  <div className="flex items-center gap-3">
                    <Progress value={task.progress} className="h-2 flex-1" />
                    <span className="text-sm font-medium">{task.progress}%</span>
                  </div>

                  {hasChildren && (
                    <div className="text-xs text-muted-foreground">
                      {task.children!.length} subtask{task.children!.length !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {hasChildren && (
          <div className="space-y-2">
            {task.children!.map(child => renderTree(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-muted-foreground">Loading tree view...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Hierarchy Tree</h2>
      <p className="text-sm text-muted-foreground">Click on any task card to edit it.</p>
      
      <div className="space-y-4">
        {tasks.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            No tasks available
          </div>
        ) : (
          tasks.map(task => renderTree(task))
        )}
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
