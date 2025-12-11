import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Paintbrush, Factory, FlaskConical, Pencil, User, Calendar, Package, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { EditTaskDialog } from "./EditTaskDialog";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { toast } from "sonner";

interface Task {
  id: string;
  name: string;
  description: string | null;
  assignee: string | null;
  progress: number;
  design_progress?: number;
  manufacture_progress?: number;
  test_progress?: number;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  part_number?: string | null;
  vendor_name?: string | null;
  item_number?: string | null;
  // Design stage fields
  design_requirements?: boolean;
  design_requirements_assignee?: string | null;
  design_defs?: boolean;
  design_defs_assignee?: string | null;
  design_cad_model?: boolean;
  design_cad_model_assignee?: string | null;
  design_test_model?: boolean;
  design_test_model_assignee?: string | null;
  design_test_defs?: boolean;
  design_test_defs_assignee?: string | null;
  design_cad_drawings?: boolean;
  design_cad_drawings_assignee?: string | null;
  design_drn?: boolean;
  design_drn_assignee?: string | null;
  // Manufacture fields
  manufacture_level_1?: boolean;
  manufacture_level_2?: boolean;
  manufacture_level_3?: boolean;
  manufacture_level_4?: boolean;
  // Test stage fields
  test_planning?: boolean;
  test_planning_assignee?: string | null;
  test_setup?: boolean;
  test_setup_assignee?: string | null;
  test_qualification?: boolean;
  test_qualification_assignee?: string | null;
  test_tda_report?: boolean;
  test_tda_report_assignee?: string | null;
  test_final_qualification?: boolean;
  test_final_qualification_assignee?: string | null;
}

interface TaskDetailDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

const DESIGN_STAGES = [
  { key: "design_requirements", label: "Requirements" },
  { key: "design_defs", label: "Design Defs" },
  { key: "design_cad_model", label: "CAD Model" },
  { key: "design_test_model", label: "Test Model" },
  { key: "design_test_defs", label: "Test Defs" },
  { key: "design_cad_drawings", label: "CAD Drawings" },
  { key: "design_drn", label: "DRN" },
];

const MANUFACTURE_LEVELS = [
  { key: "manufacture_level_1", label: "Level 1" },
  { key: "manufacture_level_2", label: "Level 2" },
  { key: "manufacture_level_3", label: "Level 3" },
  { key: "manufacture_level_4", label: "Level 4" },
];

const TEST_STAGES = [
  { key: "test_planning", label: "Planning" },
  { key: "test_setup", label: "Setup" },
  { key: "test_qualification", label: "Qualification" },
  { key: "test_tda_report", label: "TDA Report" },
  { key: "test_final_qualification", label: "Final Qual" },
];

