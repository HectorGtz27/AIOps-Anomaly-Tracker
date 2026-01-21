"""
Pytest configuration and shared fixtures for backend tests.
"""
import pytest
import sys
import os
from unittest.mock import Mock, patch, MagicMock
from flask import Flask

# Add src directory to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

@pytest.fixture(autouse=True)
def setup_test_environment():
    """Set up test environment variables."""
    os.environ['FLASK_ENV'] = 'testing'
    os.environ['JWT_SECRET_KEY'] = 'test-secret-key-for-testing-only'
    os.environ['DB_HOST'] = 'test-host'
    os.environ['DB_USER'] = 'test-user'
    os.environ['DB_PASSWORD'] = 'test-password'
    os.environ['DB_NAME'] = 'test-db'
    yield
    # Cleanup if needed

@pytest.fixture
def app(setup_test_environment):
    """Create a Flask application instance for testing."""
    # Create a mock connection pool
    mock_pool = MagicMock()
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_conn.cursor.return_value = mock_cursor
    mock_conn.close.return_value = None
    mock_pool.getconn.return_value = mock_conn
    
    # Mock database connection pool initialization
    with patch('config.postgre._initialize_connection_pool'), \
         patch('config.postgre._connection_pool', mock_pool):
        from main import app as flask_app
        flask_app.config['TESTING'] = True
        flask_app.config['WTF_CSRF_ENABLED'] = False
        yield flask_app

@pytest.fixture
def client(app):
    """Create a test client for the Flask application."""
    return app.test_client()

@pytest.fixture
def mock_db_connection():
    """Mock database connection."""
    mock_conn = MagicMock()
    mock_cursor = MagicMock()
    mock_conn.cursor.return_value = mock_cursor
    mock_conn.commit.return_value = None
    mock_conn.rollback.return_value = None
    mock_cursor.fetchone.return_value = None
    mock_cursor.fetchall.return_value = []
    mock_cursor.close.return_value = None
    return mock_conn, mock_cursor

@pytest.fixture
def mock_get_db_connection(mock_db_connection):
    """Mock get_db_connection function."""
    mock_conn, mock_cursor = mock_db_connection
    
    # Also need to mock the connection pool
    mock_pool = MagicMock()
    mock_pool.getconn.return_value = mock_conn
    
    with patch('config.postgre.get_db_connection', return_value=mock_conn), \
         patch('config.postgre._connection_pool', mock_pool):
        yield mock_conn, mock_cursor

@pytest.fixture
def mock_execute_query():
    """Mock execute_query function."""
    with patch('config.postgre.execute_query') as mock_exec:
        mock_exec.return_value = []
        yield mock_exec

@pytest.fixture
def mock_firebase_auth():
    """Mock Firebase authentication."""
    mock_user = {
        'user_id': 'test-firebase-uid',
        'email': 'test@example.com',
        'uid': 'test-firebase-uid'
    }
    
    with patch('config.firebase.verify_firebase_token', return_value=mock_user), \
         patch('config.firebase.verify_custom_jwt', return_value=mock_user), \
         patch('config.firebase.get_current_user', return_value=mock_user), \
         patch('config.firebase.require_auth', lambda f: f):
        yield mock_user

@pytest.fixture
def mock_firebase_service():
    """Mock Firebase auth service."""
    mock_user_info = {
        'user_id': 1,
        'email': 'test@example.com',
        'firebase_uid': 'test-firebase-uid'
    }
    
    with patch('services.firebase.firebase_auth_service.get_user_by_uid', return_value=mock_user_info):
        yield mock_user_info

@pytest.fixture
def auth_headers(mock_firebase_auth):
    """Create authorization headers for authenticated requests."""
    return {
        'Authorization': 'Bearer test-jwt-token',
        'Content-Type': 'application/json'
    }

@pytest.fixture
def sample_incident_data():
    """Sample incident data for testing."""
    return {
        'incident_id': 1,
        'row_key': 'test-row-key',
        'status': 'Active',
        'importance_level': 'Critical',
        'resolved_at': None,
        'resolved_by': None
    }

@pytest.fixture
def sample_log_data():
    """Sample log data for testing."""
    return {
        'row_key': 'test-row-key',
        'metric_name': 'PROCESS_Time',
        'value': 100.5,
        'anomaly': 1,
        'status': 3,
        'timestamp': '2024-01-01T00:00:00Z'
    }
