import os
import json
import firebase_admin
from firebase_admin import credentials, auth
from functools import wraps
from flask import request, jsonify, g
import jwt
from datetime import datetime, timedelta
from dotenv import load_dotenv, find_dotenv

# Load environment variables from .env file
# find_dotenv() will look for .env file starting from current directory up to root
env_path = find_dotenv()
if env_path:
    load_dotenv(env_path)
    print(f"Loaded .env file from: {env_path}")
else:
    # Fallback: try to load from back/.env
    back_env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), '.env')
    if os.path.exists(back_env_path):
        load_dotenv(back_env_path)
        print(f"Loaded .env file from: {back_env_path}")
    else:
        load_dotenv()  # Default behavior - loads from current directory
        print("Using default load_dotenv() - make sure .env file is in the correct location")

# Initialize Firebase Admin SDK
def initialize_firebase():
    """Initialize Firebase Admin SDK with service account credentials"""
    try:
        # Check if already initialized
        if firebase_admin._apps:
            return firebase_admin.get_app()

        service_account_key = os.getenv('FIREBASE_SERVICE_ACCOUNT_KEY')
        if not service_account_key:
            print("FIREBASE_SERVICE_ACCOUNT_KEY not set in environment variables")
            print("   Please set it in your .env file or environment variables")
            return None

        # Determine if it's a file path or JSON string
        if os.path.exists(service_account_key):
            # Local path to a file
            cred = credentials.Certificate(service_account_key)
            print(f"Loaded Firebase credentials from file: {service_account_key}")
        else:
            # Inline JSON string from .env
            try:
                # Handle JSON strings that might have escaped quotes or newlines
                # Remove any leading/trailing whitespace
                service_account_key = service_account_key.strip()
                
                # If the JSON is wrapped in quotes, remove them
                if service_account_key.startswith('"') and service_account_key.endswith('"'):
                    service_account_key = service_account_key[1:-1]
                    # Unescape any escaped characters
                    service_account_key = service_account_key.replace('\\"', '"').replace('\\n', '\n')
                elif service_account_key.startswith("'") and service_account_key.endswith("'"):
                    service_account_key = service_account_key[1:-1]
                
                service_account_info = json.loads(service_account_key)
                cred = credentials.Certificate(service_account_info)
                print("Loaded Firebase credentials from JSON in .env file")
            except json.JSONDecodeError as e:
                print(f"FIREBASE_SERVICE_ACCOUNT_KEY is not valid JSON or file path")
                print(f"   JSON decode error: {e}")
                print(f"   Make sure the JSON is properly formatted in your .env file")
                return None

        # Initialize Firebase Admin SDK
        app = firebase_admin.initialize_app(cred)
        print("Firebase Admin SDK initialized successfully")
        return app

    except Exception as e:
        print(f"Error initializing Firebase: {e}")
        return None


# Initialize Firebase on module import
firebase_app = initialize_firebase()

def verify_firebase_token(token):
    """
    Verify Firebase ID token and return user information
    
    Args:
        token (str): Firebase ID token
        
    Returns:
        dict: User information if token is valid, None otherwise
    """
    try:
        if not firebase_app:
            print("Firebase not initialized")
            return None
        
        # Verify the token with clock skew tolerance
        # Firebase Admin SDK allows max 60 seconds of clock skew
        try:
            decoded_token = auth.verify_id_token(token, clock_skew_seconds=60)
        except auth.InvalidIdTokenError as e:
            error_msg = str(e)
            if "Token used too early" in error_msg or "clock" in error_msg.lower():
                print("Clock skew detected, waiting and retrying...")
                import time
                # Wait a few seconds to allow time to catch up
                time.sleep(5)
                try:
                    # Retry with maximum allowed clock skew (60 seconds)
                    decoded_token = auth.verify_id_token(token, clock_skew_seconds=60)
                    print(" Token verified after clock skew retry")
                except Exception as retry_error:
                    print(f" Retry failed: {retry_error}")
                    print("Please check that your system clock is synchronized")
                    raise e
            else:
                raise e
        
        # Extract user information
        user_info = {
            'uid': decoded_token['uid'],
            'email': decoded_token.get('email'),
            'firebase': decoded_token.get('firebase', {}),
            'iat': decoded_token.get('iat'),
            'exp': decoded_token.get('exp')
        }
        
        # Token verified successfully (email logged separately if needed)
        return user_info
        
    except auth.InvalidIdTokenError as e:
        # Don't log "no kid claim" errors - this is expected for custom JWTs
        error_msg = str(e)
        if "kid" not in error_msg.lower():
            print(f"Invalid Firebase ID token: {e}")
        return None
    except auth.ExpiredIdTokenError as e:
        print(f"Expired Firebase ID token: {e}")
        return None
    except Exception as e:
        print(f"Error verifying token: {e}")
        print(f"   Error type: {type(e).__name__}")
        return None

