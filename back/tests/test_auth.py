"""
Tests for authentication endpoints.
"""
import pytest
import json
from unittest.mock import patch, MagicMock

class TestAuthHealth:
    """Test authentication health check."""
    
    def test_auth_health_check(self, client):
        """Test authentication health endpoint."""
        with patch('services.firebase.firebase_auth_service.firebase_app', True):
            response = client.get('/auth/health')
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'firebase_status' in data['data']

class TestAuthLogin:
    """Test login endpoint."""
    
    def test_login_missing_token(self, client):
        """Test login without Firebase token."""
        response = client.post('/auth/login', json={})
        assert response.status_code == 400
        data = json.loads(response.data)
        assert data['success'] is False
        assert 'error' in data
    
    def test_login_invalid_token(self, client):
        """Test login with invalid Firebase token."""
        with patch('services.firebase.firebase_auth_service.authenticate_user', return_value={
            'success': False,
            'error': 'Invalid token'
        }):
            response = client.post('/auth/login', json={'firebase_token': 'invalid-token'})
            assert response.status_code == 401
            data = json.loads(response.data)
            assert data['success'] is False
    
    def test_login_success(self, client):
        """Test successful login."""
        mock_auth_result = {
            'success': True,
            'jwt_token': 'test-jwt-token',
            'user': {'user_id': 'test-uid', 'email': 'test@example.com'},
            'expires_in': 3600
        }
        
        with patch('services.firebase.firebase_auth_service.authenticate_user', return_value=mock_auth_result):
            response = client.post('/auth/login', json={'firebase_token': 'valid-token'})
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'jwt_token' in data['data']
            assert 'user' in data['data']

class TestAuthRefresh:
    """Test token refresh endpoint."""
    
    def test_refresh_token_success(self, client):
        """Test successful token refresh."""
        mock_refresh_result = {
            'success': True,
            'jwt_token': 'new-jwt-token',
            'user': {'user_id': 'test-uid', 'email': 'test@example.com'}
        }
        
        with patch('services.firebase.firebase_auth_service.refresh_token', return_value=mock_refresh_result):
            response = client.post('/auth/refresh', json={'refresh_token': 'valid-refresh-token'})
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'jwt_token' in data['data']
    
    def test_refresh_token_invalid(self, client):
        """Test refresh with invalid token."""
        with patch('services.firebase.firebase_auth_service.refresh_token', return_value={
            'success': False,
            'error': 'Invalid refresh token'
        }):
            response = client.post('/auth/refresh', json={'refresh_token': 'invalid-token'})
            assert response.status_code == 401
            data = json.loads(response.data)
            assert data['success'] is False

class TestAuthVerify:
    """Test token verification endpoint."""
    
    def test_verify_token_success(self, client, mock_firebase_auth):
        """Test successful token verification."""
        response = client.get('/auth/verify', headers={'Authorization': 'Bearer test-token'})
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['success'] is True
    
    def test_verify_token_missing(self, client):
        """Test verify without token."""
        response = client.get('/auth/verify')
        assert response.status_code == 401

class TestAuthProfile:
    """Test user profile endpoint."""
    
    def test_get_profile_success(self, client, mock_firebase_auth, mock_firebase_service):
        """Test get user profile."""
        with patch('config.postgre.get_db_connection') as mock_get_conn, \
             patch('config.postgre.return_db_connection'):
            mock_conn = MagicMock()
            mock_cursor = MagicMock()
            mock_conn.cursor.return_value = mock_cursor
            mock_cursor.fetchone.return_value = (1, 'test@example.com', 2, 'analista', 'Analyst role')
            mock_get_conn.return_value = mock_conn
            
            response = client.get('/auth/profile', headers={'Authorization': 'Bearer test-token'})
            assert response.status_code == 200
            data = json.loads(response.data)
            assert data['success'] is True
            assert 'data' in data
            assert 'user' in data['data']

class TestAuthLogout:
    """Test logout endpoint."""
    
    def test_logout_success(self, client, mock_firebase_auth):
        """Test successful logout."""
        response = client.post('/auth/logout', headers={'Authorization': 'Bearer test-token'})
        assert response.status_code == 200
        data = json.loads(response.data)
        assert data['success'] is True
