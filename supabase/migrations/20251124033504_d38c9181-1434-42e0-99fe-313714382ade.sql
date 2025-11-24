-- Create app_role enum if it doesn't exist already
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create user_roles table for proper role management (security best practice)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (user_id = auth.uid()::uuid OR public.has_role(auth.uid()::uuid, 'admin'));

CREATE POLICY "Admins can insert roles"
ON public.user_roles
FOR INSERT
WITH CHECK (public.has_role(auth.uid()::uuid, 'admin'));

CREATE POLICY "Admins can update roles"
ON public.user_roles
FOR UPDATE
USING (public.has_role(auth.uid()::uuid, 'admin'));

CREATE POLICY "Admins can delete roles"
ON public.user_roles
FOR DELETE
USING (public.has_role(auth.uid()::uuid, 'admin'));

-- Update users table structure
ALTER TABLE public.users 
  ADD COLUMN IF NOT EXISTS emp_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS password TEXT,
  ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT now();

-- Migrate existing usernames to emp_id
UPDATE public.users SET emp_id = username WHERE emp_id IS NULL;

-- Make emp_id NOT NULL after migration
ALTER TABLE public.users ALTER COLUMN emp_id SET NOT NULL;

-- Migrate existing roles to user_roles table
INSERT INTO public.user_roles (user_id, role)
SELECT id, role FROM public.users
ON CONFLICT (user_id, role) DO NOTHING;

-- Update users table RLS policies to use has_role function
DROP POLICY IF EXISTS "Admins can delete users" ON public.users;
DROP POLICY IF EXISTS "Admins can insert users" ON public.users;
DROP POLICY IF EXISTS "Admins can update users" ON public.users;

CREATE POLICY "Admins can delete users"
ON public.users
FOR DELETE
USING (public.has_role(auth.uid()::uuid, 'admin'));

CREATE POLICY "Admins can insert users"
ON public.users
FOR INSERT
WITH CHECK (public.has_role(auth.uid()::uuid, 'admin'));

CREATE POLICY "Admins can update users"
ON public.users
FOR UPDATE
USING (public.has_role(auth.uid()::uuid, 'admin'));

-- Create function to update password_changed_at
CREATE OR REPLACE FUNCTION public.update_password_changed_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.password IS DISTINCT FROM OLD.password THEN
    NEW.password_changed_at = now();
  END IF;
  RETURN NEW;
END;
$$;

-- Create trigger for password changes
DROP TRIGGER IF EXISTS update_password_changed_at_trigger ON public.users;
CREATE TRIGGER update_password_changed_at_trigger
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.update_password_changed_at();