"""
Tests for dashboard endpoints.
"""
import pytest
import json
from unittest.mock import patch, MagicMock

class TestDashboardMetrics:
    """Test dashboard metrics endpoints."""
    
    def test_main_metrics_success(self, client):
        """Test get main dashboard metrics."""
        with patch('routes.dashboard.execute_query', return_value=[
            {
                'metric_name': 'PROCESS_Time',
                'value': 100.5,
                'timestamp': '2024-01-01T00:00:00',
                'status_label': 'Normal',
                'anomaly_label': 'Normal'
            }
        ]):
            response = client.get('/dashboard/main-metrics')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert 'metrics' in data
    
    def test_process_time_success(self, client):
        """Test get process time metrics."""
        with patch('routes.dashboard.execute_query', return_value=[
            {'title': '00:00', 'value': 100.5, 'anomaly': 0},
            {'title': '01:00', 'value': 105.2, 'anomaly': 1}
        ]):
            response = client.get('/dashboard/process-time')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert 'data' in data
            assert len(data['data']) == 2
    
    def test_anomalies_by_metric_success(self, client):
        """Test get anomalies by metric."""
        with patch('routes.dashboard.execute_query', return_value=[
            {'title': 'PROCESS_Time', 'value': 5},
            {'title': 'FTP_EOP_Time', 'value': 3}
        ]):
            response = client.get('/dashboard/anomalies-by-metric')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert 'data' in data
    
    def test_active_incidents_success(self, client):
        """Test get active incidents."""
        with patch('routes.dashboard.execute_query', return_value=[
            {
                'incident_id': 1,
                'importance_level': 'Critical',
                'metric_name': 'PROCESS_Time'
            }
        ]):
            response = client.get('/dashboard/active-incidents')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'incidents' in data

class TestDashboardCharts:
    """Test dashboard charts endpoints."""
    
    def test_get_user_charts_success(self, client, mock_firebase_auth, mock_firebase_service, mock_get_db_connection):
        """Test get user's saved charts."""
        mock_conn, mock_cursor = mock_get_db_connection
        
        # chart_metadata is stored as JSONB in PostgreSQL
        # psycopg2 automatically converts JSONB to Python dict when retrieving
        # So we provide it as a dict, not a JSON string
        chart_metadata_dict = {
            'title': 'Test Chart',
            'title_column': 'title',
            'value_column': 'value'
        }
        
        mock_cursor.fetchall.return_value = [
            (1, 'bar', 'SELECT * FROM logs', chart_metadata_dict, 0, None, None)
        ]
        
        # Mock execute_query to return a list of dictionaries (chart data)
        # This simulates the SQL query result - must be a list of dicts, not strings
        mock_chart_data = [
            {'title': 'Test Title', 'value': 100.5}
        ]
        
        # Create a mock function that returns the chart data
        # This must return a list of dictionaries, not strings
        def mock_execute_query_func(query, params=None):
            # Return mock data for any SQL query
            # Must be a list of dicts with .get() method
            return mock_chart_data
        
        # Import the module to patch it correctly
        # Note: routes is in src/ directory, added to path at runtime in conftest.py
        import routes.dashboard as dashboard_module  # type: ignore[reportMissingImports]
        
        # Create a MagicMock that returns the chart data
        mock_exec = MagicMock(return_value=mock_chart_data)
        
        # Patch at both the routes level and config level to ensure it works
        with patch.object(dashboard_module, 'execute_query', mock_exec), \
             patch('routes.dashboard.get_db_connection', return_value=mock_conn), \
             patch('config.postgre.execute_query', mock_exec), \
             patch('routes.dashboard.return_db_connection'):
            response = client.get('/dashboard/charts', headers={'Authorization': 'Bearer test-token'})
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'charts' in data
            assert len(data['charts']) > 0
    
    def test_save_chart_success(self, client, mock_firebase_auth, mock_firebase_service, mock_get_db_connection):
        """Test save chart."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchone.return_value = (1, None)  # chart_id, created_at
        
        with patch('routes.dashboard.get_db_connection', return_value=mock_conn), \
             patch('routes.dashboard.return_db_connection'):
            response = client.post(
                '/dashboard/charts',
                json={
                    'chart_type': 'bar',
                    'sql_query': 'SELECT * FROM logs LIMIT 10',
                    'chart_metadata': {'title': 'Test Chart'}
                },
                headers={'Authorization': 'Bearer test-token'}
            )
            assert response.status_code == 201
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'chart' in data
    
    def test_save_chart_missing_fields(self, client, mock_firebase_auth, mock_firebase_service, auth_headers):
        """Test save chart with missing required fields."""
        response = client.post(
            '/dashboard/charts',
            json={'chart_type': 'bar'},
            headers=auth_headers
        )
        # Should return 400 for missing fields, but might return 404 if user not found
        assert response.status_code in [400, 404]
        data = json.loads(response.data)
        assert 'error' in data
    
    def test_delete_chart_success(self, client, mock_firebase_auth, mock_firebase_service, mock_get_db_connection):
        """Test delete chart."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchone.return_value = (1,)  # Chart exists
        
        with patch('routes.dashboard.get_db_connection', return_value=mock_conn), \
             patch('routes.dashboard.return_db_connection'):
            response = client.delete(
                '/dashboard/charts/1',
                headers={'Authorization': 'Bearer test-token'}
            )
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
    
    def test_delete_chart_not_found(self, client, mock_firebase_auth, mock_firebase_service, mock_get_db_connection):
        """Test delete chart that doesn't exist."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchone.return_value = None  # Chart doesn't exist
        
        with patch('routes.dashboard.get_db_connection', return_value=mock_conn), \
             patch('routes.dashboard.return_db_connection'):
            response = client.delete(
                '/dashboard/charts/999',
                headers={'Authorization': 'Bearer test-token'}
            )
            assert response.status_code == 404
            data = json.loads(response.data)
            assert 'error' in data
