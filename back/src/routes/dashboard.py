from flask import Blueprint, jsonify, request
from config.postgre import execute_query, get_db_connection, return_db_connection
from config.firebase import require_auth, get_current_user
from services.firebase import firebase_auth_service
import json

dashboard_bp = Blueprint('dashboard', __name__, url_prefix='/dashboard')

@dashboard_bp.route('/main-metrics', methods=['GET'])
def main_metrics():
    """Fetch and return main dashboard metrics for cards."""

    query = """
    
    WITH filtered_metrics AS (
        SELECT * FROM (
            SELECT 
                metric_name,
                value,
                anomaly,
                status,
                timestamp
            FROM logs
            WHERE metric_name = 'PROCESS_Time'
            ORDER BY timestamp DESC
            LIMIT 2
        )
        UNION ALL
        SELECT * FROM (
            SELECT
                metric_name,
                value,
                anomaly,
                status,
                timestamp
            FROM logs
            WHERE metric_name = 'FTP_EOP_Time'
            ORDER BY timestamp DESC
            LIMIT 2
        )
        UNION ALL
        SELECT * FROM (
            SELECT
                metric_name,
                value,
                anomaly,
                status,
                timestamp
            FROM logs
            WHERE metric_name = 'Merge_EOP_Time'
            ORDER BY timestamp DESC
            LIMIT 2
        )
        UNION ALL
        SELECT * FROM (
            SELECT
                metric_name,
                value,
                anomaly,
                status,
                timestamp
            FROM logs
            WHERE metric_name = 'FTP_CMPLT_Time'
            ORDER BY timestamp DESC
            LIMIT 2
        )   
    )
    SELECT
        metric_name,
        value,
        timestamp,
        CASE
            WHEN status = 1 THEN 'Normal'
            WHEN status = 2 THEN 'Warning'
            WHEN status = 3 THEN 'Critical'
            ELSE 'Unknown'
        END AS status_label,
        CASE
            WHEN anomaly = 1 THEN 'Anomaly Detected'
            ELSE 'Normal'
        END AS anomaly_label
    FROM filtered_metrics
    ORDER BY metric_name, timestamp DESC;
    """

    try:
        results = execute_query(query)
        if results is None:
            return jsonify({"success": False, "error": "Database query failed"}), 500
        
        #Group metrics per name
        metrics = {}
        for row in results:
            name = row['metric_name']

            if name not in metrics:
                metrics[name] = {
                    "metric_name": name,
                    "current_value": float(row['value']),
                    "previous_value": None,
                    "status_label": row['status_label'],
                    "anomaly_label": row['anomaly_label'],
                    "timestamp": row['timestamp']
                }
            
            elif metrics[name]["previous_value"] is None:
                metrics[name]["previous_value"] = float(row['value'])

            
        # calcular trend
        for m in metrics.values():
            current = m["current_value"]
            prev = m["previous_value"]

            if prev is None or prev == 0:
                # no valid previous value to compare
                m["trend"] = "Stable"
                m["change"] = 0.0
                m["percent_change"] = 0.0
            else:
                diff = current - prev
                percentage_change = (diff / prev) * 100

                if diff > 0:
                    m["trend"] = "Up"
                elif diff < 0:
                    m["trend"] = "Down"
                else:
                    m["trend"] = "Stable"

                m["change"] = round(diff, 2)
                m["percent_change"] = abs(round(percentage_change, 2))

        # ordenar y limitar a 5 métricas
        metrics_list = sorted(metrics.values(), key=lambda x: x["timestamp"], reverse=True)
        metrics_list = metrics_list[:5]

        # retornar respuesta
        return jsonify({"metrics": metrics_list})
    
    except Exception as e:
        print(f"Error fetching dashboard metrics: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

@dashboard_bp.route('/process-time', methods=['GET'])
def process_time():
    '''Fetch and return PROCESS_Time per hour for the last 24 hours.'''

    query = """

    WITH latest_day AS (
        SELECT DATE(MAX(timestamp)) AS day
        FROM logs
        WHERE metric_name = 'PROCESS_Time'
    )
    SELECT
        TO_CHAR(timestamp, 'HH24:00') AS title,
        ROUND(AVG(value)::numeric, 2) AS value,
        MAX(anomaly) AS anomaly
    FROM logs, latest_day
    WHERE metric_name = 'PROCESS_Time'
        AND DATE(timestamp) = latest_day.day
    GROUP BY TO_CHAR(timestamp, 'HH24:00')
    ORDER BY title ASC;

    """

    try:
        results = execute_query(query)

        if results is None: 
            return jsonify({"success": False, "error": "Database query failed"}), 500
        
        data = [
            {
                "title": row['title'],
                "value": float(row['value']),
                "anomaly": int(row['anomaly'])
            }
            for row in results
        ]

        return jsonify({"data": data})

    except Exception as e:
        print(f"Error fetching PROCESS_Time data: {e}")
        return jsonify({"success": False, "error": str(e)}), 500
    
@dashboard_bp.route('/anomalies-by-metric', methods=['GET'])
def anomalies_by_metric():
    
    """Fetch and return count of anomalies grouped by metric name for the last 90 days."""

    query = """

        WITH metrics_list AS (
            SELECT UNNEST(ARRAY[
                'PROCESS_Time',
                'FTP_EOP_Time',
                'FTP_CMPLT_Time',
                'Merge_EOP_Time'
            ]) AS metric_name
        ),
        anomaly_counts AS (
            SELECT
                metric_name,
                COUNT(*) AS value
            FROM logs
            WHERE anomaly = 1
              AND metric_name IN (
                'PROCESS_Time',
                'FTP_EOP_Time',
                'EOP_File_Size',
                'Merge_EOP_Time'
              )
              AND timestamp >= NOW() - INTERVAL '90 days'
            GROUP BY metric_name
        )
        SELECT 
            ml.metric_name AS title,
            COALESCE(ac.value, 0) AS value
        FROM metrics_list ml
        LEFT JOIN anomaly_counts ac
            ON ml.metric_name = ac.metric_name
        ORDER BY ml.metric_name;
    """

    try:
        results = execute_query(query)

        if results is None:
            return jsonify({"success": False, "error": "Database query failed"}), 500
        
        data = [
            {
                "title": row['title'],
                "value": int(row['value'])
            }
            for row in results
        ]

        return jsonify({"data": data})

    except Exception as e:
        print(f"Error fetching anomalies by metric data: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

@dashboard_bp.route('/active-incidents', methods=['GET'])
def active_incidents():
    """ Fetch and return count of active incidents. """


    query = """
        SELECT 
            i.incident_id,
            i.importance_level,
            l.metric_name
        FROM incident i
        INNER JOIN logs l ON i.row_key = l.row_key
        WHERE i.status = 'Active'
        ORDER BY i.incident_id DESC
        LIMIT 10;
    """
    try:
        results = execute_query(query)

        if results is None:
            return jsonify({"success": False, "error": "Database query failed"}), 500
        
        incidents = [
            {
                "incident_id": row['incident_id'],
                "importance_level": row['importance_level'],
                "metric_name": row['metric_name']
            }
            for row in results
        ]

        return jsonify({"success": True, "incidents": incidents})

    except Exception as e:
        print(f"Error fetching active incidents data: {e}")
        return jsonify({"success": False, "error": str(e)}), 500

@dashboard_bp.route('/charts', methods=['GET'])
@require_auth
def get_user_charts():
    """
    Get all saved charts for the current authenticated user.
    Requires valid JWT token in Authorization header.
    """
    try:
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get user_id from database using Firebase UID
        user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        user_id = user_info['user_id']
        
        # Query to get all charts for this user with SQL queries
        query = """
        SELECT 
            chart_id,
            chart_type,
            sql_query,
            chart_metadata,
            position,
            created_at,
            updated_at
        FROM user_dashboard_charts
        WHERE user_id = %s
        ORDER BY position ASC, created_at ASC
        """
        
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            cursor.execute(query, (user_id,))
            results = cursor.fetchall()
            
            charts = []
            for row in results:
                chart_id, chart_type, sql_query, chart_metadata, position, created_at, updated_at = row
                
                # Execute SQL query directly to get fresh data
                try:
                    # Execute the SQL query
                    query_results = execute_query(sql_query)
                    
                    if query_results is None:
                        raise Exception("Query execution returned None")
                    
                    # Format results based on chart type
                    # The chart_metadata contains title, shortDescription, and column mappings
                    # Parse chart_metadata if it's a JSON string (psycopg2 should return dict for JSONB, but handle both cases)
                    if isinstance(chart_metadata, str):
                        try:
                            metadata = json.loads(chart_metadata) if chart_metadata else {}
                        except (json.JSONDecodeError, TypeError):
                            metadata = {}
                    elif isinstance(chart_metadata, dict):
                        metadata = chart_metadata
                    else:
                        metadata = {}
                    title_col = metadata.get('title_column')
                    value_col = metadata.get('value_column')
                    
                    # Format query results into chartData format
                    chart_data = []
                    if query_results and len(query_results) > 0:
                        # Auto-detect columns if not specified
                        first_row = query_results[0]
                        columns = list(first_row.keys())
                        
                        # Determine title and value columns
                        if not title_col:
                            # Try common column names
                            for col in ['title', 'label', 'name', 'metric_name', columns[0] if columns else 'title']:
                                if col in columns:
                                    title_col = col
                                    break
                        
                        if not value_col:
                            # Try common column names
                            for col in ['value', 'count', 'sum', 'avg', 'total', columns[1] if len(columns) > 1 else columns[0] if columns else 'value']:
                                if col in columns:
                                    value_col = col
                                    break
                        
                        # Format each row
                        for result_row in query_results:
                            title_val = str(result_row.get(title_col, list(result_row.values())[0] if result_row else ''))
                            value_val = result_row.get(value_col, list(result_row.values())[1] if len(result_row) > 1 else list(result_row.values())[0] if result_row else 0)
                            
                            # Convert value to float, handling different types
                            try:
                                if isinstance(value_val, (int, float)):
                                    value_float = float(value_val)
                                else:
                                    value_float = float(str(value_val))
                            except (ValueError, TypeError):
                                value_float = 0.0
                            
                            chart_data.append({
                                'title': title_val,
                                'value': value_float
                            })
                    
                    # Build the ChatResponse format
                    fresh_chart_data = {
                        'response': metadata.get('response', 'Chart data'),
                        'chart': chart_type,
                        'sql_query': sql_query,
                        'query_results': {
                            'title': metadata.get('title', 'Chart'),
                            'shortDescription': metadata.get('shortDescription', 'Chart visualization'),
                            'chartData': chart_data
                        }
                    }
                    
                    charts.append({
                        'id': f'chart-{chart_id}',
                        'chart_id': chart_id,
                        'data': fresh_chart_data,
                        'timestamp': created_at.isoformat() if created_at else None
                    })
                except Exception as e:
                    print(f"Error executing SQL query for chart {chart_id}: {e}")
                    # Return error response
                    charts.append({
                        'id': f'chart-{chart_id}',
                        'chart_id': chart_id,
                        'data': {
                            'response': f'Error loading chart data: {str(e)}',
                            'query_results': {
                                'title': metadata.get('title', 'Chart') if chart_metadata else 'Chart',
                                'shortDescription': 'Error loading data',
                                'chartData': []
                            },
                            'chart': chart_type,
                            'sql_query': sql_query
                        },
                        'timestamp': created_at.isoformat() if created_at else None
                    })
            
            cursor.close()
            return_db_connection(connection)
            
            return jsonify({
                'success': True,
                'charts': charts
            }), 200
            
        except Exception as db_error:
            print(f"Database error in get_user_charts: {db_error}")
            if connection:
                try:
                    cursor.close()
                except:
                    pass
                try:
                    return_db_connection(connection)
                except:
                    pass
            return jsonify({
                'success': False,
                'error': f'Database error: {str(db_error)}'
            }), 500
        
    except Exception as e:
        print(f"Exception in get_user_charts: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to get charts: {str(e)}'
        }), 500

@dashboard_bp.route('/charts', methods=['POST'])
@require_auth
def save_user_chart():
    """
    Save a chart for the current authenticated user.
    Requires valid JWT token in Authorization header.
    
    Expected JSON payload:
    {
        "chart_type": "bar",
        "sql_query": "SELECT ... FROM logs ...",  // SQL query to execute
        "chart_metadata": {  // Chart metadata for rendering
            "title": "Chart Title",
            "shortDescription": "Chart description",
            "title_column": "title",  // Column name for chart labels
            "value_column": "value",  // Column name for chart values
            "response": "Natural language explanation"
        },
        "position": 0  // Optional
    }
    """
    try:
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get user_id from database using Firebase UID
        user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        user_id = user_info['user_id']
        
        # Get request data
        data = request.get_json()
        if not data:
            return jsonify({
                'success': False,
                'error': 'Request body is required'
            }), 400
        
        chart_type = data.get('chart_type')
        sql_query = data.get('sql_query')
        chart_metadata = data.get('chart_metadata', {})
        position = data.get('position', 0)
        
        if not chart_type:
            return jsonify({
                'success': False,
                'error': 'chart_type is required'
            }), 400
        
        if not sql_query:
            return jsonify({
                'success': False,
                'error': 'sql_query is required'
            }), 400
        
        # Validate chart_type
        valid_chart_types = ['bar', 'line', 'pie', 'radial']
        if chart_type not in valid_chart_types:
            return jsonify({
                'success': False,
                'error': f'chart_type must be one of: {", ".join(valid_chart_types)}'
            }), 400
        
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # Insert chart into database
            insert_query = """
            INSERT INTO user_dashboard_charts (user_id, chart_type, sql_query, chart_metadata, position)
            VALUES (%s, %s, %s, %s::jsonb, %s)
            RETURNING chart_id, created_at
            """
            
            # Convert chart_metadata to JSON string for JSONB insertion
            chart_metadata_json = json.dumps(chart_metadata) if isinstance(chart_metadata, dict) else chart_metadata
            
            cursor.execute(insert_query, (user_id, chart_type, sql_query, chart_metadata_json, position))
            result = cursor.fetchone()
            
            chart_id, created_at = result
            
            connection.commit()
            cursor.close()
            return_db_connection(connection)
            
            return jsonify({
                'success': True,
                'message': 'Chart saved successfully',
                'chart': {
                    'id': f'chart-{chart_id}',
                    'chart_id': chart_id,
                    'data': {
                        'response': chart_metadata.get('response', 'Chart'),
                        'chart': chart_type,
                        'sql_query': sql_query,
                        'query_results': {
                            'title': chart_metadata.get('title', 'Chart'),
                            'shortDescription': chart_metadata.get('shortDescription', 'Chart visualization'),
                            'chartData': []
                        }
                    },
                    'timestamp': created_at.isoformat() if created_at else None
                }
            }), 201
            
        except Exception as db_error:
            print(f"Database error in save_user_chart: {db_error}")
            if connection:
                try:
                    connection.rollback()
                    cursor.close()
                except:
                    pass
                try:
                    return_db_connection(connection)
                except:
                    pass
            return jsonify({
                'success': False,
                'error': f'Database error: {str(db_error)}'
            }), 500
        
    except Exception as e:
        print(f"Exception in save_user_chart: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to save chart: {str(e)}'
        }), 500

