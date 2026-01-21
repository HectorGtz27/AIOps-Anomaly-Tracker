-- AIOps Database Schema for Firebase Authentication
-- Run this script to create the necessary tables for user authentication

-- Users table to store Firebase user information
CREATE TABLE IF NOT EXISTS users (
    user_id SERIAL PRIMARY KEY,
    firebase_uid VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    created_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL
);

-- User sessions table removed - using stateless JWT authentication

-- User roles table for role-based access control
CREATE TABLE IF NOT EXISTS user_roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    permissions JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User role assignments
CREATE TABLE IF NOT EXISTS user_role_assignments (
    assignment_id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    role_id INTEGER REFERENCES user_roles(role_id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_by INTEGER REFERENCES users(user_id),
    is_active BOOLEAN DEFAULT TRUE,
    UNIQUE(user_id, role_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_firebase_uid ON users(firebase_uid);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
-- Session indexes removed - using stateless JWT authentication
CREATE INDEX IF NOT EXISTS idx_role_assignments_user_id ON user_role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_role_id ON user_role_assignments(role_id);

-- Insert default roles
INSERT INTO user_roles (role_name, description, permissions) VALUES 
('administrator', 'System Administrator', '{"incidents": ["read", "write", "delete", "resolve", "escalate"], "dashboard": ["read", "write"], "users": ["read", "write", "delete"], "agents": ["read", "write", "execute"], "system": ["read", "write", "configure"]}'),
('analista', 'Analyst User', '{"incidents": ["read", "escalate"], "dashboard": ["read"]}')
ON CONFLICT (role_name) DO NOTHING;

-- Session cleanup function removed - using stateless JWT authentication

-- Create a function to get user permissions
CREATE OR REPLACE FUNCTION get_user_permissions(p_user_id INTEGER)
RETURNS JSONB AS $$
DECLARE
    user_permissions JSONB := '{}';
    role_permissions JSONB;
BEGIN
    -- Aggregate permissions from all user roles
    SELECT COALESCE(jsonb_object_agg(role_name, permissions), '{}')
    INTO user_permissions
    FROM user_roles ur
    JOIN user_role_assignments ura ON ur.role_id = ura.role_id
    WHERE ura.user_id = p_user_id AND ura.is_active = TRUE;
    
    RETURN user_permissions;
END;
$$ LANGUAGE plpgsql;

-- Create a view for user information with roles
CREATE OR REPLACE VIEW user_info_with_roles AS
SELECT 
    u.user_id,
    u.firebase_uid,
    u.email,
    u.created_at,
    u.last_login,
    u.is_active,
    u.created_by,
    COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'role_id', ur.role_id,
                'role_name', ur.role_name,
                'description', ur.description,
                'assigned_at', ura.assigned_at
            )
        ) FILTER (WHERE ur.role_id IS NOT NULL),
        '[]'::jsonb
    ) as roles
FROM users u
LEFT JOIN user_role_assignments ura ON u.user_id = ura.user_id AND ura.is_active = TRUE
LEFT JOIN user_roles ur ON ura.role_id = ur.role_id
GROUP BY u.user_id, u.firebase_uid, u.email, u.created_at, u.last_login, u.is_active, u.created_by;

-- User dashboard charts table for persisting AI-generated charts
-- Run migrations/create_user_dashboard_charts.sql for full table creation
-- This table stores charts that users add to their dashboard
CREATE TABLE IF NOT EXISTS user_dashboard_charts (
    chart_id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    chart_type VARCHAR(50) NOT NULL,
    sql_query TEXT NOT NULL, -- SQL query to execute for dynamic chart data
    chart_metadata JSONB, -- Chart metadata (title, description, etc.) for rendering
    position INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_dashboard_charts_user_id ON user_dashboard_charts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_dashboard_charts_created_at ON user_dashboard_charts(created_at);