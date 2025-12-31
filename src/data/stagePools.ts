/**
 * Stage Pools for Manufacturing and Design
 * These pools contain all available stages that can be combined into different levels
 */

export interface Stage {
  id: string;
  name: string;
  description?: string;
}

/**
 * MANUFACTURING STAGES POOL
 * Contains all manufacturing-related stages
 */
export const MANUFACTURING_STAGES_POOL: Stage[] = [
  {
    id: 'mfg-a',
    name: 'Design Release',
  },
  {
    id: 'mfg-b',
    name: 'Production Strategy, Plan & MBOM',
  },
  {
    id: 'mfg-c',
    name: 'Vendor Onboarding',
  },
  {
    id: 'mfg-d',
    name: 'Job Order Creation',
  },
  {
    id: 'mfg-e',
    name: 'Procurement',
  },
  {
    id: 'mfg-f',
    name: 'Part Order',
  },
  {
    id: 'mfg-g',
    name: 'Material Order',
  },
  {
    id: 'mfg-h',
    name: 'In House Manufacturing & Assembly',
  },
  {
    id: 'mfg-i',
    name: 'Freight Outward',
  },
  {
    id: 'mfg-j',
    name: 'Vendor Manufacturing & Assembly',
  },
  {
    id: 'mfg-k',
    name: 'Freight Inward',
  },
  {
    id: 'mfg-l',
    name: 'Part Arrived In Stores',
  },
  {
    id: 'mfg-m',
    name: 'Material In Stores',
  },
  {
    id: 'mfg-n',
    name: 'Part Moved To Stores With Tagging & GRN',
  },
  {
    id: 'mfg-o',
    name: 'QA Check',
  },
  {
    id: 'mfg-p',
    name: 'Part In Stores With Tagging',
  },
  {
    id: 'mfg-q',
    name: 'Work Order Creation',
  },
  {
    id: 'mfg-r',
    name: 'Material Release From Stores',
  },
  {
    id: 'mfg-s',
    name: 'In-House Manufacturing',
  },
];

/**
 * DESIGN STAGES POOL
 * Contains all design-related stages
 */
export const DESIGN_STAGES_POOL: Stage[] = [
  {
    id: 'des-a',
    name: 'OAM SYSTEM CONFIGURATION',
  },
  {
    id: 'des-b',
    name: 'SYSTEM/ COMPONENT DESIGN & DEVELOPMENT',
  },
  {
    id: 'des-c',
    name: 'PHYSICS MODEL STUDIES ENGINEERING CALCULATIONS COMPONENT / SYSTEM DESIGN DEFINITIONS TEST DEFINITIONS SIMULATION DEFINITIONS',
  },
  {
    id: 'des-d',
    name: 'CAD MODELS (3D)',
  },
  {
    id: 'des-e',
    name: 'SIMULATION STUDIES',
  },
  {
    id: 'des-f',
    name: 'TEST MODEL DEFINITION TEST SETUP DEFINITION TRD',
  },
  {
    id: 'des-g',
    name: 'CAD MODELS & DWGS(i)',
  },
  {
    id: 'des-h',
    name: 'DESIGN RELEASE',
  },
  {
    id: 'des-i',
    name: 'TESTINGS',
  },
  {
    id: 'des-j',
    name: 'TDA RELEASE',
  },
  {
    id: 'des-k',
    name: 'COMPONENT/SYSTEM DESIGN DEFINITION WITH DFM',
  },
  {
    id: 'des-l',
    name: 'CAD MODELS & DWGS(ii)',
  },
  {
    id: 'des-m',
    name: 'COMPONENT / SYSTEM FUNCTIONAL, QUALIFICATION, ACCEPTANCE TESTS REQUIREMENTS DEFINITION',
  },
  {
    id: 'des-n',
    name: 'FINAL DESIGN RELEASE',
  },
];

/**
 * Helper function to get a stage by ID from either pool
 */
export function getStageById(id: string): Stage | undefined {
  return [...MANUFACTURING_STAGES_POOL, ...DESIGN_STAGES_POOL].find(
    (stage) => stage.id === id
  );
}

/**
 * Helper function to get all stages from a specific pool
 */
export function getStagesByPool(pool: 'manufacturing' | 'design'): Stage[] {
  return pool === 'manufacturing'
    ? MANUFACTURING_STAGES_POOL
    : DESIGN_STAGES_POOL;
}

/**
 * MANUFACTURING STAGE TO TEAM MAPPING
 * Auto-assigns teams to manufacturing stages based on organizational structure
 * Reference: Stage-to-Team assignment table
 */
export const MANUFACTURING_STAGE_TEAM_MAP: Record<string, string> = {
  // STORES Team
  'mfg-l': 'STORES', // Part Arrived In Stores / Component Arrived In Stores
  'mfg-m': 'STORES', // Material In Stores
  'mfg-n': 'STORES', // Part Moved To Stores With Tagging & GRN / Component Moved To Stores With Tagging & GRN
  'mfg-p': 'STORES', // Part In Stores With Tagging
  
  // SCM (SOURCING) Team
  'mfg-c': 'SCM (SOURCING)', // Vendor Onboarding
  'mfg-d': 'SCM (SOURCING)', // Job Order Creation
  'mfg-e': 'SCM (SOURCING)', // Procurement
  'mfg-f': 'SCM (SOURCING)', // Part Order
  'mfg-g': 'SCM (SOURCING)', // Material Order
  'mfg-i': 'SCM (SOURCING)', // Freight Outward
  'mfg-k': 'SCM (SOURCING)', // Freight Inward
  
  // SCM (PRODUCTION) Team
  'mfg-b': 'SCM (PRODUCTION)', // Production Strategy, Plan & MBOM
  'mfg-h': 'SCM (PRODUCTION)', // In House Manufacturing & Assembly
  'mfg-j': 'SCM (PRODUCTION)', // Vendor Manufacturing & Assembly
  'mfg-q': 'SCM (PRODUCTION)', // Work Order Creation
  'mfg-s': 'SCM (PRODUCTION)', // In-House Manufacturing
  
  // QA (QUALITY) Team
  'mfg-o': 'QA (QUALITY)', // QA Check
  'mfg-r': 'QA (QUALITY)', // Material Release From Stores
  
  // Design Release (if used in manufacturing context)
  'mfg-a': 'SCM (PRODUCTION)', // Design Release
};

/**
 * Helper function to get the default team for a manufacturing stage
 * @param stageId - The stage ID (e.g., 'mfg-b')
 * @returns The team name or null if not found
 */
export function getDefaultTeamForStage(stageId: string): string | null {
  return MANUFACTURING_STAGE_TEAM_MAP[stageId] || null;
}


