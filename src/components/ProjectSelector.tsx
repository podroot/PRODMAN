import { useState } from "react";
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
import { Pencil } from "lucide-react";
import { EditProjectDialog } from "@/components/dialogs/EditProjectDialog";

interface ProjectSelectorProps {
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
}

export const ProjectSelector = ({ selectedProjectId, onSelectProject }: ProjectSelectorProps) => {
  const [isEditOpen, setIsEditOpen] = useState(false);

  const { data: projects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="flex items-center gap-2">
      <Select value={selectedProjectId || undefined} onValueChange={onSelectProject}>
        <SelectTrigger className="w-[250px]">
          <SelectValue placeholder="Select a project" />
        </SelectTrigger>
        <SelectContent>
          {projects.map((project) => (
            <SelectItem key={project.id} value={project.id}>
              {project.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedProject && (
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9"
          onClick={() => setIsEditOpen(true)}
          title="Edit project name"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      )}

      {selectedProject && (
        <EditProjectDialog
          project={selectedProject}
          open={isEditOpen}
          onOpenChange={setIsEditOpen}
        />
      )}
    </div>
  );
};
