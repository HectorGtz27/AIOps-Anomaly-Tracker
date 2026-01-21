"""
Tests for incidents agent endpoints.
"""
import pytest
import json
from unittest.mock import patch, MagicMock, AsyncMock
from datetime import datetime

class TestRunAgent:
    """Test run agent endpoint."""
    
    def test_run_agent_missing_prompt(self, client, auth_headers):
        """Test run agent without prompt."""
        response = client.post(
            '/incidents_agent/run-agent',
            json={'incident_id': 1},
            headers=auth_headers
        )
        assert response.status_code == 400
        data = json.loads(response.data)
        assert 'error' in data
        assert 'prompt' in data['error'].lower()
    
    def test_run_agent_missing_incident_id(self, client, auth_headers):
        """Test run agent without incident_id."""
        response = client.post(
            '/incidents_agent/run-agent',
            json={'prompt': 'test prompt'},
            headers=auth_headers
        )
        assert response.status_code == 400
        data = json.loads(response.data)
        assert 'error' in data
        assert 'incident_id' in data['error'].lower()
    
    def test_run_agent_unauthorized(self, client):
        """Test run agent without authentication."""
        response = client.post(
            '/incidents_agent/run-agent',
            json={'prompt': 'test', 'incident_id': 1}
        )
        assert response.status_code == 401
    
    def test_run_agent_success(self, client, mock_firebase_auth, mock_firebase_service, mock_get_db_connection):
        """Test successful agent execution."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchone.return_value = (1,)  # execution_id
        
        mock_agent_result = {
            'result': 'Agent execution completed',
            'logs': 'Execution logs',
            'stdout': 'Standard output',
            'stderr': 'Standard error'
        }
        
        with patch('asyncio.run', return_value=mock_agent_result), \
             patch('config.postgre.return_db_connection'):
            response = client.post(
                '/incidents_agent/run-agent',
                json={
                    'prompt': 'Analyze the incident',
                    'incident_id': 1,
                    'escalated': False
                },
                headers={'Authorization': 'Bearer test-token'}
            )
            assert response.status_code == 200
            data = json.loads(response.data)
            assert 'result' in data
            assert 'logs' in data
            assert 'execution_saved' in data
    
    def test_run_agent_error(self, client, mock_firebase_auth, mock_firebase_service, mock_get_db_connection):
        """Test agent execution with error."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchone.return_value = (1,)
        
        with patch('asyncio.run', side_effect=Exception('Agent error')), \
             patch('config.postgre.return_db_connection'):
            response = client.post(
                '/incidents_agent/run-agent',
                json={
                    'prompt': 'Analyze the incident',
                    'incident_id': 1
                },
                headers={'Authorization': 'Bearer test-token'}
            )
            assert response.status_code == 500
            data = json.loads(response.data)
            assert 'error' in data

class TestGetAgentExecutions:
    """Test get agent executions endpoint."""
    
    def test_get_agent_executions_success(self, client, mock_get_db_connection):
        """Test get agent executions."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchall.return_value = [
            (
                1,  # execution_id
                1,  # incident_id
                'Execution log',  # execution_log
                'Result',  # result
                datetime.now(),  # started_at
                datetime.now(),  # finished_at
                False,  # escalated
                1,  # user_id
                'test@example.com'  # user_email
            )
        ]
        
        with patch('routes.incidents_agent.get_db_connection', return_value=mock_conn), \
             patch('routes.incidents_agent.return_db_connection'):
            response = client.get('/incidents_agent/executions/1')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'executions' in data
            assert len(data['executions']) == 1
    
    def test_get_agent_executions_empty(self, client, mock_get_db_connection):
        """Test get agent executions when none exist."""
        mock_conn, mock_cursor = mock_get_db_connection
        mock_cursor.fetchall.return_value = []
        
        with patch('routes.incidents_agent.get_db_connection', return_value=mock_conn), \
             patch('routes.incidents_agent.return_db_connection'):
            response = client.get('/incidents_agent/executions/999')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert len(data['executions']) == 0
    
    def test_get_agent_executions_db_error(self, client):
        """Test get agent executions with database error."""
        with patch('routes.incidents_agent.get_db_connection', return_value=None):
            response = client.get('/incidents_agent/executions/1')
            assert response.status_code == 500
            data = json.loads(response.data)
            assert data['success'] is False
            assert 'error' in data
