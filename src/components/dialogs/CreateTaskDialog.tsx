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
import { Checkbox } from "@/components/ui/checkbox";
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
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [teamId, setTeamId] = useState<string>("");
  const [isMilestone, setIsMilestone] = useState(false);
  const [partsBom, setPartsBom] = useState<Array<{name: string; quantity: number; cost: number; supplier: string}>>([]);
  
  // ED Stage and MES Stage
  const [edStage, setEdStage] = useState("");
  const [mesL1, setMesL1] = useState("");
  const [mesL2, setMesL2] = useState("");
  const [mesL3, setMesL3] = useState("");
  const [mesL4, setMesL4] = useState("");
  
  // 4 General task levels
  const [level1, setLevel1] = useState(false);
  const [level2, setLevel2] = useState(false);
  const [level3, setLevel3] = useState(false);
  const [level4, setLevel4] = useState(false);
  
  // 4 Design levels
  const [designLevel1, setDesignLevel1] = useState(false);
  const [designLevel2, setDesignLevel2] = useState(false);
  const [designLevel3, setDesignLevel3] = useState(false);
  const [designLevel4, setDesignLevel4] = useState(false);
  
  // 4 Manufacture levels
  const [manufactureLevel1, setManufactureLevel1] = useState(false);
  const [manufactureLevel2, setManufactureLevel2] = useState(false);
  const [manufactureLevel3, setManufactureLevel3] = useState(false);
  const [manufactureLevel4, setManufactureLevel4] = useState(false);
  
  // 4 Test levels
  const [testLevel1, setTestLevel1] = useState(false);
  const [testLevel2, setTestLevel2] = useState(false);
  const [testLevel3, setTestLevel3] = useState(false);
  const [testLevel4, setTestLevel4] = useState(false);
  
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
          start_date: startDate || null,
          end_date: endDate || null,
          team_id: teamId || null,
          is_milestone: isMilestone,
          parts_bom: JSON.stringify(partsBom),
          level_1_complete: level1,
          level_2_complete: level2,
          level_3_complete: level3,
          level_4_complete: level4,
          design_level_1: designLevel1,
          design_level_2: designLevel2,
          design_level_3: designLevel3,
          design_level_4: designLevel4,
          manufacture_level_1: manufactureLevel1,
          manufacture_level_2: manufactureLevel2,
          manufacture_level_3: manufactureLevel3,
          manufacture_level_4: manufactureLevel4,
          test_level_1: testLevel1,
          test_level_2: testLevel2,
          test_level_3: testLevel3,
          test_level_4: testLevel4,
          ed_stage: edStage || null,
          mes_l1: mesL1 || null,
          mes_l2: mesL2 || null,
          mes_l3: mesL3 || null,
          mes_l4: mesL4 || null,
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
    setStartDate("");
    setEndDate("");
    setTeamId("");
    setIsMilestone(false);
    setPartsBom([]);
    setLevel1(false);
    setLevel2(false);
    setLevel3(false);
    setLevel4(false);
    setDesignLevel1(false);
    setDesignLevel2(false);
    setDesignLevel3(false);
    setDesignLevel4(false);
    setManufactureLevel1(false);
    setManufactureLevel2(false);
    setManufactureLevel3(false);
    setManufactureLevel4(false);
    setTestLevel1(false);
    setTestLevel2(false);
    setTestLevel3(false);
    setTestLevel4(false);
    setEdStage("");
    setMesL1("");
    setMesL2("");
    setMesL3("");
    setMesL4("");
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

            <div className="flex items-center justify-between">
              <Label htmlFor="milestone">Mark as Milestone</Label>
              <Switch
                id="milestone"
                checked={isMilestone}
                onCheckedChange={setIsMilestone}
              />
            </div>

            {/* ED Stage (PLM) and MES Stage Section */}
            <div className="border-t pt-4 mt-2">
              <h3 className="font-semibold mb-3 text-purple-600">ED Stage (PLM) & MES Stage</h3>
              
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="ed-stage" className="text-purple-600 font-medium">ED Stage (PLM)</Label>
                  <Input
                    id="ed-stage"
                    value={edStage}
                    onChange={(e) => setEdStage(e.target.value)}
                    placeholder="e.g., DES, SIM, TES, I-DEP"
                  />
                  <p className="text-xs text-muted-foreground">Comma-separated stages: DES (Design), SIM (Simulation), TES (Test), I-DEP</p>
                </div>
                
                <div className="grid grid-cols-4 gap-2">
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l1" className="text-amber-600 font-medium">MES L1</Label>
                    <Select value={mesL1} onValueChange={setMesL1}>
                      <SelectTrigger>
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="CUSTOM">CUSTOM</SelectItem>
                        <SelectItem value="COTS">COTS</SelectItem>
                        <SelectItem value="COTS-CUSTOM">COTS-CUSTOM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l2" className="text-amber-600 font-medium">MES L2</Label>
                    <Select value={mesL2} onValueChange={setMesL2}>
                      <SelectTrigger>
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="WA">WA</SelectItem>
                        <SelectItem value="NA">NA</SelectItem>
                        <SelectItem value="P">P</SelectItem>
                        <SelectItem value="A">A</SelectItem>
                        <SelectItem value="3D">3D</SelectItem>
                        <SelectItem value="SM">SM</SelectItem>
                        <SelectItem value="PB">PB</SelectItem>
                        <SelectItem value="MA">MA</SelectItem>
                        <SelectItem value="MC">MC</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l3" className="text-amber-600 font-medium">MES L3</Label>
                    <Select value={mesL3} onValueChange={setMesL3}>
                      <SelectTrigger>
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="VE">VE</SelectItem>
                        <SelectItem value="IN">IN</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l4" className="text-amber-600 font-medium">MES L4</Label>
                    <Select value={mesL4} onValueChange={setMesL4}>
                      <SelectTrigger>
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="TH">TH</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 mt-2">
              <h3 className="font-semibold mb-3">Task Completion Levels (25% each)</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center space-x-2">
                  <Checkbox id="level1" checked={level1} onCheckedChange={(c) => setLevel1(c as boolean)} />
                  <Label htmlFor="level1" className="cursor-pointer font-normal">Level 1 (25%)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="level2" checked={level2} onCheckedChange={(c) => setLevel2(c as boolean)} />
                  <Label htmlFor="level2" className="cursor-pointer font-normal">Level 2 (50%)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="level3" checked={level3} onCheckedChange={(c) => setLevel3(c as boolean)} />
                  <Label htmlFor="level3" className="cursor-pointer font-normal">Level 3 (75%)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="level4" checked={level4} onCheckedChange={(c) => setLevel4(c as boolean)} />
                  <Label htmlFor="level4" className="cursor-pointer font-normal">Level 4 (100%)</Label>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 mt-2">
              <h3 className="font-semibold mb-3">DMT Progress (4 Levels Each - 25% per level)</h3>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="text-sm font-medium">Design Stage</span>
                  <div className="grid grid-cols-2 gap-2 pl-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="design1" checked={designLevel1} onCheckedChange={(c) => setDesignLevel1(c as boolean)} />
                      <Label htmlFor="design1" className="cursor-pointer font-normal text-sm">Level 1</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="design2" checked={designLevel2} onCheckedChange={(c) => setDesignLevel2(c as boolean)} />
                      <Label htmlFor="design2" className="cursor-pointer font-normal text-sm">Level 2</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="design3" checked={designLevel3} onCheckedChange={(c) => setDesignLevel3(c as boolean)} />
                      <Label htmlFor="design3" className="cursor-pointer font-normal text-sm">Level 3</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="design4" checked={designLevel4} onCheckedChange={(c) => setDesignLevel4(c as boolean)} />
                      <Label htmlFor="design4" className="cursor-pointer font-normal text-sm">Level 4</Label>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <span className="text-sm font-medium">Manufacture Stage</span>
                  <div className="grid grid-cols-2 gap-2 pl-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="manufacture1" checked={manufactureLevel1} onCheckedChange={(c) => setManufactureLevel1(c as boolean)} />
                      <Label htmlFor="manufacture1" className="cursor-pointer font-normal text-sm">Level 1</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="manufacture2" checked={manufactureLevel2} onCheckedChange={(c) => setManufactureLevel2(c as boolean)} />
                      <Label htmlFor="manufacture2" className="cursor-pointer font-normal text-sm">Level 2</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="manufacture3" checked={manufactureLevel3} onCheckedChange={(c) => setManufactureLevel3(c as boolean)} />
                      <Label htmlFor="manufacture3" className="cursor-pointer font-normal text-sm">Level 3</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="manufacture4" checked={manufactureLevel4} onCheckedChange={(c) => setManufactureLevel4(c as boolean)} />
                      <Label htmlFor="manufacture4" className="cursor-pointer font-normal text-sm">Level 4</Label>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <span className="text-sm font-medium">Test Stage</span>
                  <div className="grid grid-cols-2 gap-2 pl-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="test1" checked={testLevel1} onCheckedChange={(c) => setTestLevel1(c as boolean)} />
                      <Label htmlFor="test1" className="cursor-pointer font-normal text-sm">Level 1</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="test2" checked={testLevel2} onCheckedChange={(c) => setTestLevel2(c as boolean)} />
                      <Label htmlFor="test2" className="cursor-pointer font-normal text-sm">Level 2</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="test3" checked={testLevel3} onCheckedChange={(c) => setTestLevel3(c as boolean)} />
                      <Label htmlFor="test3" className="cursor-pointer font-normal text-sm">Level 3</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="test4" checked={testLevel4} onCheckedChange={(c) => setTestLevel4(c as boolean)} />
                      <Label htmlFor="test4" className="cursor-pointer font-normal text-sm">Level 4</Label>
                    </div>
                  </div>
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