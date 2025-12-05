-- Add new design stage columns (7 stages) with assignee for each
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS design_requirements BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_requirements_assignee TEXT,
ADD COLUMN IF NOT EXISTS design_defs BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_defs_assignee TEXT,
ADD COLUMN IF NOT EXISTS design_cad_model BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_cad_model_assignee TEXT,
ADD COLUMN IF NOT EXISTS design_test_model BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_test_model_assignee TEXT,
ADD COLUMN IF NOT EXISTS design_test_defs BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_test_defs_assignee TEXT,
ADD COLUMN IF NOT EXISTS design_cad_drawings BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_cad_drawings_assignee TEXT,
ADD COLUMN IF NOT EXISTS design_drn BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS design_drn_assignee TEXT;

-- Add new testing stage columns (5 stages) with assignee for each
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS test_planning BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS test_planning_assignee TEXT,
ADD COLUMN IF NOT EXISTS test_setup BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS test_setup_assignee TEXT,
ADD COLUMN IF NOT EXISTS test_qualification BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS test_qualification_assignee TEXT,
ADD COLUMN IF NOT EXISTS test_tda_report BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS test_tda_report_assignee TEXT,
ADD COLUMN IF NOT EXISTS test_final_qualification BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS test_final_qualification_assignee TEXT;

-- Add part summary fields
ALTER TABLE public.tasks 
ADD COLUMN IF NOT EXISTS part_number TEXT,
ADD COLUMN IF NOT EXISTS vendor_name TEXT,
ADD COLUMN IF NOT EXISTS item_number TEXT,
ADD COLUMN IF NOT EXISTS inventory TEXT,
ADD COLUMN IF NOT EXISTS drawing_number TEXT,
ADD COLUMN IF NOT EXISTS material TEXT,
ADD COLUMN IF NOT EXISTS test_data TEXT;

-- Update design progress calculation function
CREATE OR REPLACE FUNCTION public.update_dmt_progress()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  -- Calculate design_progress from 7 design stages (each ~14.3%)
  NEW.design_progress := (
    CASE WHEN NEW.design_requirements THEN 14 ELSE 0 END +
    CASE WHEN NEW.design_defs THEN 14 ELSE 0 END +
    CASE WHEN NEW.design_cad_model THEN 14 ELSE 0 END +
    CASE WHEN NEW.design_test_model THEN 14 ELSE 0 END +
    CASE WHEN NEW.design_test_defs THEN 14 ELSE 0 END +
    CASE WHEN NEW.design_cad_drawings THEN 15 ELSE 0 END +
    CASE WHEN NEW.design_drn THEN 15 ELSE 0 END
  );
  
  -- Calculate manufacture_progress from 4 levels (25% each)
  NEW.manufacture_progress := (
    CASE WHEN NEW.manufacture_level_1 THEN 25 ELSE 0 END +
    CASE WHEN NEW.manufacture_level_2 THEN 25 ELSE 0 END +
    CASE WHEN NEW.manufacture_level_3 THEN 25 ELSE 0 END +
    CASE WHEN NEW.manufacture_level_4 THEN 25 ELSE 0 END
  );
  
  -- Calculate test_progress from 5 test stages (20% each)
  NEW.test_progress := (
    CASE WHEN NEW.test_planning THEN 20 ELSE 0 END +
    CASE WHEN NEW.test_setup THEN 20 ELSE 0 END +
    CASE WHEN NEW.test_qualification THEN 20 ELSE 0 END +
    CASE WHEN NEW.test_tda_report THEN 20 ELSE 0 END +
    CASE WHEN NEW.test_final_qualification THEN 20 ELSE 0 END
  );
  
  -- Auto-update overall progress
  NEW.progress := calculate_task_progress(NEW.id);
  
  RETURN NEW;
END;
$function$;