-- Add ED Stage and MES Stage columns to tasks table
ALTER TABLE public.tasks
ADD COLUMN ed_stage text DEFAULT NULL,
ADD COLUMN mes_l1 text DEFAULT NULL,
ADD COLUMN mes_l2 text DEFAULT NULL,
ADD COLUMN mes_l3 text DEFAULT NULL,
ADD COLUMN mes_l4 text DEFAULT NULL;

-- Add comment for documentation
COMMENT ON COLUMN public.tasks.ed_stage IS 'ED Stage (PLM) - comma separated values like DES, SIM, TES, I-DEP';
COMMENT ON COLUMN public.tasks.mes_l1 IS 'MES Stage L1 - values like CUSTOM, COTS, COTS-CUSTOM';
COMMENT ON COLUMN public.tasks.mes_l2 IS 'MES Stage L2 - values like WA, NA, P, MA, MC, SM, 3D, PB';
COMMENT ON COLUMN public.tasks.mes_l3 IS 'MES Stage L3 - values like VE, IN';
COMMENT ON COLUMN public.tasks.mes_l4 IS 'MES Stage L4 - values like TH, --';