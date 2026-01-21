#!/usr/bin/env python3
"""
Database Connection Test Script
This script helps test database connectivity with the same configuration
that would be used in the deployed Azure Container Apps environment.
"""

import os
import sys
from dotenv import load_dotenv

# Add src to path so we can import our modules
sys.path.append(os.path.join(os.path.dirname(__file__), 'src'))

from config.postgre import get_db_connection, execute_query

def test_database_connection():
    """Test database connection and basic queries."""
    print("Testing Database Connection")
    print("=" * 50)
    
    # Load environment variables
    load_dotenv()
    
    # Test 1: Basic connection
    print("\n1. Testing basic database connection...")
    connection = get_db_connection()
    if not connection:
        print("Basic connection test FAILED")
        return False
    print("Basic connection test PASSED")
    
    # Test 2: Simple query
    print("\n2. Testing simple query...")
    try:
        cursor = connection.cursor()
        cursor.execute("SELECT version();")
        version = cursor.fetchone()
        cursor.close()
        connection.close()
        print(f"Simple query test PASSED - PostgreSQL version: {version[0] if version else 'Unknown'}")
    except Exception as e:
        print(f"Simple query test FAILED: {e}")
        return False
    
    # Test 3: Check required tables
    print("\n3. Testing required tables...")
    tables_query = """
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name IN ('incident', 'logs');
    """
    
    results = execute_query(tables_query)
    if results is None:
        print("Table check test FAILED - unable to execute query")
        return False
    
    tables_found = [row['table_name'] for row in results]
    print(f"Tables found: {tables_found}")
    
    if 'incident' not in tables_found:
        print("Required table 'incident' not found")
        return False
    if 'logs' not in tables_found:
        print("Required table 'logs' not found")
        return False
    
    print("Table check test PASSED")
    
    # Test 4: Test incidents query
    print("\n4. Testing incidents query...")
    incidents_query = """
    SELECT COUNT(DISTINCT i.incident_id) as total
    FROM incident i
    INNER JOIN logs l ON i.row_key = l.row_key;
    """
    
    results = execute_query(incidents_query)
    if results is None:
        print("Incidents query test FAILED")
        return False
    
    total_incidents = results[0]['total'] if results else 0
    print(f"Incidents query test PASSED - Total incidents: {total_incidents}")
    
    # Test 5: Test status counts query
    print("\n5. Testing status counts query...")
    status_query = """
    SELECT status, COUNT(*) as count
    FROM incident
    GROUP BY status
    ORDER BY status;
    """
    
    results = execute_query(status_query)
    if results is None:
        print("Status counts query test FAILED")
        return False
    
    print(f"Status counts query test PASSED - Results: {results}")
    
    print("\n" + "=" * 50)
    print("ALL DATABASE TESTS PASSED!")
    print("The database connection and queries are working correctly.")
    return True

if __name__ == "__main__":
    success = test_database_connection()
    sys.exit(0 if success else 1)
