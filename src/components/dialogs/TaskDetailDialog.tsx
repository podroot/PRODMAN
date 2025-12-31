import { useState, useMemo } from "react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Paintbrush, Factory, FlaskConical, Pencil, User, Calendar, Package, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { EditTaskDialog } from "./EditTaskDialog";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { toast } from "sonner";
import { getDefaultTeamForStage, MANUFACTURING_STAGES_POOL, type Stage } from "@/data/stagePools";

/**
 * Maps MES level combinations to manufacturing stages
 * Returns array of stage IDs that should be displayed based on MES tags
 * (Copied from EditTaskDialog.tsx)
 */
function getManufacturingStagesFromMES(
  mesL1: string | null,
  mesL2: string | null,
  mesL3: string | null,
  mesL4: string | null,
  mesL5: string | null
): Stage[] {
  if (!mesL1 || !mesL2) {
    return [];
  }

  const l1 = mesL1 || '--';
  const l2 = mesL2 || '--';
  const l3 = mesL3 || '--';
  const l4 = mesL4 || '--';
  const l5 = mesL5 || '--';

  const stageMap: Record<string, string[]> = {
    "A_COTS_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_WA_IN_--": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_WA_IN": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_NA_IN_--": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_NA_IN": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_WA_VE_EX": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_WA_VE_EX_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_NA_VE_EX": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_NA_VE_EX_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_WA_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_WA_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_NA_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_NA_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MA_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_MA_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_3D_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_3D_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_SM_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_SM_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_PB_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_PB_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_CM_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_CM_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_MC_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_MC_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_MA_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MA_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_3D_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_3D_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_SM_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_SM_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_PB_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_PB_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_CM_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_CM_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MC_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MC_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MA_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MA_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_3D_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_3D_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_SM_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_SM_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_PB_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_PB_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_CM_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_CM_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MC_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MC_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
  };

  const keys = [
    `${l1}_${l2}_${l3}_${l4}_${l5}`,
    `${l1}_${l2}_${l3}_${l4}`,
    `${l1}_${l2}_${l3 || '--'}_${l4}`,
    `${l1}_${l2}_${l4}`,
  ];
  
  let stageIds: string[] = [];
  for (const key of keys) {
    if (stageMap[key]) {
      stageIds = stageMap[key];
      break;
    }
  }
  
  if (stageIds.length === 0) {
    if ((l1 === 'A' || l1 === 'P') && (l2 === 'COTS' || l2 === 'COTS_CUSTOM') && l4 === 'VE') {
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'];
    } else if (l1 === 'A' && l2 === 'CUSTOM' && (l3 === 'WA' || l3 === 'NA') && l4 === 'IN') {
      stageIds = ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'];
    } else if (l1 === 'A' && l2 === 'CUSTOM' && (l3 === 'WA' || l3 === 'NA') && l4 === 'VE' && l5 === 'EX') {
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    } else if (l1 === 'A' && l2 === 'CUSTOM' && (l3 === 'WA' || l3 === 'NA') && l4 === 'VE' && l5 === 'US') {
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    } else if (l1 === 'P' && l2 === 'CUSTOM' && (l3 === 'MA' || l3 === '3D' || l3 === 'SM' || l3 === 'PB' || l3 === 'CM' || l3 === 'MC') && l4 === 'IN') {
      stageIds = ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'];
    } else if (l1 === 'P' && l2 === 'CUSTOM' && (l3 === 'MA' || l3 === '3D' || l3 === 'SM' || l3 === 'PB' || l3 === 'CM' || l3 === 'MC') && l4 === 'VE' && l5 === 'TH') {
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    } else if (l1 === 'P' && l2 === 'CUSTOM' && (l3 === 'MA' || l3 === '3D' || l3 === 'SM' || l3 === 'PB' || l3 === 'CM' || l3 === 'MC') && l4 === 'VE' && l5 === 'US') {
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    }
  }
  
  return stageIds
    .map(id => MANUFACTURING_STAGES_POOL.find(s => s.id === id))
    .filter((s): s is Stage => s !== undefined);
}

interface Task {
  id: string;
  name: string;
  task_name?: string;
  task_position?: number;
  description: string | null;
  assignee: string | null;
  progress: number;
  design_progress?: number;
  manufacturing_progress?: number;
  testing_progress?: number;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  part_number?: string | null;
  part_no?: string | null;
  vendor_name?: string | null;
  item_number?: string | null;
  no_of_items?: number | null;
  // MES Level Tags
  mes_l1?: string | null;
  mes_l2?: string | null;
  mes_l3?: string | null;
  mes_l4?: string | null;
  mes_l5?: string | null;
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
  // Manufacturing stages (mes_stage_1 to mes_stage_15)
  mes_stage_1?: string | null;
  mes_stage_1_team?: string | null;
  mes_stage_1_update?: boolean;
  mes_stage_2?: string | null;
  mes_stage_2_team?: string | null;
  mes_stage_2_update?: boolean;
  // ... and so on for all 15 stages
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

// MANUFACTURE_LEVELS removed - will be generated dynamically from MES tags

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

