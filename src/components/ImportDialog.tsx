import { useState, useCallback, useRef } from "react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, ChevronRight, Loader2 } from "lucide-react";

interface ImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (projectId: string) => void;
}

interface ParsedTask {
  name: string;
  description: string;
  assignee: string;
  startDate: string;
  endDate: string;
  isMilestone: boolean;
  progress: number;
  designProgress: number;
  manufactureProgress: number;
  testProgress: number;
  level: number;
  parentIndex: number | null;
  // Design stages
  designRequirements: boolean;
  designRequirementsAssignee: string;
  designDefs: boolean;
  designDefsAssignee: string;
  designCadModel: boolean;
  designCadModelAssignee: string;
  designTestModel: boolean;
  designTestModelAssignee: string;
  designTestDefs: boolean;
  designTestDefsAssignee: string;
  designCadDrawings: boolean;
  designCadDrawingsAssignee: string;
  designDrn: boolean;
  designDrnAssignee: string;
  // Manufacture levels
  manufactureLevel1: boolean;
  manufactureLevel2: boolean;
  manufactureLevel3: boolean;
  manufactureLevel4: boolean;
  // Test stages
  testPlanning: boolean;
  testPlanningAssignee: string;
  testSetup: boolean;
  testSetupAssignee: string;
  testQualification: boolean;
  testQualificationAssignee: string;
  testTdaReport: boolean;
  testTdaReportAssignee: string;
  testFinalQualification: boolean;
  testFinalQualificationAssignee: string;
  // Part summary
  partNumber: string;
  vendorName: string;
  itemNumber: string;
  inventory: string;
  drawingNumber: string;
  material: string;
  testData: string;
  // ED & MES
  edStage: string;
  mesL1: string;
  mesL2: string;
  mesL3: string;
  mesL4: string;
}

interface ParsedData {
  projectName: string;
  projectDescription: string;
  tasks: ParsedTask[];
}

