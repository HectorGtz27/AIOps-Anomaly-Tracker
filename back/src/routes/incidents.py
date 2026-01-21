from flask import Blueprint, jsonify
from config.postgre import execute_query, get_db_connection, return_db_connection

incidents_bp = Blueprint('incidents', __name__, url_prefix='/incidents')

# @incidents_bp.route('/env-check', methods=['GET'])
# def env_check():
#     """
#     Check environment variables configuration (without exposing sensitive data).
#     """
#     import os
    
#     env_vars = {
#         'DB_HOST': os.getenv('DB_HOST', 'NOT_SET'),
#         'DB_PORT': os.getenv('DB_PORT', 'NOT_SET'),
#         'DB_NAME': os.getenv('DB_NAME', 'NOT_SET'),
#         'DB_USER': os.getenv('DB_USER', 'NOT_SET'),
#         'DB_PASSWORD': 'SET' if os.getenv('DB_PASSWORD') else 'NOT_SET',
#         'DB_SSLMODE': os.getenv('DB_SSLMODE', 'NOT_SET')
#     }
    
    
#     # Check if any critical variables are missing
#     missing_vars = [key for key, value in env_vars.items() if value == 'NOT_SET']
    
#     return jsonify({
#         'environment_variables': env_vars,
#         'missing_variables': missing_vars,
#         'all_configured': len(missing_vars) == 0
#     })

@incidents_bp.route('/health', methods=['GET'])
def health_check():
    """
    Health check endpoint to verify database connectivity and basic functionality.
    """
    try:
        # Test database connection
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'status': 'unhealthy',
                'database': 'connection_failed',
                'message': 'Database connection failed'
            }), 500
        
        # Test a simple query
        cursor = connection.cursor()
        cursor.execute("SELECT 1 as test")
        result = cursor.fetchone()
        cursor.close()
        connection.close()
        
        if result and result[0] == 1:
            return jsonify({
                'status': 'healthy',
                'database': 'connected',
                'message': 'All systems operational'
            }), 200
        else:
            return jsonify({
                'status': 'unhealthy',
                'database': 'query_failed',
                'message': 'Database query test failed'
            }), 500
            
    except Exception as e:
        return jsonify({
            'status': 'unhealthy',
            'database': 'error',
            'message': f'Health check failed: {str(e)}'
        }), 500

@incidents_bp.route('/test-connection', methods=['GET'])
def test_db_connection():
    """
    Test database connection and return connection status.
    """
    try:
        connection = get_db_connection()
        if connection:
            # Test a simple query
            cursor = connection.cursor()
            cursor.execute("SELECT version();")
            version = cursor.fetchone()
            cursor.close()
            return_db_connection(connection)
            
            return jsonify({
                'success': True,
                'message': 'Database connection successful',
                'postgresql_version': version[0] if version else 'Unknown'
            }), 200
        else:
            return jsonify({
                'success': False,
                'message': 'Database connection failed'
            }), 500
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Database connection error: {str(e)}'
        }), 500

@incidents_bp.route('/check-tables', methods=['GET'])
def check_tables():
    """
    Check if the required tables exist in the database.
    """
    try:
        # Check if tables exist
        tables_query = """
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name IN ('incident', 'logs');
        """
        
        results = execute_query(tables_query)
        
        if results is None:
            return jsonify({
                'success': False,
                'message': 'Failed to check tables',
                'tables_found': []
            }), 500
        
        tables_found = [row['table_name'] for row in results]
        missing_tables = []
        
        if 'incident' not in tables_found:
            missing_tables.append('incident')
        if 'logs' not in tables_found:
            missing_tables.append('logs')
        
        return jsonify({
            'success': True,
            'tables_found': tables_found,
            'missing_tables': missing_tables,
            'all_tables_exist': len(missing_tables) == 0
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error checking tables: {str(e)}',
            'tables_found': []
        }), 500

