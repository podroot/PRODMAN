-- =====================================================
-- COMPLETE DATABASE SETUP FOR NEW SUPABASE PROJECT
-- Run this script in the Supabase SQL Editor
-- This creates all tables, functions, triggers, and policies in the correct order
-- =====================================================

-- =====================================================
-- STEP 1: CREATE HELPER FUNCTIONS
-- =====================================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- STEP 2: CREATE ENUMS
-- =====================================================

-- Create app_role enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- STEP 3: CREATE TEAMS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#3B82F6',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security on teams
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

-- Create policies for teams (public access)
DROP POLICY IF EXISTS "Anyone can view teams" ON public.teams;
CREATE POLICY "Anyone can view teams"
  ON public.teams FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Anyone can insert teams" ON public.teams;
CREATE POLICY "Anyone can insert teams"
  ON public.teams FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update teams" ON public.teams;
CREATE POLICY "Anyone can update teams"
  ON public.teams FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "Anyone can delete teams" ON public.teams;
CREATE POLICY "Anyone can delete teams"
  ON public.teams FOR DELETE
  USING (true);

-- =====================================================
-- STEP 4: CREATE USERS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  pin TEXT NOT NULL CHECK (LENGTH(pin) = 4 AND pin ~ '^[0-9]{4}$'), -- Exactly 4 digits
  role app_role NOT NULL DEFAULT 'user',
  full_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add PIN constraint to users table if it doesn't have it
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'users_pin_check'
  ) THEN
    ALTER TABLE public.users 
    ADD CONSTRAINT users_pin_check 
    CHECK (LENGTH(pin) = 4 AND pin ~ '^[0-9]{4}$');
  END IF;
END $$;

-- Enable Row Level Security on users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create policies for users
DROP POLICY IF EXISTS "Users can view all users" ON public.users;
CREATE POLICY "Users can view all users"
  ON public.users FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Anyone can insert users" ON public.users;
CREATE POLICY "Anyone can insert users"
  ON public.users FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update users" ON public.users;
CREATE POLICY "Anyone can update users"
  ON public.users FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "Anyone can delete users" ON public.users;
CREATE POLICY "Anyone can delete users"
  ON public.users FOR DELETE
  USING (true);

-- Ensure updated_at trigger exists for users table
DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default admin user if it doesn't exist (username: admin, PIN: 7777)
INSERT INTO public.users (username, pin, role, full_name)
SELECT 'admin', '7777', 'admin', 'Administrator'
WHERE NOT EXISTS (
  SELECT 1 FROM public.users WHERE username = 'admin'
);

-- =====================================================
-- STEP 5: CREATE PROJECTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Task-related columns (similar to tasks table)
  task_id INTEGER UNIQUE,
  task_name TEXT,
  task_position INTEGER NOT NULL DEFAULT 0, -- Always 0 for projects
  parent_task TEXT, -- NULL for projects
  team_name TEXT,
  task_assignee TEXT,
  is_milestone BOOLEAN NOT NULL DEFAULT FALSE,
  start_date DATE,
  end_date DATE,
  design_progress NUMERIC(5,2) DEFAULT 0 CHECK (design_progress >= 0 AND design_progress <= 100),
  manufacturing_progress NUMERIC(5,2) DEFAULT 0 CHECK (manufacturing_progress >= 0 AND manufacturing_progress <= 100),
  testing_progress NUMERIC(5,2) DEFAULT 0 CHECK (testing_progress >= 0 AND testing_progress <= 100)
);

-- Create indexes on projects
CREATE INDEX IF NOT EXISTS idx_projects_task_id ON public.projects(task_id);
CREATE INDEX IF NOT EXISTS idx_projects_task_position ON public.projects(task_position);

-- Function to generate 4-digit random task_id for projects
-- Note: This function will be updated after tasks table is created to check both tables
CREATE OR REPLACE FUNCTION generate_project_task_id()
RETURNS TRIGGER AS $$
DECLARE
  new_task_id INTEGER;
  exists_check INTEGER;
