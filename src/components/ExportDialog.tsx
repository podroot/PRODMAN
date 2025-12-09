import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { Download, FileSpreadsheet } from "lucide-react";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

const EXPORT_OPTIONS = [
  { key: "basic", label: "Basic Info", description: "Name, Description, Assignee, Dates, Hierarchy Level" },
  { key: "progress", label: "Progress Data", description: "Overall progress, DMT progress percentages" },
  { key: "design", label: "Design Stages", description: "All 7 design stages with assignees" },
  { key: "manufacture", label: "Manufacture Levels", description: "All 4 manufacture levels" },
  { key: "test", label: "Test Stages", description: "All 5 test stages with assignees" },
  { key: "summary", label: "Part Summary", description: "Part #, Vendor, Material, etc." },
  { key: "edmes", label: "ED Stage & MES", description: "ED Stage (PLM) and MES Levels" },
];

interface TaskWithHierarchy {
  task: any;
  level: number;
  parentName: string | null;
}

export const ExportDialog = ({ open, onOpenChange, projectId }: ExportDialogProps) => {
  const [selectedOptions, setSelectedOptions] = useState<Set<string>>(new Set(["basic", "progress"]));

  const { data: tasks = [] } = useQuery({
    queryKey: ["tasks", projectId, "export"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("project_id", projectId)
        .order("position");
      
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", projectId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  // Build hierarchical task list with levels
  const buildHierarchy = (flatTasks: any[]): TaskWithHierarchy[] => {
    const taskMap = new Map<string, any>();
    flatTasks.forEach(t => taskMap.set(t.id, t));
    
    const getLevel = (task: any, visited = new Set<string>()): number => {
      if (!task.parent_id) return 0;
      if (visited.has(task.id)) return 0;
      visited.add(task.id);
      const parent = taskMap.get(task.parent_id);
      if (!parent) return 0;
      return 1 + getLevel(parent, visited);
    };
    
    const getParentName = (task: any): string | null => {
      if (!task.parent_id) return null;
      const parent = taskMap.get(task.parent_id);
      return parent?.name || null;
    };
    
    // Sort tasks by hierarchy
    const tasksWithLevel = flatTasks.map(task => ({
      task,
      level: getLevel(task),
      parentName: getParentName(task),
    }));
    
    // Sort by parent-child relationships
    const sortHierarchically = (items: TaskWithHierarchy[]): TaskWithHierarchy[] => {
      const result: TaskWithHierarchy[] = [];
      const rootTasks = items.filter(t => t.level === 0);
      
      const addWithChildren = (item: TaskWithHierarchy) => {
        result.push(item);
        const children = items.filter(t => t.task.parent_id === item.task.id);
        children.sort((a, b) => a.task.position - b.task.position);
        children.forEach(addWithChildren);
      };
      
      rootTasks.sort((a, b) => a.task.position - b.task.position);
      rootTasks.forEach(addWithChildren);
      
      return result;
    };
    
    return sortHierarchically(tasksWithLevel);
  };

  const toggleOption = (key: string) => {
    const newSelected = new Set(selectedOptions);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    setSelectedOptions(newSelected);
  };

  const selectAll = () => {
    setSelectedOptions(new Set(EXPORT_OPTIONS.map(o => o.key)));
  };

  const selectNone = () => {
    setSelectedOptions(new Set());
  };

  const exportToExcel = () => {
    if (selectedOptions.size === 0) {
      toast.error("Please select at least one option to export");
      return;
    }

    const hierarchicalTasks = buildHierarchy(tasks);
    
    const headers: string[] = [];
    const includeBasic = selectedOptions.has("basic");
    const includeProgress = selectedOptions.has("progress");
    const includeDesign = selectedOptions.has("design");
    const includeManufacture = selectedOptions.has("manufacture");
    const includeTest = selectedOptions.has("test");
    const includeSummary = selectedOptions.has("summary");
    const includeEdMes = selectedOptions.has("edmes");

    // Build headers with proper titles for import compatibility
    if (includeBasic) {
      headers.push("Level", "Parent Task", "Task Name", "Description", "Assignee", "Start Date", "End Date", "Is Milestone");
    }
    if (includeProgress) {
      headers.push("Overall Progress (%)", "Design Progress (%)", "Manufacture Progress (%)", "Test Progress (%)");
    }
    if (includeDesign) {
      headers.push(
        "Requirements", "Requirements Assignee",
        "Design Definitions", "Design Defs Assignee",
        "CAD Model", "CAD Model Assignee",
        "Test Model", "Test Model Assignee",
        "Test Definitions", "Test Defs Assignee",
        "CAD Drawings", "CAD Drawings Assignee",
        "DRN", "DRN Assignee"
      );
    }
    if (includeManufacture) {
      headers.push(
        "Manufacture Level 1 (25%)", 
        "Manufacture Level 2 (50%)", 
        "Manufacture Level 3 (75%)", 
        "Manufacture Level 4 (100%)"
      );
    }
    if (includeTest) {
      headers.push(
        "Test Planning", "Test Planning Assignee",
        "Test Setup", "Test Setup Assignee",
        "Qualification Tests", "Qualification Tests Assignee",
        "TDA Report", "TDA Report Assignee",
        "Final Qualification", "Final Qualification Assignee"
      );
    }
    if (includeSummary) {
      headers.push("Part Number", "Vendor Name", "Item Number", "Inventory", "Drawing Number", "Material", "Test Data");
    }
    if (includeEdMes) {
      headers.push("ED Stage (PLM)", "MES Level 1", "MES Level 2", "MES Level 3", "MES Level 4");
    }

    // Build rows
    const rows: string[][] = [];
    hierarchicalTasks.forEach(({ task, level, parentName }) => {
      const row: string[] = [];
      
      if (includeBasic) {
        row.push(
          String(level),
          parentName || "",
          task.name || "",
          task.description || "",
          task.assignee || "",
          task.start_date || "",
          task.end_date || "",
          task.is_milestone ? "Yes" : "No"
        );
      }
      if (includeProgress) {
        row.push(
          String(task.progress || 0),
          String(task.design_progress || 0),
          String(task.manufacture_progress || 0),
          String(task.test_progress || 0)
        );
      }
      if (includeDesign) {
        row.push(
          task.design_requirements ? "Complete" : "Pending", task.design_requirements_assignee || "",
          task.design_defs ? "Complete" : "Pending", task.design_defs_assignee || "",
          task.design_cad_model ? "Complete" : "Pending", task.design_cad_model_assignee || "",
          task.design_test_model ? "Complete" : "Pending", task.design_test_model_assignee || "",
          task.design_test_defs ? "Complete" : "Pending", task.design_test_defs_assignee || "",
          task.design_cad_drawings ? "Complete" : "Pending", task.design_cad_drawings_assignee || "",
          task.design_drn ? "Complete" : "Pending", task.design_drn_assignee || ""
        );
      }
      if (includeManufacture) {
        row.push(
          task.manufacture_level_1 ? "Complete" : "Pending",
          task.manufacture_level_2 ? "Complete" : "Pending",
          task.manufacture_level_3 ? "Complete" : "Pending",
          task.manufacture_level_4 ? "Complete" : "Pending"
        );
      }
      if (includeTest) {
        row.push(
          task.test_planning ? "Complete" : "Pending", task.test_planning_assignee || "",
          task.test_setup ? "Complete" : "Pending", task.test_setup_assignee || "",
          task.test_qualification ? "Complete" : "Pending", task.test_qualification_assignee || "",
          task.test_tda_report ? "Complete" : "Pending", task.test_tda_report_assignee || "",
          task.test_final_qualification ? "Complete" : "Pending", task.test_final_qualification_assignee || ""
        );
      }
      if (includeSummary) {
        row.push(
          task.part_number || "",
          task.vendor_name || "",
          task.item_number || "",
          task.inventory || "",
          task.drawing_number || "",
          task.material || "",
          task.test_data || ""
        );
      }
      if (includeEdMes) {
        row.push(
          task.ed_stage || "",
          task.mes_l1 || "",
          task.mes_l2 || "",
          task.mes_l3 || "",
          task.mes_l4 || ""
        );
      }
      
      rows.push(row);
    });

    // Generate Excel-compatible XML (SpreadsheetML)
    const generateExcelXML = () => {
      const escapeXML = (str: string) => {
        return str
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&apos;');
      };

      let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
      xml += '<?mso-application progid="Excel.Sheet"?>\n';
      xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
      xml += '  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n';
      
      // Styles
      xml += '  <Styles>\n';
      xml += '    <Style ss:ID="Default" ss:Name="Normal">\n';
      xml += '      <Alignment ss:Vertical="Bottom"/>\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11"/>\n';
      xml += '    </Style>\n';
      xml += '    <Style ss:ID="Header">\n';
      xml += '      <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>\n';
      xml += '      <Interior ss:Color="#4472C4" ss:Pattern="Solid"/>\n';
      xml += '      <Borders>\n';
      xml += '        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/>\n';
      xml += '        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1"/>\n';
      xml += '        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1"/>\n';
      xml += '      </Borders>\n';
      xml += '    </Style>\n';
      xml += '    <Style ss:ID="Complete">\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#006400"/>\n';
      xml += '      <Interior ss:Color="#C6EFCE" ss:Pattern="Solid"/>\n';
      xml += '    </Style>\n';
      xml += '    <Style ss:ID="Pending">\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#9C5700"/>\n';
      xml += '      <Interior ss:Color="#FFEB9C" ss:Pattern="Solid"/>\n';
      xml += '    </Style>\n';
      xml += '    <Style ss:ID="Level0">\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1"/>\n';
      xml += '      <Interior ss:Color="#E2EFDA" ss:Pattern="Solid"/>\n';
      xml += '    </Style>\n';
      xml += '    <Style ss:ID="Level1">\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11"/>\n';
      xml += '      <Interior ss:Color="#DDEBF7" ss:Pattern="Solid"/>\n';
      xml += '    </Style>\n';
      xml += '    <Style ss:ID="Level2">\n';
      xml += '      <Font ss:FontName="Calibri" ss:Size="11"/>\n';
      xml += '      <Interior ss:Color="#FCE4D6" ss:Pattern="Solid"/>\n';
      xml += '    </Style>\n';
      xml += '  </Styles>\n';
      
      // Worksheet with project name
      const worksheetName = escapeXML(project?.name || 'Tasks');
      xml += `  <Worksheet ss:Name="${worksheetName}">\n`;
      xml += '    <Table>\n';
      
      // Column widths
      xml += '      <Column ss:AutoFitWidth="1" ss:Width="50"/>\n'; // Level
      xml += '      <Column ss:AutoFitWidth="1" ss:Width="120"/>\n'; // Parent
      xml += '      <Column ss:AutoFitWidth="1" ss:Width="200"/>\n'; // Task Name
      
      // Header row
      xml += '      <Row ss:Height="30">\n';
      headers.forEach(header => {
        xml += `        <Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXML(header)}</Data></Cell>\n`;
      });
      xml += '      </Row>\n';
      
      // Data rows
      hierarchicalTasks.forEach(({ level }, rowIdx) => {
        const row = rows[rowIdx];
        const levelStyle = level === 0 ? 'Level0' : level === 1 ? 'Level1' : 'Level2';
        
        xml += '      <Row>\n';
        row.forEach((cell, cellIdx) => {
          let styleId = 'Default';
          
          // Apply level styling to first few columns
          if (cellIdx < 3 && includeBasic) {
            styleId = levelStyle;
          } else if (cell === 'Complete') {
            styleId = 'Complete';
          } else if (cell === 'Pending') {
            styleId = 'Pending';
          }
          
          const isNumber = !isNaN(Number(cell)) && cell !== '' && cell !== 'Yes' && cell !== 'No';
          const dataType = isNumber ? 'Number' : 'String';
          
          xml += `        <Cell ss:StyleID="${styleId}"><Data ss:Type="${dataType}">${escapeXML(cell)}</Data></Cell>\n`;
        });
        xml += '      </Row>\n';
      });
      
      xml += '    </Table>\n';
      xml += '  </Worksheet>\n';
      xml += '</Workbook>';
      
      return xml;
    };

    const excelContent = generateExcelXML();

    // Download file
    const blob = new Blob([excelContent], { type: "application/vnd.ms-excel" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${project?.name || "project"}_export.xls`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success("Excel export completed! You can re-import this file to create a new project.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Export Project to Excel
          </DialogTitle>
          <DialogDescription>
            Choose what data to include. The exported file can be re-imported to create a new project.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={selectAll}>Select All</Button>
            <Button variant="outline" size="sm" onClick={selectNone}>Clear All</Button>
          </div>
          
          <ScrollArea className="h-[300px] pr-4">
            <div className="space-y-3">
              {EXPORT_OPTIONS.map((option) => (
                <div 
                  key={option.key} 
                  className={`flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                    selectedOptions.has(option.key) 
                      ? "bg-primary/5 border-primary/30" 
                      : "hover:bg-muted/50"
                  }`}
                  onClick={() => toggleOption(option.key)}
                >
                  <Checkbox 
                    id={option.key}
                    checked={selectedOptions.has(option.key)}
                    onCheckedChange={() => toggleOption(option.key)}
                  />
                  <div className="flex-1">
                    <Label htmlFor={option.key} className="cursor-pointer font-medium">
                      {option.label}
                    </Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {option.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          
          <div className="p-3 rounded-lg bg-muted/50 text-sm text-muted-foreground">
            <strong>Tip:</strong> Include "Basic Info" to preserve task hierarchy (parent-child relationships) when re-importing.
          </div>
        </div>
        
        <DialogFooter className="gap-3 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="h-11 px-6 font-medium">
            Cancel
          </Button>
          <Button onClick={exportToExcel} className="gap-2 h-11 px-6 font-semibold bg-primary hover:bg-primary/90 shadow-md">
            <Download className="h-5 w-5" />
            Export Excel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
