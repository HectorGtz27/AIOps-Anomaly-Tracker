-- 1. CREATE THE ENUM TYPE FOR STATUS
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'incident_status') THEN
        CREATE TYPE incident_status AS ENUM ('Active', 'Working On', 'Closed');
    END IF;
END$$;

-- 2. Create incident table first

CREATE TABLE IF NOT EXISTS public.incident (
    incident_id BIGSERIAL PRIMARY KEY,
    row_key VARCHAR(255) REFERENCES public.logs(row_key) ON DELETE CASCADE,
    status incident_status NOT NULL DEFAULT 'Active',
    resolved_at TIMESTAMPTZ,
    importance_level VARCHAR(20),
    has_postmortem BOOLEAN
);


-- 3. Create agent_execution table
CREATE TABLE agent_execution (
    execution_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    incident_id BIGINT REFERENCES public.incident(incident_id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(user_id),
    execution_log TEXT,
    result TEXT,
    escalated BOOLEAN NOT NULL DEFAULT FALSE,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ
);

-- 4. Add the FK after both tables exist

ALTER TABLE public.incident
ADD COLUMN resolved_by BIGINT;

ALTER TABLE public.incident
ADD CONSTRAINT fk_incident_resolved_by
FOREIGN KEY (resolved_by)
REFERENCES agent_execution(execution_id)
ON DELETE SET NULL;



