import { useState } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

interface CreateTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  parentTaskId?: string | null;
}

export const CreateTaskDialog = ({ 
  open, 
  onOpenChange, 
  projectId, 
  parentTaskId 
}: CreateTaskDialogProps) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [progress, setProgress] = useState(0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [teamId, setTeamId] = useState<string>("");
  const [isMilestone, setIsMilestone] = useState(false);
  const [designProgress, setDesignProgress] = useState(0);
  const [manufactureProgress, setManufactureProgress] = useState(0);
  const [testProgress, setTestProgress] = useState(0);
  const [partsBom, setPartsBom] = useState<Array<{name: string; quantity: number; cost: number; supplier: string}>>([]);
  const queryClient = useQueryClient();

  const { data: teams = [] } = useQuery({
    queryKey: ["teams"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("teams")
        .select("*")
        .order("name");
      
      if (error) throw error;
      return data;
    },
  });

  const createTask = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .insert({
          project_id: projectId,
          parent_id: parentTaskId || null,
          name,
          description: description || null,
          assignee: assignee || null,
          progress,
          start_date: startDate || null,
          end_date: endDate || null,
          team_id: teamId || null,
          is_milestone: isMilestone,
          design_progress: designProgress,
          manufacture_progress: manufactureProgress,
          test_progress: testProgress,
          parts_bom: JSON.stringify(partsBom),
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task created successfully!");
      resetForm();
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("Failed to create task");
      console.error(error);
    },
  });

  const resetForm = () => {
    setName("");
    setDescription("");
    setAssignee("");
    setProgress(0);
    setStartDate("");
    setEndDate("");
    setTeamId("");
    setIsMilestone(false);
    setDesignProgress(0);
    setManufactureProgress(0);
    setTestProgress(0);
    setPartsBom([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Task name is required");
      return;
    }
    createTask.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {parentTaskId ? "Create Subtask" : "Create New Task"}
            </DialogTitle>
            <DialogDescription>
              Add a new task to your project with all the details
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Task Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter task name"
                required
              />
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter task description"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="assignee">Assignee</Label>
                <Input
                  id="assignee"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  placeholder="Assignee name"
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="team">Team</Label>
                <Select value={teamId} onValueChange={setTeamId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select team" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team.id} value={team.id}>
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="start-date">Start Date</Label>
                <Input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="end-date">End Date</Label>
                <Input
                  id="end-date"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label>Progress: {progress}%</Label>
              </div>
              <Slider
                value={[progress]}
                onValueChange={(value) => setProgress(value[0])}
                max={100}
                step={5}
                className="w-full"
              />
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="milestone">Mark as Milestone</Label>
              <Switch
                id="milestone"
                checked={isMilestone}
                onCheckedChange={setIsMilestone}
              />
            </div>

            <div className="border-t pt-4 mt-2">
              <h3 className="font-semibold mb-3">DMT Progress</h3>
              
              <div className="grid gap-3">
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label>Design: {designProgress}%</Label>
                  </div>
                  <Slider
                    value={[designProgress]}
                    onValueChange={(value) => setDesignProgress(value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label>Manufacture: {manufactureProgress}%</Label>
                  </div>
                  <Slider
                    value={[manufactureProgress]}
                    onValueChange={(value) => setManufactureProgress(value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>

                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label>Test: {testProgress}%</Label>
                  </div>
                  <Slider
                    value={[testProgress]}
                    onValueChange={(value) => setTestProgress(value[0])}
                    max={100}
                    step={5}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            <div className="border-t pt-4 mt-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">Bill of Materials (BOM)</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPartsBom([...partsBom, { name: "", quantity: 1, cost: 0, supplier: "" }])}
                >
                  Add Part
                </Button>
              </div>
              
              {partsBom.map((part, index) => (
                <div key={index} className="grid grid-cols-5 gap-2 mb-2">
                  <Input
                    placeholder="Part name"
                    value={part.name}
                    onChange={(e) => {
                      const updated = [...partsBom];
                      updated[index].name = e.target.value;
                      setPartsBom(updated);
                    }}
                  />
                  <Input
                    type="number"
                    placeholder="Qty"
                    value={part.quantity}
                    onChange={(e) => {
                      const updated = [...partsBom];
                      updated[index].quantity = Number(e.target.value);
                      setPartsBom(updated);
                    }}
                  />
                  <Input
                    type="number"
                    placeholder="Cost"
                    value={part.cost}
                    onChange={(e) => {
                      const updated = [...partsBom];
                      updated[index].cost = Number(e.target.value);
                      setPartsBom(updated);
                    }}
                  />
                  <Input
                    placeholder="Supplier"
                    value={part.supplier}
                    onChange={(e) => {
                      const updated = [...partsBom];
                      updated[index].supplier = e.target.value;
                      setPartsBom(updated);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPartsBom(partsBom.filter((_, i) => i !== index))}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={createTask.isPending}>
              {createTask.isPending ? "Creating..." : "Create Task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
