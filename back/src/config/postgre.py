import psycopg2
from psycopg2 import pool
import os
from dotenv import load_dotenv
import threading

load_dotenv()

# Connection pool configuration
# These can be overridden via environment variables
POOL_MIN_CONNECTIONS = int(os.getenv('DB_POOL_MIN', '2'))
POOL_MAX_CONNECTIONS = int(os.getenv('DB_POOL_MAX', '10'))

# Global connection pool
_connection_pool = None
_pool_lock = threading.Lock()

def _get_connection_params():
    """Get database connection parameters from environment variables."""
    return {
        'host': os.getenv('DB_HOST', 'host_here'),
        'port': os.getenv('DB_PORT', '5432'),
        'database': os.getenv('DB_NAME', 'db_name_here'),
        'user': os.getenv('DB_USER', 'user_here'),
        'password': os.getenv('DB_PASSWORD', "password"),
        'sslmode': os.getenv('DB_SSLMODE', 'require'),
        'connect_timeout': 10
    }

def _initialize_connection_pool():
    """Initialize the connection pool if not already created."""
    global _connection_pool
    
    with _pool_lock:
        if _connection_pool is not None:
            return _connection_pool
        
        params = _get_connection_params()
        
        # Validate required parameters
        if params['host'] == 'host_here' or params['user'] == 'user_here' or params['password'] == 'password':
            print("Database environment variables not properly configured!")
            print("   Please check DB_HOST, DB_USER, and DB_PASSWORD environment variables")
            return None
        
        print(f"Initializing connection pool (min={POOL_MIN_CONNECTIONS}, max={POOL_MAX_CONNECTIONS})...")
        
        try:
            # Create ThreadedConnectionPool for thread-safe connection management
            _connection_pool = pool.ThreadedConnectionPool(
                minconn=POOL_MIN_CONNECTIONS,
                maxconn=POOL_MAX_CONNECTIONS,
                host=params['host'],
                port=params['port'],
                database=params['database'],
                user=params['user'],
                password=params['password'],
                sslmode=params['sslmode'],
                connect_timeout=params['connect_timeout']
            )
            
            print(f"Connection pool initialized successfully!")
            print(f"   Pool size: {POOL_MIN_CONNECTIONS}-{POOL_MAX_CONNECTIONS} connections")
            return _connection_pool
            
        except psycopg2.OperationalError as e:
            print(f"PostgreSQL Operational Error initializing pool: {e}")
            print(f"   This usually indicates network connectivity or authentication issues")
            _connection_pool = None
            return None
        except psycopg2.Error as e:
            print(f"PostgreSQL Error initializing pool: {e}")
            print(f"   Error type: {type(e).__name__}")
            _connection_pool = None
            return None
        except Exception as e:
            print(f"Unexpected error initializing pool: {e}")
            print(f"   Error type: {type(e).__name__}")
            _connection_pool = None
            return None

def get_db_connection():
    """Get a connection from the connection pool."""
    global _connection_pool
    
    # Initialize pool if not already created
    if _connection_pool is None:
        _initialize_connection_pool()
    
    if _connection_pool is None:
        print("Connection pool not available")
        return None
    
    try:
        connection = _connection_pool.getconn()
        if connection:
            return connection
        else:
            print("Failed to get connection from pool (pool may be exhausted)")
            return None
    except psycopg2.OperationalError as e:
        print(f"PostgreSQL Operational Error getting connection: {e}")
        return None
    except psycopg2.Error as e:
        print(f"PostgreSQL Error getting connection: {e}")
        return None
    except Exception as e:
        print(f"Unexpected error getting connection: {e}")
        return None

def return_db_connection(connection):
    """Return a connection to the pool."""
    global _connection_pool
    
    if _connection_pool is None or connection is None:
        return
    
    try:
        _connection_pool.putconn(connection)
    except Exception as e:
        print(f"Error returning connection to pool: {e}")
        # If returning fails, try to close the connection
        try:
            connection.close()
        except:
            pass

def close_all_connections():
    """Close all connections in the pool. Useful for cleanup."""
    global _connection_pool
    
    if _connection_pool is None:
        return
    
    try:
        _connection_pool.closeall()
        print("All connections in pool closed")
    except Exception as e:
        print(f"Error closing connection pool: {e}")

def execute_query(query, params=None):
    """Execute a SQL query and return results using connection pooling."""
    connection = get_db_connection()
    if not connection:
        print("No database connection available")
        return None
    
    cursor = None
    try:
        print(f"Executing query: {query[:100]}...")
        cursor = connection.cursor()
        cursor.execute(query, params)
        
        has_returning = "RETURNING" in query.upper()

        # Check if this is a SELECT query (has description) or UPDATE/INSERT/DELETE
        if cursor.description:
            # SELECT query - fetch results           
            columns = [desc[0] for desc in cursor.description]
            
            if has_returning:
                row = cursor.fetchone()                
                data = dict(zip(columns, row))
                connection.commit()   # commit INSERT
                print(f"Insert with RETURNING succeeded: {data}")
                return data                
            
            print(f"Query columns: {columns}")
            
            results = cursor.fetchall()
            print(f"Query returned {len(results)} rows")
            
            # Convert to list of dictionaries
            data = []
            for row in results:
                data.append(dict(zip(columns, row)))
            
            print(f"Query execution successful, returning {len(data)} records")
            return data
        else:
            # UPDATE/INSERT/DELETE query - commit and return success
            connection.commit()
            rows_affected = cursor.rowcount
            print(f"Query execution successful, {rows_affected} rows affected")
            return {"rows_affected": rows_affected}
    except psycopg2.Error as e:
        # Rollback on error
        try:
            connection.rollback()
        except:
            pass
        print(f"PostgreSQL error executing query: {e}")
        print(f"Error type: {type(e).__name__}")
        return None
    except Exception as e:
        # Rollback on error
        try:
            connection.rollback()
        except:
            pass
        print(f"Unexpected error executing query: {e}")
        print(f"Error type: {type(e).__name__}")
        return None
    finally:
        # Close cursor and return connection to pool
        if cursor:
            cursor.close()
        if connection:
            return_db_connection(connection)