BEGIN
  -- Generate a random 4-digit number (1000-9999)
  LOOP
    new_task_id := FLOOR(RANDOM() * 9000) + 1000;
    -- Check if this task_id already exists in projects
    SELECT COUNT(*) INTO exists_check
    FROM public.projects
    WHERE task_id = new_task_id;
    -- If it doesn't exist, use it
    EXIT WHEN exists_check = 0;
  END LOOP;
  
  NEW.task_id := new_task_id;
  NEW.task_name := COALESCE(NEW.task_name, NEW.name);
  NEW.task_position := 0; -- Always 0 for projects
  NEW.parent_task := NULL; -- Always NULL for projects
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to generate task_id before insert on projects
DROP TRIGGER IF EXISTS trigger_generate_project_task_id ON public.projects;
CREATE TRIGGER trigger_generate_project_task_id
  BEFORE INSERT ON public.projects
  FOR EACH ROW
  WHEN (NEW.task_id IS NULL)
  EXECUTE FUNCTION generate_project_task_id();

-- Trigger to update updated_at on projects
DROP TRIGGER IF EXISTS update_projects_updated_at ON public.projects;
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Note: Project progress calculation functions will be created after tasks table exists

-- Enable Row Level Security on projects
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Create policies for projects
DROP POLICY IF EXISTS "Allow public read access on projects" ON public.projects;
CREATE POLICY "Allow public read access on projects"
  ON public.projects FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public insert access on projects" ON public.projects;
CREATE POLICY "Allow public insert access on projects"
  ON public.projects FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update access on projects" ON public.projects;
CREATE POLICY "Allow public update access on projects"
  ON public.projects FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "Allow public delete access on projects" ON public.projects;
CREATE POLICY "Allow public delete access on projects"
  ON public.projects FOR DELETE
  USING (true);

-- =====================================================
-- STEP 6: CREATE TASKS TABLE
-- =====================================================

-- Drop existing tasks table if it exists (for fresh setup)
DROP TABLE IF EXISTS public.tasks CASCADE;

