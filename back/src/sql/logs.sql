CREATE TABLE IF NOT EXISTS logs (
    row_key VARCHAR(255) PRIMARY KEY,
    partition_key VARCHAR(255),
    timestamp TIMESTAMP WITH TIME ZONE,
    event_type VARCHAR(100),
    value NUMERIC,
    metric_name VARCHAR(255),
    description BIGINT,
    server_name VARCHAR(255),
    client_name VARCHAR(255),
    anomaly INTEGER,
    status INTEGER,
    importance NUMERIC,
    created_at TIMESTAMP WITH TIME ZONE,
    unix_timestamp BIGINT
);


