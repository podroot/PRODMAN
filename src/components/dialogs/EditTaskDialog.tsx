import { useState, useEffect } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Paintbrush, Factory, FlaskConical, FileText, Package } from "lucide-react";

interface Task {
  id: string;
  name: string;
  description: string | null;
  assignee: string | null;
  progress: number;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  ed_stage?: string | null;
  mes_l1?: string | null;
  mes_l2?: string | null;
  mes_l3?: string | null;
  mes_l4?: string | null;
}

interface EditTaskDialogProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

// Design stages (7 stages)
const DESIGN_STAGES = [
  { key: "design_requirements", label: "Requirements" },
  { key: "design_defs", label: "Design Defs" },
  { key: "design_cad_model", label: "CAD Model" },
  { key: "design_test_model", label: "Test Model" },
  { key: "design_test_defs", label: "Test Defs" },
  { key: "design_cad_drawings", label: "CAD Drawings" },
  { key: "design_drn", label: "DRN" },
];

// Test stages (5 stages)
const TEST_STAGES = [
  { key: "test_planning", label: "Test Planning" },
  { key: "test_setup", label: "Test Setup" },
  { key: "test_qualification", label: "Qualification Tests" },
  { key: "test_tda_report", label: "TDA Report" },
  { key: "test_final_qualification", label: "Qualification" },
];

// Manufacture levels (4 levels)
const MANUFACTURE_LEVELS = [
  { key: "manufacture_level_1", label: "Level 1" },
  { key: "manufacture_level_2", label: "Level 2" },
  { key: "manufacture_level_3", label: "Level 3" },
  { key: "manufacture_level_4", label: "Level 4" },
];

