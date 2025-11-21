-- Add 4 completion levels for general task progress
ALTER TABLE tasks ADD COLUMN level_1_complete BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN level_2_complete BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN level_3_complete BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN level_4_complete BOOLEAN DEFAULT false;

-- Add 4 levels for Design stage
ALTER TABLE tasks ADD COLUMN design_level_1 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN design_level_2 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN design_level_3 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN design_level_4 BOOLEAN DEFAULT false;

-- Add 4 levels for Manufacture stage
ALTER TABLE tasks ADD COLUMN manufacture_level_1 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN manufacture_level_2 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN manufacture_level_3 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN manufacture_level_4 BOOLEAN DEFAULT false;

-- Add 4 levels for Test stage
ALTER TABLE tasks ADD COLUMN test_level_1 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN test_level_2 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN test_level_3 BOOLEAN DEFAULT false;
ALTER TABLE tasks ADD COLUMN test_level_4 BOOLEAN DEFAULT false;

-- Update the calculate_task_progress function to use level completion
CREATE OR REPLACE FUNCTION public.calculate_task_progress(task_id uuid)
RETURNS integer
LANGUAGE plpgsql
STABLE
SET search_path = 'public'
AS $function$
DECLARE
  subtask_count INTEGER;
  total_progress INTEGER;
  level_progress INTEGER;
BEGIN
  -- Count subtasks
  SELECT COUNT(*) INTO subtask_count
  FROM tasks
  WHERE parent_id = task_id;
  
  -- If no subtasks, calculate based on levels
  IF subtask_count = 0 THEN
    SELECT 
      (CASE WHEN level_1_complete THEN 25 ELSE 0 END +
       CASE WHEN level_2_complete THEN 25 ELSE 0 END +
       CASE WHEN level_3_complete THEN 25 ELSE 0 END +
       CASE WHEN level_4_complete THEN 25 ELSE 0 END)
    INTO level_progress
    FROM tasks
    WHERE id = task_id;
    RETURN COALESCE(level_progress, 0);
  END IF;
  
  -- Calculate average progress of subtasks
  SELECT ROUND(AVG(progress))::INTEGER INTO total_progress
  FROM tasks
  WHERE parent_id = task_id;
  
  RETURN COALESCE(total_progress, 0);
END;
$function$;

-- Create trigger to auto-update DMT progress based on levels
CREATE OR REPLACE FUNCTION public.update_dmt_progress()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
  -- Calculate design_progress from design levels
  NEW.design_progress := (
    CASE WHEN NEW.design_level_1 THEN 25 ELSE 0 END +
    CASE WHEN NEW.design_level_2 THEN 25 ELSE 0 END +
    CASE WHEN NEW.design_level_3 THEN 25 ELSE 0 END +
    CASE WHEN NEW.design_level_4 THEN 25 ELSE 0 END
  );
  
  -- Calculate manufacture_progress from manufacture levels
  NEW.manufacture_progress := (
    CASE WHEN NEW.manufacture_level_1 THEN 25 ELSE 0 END +
    CASE WHEN NEW.manufacture_level_2 THEN 25 ELSE 0 END +
    CASE WHEN NEW.manufacture_level_3 THEN 25 ELSE 0 END +
    CASE WHEN NEW.manufacture_level_4 THEN 25 ELSE 0 END
  );
  
  -- Calculate test_progress from test levels
  NEW.test_progress := (
    CASE WHEN NEW.test_level_1 THEN 25 ELSE 0 END +
    CASE WHEN NEW.test_level_2 THEN 25 ELSE 0 END +
    CASE WHEN NEW.test_level_3 THEN 25 ELSE 0 END +
    CASE WHEN NEW.test_level_4 THEN 25 ELSE 0 END
  );
  
  -- Auto-update overall progress from levels
  NEW.progress := calculate_task_progress(NEW.id);
  
  RETURN NEW;
END;
$function$;

-- Create trigger to auto-update DMT progress on insert/update
DROP TRIGGER IF EXISTS update_task_dmt_progress ON tasks;
CREATE TRIGGER update_task_dmt_progress
  BEFORE INSERT OR UPDATE OF 
    level_1_complete, level_2_complete, level_3_complete, level_4_complete,
    design_level_1, design_level_2, design_level_3, design_level_4,
    manufacture_level_1, manufacture_level_2, manufacture_level_3, manufacture_level_4,
    test_level_1, test_level_2, test_level_3, test_level_4
  ON tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_dmt_progress();