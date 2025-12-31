import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Pencil, AlertCircle, Trash2 } from "lucide-react";
import { EditProjectDialog } from "@/components/dialogs/EditProjectDialog";
import { DeleteProjectDialog } from "@/components/dialogs/DeleteProjectDialog";
import { toast } from "sonner";

interface ProjectSelectorProps {
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
}

export const ProjectSelector = ({ selectedProjectId, onSelectProject }: ProjectSelectorProps) => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const { data: projects = [], isLoading, error } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) {
        console.error("Error loading projects:", error);
        throw error;
      }
      return data;
    },
    retry: 2,
  });

  // Show error toast and log for debugging
  useEffect(() => {
    if (error) {
      console.error("ProjectSelector error:", error);
      toast.error("Failed to load projects. Please check your connection and try refreshing the page.");
    }
  }, [error]);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="flex items-center gap-2">
      <Select 
        value={selectedProjectId || undefined} 
        onValueChange={onSelectProject}
        disabled={isLoading || !!error}
      >
        <SelectTrigger className="w-[250px]">
          <SelectValue 
            placeholder={
              isLoading 
                ? "Loading projects..." 
                : error 
                  ? "Error loading projects" 
                  : projects.length === 0 
                    ? "No projects found" 
                    : "Select a project"
            } 
          />
        </SelectTrigger>
        <SelectContent>
          {projects.length === 0 && !isLoading && !error ? (
            <div className="px-2 py-6 text-center text-sm text-muted-foreground">
              No projects available. Create one to get started!
            </div>
          ) : (
            projects.map((project) => (
              <SelectItem key={project.id} value={project.id}>
                {project.name}
              </SelectItem>
            ))
          )}
        </SelectContent>
      </Select>
      
      {error && (
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-destructive"
          title="Error loading projects. Click to see details in console."
          onClick={() => console.error("Project loading error:", error)}
        >
          <AlertCircle className="h-4 w-4" />
        </Button>
      )}

      {selectedProject && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setIsEditOpen(true)}
            title="Edit project name"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-destructive hover:text-destructive"
            onClick={() => setIsDeleteOpen(true)}
            title="Delete project"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </>
      )}

      {selectedProject && (
        <>
          <EditProjectDialog
            project={selectedProject}
            open={isEditOpen}
            onOpenChange={setIsEditOpen}
          />
          <DeleteProjectDialog
            project={selectedProject}
            open={isDeleteOpen}
            onOpenChange={(open) => {
              setIsDeleteOpen(open);
            }}
            onDeleted={() => {
              // Clear selection after deletion by selecting empty string
              // The parent component should handle null/empty string
              onSelectProject("");
            }}
          />
        </>
      )}
    </div>
  );
};
