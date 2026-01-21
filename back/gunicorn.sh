#!/bin/bash

# AIOps Flask Backend - Gunicorn Startup Script
# This script starts the Flask application using Gunicorn WSGI server

# Set environment variables
export FLASK_APP=src/main.py
export FLASK_ENV=production
export PYTHONPATH="${PYTHONPATH}:$(pwd)/src"

# Database environment variables
export DB_HOST=${DB_HOST:-"localhost"}
export DB_PORT=${DB_PORT:-"5432"}
export DB_NAME=${DB_NAME:-"aiops_db"}
export DB_USER=${DB_USER:-"postgres"}
export DB_PASSWORD=${DB_PASSWORD:-"password"}
export DB_SSLMODE=${DB_SSLMODE:-"disable"}

# AI/OpenAI environment variables
export OPEN_AI_KEY=${OPEN_AI_KEY:-""}
export APP_ID=${APP_ID:-""}
export API_KEY=${API_KEY:-""}
export OPEN_AI_BASE_URL=${OPEN_AI_BASE_URL:-""}
export LOGGING_ENDPOINT=${LOGGING_ENDPOINT:-""}

# Create logs directory if it doesn't exist
mkdir -p logs

# Function to validate environment variables
validate_env() {
    echo "Validating environment variables..."
    
    # Check required DB variables
    echo "DB_HOST=$DB_HOST DB_USER=$DB_USER DB_NAME=$DB_NAME" | \
        grep -qE "DB_HOST=(localhost|[^[:space:]]+) DB_USER=[^[:space:]]+ DB_NAME=[^[:space:]]+" || {
        echo "Warning: Database environment variables may not be properly configured" | tee -a logs/startup.log
    }
    
    # Count missing critical environment variables
    missing_vars=$(env | grep -E "^(DB_HOST|DB_USER|DB_PASSWORD|OPEN_AI_KEY)=" | \
        awk -F= '{print $2}' | \
        grep -cE "^$|^localhost$|^password$" || echo "0")
    
    if [ "$missing_vars" -gt 0 ]; then
        echo "Warning: $missing_vars critical environment variable(s) may be using default values" | \
            tee -a logs/startup.log
    fi
}

# Function to check port availability
check_port() {
    local port=${1:-8000}
    echo "Checking if port $port is available..."
    
    # Use netstat/ss to check port availability
    if command -v ss >/dev/null 2>&1; then
        port_in_use=$(ss -tuln | grep -c ":$port " || echo "0")
    elif command -v netstat >/dev/null 2>&1; then
        port_in_use=$(netstat -tuln 2>/dev/null | grep -c ":$port " || echo "0")
    else
        port_in_use=$(lsof -i :$port 2>/dev/null | wc -l || echo "0")
    fi
    
    if [ "$port_in_use" -gt 0 ]; then
        echo "Warning: Port $port appears to be in use" | tee -a logs/startup.log
        # Get process info
        if command -v lsof >/dev/null 2>&1; then
            lsof -i :$port 2>/dev/null | tail -n +2 | \
                awk '{print "  Process: " $1 " (PID: " $2 ")"}' | \
                tee -a logs/startup.log
        fi
    else
        echo "Port $port is available" | tee -a logs/startup.log
    fi
}

# Function to get system info
log_system_info() {
    echo "=== System Information ===" | tee -a logs/startup.log
    
    # Get CPU info
    cpu_info=$(cat /proc/cpuinfo 2>/dev/null | grep -E "^model name" | head -1 | \
        cut -d: -f2 | sed 's/^[[:space:]]*//' || echo "Unknown")
    echo "CPU: $cpu_info" | tee -a logs/startup.log
    
    # Get memory info
    mem_total=$(free -h 2>/dev/null | grep "^Mem:" | awk '{print $2}' || echo "Unknown")
    echo "Memory: $mem_total" | tee -a logs/startup.log
    
    # Get Python version
    python_version=$(python3 --version 2>&1 | awk '{print $2}' || echo "Unknown")
    echo "Python: $python_version" | tee -a logs/startup.log
    
    # Get disk space
    disk_usage=$(df -h . 2>/dev/null | tail -1 | awk '{print $4 " available (" $5 " used)"}' || echo "Unknown")
    echo "Disk: $disk_usage" | tee -a logs/startup.log
}

# Function to setup log rotation
setup_logging() {
    # Create timestamped log file
    LOG_FILE="logs/gunicorn-$(date +%Y%m%d-%H%M%S).log"
    
    # Archive old logs (keep last 10)
    ls -t logs/gunicorn-*.log 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null
    
    echo "Logging to: $LOG_FILE" | tee -a logs/startup.log
    export GUNICORN_LOG_FILE="$LOG_FILE"
}

# Main execution
echo "=========================================" | tee logs/startup.log
echo "Starting AIOps Flask Backend with Gunicorn..." | tee -a logs/startup.log
echo "Timestamp: $(date)" | tee -a logs/startup.log
echo "=========================================" | tee -a logs/startup.log

# Validate environment
validate_env

# Check port availability
check_port 8000

# Log system information
log_system_info

# Setup logging
setup_logging

# Start Gunicorn with output piped to log file and console
echo "Starting Gunicorn server..." | tee -a logs/startup.log
echo "=========================================" | tee -a logs/startup.log

# Redirect output: stdout to log file, stderr to both log and console
# Also use tee to duplicate output to console while logging
exec gunicorn -c gunicorn.conf.py main:app 2>&1 | \
    tee -a "${GUNICORN_LOG_FILE:-logs/gunicorn.log}" | \
    grep -E "(Starting|Listening|Booting|Worker|Error|Warning|CRITICAL)" --line-buffered