export const EditTaskDialog = ({ 
  task, 
  open, 
  onOpenChange, 
  projectId 
}: EditTaskDialogProps) => {
  const [name, setName] = useState(task.name);
  const [description, setDescription] = useState(task.description || "");
  const [assignee, setAssignee] = useState(task.assignee || "");
  const [startDate, setStartDate] = useState(task.start_date || "");
  const [endDate, setEndDate] = useState(task.end_date || "");
  const [teamId, setTeamId] = useState(task.team_id || "");
  const [isMilestone, setIsMilestone] = useState(task.is_milestone);
  const [partsBom, setPartsBom] = useState<Array<{name: string; quantity: number; cost: number; supplier: string}>>(
    typeof (task as any).parts_bom === 'string' ? JSON.parse((task as any).parts_bom || '[]') : ((task as any).parts_bom || [])
  );
  
  // Design stages state
  const [designStages, setDesignStages] = useState<Record<string, boolean>>({});
  const [designAssignees, setDesignAssignees] = useState<Record<string, string>>({});
  const [designTeams, setDesignTeams] = useState<Record<string, string>>({});
  
  // Test stages state
  const [testStages, setTestStages] = useState<Record<string, boolean>>({});
  const [testAssignees, setTestAssignees] = useState<Record<string, string>>({});
  const [testTeams, setTestTeams] = useState<Record<string, string>>({});
  
  // Manufacture levels state
  const [manufactureLevels, setManufactureLevels] = useState<Record<string, boolean>>({});
  const [manufactureAssignees, setManufactureAssignees] = useState<Record<string, string>>({});
  const [manufactureTeams, setManufactureTeams] = useState<Record<string, string>>({});
  
  // Part summary state
  const [partNumber, setPartNumber] = useState((task as any).part_number || "");
  const [vendorName, setVendorName] = useState((task as any).vendor_name || "");
  const [itemNumber, setItemNumber] = useState((task as any).item_number || "");
  const [inventory, setInventory] = useState((task as any).inventory || "");
  const [drawingNumber, setDrawingNumber] = useState((task as any).drawing_number || "");
  const [material, setMaterial] = useState((task as any).material || "");
  const [testData, setTestData] = useState((task as any).test_data || "");
  
  // ED Stage (PLM) and MES Stage
  const [edStage, setEdStage] = useState((task as any).ed_stage || "");
  const [mesL1, setMesL1] = useState((task as any).mes_l1 || "");
  const [mesL2, setMesL2] = useState((task as any).mes_l2 || "");
  const [mesL3, setMesL3] = useState((task as any).mes_l3 || "");
  const [mesL4, setMesL4] = useState((task as any).mes_l4 || "");
  
  const queryClient = useQueryClient();

  useEffect(() => {
    setName(task.name);
    setDescription(task.description || "");
    setAssignee(task.assignee || "");
    setStartDate(task.start_date || "");
    setEndDate(task.end_date || "");
    setTeamId(task.team_id || "");
    setIsMilestone(task.is_milestone);
    setPartsBom(
      typeof (task as any).parts_bom === 'string' ? JSON.parse((task as any).parts_bom || '[]') : ((task as any).parts_bom || [])
    );
    
    // Load design stages
    const designState: Record<string, boolean> = {};
    const designAssigneeState: Record<string, string> = {};
    DESIGN_STAGES.forEach(stage => {
      designState[stage.key] = (task as any)[stage.key] || false;
      designAssigneeState[stage.key] = (task as any)[`${stage.key}_assignee`] || "";
    });
    setDesignStages(designState);
    setDesignAssignees(designAssigneeState);
    
    // Load test stages
    const testState: Record<string, boolean> = {};
    const testAssigneeState: Record<string, string> = {};
    TEST_STAGES.forEach(stage => {
      testState[stage.key] = (task as any)[stage.key] || false;
      testAssigneeState[stage.key] = (task as any)[`${stage.key}_assignee`] || "";
    });
    setTestStages(testState);
    setTestAssignees(testAssigneeState);
    
    // Load manufacture levels
    const manuState: Record<string, boolean> = {};
    MANUFACTURE_LEVELS.forEach(level => {
      manuState[level.key] = (task as any)[level.key] || false;
    });
    setManufactureLevels(manuState);
    
    // Load part summary
    setPartNumber((task as any).part_number || "");
    setVendorName((task as any).vendor_name || "");
    setItemNumber((task as any).item_number || "");
    setInventory((task as any).inventory || "");
    setDrawingNumber((task as any).drawing_number || "");
    setMaterial((task as any).material || "");
    setTestData((task as any).test_data || "");
    
    // Load ED Stage and MES Stage
    setEdStage((task as any).ed_stage || "");
    setMesL1((task as any).mes_l1 || "");
    setMesL2((task as any).mes_l2 || "");
    setMesL3((task as any).mes_l3 || "");
    setMesL4((task as any).mes_l4 || "");
  }, [task]);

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

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users")
        .select("id, username, full_name")
        .order("username");
      
      if (error) throw error;
      return data;
    },
  });

  const updateTask = useMutation({
    mutationFn: async () => {
      const updateData: any = {
        name,
        description: description || null,
        assignee: assignee || null,
        start_date: startDate || null,
        end_date: endDate || null,
        team_id: teamId || null,
        is_milestone: isMilestone,
        parts_bom: JSON.stringify(partsBom),
        part_number: partNumber || null,
        vendor_name: vendorName || null,
        item_number: itemNumber || null,
        inventory: inventory || null,
        drawing_number: drawingNumber || null,
        material: material || null,
        test_data: testData || null,
        ed_stage: edStage || null,
        mes_l1: mesL1 || null,
        mes_l2: mesL2 || null,
        mes_l3: mesL3 || null,
        mes_l4: mesL4 || null,
      };
      
      // Add design stages
      DESIGN_STAGES.forEach(stage => {
        updateData[stage.key] = designStages[stage.key] || false;
        updateData[`${stage.key}_assignee`] = designAssignees[stage.key] || null;
      });
      
      // Add test stages
      TEST_STAGES.forEach(stage => {
        updateData[stage.key] = testStages[stage.key] || false;
        updateData[`${stage.key}_assignee`] = testAssignees[stage.key] || null;
      });
      
      // Add manufacture levels
      MANUFACTURE_LEVELS.forEach(level => {
        updateData[level.key] = manufactureLevels[level.key] || false;
      });

      const { data, error } = await supabase
        .from("tasks")
        .update(updateData)
        .eq("id", task.id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task updated successfully!");
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error("Failed to update task");
      console.error(error);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Task name is required");
      return;
    }
    updateTask.mutate();
  };

  const calculateDesignProgress = () => {
    const completed = DESIGN_STAGES.filter(s => designStages[s.key]).length;
    return Math.round((completed / DESIGN_STAGES.length) * 100);
  };

  const calculateTestProgress = () => {
    const completed = TEST_STAGES.filter(s => testStages[s.key]).length;
    return Math.round((completed / TEST_STAGES.length) * 100);
  };

  const calculateManufactureProgress = () => {
    const completed = MANUFACTURE_LEVELS.filter(l => manufactureLevels[l.key]).length;
    return Math.round((completed / MANUFACTURE_LEVELS.length) * 100);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>
              Update task details, DMT progress, and part summary
            </DialogDescription>
          </DialogHeader>
          
          <Tabs defaultValue="general" className="mt-4">
            <TabsList className="grid grid-cols-5 w-full">
              <TabsTrigger value="general" className="gap-1">
                <FileText className="h-3 w-3" />
                General
              </TabsTrigger>
              <TabsTrigger value="design" className="gap-1 text-design">
                <Paintbrush className="h-3 w-3" />
                Design
              </TabsTrigger>
              <TabsTrigger value="manufacture" className="gap-1 text-manufacture">
                <Factory className="h-3 w-3" />
                Manufacture
              </TabsTrigger>
              <TabsTrigger value="test" className="gap-1 text-test">
                <FlaskConical className="h-3 w-3" />
                Test
              </TabsTrigger>
              <TabsTrigger value="summary" className="gap-1">
                <Package className="h-3 w-3" />
                Part Summary
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="general" className="space-y-4 mt-4">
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
                    <p className="text-xs text-muted-foreground">Comma-separated stages: DES (Design), SIM (Simulation), TES (Test), I-DEP (Integration/Deployment)</p>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-2">
                    <div className="grid gap-2">
                      <Label htmlFor="mes-l1" className="text-amber-600 font-medium">MES L1</Label>
                      <Select value={mesL1 || ""} onValueChange={setMesL1}>
                        <SelectTrigger>
                          <SelectValue placeholder="--" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="--">--</SelectItem>
                          <SelectItem value="CUSTOM">CUSTOM</SelectItem>
                          <SelectItem value="COTS">COTS</SelectItem>
                          <SelectItem value="COTS-CUSTOM">COTS-CUSTOM</SelectItem>
                          <SelectItem value="COST-CUSTOM">COST-CUSTOM</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid gap-2">
                      <Label htmlFor="mes-l2" className="text-amber-600 font-medium">MES L2</Label>
                      <Select value={mesL2 || ""} onValueChange={setMesL2}>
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
                      <Select value={mesL3 || ""} onValueChange={setMesL3}>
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
                      <Select value={mesL4 || ""} onValueChange={setMesL4}>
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

              <div className="flex items-center justify-between">
                <Label htmlFor="milestone">Mark as Milestone</Label>
                <Switch
                  id="milestone"
                  checked={isMilestone}
                  onCheckedChange={setIsMilestone}
                />
              </div>

              <div className="border-t pt-4">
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
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        const updated = partsBom.filter((_, i) => i !== index);
                        setPartsBom(updated);
                      }}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="design" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-design flex items-center gap-2">
                  <Paintbrush className="h-4 w-4" />
                  Design Stages
                </h3>
                <span className="text-sm font-medium bg-design/10 text-design px-3 py-1 rounded-full">
                  {calculateDesignProgress()}% Complete
                </span>
              </div>
              
              <div className="space-y-3">
                {DESIGN_STAGES.map((stage, idx) => (
                  <div key={stage.key} className="flex items-center gap-3 p-3 rounded-lg bg-design/5 border border-design/20 hover:border-design/40 transition-colors">
                    <Checkbox 
                      id={stage.key}
                      checked={designStages[stage.key] || false}
                      onCheckedChange={(checked) => setDesignStages({...designStages, [stage.key]: checked as boolean})}
                      className="border-design data-[state=checked]:bg-design"
                    />
                    <Label htmlFor={stage.key} className="cursor-pointer font-medium flex-1 min-w-[120px]">
                      <span className="text-muted-foreground text-xs mr-2">{idx + 1}.</span>
                      {stage.label}
                    </Label>
                    
                    {/* Team Dropdown */}
                    <Select 
                      value={designTeams[stage.key] || ""} 
                      onValueChange={(value) => setDesignTeams({...designTeams, [stage.key]: value})}
                    >
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue placeholder="Team" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((team) => (
                          <SelectItem key={team.id} value={team.id}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* Assignee Dropdown */}
                    <Select 
                      value={designAssignees[stage.key] || ""} 
                      onValueChange={(value) => setDesignAssignees({...designAssignees, [stage.key]: value})}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue placeholder="Assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.full_name || user.username}>
                            {user.full_name || user.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="manufacture" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-manufacture flex items-center gap-2">
                  <Factory className="h-4 w-4" />
                  Manufacture Levels
                </h3>
                <span className="text-sm font-medium bg-manufacture/10 text-manufacture px-3 py-1 rounded-full">
                  {calculateManufactureProgress()}% Complete
                </span>
              </div>
              
              <div className="space-y-3">
                {MANUFACTURE_LEVELS.map((level, idx) => (
                  <div key={level.key} className="flex items-center gap-3 p-4 rounded-lg bg-manufacture/5 border border-manufacture/20 hover:border-manufacture/40 transition-colors">
                    <Checkbox 
                      id={level.key}
                      checked={manufactureLevels[level.key] || false}
                      onCheckedChange={(checked) => setManufactureLevels({...manufactureLevels, [level.key]: checked as boolean})}
                      className="border-manufacture data-[state=checked]:bg-manufacture"
                    />
                    <Label htmlFor={level.key} className="cursor-pointer font-medium flex-1 min-w-[100px]">
                      {level.label} ({(idx + 1) * 25}%)
                    </Label>
                    
                    {/* Team Dropdown */}
                    <Select 
                      value={manufactureTeams[level.key] || ""} 
                      onValueChange={(value) => setManufactureTeams({...manufactureTeams, [level.key]: value})}
                    >
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue placeholder="Team" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((team) => (
                          <SelectItem key={team.id} value={team.id}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* Assignee Dropdown */}
                    <Select 
                      value={manufactureAssignees[level.key] || ""} 
                      onValueChange={(value) => setManufactureAssignees({...manufactureAssignees, [level.key]: value})}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue placeholder="Assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.full_name || user.username}>
                            {user.full_name || user.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="test" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-test flex items-center gap-2">
                  <FlaskConical className="h-4 w-4" />
                  Test Stages
                </h3>
                <span className="text-sm font-medium bg-test/10 text-test px-3 py-1 rounded-full">
                  {calculateTestProgress()}% Complete
                </span>
              </div>
              
              <div className="space-y-3">
                {TEST_STAGES.map((stage, idx) => (
                  <div key={stage.key} className="flex items-center gap-3 p-3 rounded-lg bg-test/5 border border-test/20 hover:border-test/40 transition-colors">
                    <Checkbox 
                      id={stage.key}
                      checked={testStages[stage.key] || false}
                      onCheckedChange={(checked) => setTestStages({...testStages, [stage.key]: checked as boolean})}
                      className="border-test data-[state=checked]:bg-test"
                    />
                    <Label htmlFor={stage.key} className="cursor-pointer font-medium flex-1 min-w-[120px]">
                      <span className="text-muted-foreground text-xs mr-2">{idx + 1}.</span>
                      {stage.label}
                    </Label>
                    
                    {/* Team Dropdown */}
                    <Select 
                      value={testTeams[stage.key] || ""} 
                      onValueChange={(value) => setTestTeams({...testTeams, [stage.key]: value})}
                    >
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue placeholder="Team" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((team) => (
                          <SelectItem key={team.id} value={team.id}>
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {/* Assignee Dropdown */}
                    <Select 
                      value={testAssignees[stage.key] || ""} 
                      onValueChange={(value) => setTestAssignees({...testAssignees, [stage.key]: value})}
                    >
                      <SelectTrigger className="w-32 h-8 text-xs">
                        <SelectValue placeholder="Assignee" />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((user) => (
                          <SelectItem key={user.id} value={user.full_name || user.username}>
                            {user.full_name || user.username}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="summary" className="space-y-4 mt-4">
              <div className="flex items-center gap-2 mb-4">
                <Package className="h-4 w-4" />
                <h3 className="font-semibold">Part Summary</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="part-number">Part #</Label>
                  <Input
                    id="part-number"
                    value={partNumber}
                    onChange={(e) => setPartNumber(e.target.value)}
                    placeholder="Enter part number"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="vendor-name">Vendor Name</Label>
                  <Input
                    id="vendor-name"
                    value={vendorName}
                    onChange={(e) => setVendorName(e.target.value)}
                    placeholder="Enter vendor name"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="item-number">Item #</Label>
                  <Input
                    id="item-number"
                    value={itemNumber}
                    onChange={(e) => setItemNumber(e.target.value)}
                    placeholder="Enter item number"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="inventory">Inventory</Label>
                  <Input
                    id="inventory"
                    value={inventory}
                    onChange={(e) => setInventory(e.target.value)}
                    placeholder="Enter inventory"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="drawing-number">Drawing #</Label>
                  <Input
                    id="drawing-number"
                    value={drawingNumber}
                    onChange={(e) => setDrawingNumber(e.target.value)}
                    placeholder="Enter drawing number"
                  />
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="material">Material</Label>
                  <Input
                    id="material"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    placeholder="Enter material"
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="test-data">Test Data</Label>
                <Textarea
                  id="test-data"
                  value={testData}
                  onChange={(e) => setTestData(e.target.value)}
                  placeholder="Enter test data notes"
                  rows={3}
                />
              </div>
            </TabsContent>
          </Tabs>
          
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateTask.isPending}>
              {updateTask.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};