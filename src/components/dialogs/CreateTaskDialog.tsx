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
import { MANUFACTURING_STAGES_POOL, Stage, getDefaultTeamForStage } from "@/data/stagePools";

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
  console.log('getManufacturingStagesFromMES (CreateTask) called with:', { mesL1, mesL2, mesL3, mesL4, mesL5 });
  console.log('Normalized to:', { l1, l2, l3, l4, l5 });

  // Map MES combinations to stage IDs
  // Based on the images provided:
  // - A + COTS + -- + VE → 7 stages
  // - A + COTS_CUSTOM + -- + VE → 7 stages (same as above)
  // - A + CUSTOM WA + IN → 8 stages
  // - A + CUSTOM NA + IN → 8 stages (same as above)
  // Stages for A + COTS/COTS_CUSTOM + -- + VE: Production Strategy, Vendor Onboarding, Job Order Creation, Procurement, 
  //         Component Arrived, QA Check, Component Moved To Stores With Tagging & GRN
  // Stages for A + CUSTOM WA/NA + IN: Production Strategy, Part Order, Part In Stores With Tagging, 
  //         Work Order Creation, Part Release From Stores, In-House Manufacturing & Assembly QA Check,
  //         Component Moved To Stores With Tagging & GRN
  const stageMap: Record<string, string[]> = {
    // A + COTS + -- + VE (with or without L5)
    "A_COTS_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    // A + COTS_CUSTOM + -- + VE (same stages as COTS)
    "A_COTS_CUSTOM_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    
    // P + COTS + -- + VE - 7 stages
    "P_COTS_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    
    // P + COTS_CUSTOM + -- + VE - 7 stages (same as COTS)
    "P_COTS_CUSTOM_--_VE_--": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM_--_VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "P_COTS_CUSTOM__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    // Also match if L3 is explicitly "--" or empty
    "A_COTS__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    "A_COTS_CUSTOM__VE": ['mfg-b', 'mfg-c', 'mfg-d', 'mfg-e', 'mfg-l', 'mfg-o', 'mfg-n'],
    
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
  
  // Part Summary state
  const [partNumber, setPartNumber] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [itemNumber, setItemNumber] = useState("");
  const [inventory, setInventory] = useState("");
  const [drawingNumber, setDrawingNumber] = useState("");
  const [material, setMaterial] = useState("");
  
  // Design Level Tags (des_l1-4) - 4 dropdowns
  const [desL1, setDesL1] = useState("");
  const [desL2, setDesL2] = useState("");
  const [desL3, setDesL3] = useState("");
  const [desL4, setDesL4] = useState("");
  
  // Design stages state
  const [designStages, setDesignStages] = useState<Record<string, boolean>>({});
  const [designAssignees, setDesignAssignees] = useState<Record<string, string>>({});
  const [designTeams, setDesignTeams] = useState<Record<string, string>>({});
  
  // Manufacturing Level Tags (mes_l1-5) - 5 dropdowns
  const [mesL1, setMesL1] = useState("");
  const [mesL2, setMesL2] = useState("");
  const [mesL3, setMesL3] = useState("");
  const [mesL4, setMesL4] = useState("");
  const [mesL5, setMesL5] = useState("");
  
  // Manufacturing stages state (based on MES tags)
  const [mesStages, setMesStages] = useState<Record<string, boolean>>({});
  const [mesStageAssignees, setMesStageAssignees] = useState<Record<string, string>>({});
  const [mesStageTeams, setMesStageTeams] = useState<Record<string, string>>({});
  
  // Testing Level Tags (tes_l1-4) - 4 dropdowns
  const [tesL1, setTesL1] = useState("");
  const [tesL2, setTesL2] = useState("");
  const [tesL3, setTesL3] = useState("");
  const [tesL4, setTesL4] = useState("");
  
  // Test stages state
  const [testStages, setTestStages] = useState<Record<string, boolean>>({});
  const [testAssignees, setTestAssignees] = useState<Record<string, string>>({});
  const [testTeams, setTestTeams] = useState<Record<string, string>>({});
  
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

  // Auto-assign teams to manufacturing stages when MES tags change
  useEffect(() => {
    if (!mesL1 || !mesL2 || teams.length === 0) {
      return;
    }
    
    const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
    if (stages.length === 0) {
      return;
    }
    
    // Auto-assign teams for stages that don't have a team yet
    const updatedTeams = { ...mesStageTeams };
    let hasChanges = false;
    
    stages.forEach((stage, idx) => {
      const stageNum = idx + 1;
      const stageKey = `mes_stage_${stageNum}`;
      
      // Only assign if team is not already set
      if (!updatedTeams[stageKey]) {
        const defaultTeamName = getDefaultTeamForStage(stage.id);
        if (defaultTeamName) {
          updatedTeams[stageKey] = defaultTeamName;
          hasChanges = true;
        }
      }
    });
    
    if (hasChanges) {
      setMesStageTeams(updatedTeams);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesL1, mesL2, mesL3, mesL4, mesL5, teams]);

  // Get project info to get project name for parent_task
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
    enabled: !!projectId,
  });

  // Get parent task info if creating a subtask
  const { data: parentTask } = useQuery({
    queryKey: ["parentTask", parentTaskId],
    queryFn: async () => {
      if (!parentTaskId) return null;
      const { data, error } = await supabase
        .from("tasks")
        .select("task_name")
        .eq("id", parentTaskId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!parentTaskId,
  });

  const createTask = useMutation({
    mutationFn: async () => {
      // Get team name from team_id
      const selectedTeam = teams.find(t => t.id === teamId);
      const teamName = selectedTeam?.name || null;

      // Determine parent_task: if parentTaskId exists, use parent task name, otherwise use project name
      const parentTaskName = parentTaskId && parentTask 
        ? parentTask.task_name 
        : (project?.task_name || project?.name || null);

      // Determine task_position: 
      // -1 for project name (not used here, projects only)
      // 0 for primary tasks (direct children of project)
      // 1+ for subtasks
      const taskPosition = parentTaskId ? 1 : 0;

      // Helper function to convert empty strings to null
      const toNull = (value: string | null | undefined): string | null => {
        if (value === null || value === undefined || value.trim() === '') return null;
        return value;
      };

      const insertData: any = {
        task_name: name,
        task_position: taskPosition,
        parent_task: parentTaskName,
        description: toNull(description),
        task_assignee: toNull(assignee),
        team_name: teamName,
        start_date: startDate || null,
        end_date: endDate || null,
        is_milestone: isMilestone,
        // Design Level Tags
        des_l1: toNull(desL1),
        des_l2: toNull(desL2),
        des_l3: toNull(desL3),
        des_l4: toNull(desL4),
        // Manufacturing Level Tags
        mes_l1: toNull(mesL1),
        mes_l2: toNull(mesL2),
        mes_l3: toNull(mesL3),
        mes_l4: toNull(mesL4),
        mes_l5: toNull(mesL5),
        // Testing Level Tags
        tes_l1: toNull(tesL1),
        tes_l2: toNull(tesL2),
        tes_l3: toNull(tesL3),
        tes_l4: toNull(tesL4),
        // Part Summary
        part_no: toNull(partNumber),
        vendor_name: toNull(vendorName),
        no_of_items: itemNumber && itemNumber.trim() ? parseInt(itemNumber, 10) : null,
        inventory: toNull(inventory),
        drawing_no: toNull(drawingNumber),
        material: toNull(material),
      };

      // Add design stages
      for (const stage of DESIGN_STAGES) {
        const stageNum = DESIGN_STAGES.indexOf(stage) + 1;
        const stageName = designStages[stage.key] ? stage.label : null;
        const stageTeam = designTeams[stage.key] || null;
        const stageAssignee = designAssignees[stage.key] || null;
        const stageUpdate = designStages[stage.key] || false;
        
        insertData[`des_stage_${stageNum}`] = stageName;
        insertData[`des_stage_${stageNum}_team`] = stageTeam;
        insertData[`des_stage_${stageNum}_assignee`] = stageAssignee;
        insertData[`des_stage_${stageNum}_update`] = stageUpdate;
      }

      // Add manufacturing stages (based on MES tags)
      // Use sequential indexing (1, 2, 3...) instead of letter-based calculation
      const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
      stages.forEach((stage, idx) => {
        const stageNum = idx + 1; // Sequential: first stage = 1, second = 2, etc.
        
        if (stageNum >= 1 && stageNum <= 15) {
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
          
          insertData[`mes_stage_${stageNum}`] = stageName;
          insertData[`mes_stage_${stageNum}_team`] = toNull(stageTeam);
          insertData[`mes_stage_${stageNum}_assignee`] = stageAssignee;
          insertData[`mes_stage_${stageNum}_update`] = stageUpdate;
        }
      });

      // Add test stages
      for (const stage of TEST_STAGES) {
        const stageNum = TEST_STAGES.indexOf(stage) + 1;
        const stageName = testStages[stage.key] ? stage.label : null;
        const stageTeam = testTeams[stage.key] || null;
        const stageAssignee = testAssignees[stage.key] || null;
        const stageUpdate = testStages[stage.key] || false;
        
        insertData[`tes_stage_${stageNum}`] = stageName;
        insertData[`tes_stage_${stageNum}_team`] = stageTeam;
        insertData[`tes_stage_${stageNum}_assignee`] = stageAssignee;
        insertData[`tes_stage_${stageNum}_update`] = stageUpdate;
      }

      const { data, error } = await supabase
        .from("tasks")
        .insert(insertData)
        .select()
        .single();
      
      if (error) {
        console.error("Task creation error:", error);
        throw error;
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Task created successfully!");
      resetForm();
      onOpenChange(false);
    },
    onError: (error: any) => {
      const errorMessage = error?.message || "Failed to create task";
      toast.error(`Failed to create task: ${errorMessage}`);
      console.error("Task creation error details:", error);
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
    setPartNumber("");
    setVendorName("");
    setItemNumber("");
    setInventory("");
    setDrawingNumber("");
    setMaterial("");
    setDesL1("");
    setDesL2("");
    setDesL3("");
    setDesL4("");
    setMesL1("");
    setMesL2("");
    setMesL3("");
    setMesL4("");
    setMesL5("");
    setTesL1("");
    setTesL2("");
    setTesL3("");
    setTesL4("");
    setDesignStages({});
    setDesignAssignees({});
    setDesignTeams({});
    setMesStages({});
    setMesStageAssignees({});
    setMesStageTeams({});
    setTestStages({});
    setTestAssignees({});
    setTestTeams({});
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
    const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
    if (stages.length === 0) return 0;
    const completed = stages.filter(s => {
      const stageNum = s.id.replace('mfg-', '').charCodeAt(0) - 'a'.charCodeAt(0) + 1;
      const stageKey = `mes_stage_${stageNum}`;
      return mesStages[stageKey] || false;
    }).length;
    return Math.round((completed / stages.length) * 100);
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
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>
              {parentTaskId ? "Create Subtask" : "Create New Task"}
            </DialogTitle>
            <DialogDescription>
              Add a new task to your project with all the details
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

              <div className="flex items-center justify-between">
                <Label htmlFor="milestone">Mark as Milestone</Label>
                <Switch
                  id="milestone"
                  checked={isMilestone}
                  onCheckedChange={setIsMilestone}
                />
              </div>
            </TabsContent>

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
                <div className="grid grid-cols-4 gap-2">
                  <div className="grid gap-2">
                    <Label htmlFor="des-l1" className="text-purple-600 font-medium text-sm">DES L1</Label>
                    <Select value={desL1 || ""} onValueChange={setDesL1}>
                      <SelectTrigger>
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
                      <SelectTrigger>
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
                      <SelectTrigger>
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
                      <SelectTrigger>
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
                      onValueChange={(value) => {
                        const team = teams.find(t => t.id === value);
                        setDesignTeams({...designTeams, [stage.key]: team?.name || ""});
                      }}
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
              <div className="border-b pb-4 mb-4">
                <h4 className="font-semibold mb-3 text-amber-600">MES Level Tags</h4>
                <div className="grid grid-cols-5 gap-2">
                  {/* MES L1 - Only A (Assembly) and P (Part) */}
                  <div className="grid gap-2">
                    <Label htmlFor="mes-l1" className="text-amber-600 font-medium text-sm">MES L1</Label>
                    <Select 
                      value={mesL1 || ""} 
                      onValueChange={(value) => {
                        setMesL1(value);
                        if (value !== mesL1) {
                          setMesL3("");
                          setMesL5("");
                          if (mesL2 !== "COTS" && mesL2 !== "COTS_CUSTOM") {
                            setMesL4("");
                          }
                        }
                      }}
                    >
                      <SelectTrigger>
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
                        if (value !== mesL2) {
                          setMesL5("");
                        }
                        if (value === "COTS" || value === "COTS_CUSTOM") {
                          setMesL3("--");
                          setMesL4("VE");
                        } else if (value === "CUSTOM") {
                          setMesL3("");
                          setMesL4("");
                        } else {
                          setMesL3("");
                          setMesL4("");
                        }
                      }}
                    >
                      <SelectTrigger>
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
                      <SelectTrigger>
                        <SelectValue placeholder={!mesL1 || !mesL2 ? "Select L1 & L2 first" : "--"} />
                      </SelectTrigger>
                      <SelectContent 
                        side="bottom" 
                        position="popper"
                        sideOffset={4}
                        className="z-[100] max-h-[300px] overflow-y-auto"
                      >
                        {/* Show "--" option only when L2 is COTS or COTS_CUSTOM */}
                        {(mesL2 === "COTS" || mesL2 === "COTS_CUSTOM") && (
                          <SelectItem value="--">--</SelectItem>
                        )}
                        {/* Options for L1 = P (Part) and L2 = CUSTOM */}
                        {mesL1 === "P" && mesL2 === "CUSTOM" && (
                          <>
                            <SelectItem value="--">--</SelectItem>
                            <SelectItem value="MA">MA (MACHINING)</SelectItem>
                            <SelectItem value="3D">3D (ADDITIVE MANUFACTURING)</SelectItem>
                            <SelectItem value="SM">SM (SHEET-METAL)</SelectItem>
                            <SelectItem value="PB">PB (PIPE-BENDING)</SelectItem>
                            <SelectItem value="FG">FG (METAL FORGING)</SelectItem>
                            <SelectItem value="FW">FW (FILAMENT WINDING)</SelectItem>
                            <SelectItem value="IM">IM (INJECTION MOULDING)</SelectItem>
                            <SelectItem value="CM">CM (COMPRESSION MOULDING)</SelectItem>
                            <SelectItem value="HL">HL (HAND LAYUP)</SelectItem>
                            <SelectItem value="MC">MC (MISCELLANEOUS)</SelectItem>
                          </>
                        )}
                        {/* Options for L1 = A (Assembly) and L2 = CUSTOM */}
                        {mesL1 === "A" && mesL2 === "CUSTOM" && (
                          <>
                            <SelectItem value="--">--</SelectItem>
                            <SelectItem value="BA">BA (BONDED ASSEMBLY)</SelectItem>
                            <SelectItem value="WA">WA (WELDING ASSEMBLY)</SelectItem>
                            <SelectItem value="NA">NA (NORMAL ASSEMBLY)</SelectItem>
                            <SelectItem value="GC">GC (GRAIN CASTING)</SelectItem>
                            <SelectItem value="SW">SW (SANDWICH PANEL LAYUP)</SelectItem>
                            <SelectItem value="HL">HL (HAND LAYUP)</SelectItem>
                            <SelectItem value="FW">FW (FILAMENT WINDING)</SelectItem>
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
                        if (value !== "VE" || mesL2 !== "CUSTOM") {
                          setMesL5("");
                        }
                      }}
                    >
                      <SelectTrigger>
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
                        <SelectTrigger>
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

              {/* Manufacturing Stages - Dynamic based on MES tags */}
              {(() => {
                const stages = getManufacturingStagesFromMES(mesL1, mesL2, mesL3, mesL4, mesL5);
                
                if (stages.length === 0) {
                  return (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>Select MES Level Tags above to see manufacturing stages</p>
                      <p className="text-xs mt-2">Current: L1={mesL1 || '--'}, L2={mesL2 || '--'}, L3={mesL3 || '--'}, L4={mesL4 || '--'}, L5={mesL5 || '--'}</p>
                    </div>
                  );
                }
                
                return (
                  <div>
                    <h4 className="font-semibold mb-3 text-manufacture">Manufacturing Stages</h4>
                    <div className="space-y-3">
                      {stages.map((stage, idx) => {
                        // Use sequential indexing: first stage in array = mes_stage_1, second = mes_stage_2, etc.
                        const stageNum = idx + 1;
                        const stageKey = `mes_stage_${stageNum}`;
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
                            <div className="w-32 text-xs text-muted-foreground px-2 py-1.5 bg-muted/50 rounded border">
                              {(() => {
                                const teamName = mesStageTeams[stageKey];
                                if (teamName) return teamName;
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
            </TabsContent>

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
                <div className="grid grid-cols-4 gap-2">
                  <div className="grid gap-2">
                    <Label htmlFor="tes-l1" className="text-purple-600 font-medium text-sm">TES L1</Label>
                    <Select value={tesL1 || ""} onValueChange={setTesL1}>
                      <SelectTrigger>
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
                      <SelectTrigger>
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
                      <SelectTrigger>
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
                      <SelectTrigger>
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
                      onValueChange={(value) => {
                        const team = teams.find(t => t.id === value);
                        setTestTeams({...testTeams, [stage.key]: team?.name || ""});
                      }}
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
            </TabsContent>
          </Tabs>
          
          <DialogFooter className="mt-6">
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