@dashboard_bp.route('/charts/<int:chart_id>', methods=['DELETE'])
@require_auth
def delete_user_chart(chart_id):
    """
    Delete a chart for the current authenticated user.
    Requires valid JWT token in Authorization header.
    Only allows users to delete their own charts.
    """
    try:
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get user_id from database using Firebase UID
        user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        user_id = user_info['user_id']
        
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # First, verify that the chart belongs to this user
            check_query = """
            SELECT chart_id FROM user_dashboard_charts
            WHERE chart_id = %s AND user_id = %s
            """
            cursor.execute(check_query, (chart_id, user_id))
            chart_exists = cursor.fetchone()
            
            if not chart_exists:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Chart not found or access denied'
                }), 404
            
            # Delete the chart
            delete_query = """
            DELETE FROM user_dashboard_charts
            WHERE chart_id = %s AND user_id = %s
            """
            cursor.execute(delete_query, (chart_id, user_id))
            
            connection.commit()
            cursor.close()
            return_db_connection(connection)
            
            return jsonify({
                'success': True,
                'message': 'Chart deleted successfully',
                'chart_id': chart_id
            }), 200
            
        except Exception as db_error:
            print(f"Database error in delete_user_chart: {db_error}")
            if connection:
                try:
                    connection.rollback()
                    cursor.close()
                except:
                    pass
                try:
                    return_db_connection(connection)
                except:
                    pass
            return jsonify({
                'success': False,
                'error': f'Database error: {str(db_error)}'
            }), 500
        
    except Exception as e:
        print(f"Exception in delete_user_chart: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to delete chart: {str(e)}'
        }), 500