-- Create new tasks table with all required columns
CREATE TABLE public.tasks (
  -- Basic Task Information (Columns 1-5)
  task_id INTEGER UNIQUE,
  task_name TEXT NOT NULL,
  task_position INTEGER NOT NULL DEFAULT 0,
  parent_task TEXT,
  description TEXT,
  
  -- Team and Assignee (Columns 6-7)
  team_name TEXT,
  task_assignee TEXT,
  
  -- Milestone and Dates (Columns 8-10)
  is_milestone BOOLEAN NOT NULL DEFAULT FALSE,
  start_date DATE,
  end_date DATE,
  
  -- Timestamps (Columns 11-12)
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  
  -- Progress Tracking (Columns 13-15)
  design_progress NUMERIC(5,2) DEFAULT 0 CHECK (design_progress >= 0 AND design_progress <= 100),
  manufacturing_progress NUMERIC(5,2) DEFAULT 0 CHECK (manufacturing_progress >= 0 AND manufacturing_progress <= 100),
  testing_progress NUMERIC(5,2) DEFAULT 0 CHECK (testing_progress >= 0 AND testing_progress <= 100),
  
  -- Project and Parent References (Columns 16-17)
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
  
  -- Design Level Tags (Columns 18) - 4 columns
  des_l1 TEXT,
  des_l2 TEXT,
  des_l3 TEXT,
  des_l4 TEXT,
  
  -- Manufacturing Level Tags (Columns 19) - 5 columns
  mes_l1 TEXT,
  mes_l2 TEXT,
  mes_l3 TEXT,
  mes_l4 TEXT,
  mes_l5 TEXT,
  
  -- Testing Level Tags (Columns 20) - 4 columns
  tes_l1 TEXT,
  tes_l2 TEXT,
  tes_l3 TEXT,
  tes_l4 TEXT,
  
  -- Design Stages 1-15 (Columns 21)
  des_stage_1 TEXT, des_stage_2 TEXT, des_stage_3 TEXT, des_stage_4 TEXT, des_stage_5 TEXT,
  des_stage_6 TEXT, des_stage_7 TEXT, des_stage_8 TEXT, des_stage_9 TEXT, des_stage_10 TEXT,
  des_stage_11 TEXT, des_stage_12 TEXT, des_stage_13 TEXT, des_stage_14 TEXT, des_stage_15 TEXT,
  
  -- Design Stage Teams 1-15 (Columns 22)
  des_stage_1_team TEXT, des_stage_2_team TEXT, des_stage_3_team TEXT, des_stage_4_team TEXT, des_stage_5_team TEXT,
  des_stage_6_team TEXT, des_stage_7_team TEXT, des_stage_8_team TEXT, des_stage_9_team TEXT, des_stage_10_team TEXT,
  des_stage_11_team TEXT, des_stage_12_team TEXT, des_stage_13_team TEXT, des_stage_14_team TEXT, des_stage_15_team TEXT,
  
  -- Design Stage Assignees 1-15 (Columns 23)
  des_stage_1_assignee TEXT, des_stage_2_assignee TEXT, des_stage_3_assignee TEXT, des_stage_4_assignee TEXT, des_stage_5_assignee TEXT,
  des_stage_6_assignee TEXT, des_stage_7_assignee TEXT, des_stage_8_assignee TEXT, des_stage_9_assignee TEXT, des_stage_10_assignee TEXT,
  des_stage_11_assignee TEXT, des_stage_12_assignee TEXT, des_stage_13_assignee TEXT, des_stage_14_assignee TEXT, des_stage_15_assignee TEXT,
  
  -- Design Stage Updates 1-15 (Columns 24)
  des_stage_1_update BOOLEAN DEFAULT FALSE, des_stage_2_update BOOLEAN DEFAULT FALSE, des_stage_3_update BOOLEAN DEFAULT FALSE,
  des_stage_4_update BOOLEAN DEFAULT FALSE, des_stage_5_update BOOLEAN DEFAULT FALSE, des_stage_6_update BOOLEAN DEFAULT FALSE,
  des_stage_7_update BOOLEAN DEFAULT FALSE, des_stage_8_update BOOLEAN DEFAULT FALSE, des_stage_9_update BOOLEAN DEFAULT FALSE,
  des_stage_10_update BOOLEAN DEFAULT FALSE, des_stage_11_update BOOLEAN DEFAULT FALSE, des_stage_12_update BOOLEAN DEFAULT FALSE,
  des_stage_13_update BOOLEAN DEFAULT FALSE, des_stage_14_update BOOLEAN DEFAULT FALSE, des_stage_15_update BOOLEAN DEFAULT FALSE,
  
  -- Manufacturing Stages 1-15 (Columns 25)
  mes_stage_1 TEXT, mes_stage_2 TEXT, mes_stage_3 TEXT, mes_stage_4 TEXT, mes_stage_5 TEXT,
  mes_stage_6 TEXT, mes_stage_7 TEXT, mes_stage_8 TEXT, mes_stage_9 TEXT, mes_stage_10 TEXT,
  mes_stage_11 TEXT, mes_stage_12 TEXT, mes_stage_13 TEXT, mes_stage_14 TEXT, mes_stage_15 TEXT,
  
  -- Manufacturing Stage Teams 1-15 (Columns 26)
  mes_stage_1_team TEXT, mes_stage_2_team TEXT, mes_stage_3_team TEXT, mes_stage_4_team TEXT, mes_stage_5_team TEXT,
  mes_stage_6_team TEXT, mes_stage_7_team TEXT, mes_stage_8_team TEXT, mes_stage_9_team TEXT, mes_stage_10_team TEXT,
  mes_stage_11_team TEXT, mes_stage_12_team TEXT, mes_stage_13_team TEXT, mes_stage_14_team TEXT, mes_stage_15_team TEXT,
  
  -- Manufacturing Stage Assignees 1-15 (Columns 27)
  mes_stage_1_assignee TEXT, mes_stage_2_assignee TEXT, mes_stage_3_assignee TEXT, mes_stage_4_assignee TEXT, mes_stage_5_assignee TEXT,
  mes_stage_6_assignee TEXT, mes_stage_7_assignee TEXT, mes_stage_8_assignee TEXT, mes_stage_9_assignee TEXT, mes_stage_10_assignee TEXT,
  mes_stage_11_assignee TEXT, mes_stage_12_assignee TEXT, mes_stage_13_assignee TEXT, mes_stage_14_assignee TEXT, mes_stage_15_assignee TEXT,
  
  -- Manufacturing Stage Updates 1-15 (Columns 28)
  mes_stage_1_update BOOLEAN DEFAULT FALSE, mes_stage_2_update BOOLEAN DEFAULT FALSE, mes_stage_3_update BOOLEAN DEFAULT FALSE,
  mes_stage_4_update BOOLEAN DEFAULT FALSE, mes_stage_5_update BOOLEAN DEFAULT FALSE, mes_stage_6_update BOOLEAN DEFAULT FALSE,
  mes_stage_7_update BOOLEAN DEFAULT FALSE, mes_stage_8_update BOOLEAN DEFAULT FALSE, mes_stage_9_update BOOLEAN DEFAULT FALSE,
  mes_stage_10_update BOOLEAN DEFAULT FALSE, mes_stage_11_update BOOLEAN DEFAULT FALSE, mes_stage_12_update BOOLEAN DEFAULT FALSE,
  mes_stage_13_update BOOLEAN DEFAULT FALSE, mes_stage_14_update BOOLEAN DEFAULT FALSE, mes_stage_15_update BOOLEAN DEFAULT FALSE,
  
  -- Testing Stages 1-15 (Columns 29)
  tes_stage_1 TEXT, tes_stage_2 TEXT, tes_stage_3 TEXT, tes_stage_4 TEXT, tes_stage_5 TEXT,
  tes_stage_6 TEXT, tes_stage_7 TEXT, tes_stage_8 TEXT, tes_stage_9 TEXT, tes_stage_10 TEXT,
  tes_stage_11 TEXT, tes_stage_12 TEXT, tes_stage_13 TEXT, tes_stage_14 TEXT, tes_stage_15 TEXT,
  
  -- Testing Stage Teams 1-15 (Columns 30)
  tes_stage_1_team TEXT, tes_stage_2_team TEXT, tes_stage_3_team TEXT, tes_stage_4_team TEXT, tes_stage_5_team TEXT,
  tes_stage_6_team TEXT, tes_stage_7_team TEXT, tes_stage_8_team TEXT, tes_stage_9_team TEXT, tes_stage_10_team TEXT,
  tes_stage_11_team TEXT, tes_stage_12_team TEXT, tes_stage_13_team TEXT, tes_stage_14_team TEXT, tes_stage_15_team TEXT,
  
  -- Testing Stage Assignees 1-15 (Columns 31)
  tes_stage_1_assignee TEXT, tes_stage_2_assignee TEXT, tes_stage_3_assignee TEXT, tes_stage_4_assignee TEXT, tes_stage_5_assignee TEXT,
  tes_stage_6_assignee TEXT, tes_stage_7_assignee TEXT, tes_stage_8_assignee TEXT, tes_stage_9_assignee TEXT, tes_stage_10_assignee TEXT,
  tes_stage_11_assignee TEXT, tes_stage_12_assignee TEXT, tes_stage_13_assignee TEXT, tes_stage_14_assignee TEXT, tes_stage_15_assignee TEXT,
  
  -- Testing Stage Updates 1-15 (Columns 32)
  tes_stage_1_update BOOLEAN DEFAULT FALSE, tes_stage_2_update BOOLEAN DEFAULT FALSE, tes_stage_3_update BOOLEAN DEFAULT FALSE,
  tes_stage_4_update BOOLEAN DEFAULT FALSE, tes_stage_5_update BOOLEAN DEFAULT FALSE, tes_stage_6_update BOOLEAN DEFAULT FALSE,
  tes_stage_7_update BOOLEAN DEFAULT FALSE, tes_stage_8_update BOOLEAN DEFAULT FALSE, tes_stage_9_update BOOLEAN DEFAULT FALSE,
  tes_stage_10_update BOOLEAN DEFAULT FALSE, tes_stage_11_update BOOLEAN DEFAULT FALSE, tes_stage_12_update BOOLEAN DEFAULT FALSE,
  tes_stage_13_update BOOLEAN DEFAULT FALSE, tes_stage_14_update BOOLEAN DEFAULT FALSE, tes_stage_15_update BOOLEAN DEFAULT FALSE,
  
  -- Part Summary Information (Columns 33-38)
  part_no TEXT,
  drawing_no TEXT,
  no_of_items INTEGER,
  vendor_name TEXT,
  material TEXT,
  inventory TEXT,
  
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()
);

