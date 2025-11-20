-- Fix search_path for calculate_task_progress function
CREATE OR REPLACE FUNCTION calculate_task_progress(task_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
STABLE
SET search_path = public
AS $$
DECLARE
  subtask_count INTEGER;
  total_progress INTEGER;
BEGIN
  -- Count subtasks
  SELECT COUNT(*) INTO subtask_count
  FROM tasks
  WHERE parent_id = task_id;
  
  -- If no subtasks, return the task's own progress
  IF subtask_count = 0 THEN
    SELECT progress INTO total_progress
    FROM tasks
    WHERE id = task_id;
    RETURN COALESCE(total_progress, 0);
  END IF;
  
  -- Calculate average progress of subtasks
  SELECT ROUND(AVG(progress))::INTEGER INTO total_progress
  FROM tasks
  WHERE parent_id = task_id;
  
  RETURN COALESCE(total_progress, 0);
END;
$$;

-- Fix search_path for update_parent_progress function
CREATE OR REPLACE FUNCTION update_parent_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    UPDATE tasks
    SET progress = calculate_task_progress(NEW.parent_id)
    WHERE id = NEW.parent_id;
  END IF;
  RETURN NEW;
END;
$$;