@incidents_bp.route('/list', methods=['GET'])
def get_incidents():
    """
    Get incidents with their associated logs with pagination and filtering.
    Returns incident data joined with log information.
    Query parameters:
    - page: Page number (default: 1)
    - limit: Items per page (default: 10)
    - importance_level: Filter by importance level (Critical, Moderate, Low)
    - status: Filter by status (Active, Working On, Closed)
    - incident_id: Filter by specific incident ID
    """
    from flask import request
    
    # Get pagination parameters
    page = request.args.get('page', 1, type=int)
    limit = request.args.get('limit', 10, type=int)
    
    # Get filter parameters
    importance_level = request.args.get('importance_level', type=str)
    status = request.args.get('status', type=str)
    incident_id = request.args.get('incident_id', type=int)
    
    # Validate parameters
    if page < 1:
        page = 1
    if limit < 1 or limit > 100:  # Max 100 items per page
        limit = 10
    
    # Calculate offset
    offset = (page - 1) * limit
    
    # Build WHERE clause for filtering
    where_conditions = []
    query_params = []
    
    if importance_level:
        where_conditions.append("i.importance_level = %s")
        query_params.append(importance_level)
    
    if status:
        where_conditions.append("i.status = %s")
        query_params.append(status)
    
    if incident_id:
        where_conditions.append("i.incident_id = %s")
        query_params.append(incident_id)
    
    where_clause = ""
    if where_conditions:
        where_clause = "WHERE " + " AND ".join(where_conditions)
    
    # Get total count with filters
    count_query = f"""
    SELECT COUNT(DISTINCT i.incident_id) as total
    FROM incident i
    INNER JOIN logs l ON i.row_key = l.row_key
    {where_clause};
    """
    
    # Get paginated results with filters
    query = f"""
    SELECT 
        i.incident_id,
        i.row_key,
        i.status,
        i.importance_level,
        i.resolved_at,
        i.resolved_by,
        u.email as resolved_by_email,
        l.metric_name,
        l.created_at
    FROM incident i
    INNER JOIN logs l ON i.row_key = l.row_key
    LEFT JOIN users u ON i.resolved_by = u.user_id
    {where_clause}
    ORDER BY i.incident_id
    LIMIT %s OFFSET %s;
    """
    
    try:
        # Get total count
        count_result = execute_query(count_query, query_params)
        if count_result is None:
            return jsonify({
                'success': False,
                'error': 'Database connection failed - unable to execute count query',
                'incidents': []
            }), 500
        
        total_count = count_result[0]['total'] if count_result else 0
        
        # Get paginated results
        results = execute_query(query, query_params + [limit, offset])
        
        if results is None:
            return jsonify({
                'success': False,
                'error': 'Database connection failed - unable to execute incidents query',
                'incidents': []
            }), 500
        
        # Calculate pagination info
        total_pages = (total_count + limit - 1) // limit  # Ceiling division
        has_next = page < total_pages
        has_prev = page > 1
        
        return jsonify({
            'success': True,
            'incidents': results,
            'pagination': {
                'page': page,
                'limit': limit,
                'total_count': total_count,
                'total_pages': total_pages,
                'has_next': has_next,
                'has_prev': has_prev
            }
        }), 200
        
    except Exception as e:
        print(f"Error in get_incidents: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to fetch incidents: {str(e)}',
            'incidents': []
        }), 500

@incidents_bp.route('/<int:incident_id>', methods=['GET'])
def get_incident_by_id(incident_id):
    """
    Get a specific incident by ID with its associated logs.
    """
    query = """
    SELECT 
        i.incident_id,
        i.row_key,
        i.status,
        i.importance_level,
        i.resolved_at,
        i.resolved_by,
        u.email as resolved_by_email,
        l.metric_name,
        l.created_at
    FROM incident i
    INNER JOIN logs l ON i.row_key = l.row_key
    LEFT JOIN users u ON i.resolved_by = u.user_id
    WHERE i.incident_id = %s
    ORDER BY l.created_at;
    """
    
    try:
        results = execute_query(query, (incident_id,))
        
        if results is None:
            return jsonify({
                'error': 'Database connection failed',
                'incident': None
            }), 500
        
        if not results:
            return jsonify({
                'error': f'Incident with ID {incident_id} not found',
                'incident': None
            }), 404
        
        return jsonify({
            'success': True,
            'incident': results[0] if len(results) == 1 else results,
            'count': len(results)
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': f'Failed to fetch incident: {str(e)}',
            'incident': None
        }), 500