-- Create indexes on tasks
CREATE UNIQUE INDEX idx_tasks_task_id ON public.tasks(task_id);
CREATE INDEX idx_tasks_position ON public.tasks(task_position);
CREATE INDEX idx_tasks_parent_task ON public.tasks(parent_task);
CREATE INDEX idx_tasks_project_id ON public.tasks(project_id);
CREATE INDEX idx_tasks_parent_id ON public.tasks(parent_id);

-- Function to generate 4-digit random task_id
-- Checks both tasks and projects tables
CREATE OR REPLACE FUNCTION generate_task_id()
RETURNS TRIGGER AS $$
DECLARE
  new_task_id INTEGER;
  exists_check INTEGER;
BEGIN
  LOOP
    new_task_id := FLOOR(RANDOM() * 9000) + 1000;
    SELECT COUNT(*) INTO exists_check
    FROM (
      SELECT task_id FROM public.tasks WHERE task_id = new_task_id
      UNION ALL
      SELECT task_id FROM public.projects WHERE task_id = new_task_id
    ) AS combined;
    EXIT WHEN exists_check = 0;
  END LOOP;
  
  NEW.task_id := new_task_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Update the project task_id function to also check tasks table (now that it exists)
CREATE OR REPLACE FUNCTION generate_project_task_id()
RETURNS TRIGGER AS $$
DECLARE
  new_task_id INTEGER;
  exists_check INTEGER;
