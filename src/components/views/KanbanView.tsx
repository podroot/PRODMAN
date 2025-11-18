import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { User, Calendar, Diamond } from "lucide-react";
import { format } from "date-fns";

interface KanbanViewProps {
  projectId: string;
}

const stages = [
  { id: "not-started", label: "Not Started", progressRange: [0, 0] },
  { id: "in-progress", label: "In Progress", progressRange: [1, 49] },
  { id: "half-done", label: "Half Done", progressRange: [50, 79] },
  { id: "almost-done", label: "Almost Done", progressRange: [80, 99] },
  { id: "completed", label: "Completed", progressRange: [100, 100] },
];

export const KanbanView = ({ projectId }: KanbanViewProps) => {
  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("position");
      
      if (error) throw error;
      return data;
    },
  });

  const getTasksByStage = (progressRange: number[]) => {
    return tasks.filter(
      task => task.progress >= progressRange[0] && task.progress <= progressRange[1]
    );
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
      
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stages.map(stage => {
          const stageTasks = getTasksByStage(stage.progressRange);
          
          return (
            <div key={stage.id} className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <h3 className="font-semibold text-sm">{stage.label}</h3>
                <Badge variant="secondary">{stageTasks.length}</Badge>
              </div>
              
              <div className="space-y-2 min-h-[200px] bg-muted/30 rounded-lg p-2">
                {stageTasks.map(task => (
                  <Card key={task.id} className="cursor-pointer hover:shadow-md transition-shadow">
                    <CardHeader className="p-3 pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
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
                ))}
                
                {stageTasks.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    No tasks
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
