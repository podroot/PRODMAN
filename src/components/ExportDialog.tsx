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
import { toast } from "sonner";
import { Download, FileSpreadsheet } from "lucide-react";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

const EXPORT_OPTIONS = [
  { key: "basic", label: "Basic Info", description: "Name, Description, Assignee, Dates" },
  { key: "progress", label: "Progress Data", description: "Overall progress, DMT progress" },
  { key: "design", label: "Design Stages", description: "All 7 design stages with assignees" },
  { key: "manufacture", label: "Manufacture Levels", description: "All 4 manufacture levels" },
  { key: "test", label: "Test Stages", description: "All 5 test stages with assignees" },
  { key: "summary", label: "Part Summary", description: "Part #, Vendor, Material, etc." },
  { key: "bom", label: "Bill of Materials", description: "Parts list with quantities & costs" },
];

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

  const exportToCSV = () => {
    if (selectedOptions.size === 0) {
      toast.error("Please select at least one option to export");
      return;
    }

    const headers: string[] = [];
    const includeBasic = selectedOptions.has("basic");
    const includeProgress = selectedOptions.has("progress");
    const includeDesign = selectedOptions.has("design");
    const includeManufacture = selectedOptions.has("manufacture");
    const includeTest = selectedOptions.has("test");
    const includeSummary = selectedOptions.has("summary");
    const includeBom = selectedOptions.has("bom");

    // Build headers
    if (includeBasic) {
      headers.push("Task Name", "Description", "Assignee", "Start Date", "End Date", "Team ID", "Is Milestone");
    }
    if (includeProgress) {
      headers.push("Overall Progress", "Design Progress", "Manufacture Progress", "Test Progress");
    }
    if (includeDesign) {
      headers.push(
        "Requirements", "Requirements Assignee",
        "Design Defs", "Design Defs Assignee",
        "CAD Model", "CAD Model Assignee",
        "Test Model", "Test Model Assignee",
        "Test Defs", "Test Defs Assignee",
        "CAD Drawings", "CAD Drawings Assignee",
        "DRN", "DRN Assignee"
      );
    }
    if (includeManufacture) {
      headers.push("Manufacture Level 1", "Manufacture Level 2", "Manufacture Level 3", "Manufacture Level 4");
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
      headers.push("Part #", "Vendor Name", "Item #", "Inventory", "Drawing #", "Material", "Test Data");
    }
    if (includeBom) {
      headers.push("BOM (JSON)");
    }

    // Build rows
    const rows: string[][] = [];
    tasks.forEach((task: any) => {
      const row: string[] = [];
      
      if (includeBasic) {
        row.push(
          task.name || "",
          task.description || "",
          task.assignee || "",
          task.start_date || "",
          task.end_date || "",
          task.team_id || "",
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
          task.design_requirements ? "Yes" : "No", task.design_requirements_assignee || "",
          task.design_defs ? "Yes" : "No", task.design_defs_assignee || "",
          task.design_cad_model ? "Yes" : "No", task.design_cad_model_assignee || "",
          task.design_test_model ? "Yes" : "No", task.design_test_model_assignee || "",
          task.design_test_defs ? "Yes" : "No", task.design_test_defs_assignee || "",
          task.design_cad_drawings ? "Yes" : "No", task.design_cad_drawings_assignee || "",
          task.design_drn ? "Yes" : "No", task.design_drn_assignee || ""
        );
      }
      if (includeManufacture) {
        row.push(
          task.manufacture_level_1 ? "Yes" : "No",
          task.manufacture_level_2 ? "Yes" : "No",
          task.manufacture_level_3 ? "Yes" : "No",
          task.manufacture_level_4 ? "Yes" : "No"
        );
      }
      if (includeTest) {
        row.push(
          task.test_planning ? "Yes" : "No", task.test_planning_assignee || "",
          task.test_setup ? "Yes" : "No", task.test_setup_assignee || "",
          task.test_qualification ? "Yes" : "No", task.test_qualification_assignee || "",
          task.test_tda_report ? "Yes" : "No", task.test_tda_report_assignee || "",
          task.test_final_qualification ? "Yes" : "No", task.test_final_qualification_assignee || ""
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
      if (includeBom) {
        const bom = typeof task.parts_bom === 'string' ? task.parts_bom : JSON.stringify(task.parts_bom || []);
        row.push(bom);
      }
      
      rows.push(row);
    });

    // Convert to CSV
    const escapeCSV = (str: string) => {
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map(row => row.map(escapeCSV).join(","))
    ].join("\n");

    // Download file
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${project?.name || "project"}_tasks_export.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success("Export completed successfully!");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Export Tasks
          </DialogTitle>
          <DialogDescription>
            Choose what data to include in your export
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={selectAll}>Select All</Button>
            <Button variant="outline" size="sm" onClick={selectNone}>Clear All</Button>
          </div>
          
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
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={exportToCSV} className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};