  // Check if this task is a project (project has task_position = -1 or id matches projectId)
  const isProject = useMemo(() => {
    return (task as any).task_position === -1 || task.id === projectId;
  }, [task, projectId]);

  // Generate manufacturing stages from MES tags
  const manufacturingStages = useMemo(() => {
    const mesL1 = (task as any).mes_l1 || "";
    const mesL2 = (task as any).mes_l2 || "";
    const mesL3 = (task as any).mes_l3 || "";
    const mesL4 = (task as any).mes_l4 || "";
    const mesL5 = (task as any).mes_l5 || "";
    
    if (!mesL1 || !mesL2) {
      return [];
    }
    
    const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
    
    // Map stages to include team names and completion status
    return stages.map((stage, idx) => {
      const stageNum = idx + 1;
      const stageKey = `mes_stage_${stageNum}`;
      const teamKey = `mes_stage_${stageNum}_team`;
      const updateKey = `mes_stage_${stageNum}_update`;
      
      // Get team name from task or use default
      let teamName = (task as any)[teamKey];
      if (!teamName) {
        teamName = getDefaultTeamForStage(stage.id) || "";
      }
      
      return {
        key: stageKey,
        label: stage.name,
        team: teamName,
        completed: (task as any)[updateKey] || false,
        stageId: stage.id,
      };
    });
  }, [task]);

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
      // First, get the task to find its task_name
      const { data: taskToDelete, error: fetchError } = await supabase
        .from("tasks")
        .select("task_name")
        .eq("id", taskId)
        .single();
      
      if (fetchError) {
        throw new Error(`Failed to fetch task: ${fetchError.message}`);
      }
      
      if (!taskToDelete || !taskToDelete.task_name) {
        throw new Error("Task not found or missing task_name");
      }
      
      const taskName = taskToDelete.task_name;
      
      // Collect all subtask names to delete (recursively)
      const taskNamesToDelete = new Set<string>();
      taskNamesToDelete.add(taskName); // Include the task itself
      
      // Recursively find all subtasks
      let foundNewTasks = true;
      let iterations = 0;
      const maxIterations = 100; // Safety limit
      
      while (foundNewTasks && iterations < maxIterations) {
        foundNewTasks = false;
        iterations++;
        const currentTaskNames = Array.from(taskNamesToDelete);
        
        // Fetch all subtasks in one query
        const { data: allSubtasks } = await supabase
          .from("tasks")
          .select("task_name")
          .in("parent_task", currentTaskNames);
        
        if (allSubtasks && allSubtasks.length > 0) {
          for (const subtask of allSubtasks) {
            if (subtask.task_name && !taskNamesToDelete.has(subtask.task_name)) {
              taskNamesToDelete.add(subtask.task_name);
              foundNewTasks = true;
            }
          }
        }
      }
      
      // Delete all tasks (including the original and all subtasks)
      if (taskNamesToDelete.size > 0) {
        const taskNamesArray = Array.from(taskNamesToDelete);
        
        // Delete in batches to avoid query size limits
        const batchSize = 100;
        for (let i = 0; i < taskNamesArray.length; i += batchSize) {
          const batch = taskNamesArray.slice(i, i + batchSize);
          const { error: deleteError } = await supabase
            .from("tasks")
            .delete()
            .in("task_name", batch);
          
          if (deleteError) {
            throw new Error(`Failed to delete tasks: ${deleteError.message}`);
          }
        }
      }
      
