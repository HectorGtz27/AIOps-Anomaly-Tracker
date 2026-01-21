-- 1. CREATE TIGGER FUNCTION TO INSERT INCIDENTS AUTOMATICALLY
CREATE OR REPLACE FUNCTION create_incident_if_anomaly()
RETURNS TRIGGER AS $$
DECLARE
    min_val NUMERIC;
    max_val NUMERIC;
    range_val NUMERIC;
    level TEXT;
BEGIN
    -- Only create an incident if anomaly = 1
    IF NEW.anomaly = 1 THEN
        -- Compute dynamic min and max importance values from logs
        SELECT MIN(importance), MAX(importance)
        INTO min_val, max_val
        FROM public.logs;

        range_val := max_val - min_val;

        -- Classify importance level dynamically
        IF NEW.importance >= max_val - (range_val / 3) THEN
            level := 'Critical';
        ELSIF NEW.importance >= min_val + (range_val / 3) THEN
            level := 'Moderate';
        ELSE
            level := 'Low';
        END IF;

        -- Insert a new incident entry linked to the log row
        INSERT INTO public.incident (row_key, status, importance_level)
        VALUES (NEW.row_key, 'Active', level);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


-- 2. CREATE THE TRIGGER ON THE LOGS TABLE
CREATE TRIGGER trg_create_incident
AFTER INSERT ON public.logs
FOR EACH ROW
EXECUTE FUNCTION create_incident_if_anomaly();


-- 3. (OPTIONAL) BACKFILL EXISTING DATA

WITH stats AS (
  SELECT MIN(importance) AS min_val, MAX(importance) AS max_val FROM public.logs
)
INSERT INTO public.incident (row_key, status, importance_level)
SELECT 
  l.row_key,
  'Active',
  CASE
    WHEN l.importance >= s.max_val - (s.max_val - s.min_val) / 3 THEN 'Critical'
    WHEN l.importance >= s.min_val + (s.max_val - s.min_val) / 3 THEN 'Moderate'
    ELSE 'Low'
  END AS importance_level
FROM public.logs l
CROSS JOIN stats s
WHERE l.anomaly = 1
  AND l.row_key NOT IN (SELECT row_key FROM public.incident);