BEGIN
  -- Generate a random 4-digit number (1000-9999)
  LOOP
    new_task_id := FLOOR(RANDOM() * 9000) + 1000;
    -- Check if this task_id already exists in projects or tasks
    SELECT COUNT(*) INTO exists_check
    FROM (
      SELECT task_id FROM public.projects WHERE task_id = new_task_id
      UNION ALL
      SELECT task_id FROM public.tasks WHERE task_id = new_task_id
    ) AS combined;
    -- If it doesn't exist, use it
    EXIT WHEN exists_check = 0;
  END LOOP;
  
  NEW.task_id := new_task_id;
  NEW.task_name := COALESCE(NEW.task_name, NEW.name);
  NEW.task_position := 0; -- Always 0 for projects
  NEW.parent_task := NULL; -- Always NULL for projects
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to generate task_id before insert
DROP TRIGGER IF EXISTS trigger_generate_task_id ON public.tasks;
CREATE TRIGGER trigger_generate_task_id
  BEFORE INSERT ON public.tasks
  FOR EACH ROW
  WHEN (NEW.task_id IS NULL)
  EXECUTE FUNCTION generate_task_id();

-- Trigger to update updated_at on tasks
DROP TRIGGER IF EXISTS update_tasks_updated_at ON public.tasks;
CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to calculate design progress (15 stages)
CREATE OR REPLACE FUNCTION calculate_design_progress()
RETURNS TRIGGER AS $$
DECLARE
  finished_count INTEGER := 0;
  total_stages INTEGER := 15;
BEGIN
  finished_count := 
    CASE WHEN NEW.des_stage_1_update = TRUE AND NEW.des_stage_1 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_2_update = TRUE AND NEW.des_stage_2 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_3_update = TRUE AND NEW.des_stage_3 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_4_update = TRUE AND NEW.des_stage_4 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_5_update = TRUE AND NEW.des_stage_5 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_6_update = TRUE AND NEW.des_stage_6 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_7_update = TRUE AND NEW.des_stage_7 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_8_update = TRUE AND NEW.des_stage_8 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_9_update = TRUE AND NEW.des_stage_9 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_10_update = TRUE AND NEW.des_stage_10 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_11_update = TRUE AND NEW.des_stage_11 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_12_update = TRUE AND NEW.des_stage_12 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_13_update = TRUE AND NEW.des_stage_13 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_14_update = TRUE AND NEW.des_stage_14 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.des_stage_15_update = TRUE AND NEW.des_stage_15 IS NOT NULL THEN 1 ELSE 0 END;
  
  NEW.design_progress := (finished_count::NUMERIC / total_stages::NUMERIC) * 100;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate manufacturing progress (15 stages)
