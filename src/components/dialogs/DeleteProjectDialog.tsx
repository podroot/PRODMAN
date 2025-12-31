import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

interface Project {
  id: string;
  name: string;
  task_name?: string | null;
  description: string | null;
}

interface DeleteProjectDialogProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}

export const DeleteProjectDialog = ({ 
  project, 
  open, 
  onOpenChange,
  onDeleted 
}: DeleteProjectDialogProps) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const queryClient = useQueryClient();

  const deleteProject = useMutation({
    mutationFn: async () => {
      setIsDeleting(true);
      
      // Get the project's task_name (used to link tasks)
      const projectTaskName = project.task_name || project.name;
      
      // Step 1: Delete all tasks and subtasks related to this project
      // Tasks are linked via parent_task = project.task_name
      // We need to recursively delete all tasks and their subtasks
      
      // Collect all task names to delete (primary tasks + their subtasks)
      const taskNamesToDelete = new Set<string>();
      
      // First, get all primary tasks (tasks with parent_task = project name)
      const { data: primaryTasks, error: fetchError } = await supabase
        .from("tasks")
        .select("task_name")
        .eq("parent_task", projectTaskName);
      
      if (fetchError) {
        console.error("Error fetching tasks:", fetchError);
        throw new Error(`Failed to fetch related tasks: ${fetchError.message}`);
      }
      
      if (primaryTasks && primaryTasks.length > 0) {
        // Add primary task names
        primaryTasks.forEach(task => {
          if (task.task_name) {
            taskNamesToDelete.add(task.task_name);
          }
        });
        
        // Recursively find all subtasks (limit iterations to prevent infinite loops)
        let foundNewTasks = true;
        let iterations = 0;
        const maxIterations = 100; // Safety limit
        
        while (foundNewTasks && iterations < maxIterations) {
          foundNewTasks = false;
          iterations++;
          const currentTaskNames = Array.from(taskNamesToDelete);
          
          // Fetch all subtasks in one query
          const { data: allSubtasks } = await supabase
            .from("tasks")
            .select("task_name")
            .in("parent_task", currentTaskNames);
          
          if (allSubtasks && allSubtasks.length > 0) {
            for (const subtask of allSubtasks) {
              if (subtask.task_name && !taskNamesToDelete.has(subtask.task_name)) {
                taskNamesToDelete.add(subtask.task_name);
                foundNewTasks = true;
              }
            }
          }
        }
        
        if (iterations >= maxIterations) {
          console.warn("Reached maximum iterations while finding subtasks. Some tasks may not be deleted.");
        }
      }
      
      // Delete all tasks (delete by task_name since we have the list)
      if (taskNamesToDelete.size > 0) {
        const taskNamesArray = Array.from(taskNamesToDelete);
        
        // Delete in batches to avoid query size limits
        const batchSize = 100;
        for (let i = 0; i < taskNamesArray.length; i += batchSize) {
          const batch = taskNamesArray.slice(i, i + batchSize);
          const { error: deleteTasksError } = await supabase
            .from("tasks")
            .delete()
            .in("task_name", batch);
          
          if (deleteTasksError) {
            console.error("Error deleting tasks:", deleteTasksError);
            throw new Error(`Failed to delete related tasks: ${deleteTasksError.message}`);
          }
        }
      }
      
      // Step 2: Delete the project itself
      const { error: deleteProjectError } = await supabase
        .from("projects")
        .delete()
        .eq("id", project.id);
      
      if (deleteProjectError) {
        console.error("Error deleting project:", deleteProjectError);
        throw new Error(`Failed to delete project: ${deleteProjectError.message}`);
      }
      
      return { deletedTasksCount: taskNamesToDelete.size };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success(
        `Project deleted successfully! ${result.deletedTasksCount} related task(s) also deleted.`
      );
      onOpenChange(false);
      if (onDeleted) {
        onDeleted();
      }
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "Unknown error occurred";
      toast.error(`Failed to delete project: ${errorMessage}`);
      console.error("Delete project error:", error);
    },
    onSettled: () => {
      setIsDeleting(false);
    },
  });

  const handleDelete = () => {
    deleteProject.mutate();
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete the project
            <strong> "{project.name}"</strong> and all related tasks and subtasks.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? "Deleting..." : "Delete Project"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