      return { deletedCount: taskNamesToDelete.size };
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      const message = result.deletedCount > 1 
        ? `Task and ${result.deletedCount - 1} subtask(s) deleted successfully`
        : "Task deleted successfully";
      toast.success(message);
      onOpenChange(false);
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "Unknown error occurred";
      toast.error(`Failed to delete task: ${errorMessage}`);
      console.error("Delete task error:", error);
    },
  });

  const StageCircle = ({ 
    completed, 
    assignee, 
    label,
    team,
    completedDate,
    colorClass 
  }: { 
    completed: boolean; 
    assignee?: string | null;
    label: string;
    team?: string | null;
    completedDate?: string | null;
    colorClass: string;
  }) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex flex-col items-center gap-1 min-w-[80px] cursor-pointer">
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
          <span className="text-xs text-center font-medium truncate max-w-[90px]">{label}</span>
          {team && (
            <span className="text-xs text-muted-foreground truncate max-w-[90px] font-medium">{team}</span>
          )}
          {assignee && !team && (
            <span className="text-xs text-muted-foreground truncate max-w-[90px]">{assignee}</span>
          )}
          {completed && completedDate && (
            <span className="text-xs text-muted-foreground">{format(new Date(completedDate), "MMM d")}</span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[300px]">
        <p className="font-medium">{label}</p>
        {team && (
          <p className="text-xs text-muted-foreground mt-1">Team: {team}</p>
        )}
      </TooltipContent>
    </Tooltip>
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
                className="gap-1.5 h-9 px-4 glossy-gold btn-click-animate relative overflow-hidden"
                onClick={() => setIsEditOpen(true)}
              >
                <Pencil className="h-4 w-4 relative z-10" />
                <span className="text-sm relative z-10">Edit</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-1.5 h-9 px-4 glossy-silver btn-click-animate relative overflow-hidden"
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
            {/* General Information - Only show for projects */}
            {isProject && (
              <div className="p-4 rounded-lg bg-muted/50">
                <h3 className="font-semibold flex items-center gap-2 mb-3">
                  <Package className="h-4 w-4" />
                  Project Information
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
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
            )}

            {isProject && <Separator />}

            {/* For Projects: Show simplified progress bars using design_progress, manufacturing_progress, testing_progress */}
            {isProject ? (
              <>
                {/* Design Progress - Simplified for Project */}
                <div className="p-4 rounded-lg bg-design/5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Paintbrush className="h-5 w-5 text-design" />
                      <span className="font-semibold text-design">Design</span>
                    </div>
                    <Badge variant="outline" className="text-design">
                      {Math.round(task.design_progress || 0)}% Complete
                    </Badge>
                  </div>
                  <div className="relative h-2 bg-background rounded-full overflow-hidden">
                    <div 
                      className="absolute h-full bg-design transition-all"
                      style={{ width: `${Math.round(task.design_progress || 0)}%` }}
                    />
                  </div>
                </div>

                {/* Manufacturing Progress - Simplified for Project */}
                <div className="p-4 rounded-lg bg-manufacture/5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Factory className="h-5 w-5 text-manufacture" />
                      <span className="font-semibold text-manufacture">Manufacturing</span>
                    </div>
                    <Badge variant="outline" className="text-manufacture">
                      {Math.round(task.manufacturing_progress || 0)}% Complete
                    </Badge>
                  </div>
                  <div className="relative h-2 bg-background rounded-full overflow-hidden">
                    <div 
                      className="absolute h-full bg-manufacture transition-all"
                      style={{ width: `${Math.round(task.manufacturing_progress || 0)}%` }}
                    />
                  </div>
                </div>

                {/* Testing Progress - Simplified for Project */}
                <div className="p-4 rounded-lg bg-test/5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="h-5 w-5 text-test" />
                      <span className="font-semibold text-test">Testing</span>
                    </div>
                    <Badge variant="outline" className="text-test">
                      {Math.round(task.testing_progress || 0)}% Complete
                    </Badge>
                  </div>
                  <div className="relative h-2 bg-background rounded-full overflow-hidden">
                    <div 
                      className="absolute h-full bg-test transition-all"
                      style={{ width: `${Math.round(task.testing_progress || 0)}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Design Progress - Detailed for Tasks */}
                <ProgressBar
                  stages={DESIGN_STAGES}
                  task={task}
                  title="Design"
                  icon={Paintbrush}
                  colorClass="text-design"
                  bgColorClass="bg-design/5"
                />

                {/* Manufacture Progress - Dynamic stages from MES tags */}
                {manufacturingStages.length > 0 ? (
                  <TooltipProvider>
                    <div className="p-4 rounded-lg bg-manufacture/5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Factory className="h-5 w-5 text-manufacture" />
                          <span className="font-semibold text-manufacture">Manufacturing</span>
                        </div>
                        <Badge variant="outline" className="text-manufacture">
                          {Math.round((manufacturingStages.filter(s => s.completed).length / manufacturingStages.length) * 100)}% Complete
                        </Badge>
                      </div>

                      {/* Progress bar */}
                      <div className="relative h-2 bg-background rounded-full mb-4 overflow-hidden">
                        <div 
                          className="absolute h-full bg-manufacture transition-all"
                          style={{ width: `${Math.round((manufacturingStages.filter(s => s.completed).length / manufacturingStages.length) * 100)}%` }}
                        />
                      </div>

                      {/* Stage circles with connecting lines */}
                      <div className="relative">
                        <div className="absolute top-4 left-4 right-4 h-0.5 bg-muted-foreground/20" />
                        <div className="flex justify-between relative z-10">
                          {manufacturingStages.map((stage) => (
                            <StageCircle
                              key={stage.key}
                              completed={stage.completed}
                              label={stage.label}
                              team={stage.team}
                              completedDate={task.end_date}
                              colorClass="text-manufacture"
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </TooltipProvider>
                ) : (
                  <div className="p-4 rounded-lg bg-manufacture/5">
                    <div className="flex items-center gap-2 mb-3">
                      <Factory className="h-5 w-5 text-manufacture" />
                      <span className="font-semibold text-manufacture">Manufacturing</span>
                    </div>
                    <p className="text-sm text-muted-foreground">Select MES Level Tags to see manufacturing stages</p>
                  </div>
                )}

                {/* Test Progress - Detailed for Tasks */}
                <ProgressBar
                  stages={TEST_STAGES}
                  task={task}
                  title="Testing"
                  icon={FlaskConical}
                  colorClass="text-test"
                  bgColorClass="bg-test/5"
                />
              </>
            )}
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