export const ImportDialog = ({ open, onOpenChange, onSuccess }: ImportDialogProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [isParsingFile, setIsParsingFile] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [projectName, setProjectName] = useState("");
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const parseExcelXML = useCallback((xmlText: string): ParsedData => {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlText, "text/xml");
    
    // Get worksheet name as project name
    const worksheet = xmlDoc.querySelector("Worksheet");
    const worksheetName = worksheet?.getAttribute("ss:Name") || "Imported Project";
    
    // Get all rows
    const rows = xmlDoc.querySelectorAll("Row");
    const tasks: ParsedTask[] = [];
    
    // Skip header row, parse data rows
    let headers: string[] = [];
    
    rows.forEach((row, rowIndex) => {
      const cells = row.querySelectorAll("Cell");
      const rowData: string[] = [];
      
      cells.forEach((cell) => {
        const data = cell.querySelector("Data");
        rowData.push(data?.textContent || "");
      });
      
      if (rowIndex === 0) {
        headers = rowData;
        return;
      }
      
      if (rowData.length === 0 || !rowData[0]) return;
      
      // Helper to get value by header
      const getValue = (header: string): string => {
        const idx = headers.findIndex(h => h.toLowerCase().includes(header.toLowerCase()));
        return idx >= 0 ? rowData[idx] || "" : "";
      };
      
      const isComplete = (val: string) => val.toLowerCase() === "complete" || val.toLowerCase() === "yes";
      
      // Determine hierarchy level from "Level" column or task name indentation
      const levelStr = getValue("level");
      const level = levelStr ? parseInt(levelStr) || 0 : 0;
      
      // Find parent based on level
      let parentIndex: number | null = null;
      if (level > 0) {
        for (let i = tasks.length - 1; i >= 0; i--) {
          if (tasks[i].level < level) {
            parentIndex = i;
            break;
          }
        }
      }
      
      const task: ParsedTask = {
        name: getValue("task name") || getValue("name") || rowData[0],
        description: getValue("description"),
        assignee: getValue("assignee"),
        startDate: getValue("start date"),
        endDate: getValue("end date"),
        isMilestone: isComplete(getValue("milestone") || getValue("is milestone")),
        progress: parseInt(getValue("overall progress") || getValue("progress")) || 0,
        designProgress: parseInt(getValue("design progress")) || 0,
        manufactureProgress: parseInt(getValue("manufacture progress")) || 0,
        testProgress: parseInt(getValue("test progress")) || 0,
        level,
        parentIndex,
        // Design stages
        designRequirements: isComplete(getValue("requirements")),
        designRequirementsAssignee: getValue("requirements assignee"),
        designDefs: isComplete(getValue("design def")),
        designDefsAssignee: getValue("design defs assignee"),
        designCadModel: isComplete(getValue("cad model")),
        designCadModelAssignee: getValue("cad model assignee"),
        designTestModel: isComplete(getValue("test model")),
        designTestModelAssignee: getValue("test model assignee"),
        designTestDefs: isComplete(getValue("test def")),
        designTestDefsAssignee: getValue("test defs assignee"),
        designCadDrawings: isComplete(getValue("cad drawing")),
        designCadDrawingsAssignee: getValue("cad drawings assignee"),
        designDrn: isComplete(getValue("drn")),
        designDrnAssignee: getValue("drn assignee"),
        // Manufacture
        manufactureLevel1: isComplete(getValue("manufacture level 1")),
        manufactureLevel2: isComplete(getValue("manufacture level 2")),
        manufactureLevel3: isComplete(getValue("manufacture level 3")),
        manufactureLevel4: isComplete(getValue("manufacture level 4")),
        // Test stages
        testPlanning: isComplete(getValue("test planning")),
        testPlanningAssignee: getValue("test planning assignee"),
        testSetup: isComplete(getValue("test setup")),
        testSetupAssignee: getValue("test setup assignee"),
        testQualification: isComplete(getValue("qualification test")),
        testQualificationAssignee: getValue("qualification tests assignee"),
        testTdaReport: isComplete(getValue("tda report")),
        testTdaReportAssignee: getValue("tda report assignee"),
        testFinalQualification: isComplete(getValue("final qual")),
        testFinalQualificationAssignee: getValue("final qualification assignee"),
        // Part summary
        partNumber: getValue("part number") || getValue("part #"),
        vendorName: getValue("vendor name") || getValue("vendor"),
        itemNumber: getValue("item number") || getValue("item #"),
        inventory: getValue("inventory"),
        drawingNumber: getValue("drawing number") || getValue("drawing #"),
        material: getValue("material"),
        testData: getValue("test data"),
        // ED & MES
        edStage: getValue("ed stage"),
        mesL1: getValue("mes level 1") || getValue("mes l1"),
        mesL2: getValue("mes level 2") || getValue("mes l2"),
        mesL3: getValue("mes level 3") || getValue("mes l3"),
        mesL4: getValue("mes level 4") || getValue("mes l4"),
      };
      
      tasks.push(task);
    });
    
    return {
      projectName: worksheetName,
      projectDescription: `Imported from Excel on ${new Date().toLocaleDateString()}`,
      tasks,
    };
  }, []);

  const parseCSV = useCallback((csvText: string): ParsedData => {
    const lines = csvText.split("\n").filter(line => line.trim());
    if (lines.length < 2) {
      throw new Error("CSV file must have headers and at least one data row");
    }
    
    const headers = lines[0].split(",").map(h => h.trim().replace(/^"|"$/g, ""));
    const tasks: ParsedTask[] = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values: string[] = [];
      let current = "";
      let inQuotes = false;
      
      for (const char of lines[i]) {
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === "," && !inQuotes) {
          values.push(current.trim());
          current = "";
        } else {
          current += char;
        }
      }
      values.push(current.trim());
      
      if (values.length === 0 || !values[0]) continue;
      
      const getValue = (header: string): string => {
        const idx = headers.findIndex(h => h.toLowerCase().includes(header.toLowerCase()));
        return idx >= 0 ? values[idx] || "" : "";
      };
      
      const isComplete = (val: string) => val.toLowerCase() === "complete" || val.toLowerCase() === "yes";
      
      const levelStr = getValue("level");
      const level = levelStr ? parseInt(levelStr) || 0 : 0;
      
      let parentIndex: number | null = null;
      if (level > 0) {
        for (let j = tasks.length - 1; j >= 0; j--) {
          if (tasks[j].level < level) {
            parentIndex = j;
            break;
          }
        }
      }
      
      tasks.push({
        name: getValue("task name") || getValue("name") || values[0],
        description: getValue("description"),
        assignee: getValue("assignee"),
        startDate: getValue("start date"),
        endDate: getValue("end date"),
        isMilestone: isComplete(getValue("milestone")),
        progress: parseInt(getValue("progress")) || 0,
        designProgress: parseInt(getValue("design progress")) || 0,
        manufactureProgress: parseInt(getValue("manufacture progress")) || 0,
        testProgress: parseInt(getValue("test progress")) || 0,
        level,
        parentIndex,
        designRequirements: isComplete(getValue("requirements")),
        designRequirementsAssignee: getValue("requirements assignee"),
        designDefs: isComplete(getValue("design def")),
        designDefsAssignee: getValue("design defs assignee"),
        designCadModel: isComplete(getValue("cad model")),
        designCadModelAssignee: getValue("cad model assignee"),
        designTestModel: isComplete(getValue("test model")),
        designTestModelAssignee: getValue("test model assignee"),
        designTestDefs: isComplete(getValue("test def")),
        designTestDefsAssignee: getValue("test defs assignee"),
        designCadDrawings: isComplete(getValue("cad drawing")),
        designCadDrawingsAssignee: getValue("cad drawings assignee"),
        designDrn: isComplete(getValue("drn")),
        designDrnAssignee: getValue("drn assignee"),
        manufactureLevel1: isComplete(getValue("manufacture level 1")),
        manufactureLevel2: isComplete(getValue("manufacture level 2")),
        manufactureLevel3: isComplete(getValue("manufacture level 3")),
        manufactureLevel4: isComplete(getValue("manufacture level 4")),
        testPlanning: isComplete(getValue("test planning")),
        testPlanningAssignee: getValue("test planning assignee"),
        testSetup: isComplete(getValue("test setup")),
        testSetupAssignee: getValue("test setup assignee"),
        testQualification: isComplete(getValue("qualification")),
        testQualificationAssignee: getValue("qualification assignee"),
        testTdaReport: isComplete(getValue("tda")),
        testTdaReportAssignee: getValue("tda assignee"),
        testFinalQualification: isComplete(getValue("final qual")),
        testFinalQualificationAssignee: getValue("final qual assignee"),
        partNumber: getValue("part"),
        vendorName: getValue("vendor"),
        itemNumber: getValue("item"),
        inventory: getValue("inventory"),
        drawingNumber: getValue("drawing"),
        material: getValue("material"),
        testData: getValue("test data"),
        edStage: getValue("ed stage"),
        mesL1: getValue("mes l1"),
        mesL2: getValue("mes l2"),
        mesL3: getValue("mes l3"),
        mesL4: getValue("mes l4"),
      });
    }
    
    return {
      projectName: "Imported Project",
      projectDescription: `Imported from CSV on ${new Date().toLocaleDateString()}`,
      tasks,
    };
  }, []);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    setFile(selectedFile);
    setIsParsingFile(true);
    
    try {
      const text = await selectedFile.text();
      let data: ParsedData;
      
      if (selectedFile.name.endsWith(".csv")) {
        data = parseCSV(text);
      } else {
        data = parseExcelXML(text);
      }
      
      setParsedData(data);
      setProjectName(data.projectName);
      toast.success(`Found ${data.tasks.length} tasks to import`);
    } catch (error) {
      console.error("Parse error:", error);
      toast.error("Failed to parse file. Please check the format.");
      setParsedData(null);
    } finally {
      setIsParsingFile(false);
    }
  };

  const importProject = useMutation({
    mutationFn: async () => {
      if (!parsedData) throw new Error("No data to import");
      
      setImportProgress(10);
      
      // Create project
      const { data: project, error: projectError } = await supabase
        .from("projects")
        .insert({
          name: projectName || parsedData.projectName,
          description: parsedData.projectDescription,
        })
        .select()
        .single();
      
      if (projectError) throw projectError;
      
      setImportProgress(30);
      
      // Create tasks with hierarchy
      const taskIdMap: Map<number, string> = new Map();
      
      for (let i = 0; i < parsedData.tasks.length; i++) {
        const task = parsedData.tasks[i];
        const progress = 30 + Math.floor((i / parsedData.tasks.length) * 60);
        setImportProgress(progress);
        
        // Get parent ID if exists
        const parentId = task.parentIndex !== null ? taskIdMap.get(task.parentIndex) : null;
        
        const { data: createdTask, error: taskError } = await supabase
          .from("tasks")
          .insert({
            project_id: project.id,
            parent_id: parentId,
            name: task.name,
            description: task.description || null,
            assignee: task.assignee || null,
            start_date: task.startDate || null,
            end_date: task.endDate || null,
            is_milestone: task.isMilestone,
            progress: task.progress,
            design_progress: task.designProgress,
            manufacture_progress: task.manufactureProgress,
            test_progress: task.testProgress,
            position: i,
            // Design stages
            design_requirements: task.designRequirements,
            design_requirements_assignee: task.designRequirementsAssignee || null,
            design_defs: task.designDefs,
            design_defs_assignee: task.designDefsAssignee || null,
            design_cad_model: task.designCadModel,
            design_cad_model_assignee: task.designCadModelAssignee || null,
            design_test_model: task.designTestModel,
            design_test_model_assignee: task.designTestModelAssignee || null,
            design_test_defs: task.designTestDefs,
            design_test_defs_assignee: task.designTestDefsAssignee || null,
            design_cad_drawings: task.designCadDrawings,
            design_cad_drawings_assignee: task.designCadDrawingsAssignee || null,
            design_drn: task.designDrn,
            design_drn_assignee: task.designDrnAssignee || null,
            // Manufacture
            manufacture_level_1: task.manufactureLevel1,
            manufacture_level_2: task.manufactureLevel2,
            manufacture_level_3: task.manufactureLevel3,
            manufacture_level_4: task.manufactureLevel4,
            // Test stages
            test_planning: task.testPlanning,
            test_planning_assignee: task.testPlanningAssignee || null,
            test_setup: task.testSetup,
            test_setup_assignee: task.testSetupAssignee || null,
            test_qualification: task.testQualification,
            test_qualification_assignee: task.testQualificationAssignee || null,
            test_tda_report: task.testTdaReport,
            test_tda_report_assignee: task.testTdaReportAssignee || null,
            test_final_qualification: task.testFinalQualification,
            test_final_qualification_assignee: task.testFinalQualificationAssignee || null,
            // Part summary
            part_number: task.partNumber || null,
            vendor_name: task.vendorName || null,
            item_number: task.itemNumber || null,
            inventory: task.inventory || null,
            drawing_number: task.drawingNumber || null,
            material: task.material || null,
            test_data: task.testData || null,
            // ED & MES
            ed_stage: task.edStage || null,
            mes_l1: task.mesL1 || null,
            mes_l2: task.mesL2 || null,
            mes_l3: task.mesL3 || null,
            mes_l4: task.mesL4 || null,
          })
          .select()
          .single();
        
        if (taskError) throw taskError;
        taskIdMap.set(i, createdTask.id);
      }
      
      setImportProgress(100);
      return project;
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success(`Project "${project.name}" imported successfully with ${parsedData?.tasks.length} tasks!`);
      resetState();
      onSuccess(project.id);
    },
    onError: (error) => {
      toast.error("Failed to import project");
      console.error(error);
      setImportProgress(0);
    },
  });

  const resetState = () => {
    setFile(null);
    setParsedData(null);
    setProjectName("");
    setImportProgress(0);
  };

  const handleClose = () => {
    resetState();
    onOpenChange(false);
  };

  const getTaskHierarchy = (tasks: ParsedTask[]) => {
    const rootTasks = tasks.filter(t => t.level === 0 || t.parentIndex === null);
    const childTasks = tasks.filter(t => t.level > 0 && t.parentIndex !== null);
    return { rootTasks: rootTasks.length, childTasks: childTasks.length };
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Import Project from Excel
          </DialogTitle>
          <DialogDescription>
            Upload an Excel (.xls) or CSV file to create a new project with tasks and subtasks
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4 py-4">
          {/* File Upload */}
          <div className="space-y-4">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xls,.xlsx,.csv"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center p-8 rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 cursor-pointer transition-colors bg-muted/20 hover:bg-muted/30"
            >
              <FileSpreadsheet className="h-16 w-16 text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">Upload here</p>
              <p className="text-xs text-muted-foreground text-center">
                Supported formats: Excel (.xls) exported from this app, or CSV with matching columns
              </p>
            </div>
          </div>
          
          <div className="border-t border-border" />
          
          {isParsingFile && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Parsing file...
            </div>
          )}
          
          {/* Parsed Data Preview */}
          {parsedData && (
            <>
              <div className="p-4 rounded-lg bg-muted/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Import Summary</span>
                  <Badge variant="secondary">
                    {parsedData.tasks.length} tasks found
                  </Badge>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <span>{getTaskHierarchy(parsedData.tasks).rootTasks} root tasks</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ChevronRight className="h-4 w-4 text-blue-500" />
                    <span>{getTaskHierarchy(parsedData.tasks).childTasks} subtasks</span>
                  </div>
                </div>
              </div>
              
              {/* Task Preview */}
              <div className="space-y-2">
                <Label>Task Preview</Label>
                <ScrollArea className="h-[200px] border rounded-lg">
                  <div className="p-3 space-y-2">
                    {parsedData.tasks.map((task, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-2 p-2 rounded bg-card border"
                        style={{ marginLeft: `${task.level * 20}px` }}
                      >
                        {task.level > 0 && (
                          <ChevronRight className="h-3 w-3 text-muted-foreground" />
                        )}
                        <span className="font-medium text-sm truncate flex-1">
                          {task.name}
                        </span>
                        {task.isMilestone && (
                          <Badge variant="outline" className="text-xs">Milestone</Badge>
                        )}
                        {task.progress > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {task.progress}%
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
              
              {/* Make it Project Section */}
              <div className="mt-6 pt-6 border-t border-border">
                <div className="p-5 rounded-lg bg-primary/10 border border-primary/20 space-y-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                    <h3 className="text-lg font-semibold">Make it Project</h3>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Project Name</Label>
                      <Input
                        id="project-name"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="Enter project name"
                        className="bg-background"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div className="p-3 rounded bg-background/50 border">
                        <div className="text-muted-foreground text-xs mb-1">Total Tasks</div>
                        <div className="font-semibold text-lg">{parsedData.tasks.length}</div>
                      </div>
                      <div className="p-3 rounded bg-background/50 border">
                        <div className="text-muted-foreground text-xs mb-1">Project Type</div>
                        <div className="font-semibold text-sm">From Import</div>
                      </div>
                    </div>
                    
                    <div className="p-3 rounded bg-background/50 border">
                      <div className="text-muted-foreground text-xs mb-1">Description</div>
                      <div className="text-sm">{parsedData.projectDescription || "No description provided"}</div>
                    </div>
                  </div>
                  
                  {/* Import Progress */}
                  {importProject.isPending && (
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Creating project...</span>
                        <span>{importProgress}%</span>
                      </div>
                      <Progress value={importProgress} />
                    </div>
                  )}
                  
                  <Button
                    onClick={() => importProject.mutate()}
                    disabled={!parsedData || importProject.isPending || !projectName.trim()}
                    className="w-full gap-2 h-11 font-semibold bg-primary hover:bg-primary/90 shadow-md"
                    size="lg"
                  >
                    {importProject.isPending ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Creating Project...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-5 w-5" />
                        Make it Project
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </>
          )}
          
          {/* Template Download Hint */}
          {!parsedData && !file && (
            <div className="p-4 rounded-lg bg-muted/30 text-center">
              <p className="text-sm text-muted-foreground">
                Export any project first to get a template Excel file with the correct format
              </p>
            </div>
          )}
          </div>
        </ScrollArea>
        
        <DialogFooter className="gap-3 pt-4 border-t shrink-0">
          <Button variant="outline" onClick={handleClose} className="h-11 px-6 font-medium">
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

