-- Post-mortem table to store post-mortem reports for incidents
CREATE TABLE IF NOT EXISTS postmortem (
    postmortem_id SERIAL PRIMARY KEY,
    incident_id INTEGER NOT NULL REFERENCES incident(incident_id) ON DELETE CASCADE,
    created_by INTEGER NOT NULL REFERENCES users(user_id),
    content JSONB NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_postmortem_incident_id ON postmortem(incident_id);
CREATE INDEX IF NOT EXISTS idx_postmortem_created_by ON postmortem(created_by);
CREATE INDEX IF NOT EXISTS idx_postmortem_created_at ON postmortem(created_at);