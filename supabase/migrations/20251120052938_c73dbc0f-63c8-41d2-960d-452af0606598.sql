-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- Create users table for authentication
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  pin TEXT NOT NULL, -- 4-digit PIN stored as text
  role app_role NOT NULL DEFAULT 'user',
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on users table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Users can view all users
CREATE POLICY "Users can view all users"
ON public.users FOR SELECT
USING (true);

-- Only admins can insert users
CREATE POLICY "Admins can insert users"
ON public.users FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()::text::uuid AND role = 'admin'
  )
);

-- Only admins can update users
CREATE POLICY "Admins can update users"
ON public.users FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()::text::uuid AND role = 'admin'
  )
);

-- Only admins can delete users
CREATE POLICY "Admins can delete users"
ON public.users FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()::text::uuid AND role = 'admin'
  )
);

-- Insert default admin user (username: admin, PIN: 7777)
INSERT INTO public.users (username, pin, role, full_name)
VALUES ('admin', '7777', 'admin', 'Administrator');

-- Add DMT progress fields and BOM to tasks table
ALTER TABLE public.tasks
ADD COLUMN design_progress INTEGER DEFAULT 0 CHECK (design_progress >= 0 AND design_progress <= 100),
ADD COLUMN manufacture_progress INTEGER DEFAULT 0 CHECK (manufacture_progress >= 0 AND manufacture_progress <= 100),
ADD COLUMN test_progress INTEGER DEFAULT 0 CHECK (test_progress >= 0 AND test_progress <= 100),
ADD COLUMN parts_bom JSONB DEFAULT '[]'::jsonb;

-- Update the updated_at trigger for users table
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate task progress from subtasks
CREATE OR REPLACE FUNCTION calculate_task_progress(task_id UUID)
RETURNS INTEGER AS $$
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
$$ LANGUAGE plpgsql;

-- Trigger to auto-update parent task progress when subtasks change
CREATE OR REPLACE FUNCTION update_parent_progress()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    UPDATE tasks
    SET progress = calculate_task_progress(NEW.parent_id)
    WHERE id = NEW.parent_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER task_progress_update
  AFTER INSERT OR UPDATE OF progress ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_parent_progress();