CREATE OR REPLACE FUNCTION calculate_manufacturing_progress()
RETURNS TRIGGER AS $$
DECLARE
  finished_count INTEGER := 0;
  total_stages INTEGER := 15;
BEGIN
  finished_count := 
    CASE WHEN NEW.mes_stage_1_update = TRUE AND NEW.mes_stage_1 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_2_update = TRUE AND NEW.mes_stage_2 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_3_update = TRUE AND NEW.mes_stage_3 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_4_update = TRUE AND NEW.mes_stage_4 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_5_update = TRUE AND NEW.mes_stage_5 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_6_update = TRUE AND NEW.mes_stage_6 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_7_update = TRUE AND NEW.mes_stage_7 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_8_update = TRUE AND NEW.mes_stage_8 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_9_update = TRUE AND NEW.mes_stage_9 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_10_update = TRUE AND NEW.mes_stage_10 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_11_update = TRUE AND NEW.mes_stage_11 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_12_update = TRUE AND NEW.mes_stage_12 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_13_update = TRUE AND NEW.mes_stage_13 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_14_update = TRUE AND NEW.mes_stage_14 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.mes_stage_15_update = TRUE AND NEW.mes_stage_15 IS NOT NULL THEN 1 ELSE 0 END;
  
  NEW.manufacturing_progress := (finished_count::NUMERIC / total_stages::NUMERIC) * 100;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate testing progress (15 stages)
CREATE OR REPLACE FUNCTION calculate_testing_progress()
RETURNS TRIGGER AS $$
DECLARE
  finished_count INTEGER := 0;
  total_stages INTEGER := 15;
BEGIN
  finished_count := 
    CASE WHEN NEW.tes_stage_1_update = TRUE AND NEW.tes_stage_1 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_2_update = TRUE AND NEW.tes_stage_2 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_3_update = TRUE AND NEW.tes_stage_3 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_4_update = TRUE AND NEW.tes_stage_4 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_5_update = TRUE AND NEW.tes_stage_5 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_6_update = TRUE AND NEW.tes_stage_6 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_7_update = TRUE AND NEW.tes_stage_7 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_8_update = TRUE AND NEW.tes_stage_8 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_9_update = TRUE AND NEW.tes_stage_9 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_10_update = TRUE AND NEW.tes_stage_10 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_11_update = TRUE AND NEW.tes_stage_11 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_12_update = TRUE AND NEW.tes_stage_12 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_13_update = TRUE AND NEW.tes_stage_13 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_14_update = TRUE AND NEW.tes_stage_14 IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN NEW.tes_stage_15_update = TRUE AND NEW.tes_stage_15 IS NOT NULL THEN 1 ELSE 0 END;
  
  NEW.testing_progress := (finished_count::NUMERIC / total_stages::NUMERIC) * 100;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to calculate progress on insert and update
DROP TRIGGER IF EXISTS trigger_calculate_design_progress ON public.tasks;
CREATE TRIGGER trigger_calculate_design_progress
  BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION calculate_design_progress();

DROP TRIGGER IF EXISTS trigger_calculate_manufacturing_progress ON public.tasks;
CREATE TRIGGER trigger_calculate_manufacturing_progress
  BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION calculate_manufacturing_progress();

DROP TRIGGER IF EXISTS trigger_calculate_testing_progress ON public.tasks;
CREATE TRIGGER trigger_calculate_testing_progress
  BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION calculate_testing_progress();

-- Enable Row Level Security on tasks
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Create policies for tasks
DROP POLICY IF EXISTS "Allow public read access on tasks" ON public.tasks;
CREATE POLICY "Allow public read access on tasks"
  ON public.tasks FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public insert access on tasks" ON public.tasks;
CREATE POLICY "Allow public insert access on tasks"
  ON public.tasks FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update access on tasks" ON public.tasks;
CREATE POLICY "Allow public update access on tasks"
  ON public.tasks FOR UPDATE
  USING (true);

