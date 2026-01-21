#!/usr/bin/env python3
"""
AIOps Incident Management API - Enhanced Main Application
Combines core Flask app with robust startup features.
"""

import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_limiter.errors import RateLimitExceeded
from dotenv import load_dotenv
from routes import all_blueprints
from config.postgre import _initialize_connection_pool, close_all_connections

load_dotenv()

app = Flask(__name__)

# Rate Limiting Configuration
# Uses in-memory storage 
limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://",
    headers_enabled=True,
    strategy="fixed-window"
)

# CORS Configuration - Secure by default
# Set CORS_ORIGINS environment variable to specify allowed origins
# Examples:
#   CORS_ORIGINS=http://localhost:5173,http://localhost:3000  (development)
#   CORS_ORIGINS=https://yourdomain.com,https://www.yourdomain.com  (production)
#   CORS_ORIGINS=*  (allow all - NOT RECOMMENDED for production)

cors_origins = os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://localhost:3000')

# Parse comma-separated origins or use wildcard if explicitly set
if cors_origins.strip() == '*':
    # Only allow wildcard in development mode
    if os.getenv('FLASK_ENV') == 'development':
        allowed_origins = '*'
    else:
        # In production, default to localhost if wildcard is set without explicit dev mode
        allowed_origins = ['http://localhost:5173', 'http://localhost:3000']
        print("WARNING: CORS_ORIGINS='*' is not allowed in production. Using default localhost origins.")
else:
    # Parse comma-separated list of origins
    allowed_origins = [origin.strip() for origin in cors_origins.split(',') if origin.strip()]

# Configure CORS with secure defaults
CORS(
    app,
    resources={r"/*": {
        "origins": allowed_origins,
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True
    }}
)

# Initialize database connection pool on startup
_initialize_connection_pool()

# Register all blueprints
for bp in all_blueprints:
    app.register_blueprint(bp)

# Register error handler for rate limit exceeded to return JSON instead of HTML
@app.errorhandler(RateLimitExceeded)
def handle_rate_limit_exceeded(e):
    """Handle rate limit exceeded errors and return JSON response."""
    response = jsonify({
        'success': False,
        'error': f'Too many requests. Rate limit exceeded: {e.description}',
        'message': 'You have exceeded the rate limit. Please try again later.'
    })
    response.status_code = 429
    return response

# Apply rate limits to specific endpoints after blueprint registration
# This must be done after blueprints are registered so view functions exist
try:
    # Authentication endpoints - stricter limits to prevent brute force
    if 'auth.login' in app.view_functions:
        original_func = app.view_functions['auth.login']
        # Wrap the function with rate limit decorator
        app.view_functions['auth.login'] = limiter.limit("5 per minute")(original_func)
    
    if 'auth.refresh_token' in app.view_functions:
        original_func = app.view_functions['auth.refresh_token']
        app.view_functions['auth.refresh_token'] = limiter.limit("10 per minute")(original_func)
    
    if 'auth.verify_token' in app.view_functions:
        original_func = app.view_functions['auth.verify_token']
        app.view_functions['auth.verify_token'] = limiter.limit("30 per minute")(original_func)
    
    # Chat endpoint - limit AI queries to prevent abuse
    if 'chat.call_chat' in app.view_functions:
        original_func = app.view_functions['chat.call_chat']
        app.view_functions['chat.call_chat'] = limiter.limit("20 per minute")(original_func)
    
    # Agent execution - limit expensive operations
    if 'incidents_agent.run_agent_endpoint' in app.view_functions:
        original_func = app.view_functions['incidents_agent.run_agent_endpoint']
        app.view_functions['incidents_agent.run_agent_endpoint'] = limiter.limit("10 per minute")(original_func)
    
    print("Rate limiting configured successfully")
except Exception as e:
    print(f"Warning: Could not apply rate limits: {e}")
    import traceback
    traceback.print_exc()

# Cleanup function for graceful shutdown
@app.teardown_appcontext
def close_db(error):
    """Cleanup function called when application context ends."""
    # Note: We don't close the pool here as it's shared across requests
    # The pool will be closed when the application shuts down
    pass

@app.route('/')
def root():
    """Root endpoint to test if the Flask app is running."""
    return {
        'status': 'running',
        'message': 'AIOps Incident Management API is operational',
        'version': '1.0.0'
    }

@app.route('/health')
def health():
    """General health check endpoint."""
    return {
        'status': 'healthy',
        'message': 'API is running'
    }


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)