export const TaskDetailDialog = ({
  task,
  open,
  onOpenChange,
  projectId,
}: TaskDetailDialogProps) => {
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCreateSubtaskOpen, setIsCreateSubtaskOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: team } = useQuery({
    queryKey: ["team", task.team_id],
    queryFn: async () => {
      if (!task.team_id) return null;
      const { data, error } = await supabase
        .from("teams")
        .select("*")
        .eq("id", task.team_id)
        .single();
      if (error) return null;
      return data;
    },
    enabled: !!task.team_id,
  });

  const deleteTask = useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase
        .from("tasks")
        .delete()
        .eq("id", taskId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task deleted successfully");
      onOpenChange(false);
    },
    onError: () => {
      toast.error("Failed to delete task");
    },
  });

  const StageCircle = ({ 
    completed, 
    assignee, 
    label,
    completedDate,
    colorClass 
  }: { 
    completed: boolean; 
    assignee?: string | null;
    label: string;
    completedDate?: string | null;
    colorClass: string;
  }) => (
    <div className="flex flex-col items-center gap-1 min-w-[60px]">
      <div 
        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
          completed 
            ? `${colorClass} border-current text-current` 
            : 'border-muted-foreground/30 text-muted-foreground/30'
        }`}
      >
        {completed ? (
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <div className="w-2 h-2 rounded-full bg-current" />
        )}
      </div>
      <span className="text-xs text-center font-medium truncate max-w-[70px]">{label}</span>
      {assignee && (
        <span className="text-xs text-muted-foreground truncate max-w-[70px]">{assignee}</span>
      )}
      {completed && completedDate && (
        <span className="text-xs text-muted-foreground">{format(new Date(completedDate), "MMM d")}</span>
      )}
    </div>
  );

  const ProgressBar = ({ 
    stages, 
    task, 
    title, 
    icon: Icon, 
    colorClass,
    bgColorClass 
  }: { 
    stages: { key: string; label: string }[];
    task: Task;
    title: string;
    icon: any;
    colorClass: string;
    bgColorClass: string;
  }) => {
    const completedCount = stages.filter(s => (task as any)[s.key]).length;
    const progress = Math.round((completedCount / stages.length) * 100);

    return (
      <div className={`p-4 rounded-lg ${bgColorClass}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Icon className={`h-5 w-5 ${colorClass}`} />
            <span className={`font-semibold ${colorClass}`}>{title}</span>
          </div>
          <Badge variant="outline" className={colorClass}>
            {progress}% Complete
          </Badge>
        </div>

        {/* Progress bar */}
        <div className="relative h-2 bg-background rounded-full mb-4 overflow-hidden">
          <div 
            className={`absolute h-full ${colorClass.replace('text-', 'bg-')} transition-all`}
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Stage circles with connecting lines */}
        <div className="relative">
          <div className="absolute top-4 left-4 right-4 h-0.5 bg-muted-foreground/20" />
          <div className="flex justify-between relative z-10">
            {stages.map((stage) => (
              <StageCircle
                key={stage.key}
                completed={(task as any)[stage.key] || false}
                assignee={(task as any)[`${stage.key}_assignee`]}
                label={stage.label}
                completedDate={task.end_date}
                colorClass={colorClass}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Dialog open={open && !isEditOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl text-center mb-4">{task.name}</DialogTitle>
            <div className="flex items-center justify-center gap-3">
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-1.5 h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white border-blue-600 hover:border-blue-700 btn-click-animate relative overflow-hidden"
                onClick={() => setIsEditOpen(true)}
              >
                <Pencil className="h-4 w-4 relative z-10" />
                <span className="text-sm relative z-10">Edit</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-1.5 h-9 px-4 bg-green-500 hover:bg-green-600 text-black border-green-500 hover:border-green-600 btn-click-animate relative overflow-hidden"
                onClick={() => setIsCreateSubtaskOpen(true)}
              >
                <Plus className="h-4 w-4 relative z-10" />
                <span className="text-sm relative z-10">Add Subtask</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-1.5 h-9 px-4 bg-red-600 hover:bg-red-700 text-white border-red-600 hover:border-red-700 btn-click-animate relative overflow-hidden"
                onClick={() => deleteTask.mutate(task.id)}
              >
                <Trash2 className="h-4 w-4 relative z-10" />
                <span className="text-sm relative z-10">Delete Task</span>
              </Button>
            </div>
          </DialogHeader>

          {/* Summary Section */}
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-muted/50">
              <h3 className="font-semibold flex items-center gap-2 mb-3">
                <Package className="h-4 w-4" />
                Product Summary
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                {task.part_number && (
                  <div>
                    <span className="text-muted-foreground">Part #:</span>
                    <span className="ml-2 font-medium">{task.part_number}</span>
                  </div>
                )}
                {task.vendor_name && (
                  <div>
                    <span className="text-muted-foreground">Vendor:</span>
                    <span className="ml-2 font-medium">{task.vendor_name}</span>
                  </div>
                )}
                {task.item_number && (
                  <div>
                    <span className="text-muted-foreground">Item #:</span>
                    <span className="ml-2 font-medium">{task.item_number}</span>
                  </div>
                )}
                {task.assignee && (
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3 text-muted-foreground" />
                    <span className="font-medium">{task.assignee}</span>
                  </div>
                )}
                {team && (
                  <div>
                    <span className="text-muted-foreground">Team:</span>
                    <Badge variant="outline" className="ml-2" style={{ borderColor: team.color }}>
                      {team.name}
                    </Badge>
                  </div>
                )}
                {(task.start_date || task.end_date) && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {task.start_date && format(new Date(task.start_date), "MMM d")}
                      {task.start_date && task.end_date && " - "}
                      {task.end_date && format(new Date(task.end_date), "MMM d")}
                    </span>
                  </div>
                )}
              </div>
              {task.description && (
                <p className="mt-3 text-sm text-muted-foreground">{task.description}</p>
              )}
            </div>

            <Separator />

            {/* Design Progress */}
            <ProgressBar
              stages={DESIGN_STAGES}
              task={task}
              title="Design"
              icon={Paintbrush}
              colorClass="text-design"
              bgColorClass="bg-design/5"
            />

            {/* Manufacture Progress */}
            <ProgressBar
              stages={MANUFACTURE_LEVELS}
              task={task}
              title="Manufacturing"
              icon={Factory}
              colorClass="text-manufacture"
              bgColorClass="bg-manufacture/5"
            />

            {/* Test Progress */}
            <ProgressBar
              stages={TEST_STAGES}
              task={task}
              title="Testing"
              icon={FlaskConical}
              colorClass="text-test"
              bgColorClass="bg-test/5"
            />
          </div>
        </DialogContent>
      </Dialog>

      {isEditOpen && (
        <EditTaskDialog
          task={task}
          open={isEditOpen}
          onOpenChange={(open) => {
            setIsEditOpen(open);
            if (!open) {
              onOpenChange(false);
            }
          }}
          projectId={projectId}
        />
      )}

      <CreateTaskDialog
        open={isCreateSubtaskOpen}
        onOpenChange={setIsCreateSubtaskOpen}
        projectId={projectId}
        parentTaskId={task.id}
      />
    </>
  );
};
