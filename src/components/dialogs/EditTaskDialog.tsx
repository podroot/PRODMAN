import { useState, useEffect, useMemo } from "react";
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
import { MANUFACTURING_STAGES_POOL, Stage, getDefaultTeamForStage } from "@/data/stagePools";

interface Task {
  id: string;
  name: string;
  task_position?: number;
  description: string | null;
  assignee: string | null;
  progress: number;
  start_date: string | null;
  end_date: string | null;
  team_id: string | null;
  is_milestone: boolean;
  des_l1?: string | null;
  des_l2?: string | null;
  des_l3?: string | null;
  des_l4?: string | null;
  mes_l1?: string | null;
  mes_l2?: string | null;
  mes_l3?: string | null;
  mes_l4?: string | null;
  mes_l5?: string | null;
  tes_l1?: string | null;
  tes_l2?: string | null;
  tes_l3?: string | null;
  tes_l4?: string | null;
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

/**
 * Maps MES level combinations to manufacturing stages
 * Returns array of stage IDs that should be displayed based on MES tags
 */
function getManufacturingStagesFromMES(
  mesL1: string | null,
  mesL2: string | null,
  mesL3: string | null,
  mesL4: string | null,
  mesL5: string | null
): Stage[] {
  // If no MES tags are selected, return empty array
  if (!mesL1 || !mesL2) {
    return [];
  }

  // Normalize values - handle empty strings, null, and whitespace
  const normalize = (val: string | null | undefined): string => {
    if (!val || val.trim() === '') return '--';
    return val.trim();
  };
  
  const l1 = normalize(mesL1);
  const l2 = normalize(mesL2);
  // For L3, if empty/null and L2 is COTS/COTS_CUSTOM, use '--', otherwise keep empty as '--' for matching
  let l3 = normalize(mesL3);
  // If L3 is empty and L2 is COTS/COTS_CUSTOM, it should be '--' (already handled by normalize)
  // If L3 is empty and L2 is CUSTOM, it should remain empty for matching purposes
  if ((!mesL3 || mesL3.trim() === '') && l2 !== 'COTS' && l2 !== 'COTS_CUSTOM') {
    l3 = ''; // Keep empty for CUSTOM combinations that don't have L3 yet
  }
  const l4 = normalize(mesL4);
  const l5 = normalize(mesL5);
  
  // Debug logging
  console.log('getManufacturingStagesFromMES called with:', { mesL1, mesL2, mesL3, mesL4, mesL5 });
  console.log('Normalized to:', { l1, l2, l3, l4, l5 });

  // Map MES combinations to stage IDs
  // Based on the images provided:
  // - A + COTS + -- + VE → 7 stages
  // - A + COTS_CUSTOM + -- + VE → 7 stages (same as above)
  // - P + COTS + -- + VE → 7 stages
  // - P + COTS_CUSTOM + -- + VE → 7 stages (same as above)
  // - A + CUSTOM WA + IN → 8 stages
  // - A + CUSTOM NA + IN → 8 stages (same as above)
  // - A + CUSTOM WA + VE + EX → 8 stages
  // - A + CUSTOM NA + VE + EX → 8 stages (same as above)
  // - A + CUSTOM WA + VE + US → 12 stages
  // - A + CUSTOM NA + VE + US → 12 stages (same as above)
  // - P + CUSTOM + (MA/3D/SM/PB/CM/MC) + IN → 8 stages
  // Stages for A/P + COTS/COTS_CUSTOM + -- + VE: Production Strategy, Plan & MBOM, Vendor Onboarding, Job Order Creation, 
  //         Procurement, Part Arrived In Stores, QA Check, Part Moved To Stores With QA Tagging & GRN (7 stages total)
  // Stages for P + CUSTOM + (MA/3D/SM/PB/CM/MC) + IN: Production Strategy, Plan & MBOM, Material Order, Material In Stores,
  //         Work Order Creation, Material Release From Stores, In-House Manufacturing, QA Check, Part Moved To Stores With Tagging & GRN (8 stages total)
  // Stages for A + CUSTOM WA/NA + IN: Production Strategy, Part Order, Part In Stores With Tagging, 
  //         Work Order Creation, Part Release From Stores, In-House Manufacturing & Assembly, QA Check,
  //         Component Moved To Stores With Tagging & GRN
  // Stages for A + CUSTOM WA/NA + VE + EX: Production Strategy, Vendor Onboarding, Job Order Creation, Procurement,
  //         Vendor Manufacturing & Assembly, QA Check, Freight Inward, Component Moved To Stores With Tagging & GRN
  // Stages for A + CUSTOM WA/NA + VE + US: Production Strategy, Vendor Onboarding, Job Order Creation, Procurement,
  //         Part Order, Part In Stores With Tagging, Part Release From Stores, Freight Outward,
  //         Vendor Manufacturing & Assembly, QA Check, Freight Inward, Component Moved To Stores With Tagging & GRN
  const stageMap: Record<string, string[]> = {
    // A + COTS + -- + VE (with or without L5) - 7 stages
    "A_COTS_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    // A + COTS_CUSTOM + -- + VE (same stages as COTS) - 7 stages
    "A_COTS_CUSTOM_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    // Also match if L3 is explicitly "--" or empty
    "A_COTS__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    
    // P + COTS + -- + VE - 7 stages
    "P_COTS_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    
    // P + COTS_CUSTOM + -- + VE - 7 stages (same as COTS)
    "P_COTS_CUSTOM_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    
    // A + CUSTOM WA + IN (8 stages total)
    "A_CUSTOM_WA_IN_--": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_WA_IN": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // A + CUSTOM NA + IN (8 stages total, same as WA)
    "A_CUSTOM_NA_IN_--": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "A_CUSTOM_NA_IN": ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // A + CUSTOM WA + VE + EX (8 stages total)
    "A_CUSTOM_WA_VE_EX": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_WA_VE_EX_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // A + CUSTOM NA + VE + EX (8 stages total, same as WA)
    "A_CUSTOM_NA_VE_EX": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_NA_VE_EX_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // A + CUSTOM WA + VE + US (12 stages total)
    "A_CUSTOM_WA_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_WA_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // A + CUSTOM NA + VE + US (12 stages total, same as WA)
    "A_CUSTOM_NA_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "A_CUSTOM_NA_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM MA + IN - 8 stages
    "P_CUSTOM_MA_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_MA_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // P + CUSTOM 3D + IN - 8 stages (same as MA)
    "P_CUSTOM_3D_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_3D_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // P + CUSTOM SM + IN - 8 stages (same as MA)
    "P_CUSTOM_SM_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_SM_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // P + CUSTOM PB + IN - 8 stages (same as MA)
    "P_CUSTOM_PB_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_PB_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // P + CUSTOM CM + IN - 8 stages (same as MA)
    "P_CUSTOM_CM_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_CM_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // P + CUSTOM MC + IN - 8 stages (same as MA)
    "P_CUSTOM_MC_IN": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    "P_CUSTOM_MC_IN_--": ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'],
    
    // P + CUSTOM MA + VE + TH - 8 stages
    "P_CUSTOM_MA_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MA_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM 3D + VE + TH - 8 stages (same as MA)
    "P_CUSTOM_3D_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_3D_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM SM + VE + TH - 8 stages (same as MA)
    "P_CUSTOM_SM_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_SM_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM PB + VE + TH - 8 stages (same as MA)
    "P_CUSTOM_PB_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_PB_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM CM + VE + TH - 8 stages (same as MA)
    "P_CUSTOM_CM_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_CM_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM MC + VE + TH - 8 stages (same as MA)
    "P_CUSTOM_MC_VE_TH": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MC_VE_TH_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM MA + VE + US - 12 stages
    "P_CUSTOM_MA_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MA_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM 3D + VE + US - 12 stages (same as MA)
    "P_CUSTOM_3D_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_3D_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM SM + VE + US - 12 stages (same as MA)
    "P_CUSTOM_SM_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_SM_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM PB + VE + US - 12 stages (same as MA)
    "P_CUSTOM_PB_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_PB_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM CM + VE + US - 12 stages (same as MA)
    "P_CUSTOM_CM_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_CM_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // P + CUSTOM MC + VE + US - 12 stages (same as MA)
    "P_CUSTOM_MC_VE_US": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    "P_CUSTOM_MC_VE_US_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'],
    
    // Add more combinations as needed
    // Format: "L1_L2_L3_L4_L5": ['stage-id-1', 'stage-id-2', ...]
  };

  // Build multiple key variations to match - try all possible combinations
  const keys: string[] = [];
  
  // Add variations with actual L3 value
  if (l3) {
    keys.push(`${l1}_${l2}_${l3}_${l4}_${l5}`);
    keys.push(`${l1}_${l2}_${l3}_${l4}`);
  }
  
  // Always try with '--' for L3 (common case)
  keys.push(`${l1}_${l2}_--_${l4}_${l5}`);
  keys.push(`${l1}_${l2}_--_${l4}`);
  
  // Try without L3 entirely (for keys like "A_COTS__VE")
  keys.push(`${l1}_${l2}_${l4}_${l5}`);
  keys.push(`${l1}_${l2}_${l4}`);
  
  // Try without L5
  if (l3) {
    keys.push(`${l1}_${l2}_${l3}_${l4}_--`);
  }
  keys.push(`${l1}_${l2}_--_${l4}_--`);
  
  // Remove duplicates
  const uniqueKeys = [...new Set(keys)];
  
  // Get stage IDs for this combination (try all key variations)
  let stageIds: string[] = [];
  console.log('Trying keys:', uniqueKeys);
  for (const key of uniqueKeys) {
    if (stageMap[key]) {
      console.log('✅ Matched key:', key, '-> stages:', stageMap[key]);
      stageIds = stageMap[key];
      break;
    }
  }
  
  if (stageIds.length === 0) {
    console.log('❌ No direct match found, trying fallback logic...');
  }
  
  // Fallback logic for common combinations - use original values for L3/L5 checks
  if (stageIds.length === 0) {
    const origL3 = (mesL3 && mesL3.trim()) || '';
    const origL5 = (mesL5 && mesL5.trim()) || '';
    
    // A or P + COTS or COTS_CUSTOM + -- + VE (7 stages)
    if ((l1 === 'A' || l1 === 'P') && (l2 === 'COTS' || l2 === 'COTS_CUSTOM') && (l3 === '--' || origL3 === '--' || origL3 === '') && l4 === 'VE') {
      console.log('✅ Fallback matched: A/P + COTS/COTS_CUSTOM + -- + VE');
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'];
    }
    // A + CUSTOM + WA/NA + IN (8 stages: includes In-House Manufacturing & Assembly and QA Check separately)
    else if (l1 === 'A' && l2 === 'CUSTOM' && (origL3 === 'WA' || origL3 === 'NA') && l4 === 'IN') {
      console.log('✅ Fallback matched: A + CUSTOM + WA/NA + IN');
      stageIds = ['mfg-b', 'mfg-f', 'mfg-p', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'];
    }
    // A + CUSTOM + WA/NA + VE + EX (8 stages: Vendor Onboarding, Job Order Creation, Procurement, Vendor Manufacturing & Assembly, QA Check, Freight Inward)
    else if (l1 === 'A' && l2 === 'CUSTOM' && (origL3 === 'WA' || origL3 === 'NA') && l4 === 'VE' && origL5 === 'EX') {
      console.log('✅ Fallback matched: A + CUSTOM + WA/NA + VE + EX');
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    }
    // A + CUSTOM + WA/NA + VE + US (12 stages: includes Part Order, Part In Stores, Part Release, Freight Outward)
    else if (l1 === 'A' && l2 === 'CUSTOM' && (origL3 === 'WA' || origL3 === 'NA') && l4 === 'VE' && origL5 === 'US') {
      console.log('✅ Fallback matched: A + CUSTOM + WA/NA + VE + US');
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-f', 'mfg-p', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    }
    // P + CUSTOM + (MA/3D/SM/PB/CM/MC) + IN (8 stages: Material Order, Material In Stores, Work Order Creation, Material Release, In-House Manufacturing, QA Check)
    else if (l1 === 'P' && l2 === 'CUSTOM' && (origL3 === 'MA' || origL3 === '3D' || origL3 === 'SM' || origL3 === 'PB' || origL3 === 'CM' || origL3 === 'MC') && l4 === 'IN') {
      console.log('✅ Fallback matched: P + CUSTOM + (MA/3D/SM/PB/CM/MC) + IN');
      stageIds = ['mfg-b', 'mfg-g', 'mfg-m', 'mfg-q', 'mfg-r', 'mfg-s', 'mfg-o', 'mfg-n'];
    }
    // P + CUSTOM + (MA/3D/SM/PB/CM/MC) + VE + TH (8 stages: Production Strategy, Vendor Onboarding, Job Order Creation, Procurement, Vendor Manufacturing, QA Check, Freight Inward)
    else if (l1 === 'P' && l2 === 'CUSTOM' && (origL3 === 'MA' || origL3 === '3D' || origL3 === 'SM' || origL3 === 'PB' || origL3 === 'CM' || origL3 === 'MC') && l4 === 'VE' && origL5 === 'TH') {
      console.log('✅ Fallback matched: P + CUSTOM + (MA/3D/SM/PB/CM/MC) + VE + TH');
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    }
    // P + CUSTOM + (MA/3D/SM/PB/CM/MC) + VE + US (12 stages: Production Strategy, Vendor Onboarding, Job Order Creation, Procurement, Material Order, Material In Stores, Material Release, Freight Outward, Vendor Manufacturing, QA Check, Freight Inward)
    else if (l1 === 'P' && l2 === 'CUSTOM' && (origL3 === 'MA' || origL3 === '3D' || origL3 === 'SM' || origL3 === 'PB' || origL3 === 'CM' || origL3 === 'MC') && l4 === 'VE' && origL5 === 'US') {
      console.log('✅ Fallback matched: P + CUSTOM + (MA/3D/SM/PB/CM/MC) + VE + US');
      stageIds = ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-g', 'mfg-m', 'mfg-r', 'mfg-i', 'mfg-j', 'mfg-o', 'mfg-k', 'mfg-n'];
    } else {
      console.log('❌ Fallback logic also did not match. Values:', { l1, l2, origL3, l4, origL5 });
    }
  }
  
  // Return the actual Stage objects
  const stages = stageIds
    .map(id => MANUFACTURING_STAGES_POOL.find(s => s.id === id))
    .filter((s): s is Stage => s !== undefined);
  
  console.log('Final stages returned:', stages.map(s => s.name));
  return stages;
}

export const EditTaskDialog = ({ 
  task, 
  open, 
  onOpenChange, 
  projectId 
}: EditTaskDialogProps) => {
  // Check if this task is a project (project has task_position = -1 or id matches projectId)
  const isProject = useMemo(() => {
    return task.task_position === -1 || task.id === projectId;
  }, [task, projectId]);
  
  const [name, setName] = useState(task.name || (task as any).task_name || "");
  const [description, setDescription] = useState(task.description || "");
  const [assignee, setAssignee] = useState(task.assignee || (task as any).task_assignee || "");
  const [startDate, setStartDate] = useState(task.start_date || "");
  const [endDate, setEndDate] = useState(task.end_date || "");
  // Get team_id from team_name (reverse lookup)
  const [teamId, setTeamId] = useState(() => {
    const taskTeamName = (task as any).team_name;
    if (taskTeamName && teams.length > 0) {
      const foundTeam = teams.find(t => t.name === taskTeamName);
      return foundTeam?.id || "";
    }
    return task.team_id || "";
  });
  const [isMilestone, setIsMilestone] = useState(task.is_milestone);
  
  // Design stages state
  const [designStages, setDesignStages] = useState<Record<string, boolean>>({});
  const [designAssignees, setDesignAssignees] = useState<Record<string, string>>({});
  const [designTeams, setDesignTeams] = useState<Record<string, string>>({});
  
  // Test stages state
  const [testStages, setTestStages] = useState<Record<string, boolean>>({});
  const [testAssignees, setTestAssignees] = useState<Record<string, string>>({});
  const [testTeams, setTestTeams] = useState<Record<string, string>>({});
  
  // Manufacturing stages state (based on MES tags)
  // Uses mes_stage_X, mes_stage_X_team, mes_stage_X_assignee, mes_stage_X_update columns
  const [mesStages, setMesStages] = useState<Record<string, boolean>>({});
  const [mesStageAssignees, setMesStageAssignees] = useState<Record<string, string>>({});
  const [mesStageTeams, setMesStageTeams] = useState<Record<string, string>>({});
  
  // Part summary state
  const [partNumber, setPartNumber] = useState((task as any).part_number || "");
  const [vendorName, setVendorName] = useState((task as any).vendor_name || "");
  const [itemNumber, setItemNumber] = useState((task as any).item_number || "");
  const [inventory, setInventory] = useState((task as any).inventory || "");
  const [drawingNumber, setDrawingNumber] = useState((task as any).drawing_number || "");
  const [material, setMaterial] = useState((task as any).material || "");
  const [testData, setTestData] = useState((task as any).test_data || "");
  
  // Design Level Tags (des_l1-4) - ED Stage becomes 4 dropdowns
  const [desL1, setDesL1] = useState((task as any).des_l1 || "");
  const [desL2, setDesL2] = useState((task as any).des_l2 || "");
  const [desL3, setDesL3] = useState((task as any).des_l3 || "");
  const [desL4, setDesL4] = useState((task as any).des_l4 || "");
  
  // Manufacturing Level Tags (mes_l1-5) - 5 dropdowns
  const [mesL1, setMesL1] = useState((task as any).mes_l1 || "");
  const [mesL2, setMesL2] = useState((task as any).mes_l2 || "");
  const [mesL3, setMesL3] = useState((task as any).mes_l3 || "");
  const [mesL4, setMesL4] = useState((task as any).mes_l4 || "");
  const [mesL5, setMesL5] = useState((task as any).mes_l5 || "");
  
  // Testing Level Tags (tes_l1-4) - 4 dropdowns
  const [tesL1, setTesL1] = useState((task as any).tes_l1 || "");
  const [tesL2, setTesL2] = useState((task as any).tes_l2 || "");
  const [tesL3, setTesL3] = useState((task as any).tes_l3 || "");
  const [tesL4, setTesL4] = useState((task as any).tes_l4 || "");
  
  const queryClient = useQueryClient();

  useEffect(() => {
    setName(task.name || (task as any).task_name || "");
    setDescription(task.description || "");
    setAssignee(task.assignee || (task as any).task_assignee || "");
    setStartDate(task.start_date || "");
    setEndDate(task.end_date || "");
    // Get team_id from team_name (reverse lookup)
    const taskTeamName = (task as any).team_name;
    if (taskTeamName && teams.length > 0) {
      const foundTeam = teams.find(t => t.name === taskTeamName);
      setTeamId(foundTeam?.id || "");
    } else {
    setTeamId(task.team_id || "");
    }
    setIsMilestone(task.is_milestone);
    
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
    
    // Load manufacturing stages (mes_stage_1 to mes_stage_15)
    const mesStageState: Record<string, boolean> = {};
    const mesStageAssigneeState: Record<string, string> = {};
    const mesStageTeamState: Record<string, string> = {};
    for (let i = 1; i <= 15; i++) {
      const stageKey = `mes_stage_${i}`;
      mesStageState[stageKey] = (task as any)[`mes_stage_${i}_update`] || false;
      mesStageAssigneeState[stageKey] = (task as any)[`mes_stage_${i}_assignee`] || "";
      mesStageTeamState[stageKey] = (task as any)[`mes_stage_${i}_team`] || "";
    }
    setMesStages(mesStageState);
    setMesStageAssignees(mesStageAssigneeState);
    setMesStageTeams(mesStageTeamState);
    
    // Load part summary (using new column names)
    setPartNumber((task as any).part_no || "");
    setVendorName((task as any).vendor_name || "");
    setItemNumber((task as any).no_of_items?.toString() || "");
    setInventory((task as any).inventory || "");
    setDrawingNumber((task as any).drawing_no || "");
    setMaterial((task as any).material || "");
    
    // Load Design Level Tags (des_l1-4)
    setDesL1((task as any).des_l1 || "");
    setDesL2((task as any).des_l2 || "");
    setDesL3((task as any).des_l3 || "");
    setDesL4((task as any).des_l4 || "");
    
    // Load Manufacturing Level Tags (mes_l1-5)
    setMesL1((task as any).mes_l1 || "");
    setMesL2((task as any).mes_l2 || "");
    setMesL3((task as any).mes_l3 || "");
    setMesL4((task as any).mes_l4 || "");
    setMesL5((task as any).mes_l5 || "");
    
    // Load Testing Level Tags (tes_l1-4)
    setTesL1((task as any).tes_l1 || "");
    setTesL2((task as any).tes_l2 || "");
    setTesL3((task as any).tes_l3 || "");
    setTesL4((task as any).tes_l4 || "");
    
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

  // Reset manufacturing stage state when MES tags change
  // This ensures old stage data doesn't interfere with new MES combinations
  useEffect(() => {
    if (!mesL1 || !mesL2) {
      // Clear all stages if MES tags are incomplete
      setMesStages({});
      setMesStageAssignees({});
      setMesStageTeams({});
      return;
    }
    
    const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
    
    if (stages.length === 0) {
      // No stages for this combination, clear state
      setMesStages({});
      setMesStageAssignees({});
      setMesStageTeams({});
      return;
    }
    
    // Build new state only for stages that are part of current MES combination
    const newMesStageState: Record<string, boolean> = {};
    const newMesStageAssigneeState: Record<string, string> = {};
    const newMesStageTeamState: Record<string, string> = {};
    
    stages.forEach((stage, idx) => {
      const stageNum = idx + 1;
      const stageKey = `mes_stage_${stageNum}`;
      
      // Preserve existing state if it exists, otherwise initialize
      newMesStageState[stageKey] = mesStages[stageKey] || false;
      newMesStageAssigneeState[stageKey] = mesStageAssignees[stageKey] || "";
      
      // Auto-assign team: use existing if present, otherwise use default team from mapping
      const existingTeam = mesStageTeams[stageKey];
      if (existingTeam) {
        newMesStageTeamState[stageKey] = existingTeam;
      } else {
        // Get default team for this stage - store team NAME (not ID) since DB stores team names
        const defaultTeamName = getDefaultTeamForStage(stage.id);
        if (defaultTeamName) {
          newMesStageTeamState[stageKey] = defaultTeamName;
        } else {
          newMesStageTeamState[stageKey] = "";
        }
      }
    });
    
    // Always update state when stages change to ensure auto-assignment is applied
    // Check if there are any changes (new stages or team assignments)
    const currentStageKeys = Object.keys(mesStages).filter(k => mesStages[k] !== undefined).sort().join(',');
    const newStageKeys = Object.keys(newMesStageState).sort().join(',');
    const hasNewTeams = Object.keys(newMesStageTeamState).some(key => {
      const existing = mesStageTeams[key];
      const newTeam = newMesStageTeamState[key];
      return !existing && newTeam; // New team assignment
    });
    
    // Always update if stage keys changed or if we have new teams to assign
    // Also force update on initial load to ensure stages are displayed
    if (currentStageKeys !== newStageKeys || hasNewTeams || currentStageKeys === '') {
      console.log('Updating manufacturing stages state:', {
        currentKeys: currentStageKeys,
        newKeys: newStageKeys,
        hasNewTeams,
        stagesCount: stages.length
      });
      setMesStages(newMesStageState);
      setMesStageAssignees(newMesStageAssigneeState);
      setMesStageTeams(newMesStageTeamState);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesL1, mesL2, mesL3, mesL4, mesL5]);

  const updateTask = useMutation({
    mutationFn: async () => {
      // Validate task object
      if (!task || !task.id) {
        throw new Error("Invalid task object. Task ID is required.");
      }

      // Get team name from team_id
      const selectedTeam = teams.find(t => t.id === teamId);
      const teamName = selectedTeam?.name || null;

      // Helper function to convert empty strings to null
      const toNull = (value: string | null | undefined): string | null => {
        if (value === null || value === undefined || value.trim() === '') return null;
        return value;
      };

      const updateData: any = {
        task_name: name, // Use task_name instead of name
        description: toNull(description),
        task_assignee: toNull(assignee), // Use task_assignee instead of assignee
        team_name: toNull(teamName), // Use team_name (TEXT) instead of team_id
        start_date: startDate || null,
        end_date: endDate || null,
        is_milestone: isMilestone,
        part_no: toNull(partNumber), // Use part_no instead of part_number
        vendor_name: toNull(vendorName),
        no_of_items: itemNumber && itemNumber.trim() ? parseInt(itemNumber, 10) : null, // Use no_of_items instead of item_number
        inventory: toNull(inventory),
        drawing_no: toNull(drawingNumber), // Use drawing_no instead of drawing_number
        material: toNull(material),
        des_l1: toNull(desL1),
        des_l2: toNull(desL2),
        des_l3: toNull(desL3),
        des_l4: toNull(desL4),
        mes_l1: toNull(mesL1),
        mes_l2: toNull(mesL2),
        mes_l3: toNull(mesL3),
        mes_l4: toNull(mesL4),
        mes_l5: toNull(mesL5),
        tes_l1: toNull(tesL1),
        tes_l2: toNull(tesL2),
        tes_l3: toNull(tesL3),
        tes_l4: toNull(tesL4),
      };
      
      // Update manufacturing stages (mes_stage_1 to mes_stage_11)
      // Only update stages that are part of the current MES combination
      const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
      
      // Get all stage numbers that should be active (using sequential indexing)
      const activeStageNums = new Set<number>();
      stages.forEach((stage, idx) => {
        const stageNum = idx + 1; // Sequential: first stage = 1, second = 2, etc.
        if (stageNum >= 1 && stageNum <= 15) {
          activeStageNums.add(stageNum);
        }
      });
      
      // Clear inactive stages (only if they exist in DB and are not in active set)
      for (let i = 1; i <= 15; i++) {
        if (!activeStageNums.has(i)) {
          const existingStage = (task as any)[`mes_stage_${i}`];
          if (existingStage) {
            // Only clear if it was previously set
            updateData[`mes_stage_${i}`] = null;
            updateData[`mes_stage_${i}_team`] = null;
            updateData[`mes_stage_${i}_assignee`] = null;
            updateData[`mes_stage_${i}_update`] = false;
          }
        }
      }
      
      // Save the stages generated from current MES tags
      // Use sequential indexing (1, 2, 3...) instead of letter-based calculation
      stages.forEach((stage, idx) => {
        const stageNum = idx + 1; // Sequential: first stage = 1, second = 2, etc.
        
        if (stageNum < 1 || stageNum > 15) {
          console.warn(`Invalid stage number ${stageNum} for stage ${stage.id}. Skipping.`);
          return;
        }
        
        const stageKey = `mes_stage_${stageNum}`;
        const stageName = stage.name;
        
        // Get team name - if not set, use auto-assigned default
        let stageTeam = mesStageTeams[stageKey];
        if (!stageTeam || stageTeam === "") {
          const defaultTeamName = getDefaultTeamForStage(stage.id);
          stageTeam = defaultTeamName || null;
        }
        
        const stageAssignee = toNull(mesStageAssignees[stageKey]);
        const stageUpdate = Boolean(mesStages[stageKey]) || false;
        
        updateData[`mes_stage_${stageNum}`] = stageName;
        updateData[`mes_stage_${stageNum}_team`] = toNull(stageTeam);
        updateData[`mes_stage_${stageNum}_assignee`] = stageAssignee;
        updateData[`mes_stage_${stageNum}_update`] = stageUpdate;
      });

      // Validate that task.id exists
      if (!task.id) {
        throw new Error("Task ID is missing. Cannot update task.");
      }

      // Remove undefined values and ensure proper types
      const cleanUpdateData: any = {};
      for (const [key, value] of Object.entries(updateData)) {
        if (value !== undefined) {
          // Convert empty strings to null for text fields
          if (typeof value === 'string' && value.trim() === '') {
            cleanUpdateData[key] = null;
          } else if (typeof value === 'number' && isNaN(value)) {
            cleanUpdateData[key] = null;
          } else {
            cleanUpdateData[key] = value;
          }
        }
      }

      console.log("Updating task with ID:", task.id);
      console.log("Update data keys count:", Object.keys(cleanUpdateData).length);
      console.log("Update data sample:", {
        task_name: cleanUpdateData.task_name,
        mes_l1: cleanUpdateData.mes_l1,
        mes_l2: cleanUpdateData.mes_l2,
        mes_stage_1: cleanUpdateData.mes_stage_1,
        mes_stage_1_update: cleanUpdateData.mes_stage_1_update,
      });

      // Perform the update directly - Supabase will return an error if task doesn't exist
      const { data, error } = await supabase
        .from("tasks")
        .update(cleanUpdateData)
        .eq("id", task.id)
        .select();
      
      // Handle the response - check if we got data back
      if (error) {
        console.error("Task update error:", error);
        console.error("Error details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        });
        console.error("Update data size:", Object.keys(cleanUpdateData).length);
        console.error("Task ID:", task.id);
        throw error;
      }
      
      if (!data || data.length === 0) {
        console.error("Update returned no rows. Task ID:", task.id);
        throw new Error("Task not found or update returned no rows");
      }
      
      if (data.length > 1) {
        console.warn("Update returned multiple rows. Using first row. Task ID:", task.id);
      }
      
      // Return the first (and should be only) row
      const updatedTask = data[0];
      console.log("Task updated successfully:", (updatedTask as any).task_name || updatedTask.name);
      return updatedTask;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task updated successfully!");
      onOpenChange(false);
    },
    onError: (error: any) => {
      const errorMessage = error?.message || error?.toString() || "Unknown error occurred";
      toast.error(`Failed to update task: ${errorMessage}`);
      console.error("Update task error:", error);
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
    // Get stages based on current MES tags
    const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
    if (stages.length === 0) return 0;
    const completed = stages.filter(s => mesStages[`mes_stage_${s.id.replace('mfg-', '')}`] || mesStages[s.id]).length;
    return Math.round((completed / stages.length) * 100);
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
            <TabsList className={isProject ? "grid grid-cols-1 w-full" : "grid grid-cols-5 w-full"}>
              <TabsTrigger value="general" className="gap-1">
                <FileText className="h-3 w-3" />
                General
              </TabsTrigger>
              {!isProject && (
                <>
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
                </>
              )}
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

              <div className="flex items-center justify-between">
                <Label htmlFor="milestone">Mark as Milestone</Label>
                <Switch
                  id="milestone"
                  checked={isMilestone}
                  onCheckedChange={setIsMilestone}
                />
                  </div>
                  
            </TabsContent>

            {!isProject && (
              <TabsContent value="design" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-design flex items-center gap-2">
                  <Paintbrush className="h-4 w-4" />
                  Design Portal
                </h3>
                <span className="text-sm font-medium bg-design/10 text-design px-3 py-1 rounded-full">
                  {calculateDesignProgress()}% Complete
                </span>
              </div>
              
              {/* ED Stage Level Tags (des_l1-4) */}
              <div className="border-b pb-4 mb-4">
                <h4 className="font-semibold mb-3 text-purple-600">ED Stage Level Tags</h4>
                <div className="grid grid-cols-4 gap-4">
                    <div className="grid gap-2">
                    <Label htmlFor="des-l1" className="text-purple-600 font-medium text-sm">DES L1</Label>
                    <Select value={desL1 || ""} onValueChange={setDesL1}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                          <SelectValue placeholder="--" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid gap-2">
                    <Label htmlFor="des-l2" className="text-purple-600 font-medium text-sm">DES L2</Label>
                    <Select value={desL2 || ""} onValueChange={setDesL2}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                          <SelectValue placeholder="--" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid gap-2">
                    <Label htmlFor="des-l3" className="text-purple-600 font-medium text-sm">DES L3</Label>
                    <Select value={desL3 || ""} onValueChange={setDesL3}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                          <SelectValue placeholder="--" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid gap-2">
                    <Label htmlFor="des-l4" className="text-purple-600 font-medium text-sm">DES L4</Label>
                    <Select value={desL4 || ""} onValueChange={setDesL4}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                          <SelectValue placeholder="--" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                        </SelectContent>
                      </Select>
                  </div>
                </div>
              </div>

              {/* Design Stages */}
              <div>
                <h4 className="font-semibold mb-3 text-design">Design Stages</h4>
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
              </div>
            </TabsContent>
            )}

            {!isProject && (
            <TabsContent value="manufacture" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-manufacture flex items-center gap-2">
                  <Factory className="h-4 w-4" />
                  Manufacturing Portal
                </h3>
                <span className="text-sm font-medium bg-manufacture/10 text-manufacture px-3 py-1 rounded-full">
                  {calculateManufactureProgress()}% Complete
                </span>
              </div>
              
              {/* MES Level Tags */}
              <div className="mb-6">
                <h4 className="font-semibold mb-3 text-amber-600">MES Level Tags</h4>
                <div className="grid grid-cols-5 gap-4">
                  {/* MES L1 - Only A (Assembly) and P (Part) */}
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l1" className="text-amber-600 font-medium text-sm">MES L1</Label>
                    <Select 
                      value={mesL1 || ""} 
                      onValueChange={(value) => {
                        setMesL1(value);
                        // Reset dependent fields when L1 changes
                        if (value !== mesL1) {
                          setMesL3("");
                          setMesL5("");
                          // Only reset L4 if L2 is not COTS/COTS_CUSTOM (which auto-sets L4 to VE)
                          if (mesL2 !== "COTS" && mesL2 !== "COTS_CUSTOM") {
                            setMesL4("");
                          }
                        }
                      }}
                    >
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">A (Assembly)</SelectItem>
                        <SelectItem value="P">P (Part)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* MES L2 - COTS, COTS_CUSTOM, CUSTOM */}
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l2" className="text-amber-600 font-medium text-sm">MES L2</Label>
                    <Select 
                      value={mesL2 || ""} 
                      onValueChange={(value) => {
                        setMesL2(value);
                        // Reset dependent fields when L2 changes
                        if (value !== mesL2) {
                          setMesL5("");
                        }
                        // Auto-set L3 to "--" and L4 to VE if L2 is COTS or COTS_CUSTOM
                        if (value === "COTS" || value === "COTS_CUSTOM") {
                          setMesL3("--");
                          setMesL4("VE");
                        } else if (value === "CUSTOM") {
                          // Reset L3 and L4 when switching to CUSTOM
                          setMesL3("");
                          setMesL4("");
                        } else {
                          // Reset all when L2 is cleared
                          setMesL3("");
                          setMesL4("");
                        }
                      }}
                    >
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="COTS">COTS</SelectItem>
                        <SelectItem value="COTS_CUSTOM">COTS_CUSTOM</SelectItem>
                        <SelectItem value="CUSTOM">CUSTOM</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* MES L3 - Conditional based on L1 and L2 */}
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l3" className="text-amber-600 font-medium text-sm">MES L3</Label>
                    <Select 
                      value={mesL3 || ""} 
                      onValueChange={setMesL3}
                      disabled={!mesL1 || !mesL2}
                    >
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px] flex-shrink-0 overflow-hidden">
                        <SelectValue placeholder={!mesL1 || !mesL2 ? "Select L1 & L2 first" : "--"} />
                      </SelectTrigger>
                      <SelectContent 
                        side="right" 
                        position="popper"
                        sideOffset={8}
                        align="start"
                        avoidCollisions={true}
                        className="z-[100] max-h-[64px] w-[180px] max-w-[180px] overflow-y-auto text-xs [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-gray-300 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-track]:bg-gray-100"
                      >
                        {/* Show "--" option only when L2 is COTS or COTS_CUSTOM */}
                        {(mesL2 === "COTS" || mesL2 === "COTS_CUSTOM") && (
                          <SelectItem value="--" className="text-xs py-1.5 h-[32px] flex items-center">--</SelectItem>
                        )}
                        {/* Options for L1 = P (Part) and L2 = CUSTOM */}
                        {mesL1 === "P" && mesL2 === "CUSTOM" && (
                          <>
                            <SelectItem value="--" className="text-xs py-1.5 h-[32px] flex items-center">--</SelectItem>
                            <SelectItem value="MA" className="text-xs py-1.5 h-[32px] flex items-center">MA (MACHINING)</SelectItem>
                            <SelectItem value="3D" className="text-xs py-1.5 h-[32px] flex items-center">3D (ADDITIVE MANUFACTURING)</SelectItem>
                            <SelectItem value="SM" className="text-xs py-1.5 h-[32px] flex items-center">SM (SHEET-METAL)</SelectItem>
                            <SelectItem value="PB" className="text-xs py-1.5 h-[32px] flex items-center">PB (PIPE-BENDING)</SelectItem>
                            <SelectItem value="FG" className="text-xs py-1.5 h-[32px] flex items-center">FG (METAL FORGING)</SelectItem>
                            <SelectItem value="FW" className="text-xs py-1.5 h-[32px] flex items-center">FW (FILAMENT WINDING)</SelectItem>
                            <SelectItem value="IM" className="text-xs py-1.5 h-[32px] flex items-center">IM (INJECTION MOULDING)</SelectItem>
                            <SelectItem value="CM" className="text-xs py-1.5 h-[32px] flex items-center">CM (COMPRESSION MOULDING)</SelectItem>
                            <SelectItem value="HL" className="text-xs py-1.5 h-[32px] flex items-center">HL (HAND LAYUP)</SelectItem>
                            <SelectItem value="MC" className="text-xs py-1.5 h-[32px] flex items-center">MC (MISCELLANEOUS)</SelectItem>
                          </>
                        )}
                        {/* Options for L1 = A (Assembly) and L2 = CUSTOM */}
                        {mesL1 === "A" && mesL2 === "CUSTOM" && (
                          <>
                            <SelectItem value="--" className="text-xs py-1.5 h-[32px] flex items-center">--</SelectItem>
                            <SelectItem value="BA" className="text-xs py-1.5 h-[32px] flex items-center">BA (BONDED ASSEMBLY)</SelectItem>
                            <SelectItem value="WA" className="text-xs py-1.5 h-[32px] flex items-center">WA (WELDING ASSEMBLY)</SelectItem>
                            <SelectItem value="NA" className="text-xs py-1.5 h-[32px] flex items-center">NA (NORMAL ASSEMBLY)</SelectItem>
                            <SelectItem value="GC" className="text-xs py-1.5 h-[32px] flex items-center">GC (GRAIN CASTING)</SelectItem>
                            <SelectItem value="SW" className="text-xs py-1.5 h-[32px] flex items-center">SW (SANDWICH PANEL LAYUP)</SelectItem>
                            <SelectItem value="HL" className="text-xs py-1.5 h-[32px] flex items-center">HL (HAND LAYUP)</SelectItem>
                            <SelectItem value="FW" className="text-xs py-1.5 h-[32px] flex items-center">FW (FILAMENT WINDING)</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* MES L4 - IN, VE (VE is default if L2 = COTS/COTS_CUSTOM) */}
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l4" className="text-amber-600 font-medium text-sm">MES L4</Label>
                    <Select 
                      value={mesL4 || ""} 
                      onValueChange={(value) => {
                        setMesL4(value);
                        // Reset L5 if L4 changes and conditions aren't met
                        if (value !== "VE" || mesL2 !== "CUSTOM") {
                          setMesL5("");
                        }
                      }}
                    >
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="IN">IN</SelectItem>
                        <SelectItem value="VE">VE</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* MES L5 - Show if L2 = CUSTOM AND L4 = VE, options: US, TH, EX */}
                  {mesL2 === "CUSTOM" && mesL4 === "VE" && (
                    <div className="grid gap-2">
                      <Label htmlFor="mes-l5" className="text-amber-600 font-medium text-sm">MES L5</Label>
                      <Select value={mesL5 || ""} onValueChange={setMesL5}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="Choose" />
                      </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="US">US</SelectItem>
                          <SelectItem value="TH">TH</SelectItem>
                          <SelectItem value="EX">EX</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  {/* Placeholder div when L5 is hidden to maintain grid layout */}
                  {!(mesL2 === "CUSTOM" && mesL4 === "VE") && <div></div>}
                </div>
              </div>

              {/* Manufacturing Stages - Dynamic based on MES tags - Display directly under tags */}
              <div className="mt-6">
                {(() => {
                  const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
                  
                  // Debug: Log the stages being displayed
                  console.log('Rendering Manufacturing Stages:', {
                    mesL1, mesL2, mesL3, mesL4, mesL5,
                    stagesCount: stages.length,
                    stageNames: stages.map(s => s.name),
                    mesStagesKeys: Object.keys(mesStages),
                    mesStageTeamsKeys: Object.keys(mesStageTeams)
                  });
                  
                  if (stages.length === 0) {
                    return (
                      <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
                        <p className="font-medium">Select MES Level Tags above to see manufacturing stages</p>
                        <p className="text-xs mt-2 text-muted-foreground/70">Current: L1={mesL1 || '--'}, L2={mesL2 || '--'}, L3={mesL3 || '--'}, L4={mesL4 || '--'}, L5={mesL5 || '--'}</p>
                      </div>
                    );
                  }
                  
                  return (
                    <div>
                      <h4 className="font-semibold mb-4 text-manufacture text-lg">Manufacturing Stages</h4>
                      <div className="space-y-3">
                      {stages.map((stage, idx) => {
                        // Use sequential indexing: first stage in array = mes_stage_1, second = mes_stage_2, etc.
                        const stageNum = idx + 1;
                        const stageKey = `mes_stage_${stageNum}`;
                        // Always use the stage name from the pool (based on current MES tags)
                        // Don't use stored stage name as it might be from old MES combination
                        const stageName = stage.name;
                        
                        return (
                          <div key={stage.id} className="flex items-center gap-3 p-4 rounded-lg bg-manufacture/5 border border-manufacture/20 hover:border-manufacture/40 transition-colors">
                            <Checkbox 
                              id={stageKey}
                              checked={mesStages[stageKey] || false}
                              onCheckedChange={(checked) => {
                                setMesStages({...mesStages, [stageKey]: checked as boolean});
                              }}
                              className="border-manufacture data-[state=checked]:bg-manufacture"
                            />
                            <Label htmlFor={stageKey} className="cursor-pointer font-medium flex-1 min-w-[200px]">
                              {stageName}
                            </Label>
                            
                            {/* Auto-assigned Team Name (Display only) */}
                            <div className="w-40 text-xs font-medium text-muted-foreground px-3 py-2 bg-muted/50 rounded border border-muted">
                              {(() => {
                                const teamName = mesStageTeams[stageKey];
                                if (teamName) {
                                  return teamName;
                                }
                                const defaultTeamName = getDefaultTeamForStage(stage.id);
                                return defaultTeamName || "—";
                              })()}
                            </div>
                    
                    {/* Assignee Dropdown */}
                    <Select 
                              value={mesStageAssignees[stageKey] || ""} 
                              onValueChange={(value) => setMesStageAssignees({...mesStageAssignees, [stageKey]: value})}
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
                        );
                      })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </TabsContent>
            )}

            {!isProject && (
            <TabsContent value="test" className="space-y-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-test flex items-center gap-2">
                  <FlaskConical className="h-4 w-4" />
                  Testing Portal
                </h3>
                <span className="text-sm font-medium bg-test/10 text-test px-3 py-1 rounded-full">
                  {calculateTestProgress()}% Complete
                </span>
              </div>
              
              {/* TES Level Tags */}
              <div className="border-b pb-4 mb-4">
                <h4 className="font-semibold mb-3 text-purple-600">TES Level Tags</h4>
                <div className="grid grid-cols-4 gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="tes-l1" className="text-purple-600 font-medium text-sm">TES L1</Label>
                    <Select value={tesL1 || ""} onValueChange={setTesL1}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="tes-l2" className="text-purple-600 font-medium text-sm">TES L2</Label>
                    <Select value={tesL2 || ""} onValueChange={setTesL2}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="tes-l3" className="text-purple-600 font-medium text-sm">TES L3</Label>
                    <Select value={tesL3 || ""} onValueChange={setTesL3}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="grid gap-2">
                    <Label htmlFor="tes-l4" className="text-purple-600 font-medium text-sm">TES L4</Label>
                    <Select value={tesL4 || ""} onValueChange={setTesL4}>
                      <SelectTrigger className="w-[120px] min-w-[120px] max-w-[120px]">
                        <SelectValue placeholder="--" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="--">--</SelectItem>
                        <SelectItem value="DES">DES</SelectItem>
                        <SelectItem value="SIM">SIM</SelectItem>
                        <SelectItem value="TES">TES</SelectItem>
                        <SelectItem value="I-DEP">I-DEP</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Test Stages */}
              <div>
                <h4 className="font-semibold mb-3 text-test">Test Stages</h4>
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
              </div>
            </TabsContent>
            )}

            {!isProject && (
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
            )}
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