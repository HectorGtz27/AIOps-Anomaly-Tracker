-- Migration: Create user_dashboard_charts table
-- This table stores AI-generated charts that users add to their dashboard

CREATE TABLE IF NOT EXISTS user_dashboard_charts (
    chart_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    chart_type VARCHAR(50) NOT NULL, -- 'bar', 'line', 'pie', 'radial'
    sql_query TEXT NOT NULL, -- SQL query to execute for dynamic chart data
    chart_metadata JSONB, -- Chart metadata (title, description, etc.) for rendering
    position INTEGER DEFAULT 0, -- Optional: for ordering charts
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_dashboard_charts_user_id ON user_dashboard_charts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_dashboard_charts_created_at ON user_dashboard_charts(created_at);

-- Create a function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_user_dashboard_charts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER trigger_update_user_dashboard_charts_updated_at
    BEFORE UPDATE ON user_dashboard_charts
    FOR EACH ROW
    EXECUTE FUNCTION update_user_dashboard_charts_updated_at();