DROP POLICY IF EXISTS "Allow public delete access on tasks" ON public.tasks;
CREATE POLICY "Allow public delete access on tasks"
  ON public.tasks FOR DELETE
  USING (true);

-- =====================================================
-- STEP 7: CREATE PROJECT PROGRESS FUNCTIONS (after tasks table exists)
-- =====================================================

-- Function to calculate project design progress (average of all tasks/subtasks)
CREATE OR REPLACE FUNCTION calculate_project_design_progress(project_uuid UUID)
RETURNS NUMERIC AS $$
DECLARE
  avg_progress NUMERIC;
BEGIN
  SELECT COALESCE(AVG(design_progress), 0) INTO avg_progress
  FROM public.tasks
  WHERE project_id = project_uuid OR parent_task = (SELECT task_name FROM public.projects WHERE id = project_uuid);
  
  RETURN COALESCE(avg_progress, 0);
END;
$$ LANGUAGE plpgsql;

-- Function to calculate project manufacturing progress
CREATE OR REPLACE FUNCTION calculate_project_manufacturing_progress(project_uuid UUID)
RETURNS NUMERIC AS $$
DECLARE
  avg_progress NUMERIC;
BEGIN
  SELECT COALESCE(AVG(manufacturing_progress), 0) INTO avg_progress
  FROM public.tasks
  WHERE project_id = project_uuid OR parent_task = (SELECT task_name FROM public.projects WHERE id = project_uuid);
  
  RETURN COALESCE(avg_progress, 0);
END;
$$ LANGUAGE plpgsql;

-- Function to calculate project testing progress
CREATE OR REPLACE FUNCTION calculate_project_testing_progress(project_uuid UUID)
RETURNS NUMERIC AS $$
DECLARE
  avg_progress NUMERIC;
BEGIN
  SELECT COALESCE(AVG(testing_progress), 0) INTO avg_progress
  FROM public.tasks
  WHERE project_id = project_uuid OR parent_task = (SELECT task_name FROM public.projects WHERE id = project_uuid);
  
  RETURN COALESCE(avg_progress, 0);
END;
$$ LANGUAGE plpgsql;

-- Trigger function to update project progress when tasks change
CREATE OR REPLACE FUNCTION update_project_progress_from_tasks()
RETURNS TRIGGER AS $$
DECLARE
  proj_uuid UUID;
BEGIN
  -- Get project UUID from the task
  IF NEW.project_id IS NOT NULL THEN
    proj_uuid := NEW.project_id;
  ELSIF NEW.parent_task IS NOT NULL THEN
    SELECT id INTO proj_uuid FROM public.projects WHERE task_name = NEW.parent_task;
  END IF;
  
  -- Update project progress if project found
  IF proj_uuid IS NOT NULL THEN
    UPDATE public.projects
    SET 
      design_progress = calculate_project_design_progress(proj_uuid),
      manufacturing_progress = calculate_project_manufacturing_progress(proj_uuid),
      testing_progress = calculate_project_testing_progress(proj_uuid)
    WHERE id = proj_uuid;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update project progress when tasks are inserted/updated
DROP TRIGGER IF EXISTS trigger_update_project_progress ON public.tasks;
CREATE TRIGGER trigger_update_project_progress
  AFTER INSERT OR UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_project_progress_from_tasks();

-- Add comments for documentation
COMMENT ON TABLE public.teams IS 'Teams table for organizing users and tasks';
COMMENT ON TABLE public.users IS 'Users table with username and 4-digit PIN authentication';
COMMENT ON TABLE public.projects IS 'Projects table - projects have task_position = 0 and appear as head task';
COMMENT ON TABLE public.tasks IS 'Tasks table with 15 stages for Design, Manufacturing, and Testing';
COMMENT ON COLUMN public.users.pin IS '4-digit numeric PIN (0000-9999) - exactly 4 digits required';
COMMENT ON COLUMN public.tasks.design_progress IS 'Percentage: (finished design stages / 15 total design stages) * 100';
COMMENT ON COLUMN public.tasks.manufacturing_progress IS 'Percentage: (finished manufacturing stages / 15 total manufacturing stages) * 100';
COMMENT ON COLUMN public.tasks.testing_progress IS 'Percentage: (finished testing stages / 15 total testing stages) * 100';