@incidents_bp.route('/status-counts', methods=['GET'])
def get_incident_status_counts():
    """
    Get counts of incidents by status.
    Returns counts for Active, Working On, and Closed incidents.
    """
    query = """
    SELECT 
        status,
        COUNT(*) as count
    FROM incident
    GROUP BY status
    ORDER BY status;
    """
    
    try:
        print("Executing status counts query...")
        results = execute_query(query)
        
        if results is None:
            print("Status counts query failed - database connection issue")
            return jsonify({
                'success': False,
                'error': 'Database connection failed - unable to execute status counts query'
            }), 500
        
        # Initialize counts with 0
        counts = {
            'active': 0,
            'working_on': 0,
            'closed': 0
        }
        
        # Map database results to our expected format
        for row in results:
            status = row['status'].lower().replace(' ', '_')
            if status in counts:
                counts[status] = row['count']
        
        return jsonify({
            'success': True,
            'counts': counts
        }), 200
        
    except Exception as e:
        print(f"Error in get_incident_status_counts: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to fetch status counts: {str(e)}'
        }), 500

@incidents_bp.route('/<int:incident_id>/status', methods=['PUT'])
def update_incident_status(incident_id):
    """
    Update the status of a specific incident.
    Expected JSON body: {"status": "Active" | "Working On" | "Closed"}
    Requires authentication - will set resolved_by when closing incident.
    """
    from flask import request
    from config.firebase import verify_custom_jwt, verify_firebase_token
    from services.firebase import firebase_auth_service
    
    try:
        data = request.get_json()
        if not data or 'status' not in data:
            return jsonify({
                'success': False,
                'error': 'Status is required in request body'
            }), 400
        
        new_status = data['status']
        
        # Get current user if closing incident
        resolved_by_user_id = None
        if new_status == 'Closed':
            # Try to get current user from token if available
            auth_header = request.headers.get('Authorization')
            current_user = None
            
            if auth_header:
                try:
                    token = auth_header.split(' ')[1] if ' ' in auth_header else auth_header
                    
                    # Try Firebase token first
                    user_info = verify_firebase_token(token)
                    if user_info:
                        current_user = user_info
                    else:
                        # Try custom JWT
                        jwt_payload = verify_custom_jwt(token)
                        if jwt_payload:
                            current_user = jwt_payload
                except Exception as e:
                    print(f"Error extracting user from token: {e}")
                    # Continue without user (for backward compatibility)
                    pass
            
            if current_user:
                # Extract Firebase UID from JWT (stored as 'user_id' in JWT payload, but it's actually Firebase UID)
                firebase_uid = current_user.get('user_id') or current_user.get('uid')
                if firebase_uid:
                    # Get database user_id from Firebase UID
                    user_info = firebase_auth_service.get_user_by_uid(firebase_uid)
                    if user_info:
                        resolved_by_user_id = user_info['user_id']
                        print(f"Found user_id {resolved_by_user_id} for resolved_by")
                    else:
                        print(f"User not found in database for Firebase UID: {firebase_uid}")
                else:
                    print(f"Could not extract Firebase UID from current_user: {current_user}")
            else:
                print("No current user found - resolved_by will not be set")
        
        # Build update query based on status
        if new_status == 'Closed':
            # Set resolved_at timestamp and resolved_by when closing incident
            if resolved_by_user_id:
                update_query = """
                UPDATE public.incident
                SET status = %s, resolved_at = NOW(), resolved_by = %s
                WHERE incident_id = %s;
                """
                results = execute_query(update_query, (new_status, resolved_by_user_id, incident_id))
            else:
                # Fallback if user not found (shouldn't happen with auth, but handle gracefully)
                update_query = """
                UPDATE public.incident
                SET status = %s, resolved_at = NOW()
                WHERE incident_id = %s;
                """
                results = execute_query(update_query, (new_status, incident_id))
        else:
            # For other status changes, don't modify resolved_at or resolved_by
            update_query = """
            UPDATE public.incident
            SET status = %s
            WHERE incident_id = %s;
            """
            results = execute_query(update_query, (new_status, incident_id))
        
        if results is None:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        # Check if any rows were affected
        rows_affected = results.get('rows_affected', 0) if isinstance(results, dict) else 0
        if rows_affected == 0:
            return jsonify({
                'success': False,
                'error': f'Incident with ID {incident_id} not found'
            }), 404
        
        return jsonify({
            'success': True,
            'message': f'Incident status updated to {new_status}',
            'incident_id': incident_id,
            'status': new_status,
            'rows_affected': rows_affected
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Failed to update incident status: {str(e)}'
        }), 500