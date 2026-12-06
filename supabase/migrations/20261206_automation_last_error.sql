-- Plain-English failure reasons on the Automation Studio workflow card need
-- the last error string, not just a status flag.
ALTER TABLE public.automation_workflows ADD COLUMN IF NOT EXISTS last_error text;
