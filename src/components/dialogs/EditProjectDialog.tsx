import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

interface Project {
  id: string;
  name: string;
  task_name?: string | null;
  description: string | null;
}

interface EditProjectDialogProps {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EditProjectDialog = ({ project, open, onOpenChange }: EditProjectDialogProps) => {
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description || "");
  const queryClient = useQueryClient();

  useEffect(() => {
    setName(project.name);
    setDescription(project.description || "");
  }, [project]);

  const updateProject = useMutation({
    mutationFn: async () => {
      const oldProjectName = project.task_name || project.name;
      const newProjectName = name.trim();
      
      // Update project with both name and task_name
      const { data, error } = await supabase
        .from("projects")
        .update({ 
          name: newProjectName,
          task_name: newProjectName, // Update task_name as well
          description: description || null 
        })
        .eq("id", project.id)
        .select()
        .single();
      
      if (error) throw error;
      
      // Update all tasks that have parent_task = old project name
      if (oldProjectName !== newProjectName) {
        const { error: tasksError } = await supabase
          .from("tasks")
          .update({ parent_task: newProjectName })
          .eq("parent_task", oldProjectName);
        
        if (tasksError) {
          console.error("Error updating tasks parent_task:", tasksError);
          // Don't throw - project update succeeded, just log the error
        }
      }
      
      return data;
    },
    onSuccess: () => {
      // Invalidate all relevant queries to refresh all views
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["project", project.id] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] }); // Invalidate all task queries
      toast.success("Project updated successfully!");
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("Failed to update project");
      console.error(error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Project name is required");
      return;
    }
    updateProject.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>
              Update your project name and description
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Project Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter project name"
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter project description"
                rows={3}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateProject.isPending}>
              {updateProject.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