def create_custom_jwt(user_info, expires_in_hours=24):
    """
    Create a custom JWT token for the authenticated user
    
    Args:
        user_info (dict): User information from Firebase
        expires_in_hours (int): Token expiration time in hours
        
    Returns:
        str: Custom JWT token
    """
    try:
        # JWT payload
        payload = {
            'user_id': user_info['uid'],
            'email': user_info['email'],
            'iat': datetime.utcnow(),
            'exp': datetime.utcnow() + timedelta(hours=expires_in_hours),
            'iss': 'aiops-backend',
            'aud': 'aiops-frontend'
        }
        
        # JWT secret key (should be in environment variables)
        secret_key = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this')
        
        # Create JWT token
        token = jwt.encode(payload, secret_key, algorithm='HS256')
        
        print(f"Custom JWT created for user: {user_info['email']}")
        return token
        
    except Exception as e:
        print(f"Error creating custom JWT: {e}")
        return None

def verify_custom_jwt(token):
    """
    Verify custom JWT token
    
    Args:
        token (str): Custom JWT token
        
    Returns:
        dict: Token payload if valid, None otherwise
    """
    try:
        secret_key = os.getenv('JWT_SECRET_KEY', 'your-secret-key-change-this')
        
        if not secret_key or secret_key == 'your-secret-key-change-this':
            print("JWT_SECRET_KEY not properly configured")
            return None
        
        # Decode and verify token with audience and issuer validation
        try:
            payload = jwt.decode(
                token, 
                secret_key, 
                algorithms=['HS256'],
                audience='aiops-frontend',
                issuer='aiops-backend'
            )
            
            print(f"Custom JWT verified for user: {payload.get('email')}")
            return payload
        except jwt.ExpiredSignatureError:
            print("JWT token has expired")
            return None
        except jwt.InvalidAudienceError:
            print("JWT token has invalid audience")
            return None
        except jwt.InvalidIssuerError:
            print("JWT token has invalid issuer")
            return None
        except jwt.InvalidSignatureError:
            print("JWT token signature is invalid - JWT_SECRET_KEY may not match")
            return None
        except jwt.DecodeError as e:
            print(f"JWT token decode error: {e}")
            return None
        except jwt.InvalidTokenError as e:
            print(f"Invalid JWT token: {e}")
            return None
        
    except Exception as e:
        print(f"Error verifying JWT: {e}")
        print(f"   Error type: {type(e).__name__}")
        return None

def require_auth(f):
    """
    Decorator to require authentication for Flask routes
    Supports both Firebase ID tokens and custom JWT tokens
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Get token from Authorization header
        auth_header = request.headers.get('Authorization')
        
        if not auth_header:
            return jsonify({
                'error': 'Authorization header missing',
                'message': 'Please provide a valid token'
            }), 401
        
        # Extract token from "Bearer <token>" format
        try:
            token = auth_header.split(' ')[1]
        except IndexError:
            return jsonify({
                'error': 'Invalid authorization header format',
                'message': 'Use "Bearer <token>" format'
            }), 401
        
        # Try to verify as custom JWT first (most common after login)
        # Custom JWTs are typically shorter and don't have "kid" claim
        jwt_payload = verify_custom_jwt(token)
        
        if jwt_payload:
            # Store user info in Flask's g object
            g.current_user = jwt_payload
            return f(*args, **kwargs)
        
        # If custom JWT fails, try Firebase token
        # This handles cases where frontend sends Firebase token directly
        user_info = verify_firebase_token(token)
        
        if user_info:
            # Store user info in Flask's g object for use in route
            g.current_user = user_info
            return f(*args, **kwargs)
        
        # Both token types failed
        return jsonify({
            'error': 'Invalid or expired token',
            'message': 'Please authenticate again'
        }), 401
    
    return decorated_function

def get_current_user():
    """
    Get current authenticated user information
    Returns None if no user is authenticated
    """
    return getattr(g, 'current_user', None)
