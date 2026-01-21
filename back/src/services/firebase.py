import os
import json
from datetime import datetime, timedelta
from config.firebase import firebase_app, verify_firebase_token, create_custom_jwt
from config.postgre import get_db_connection, return_db_connection
from dotenv import load_dotenv

load_dotenv()

class FirebaseAuthService:
    """Service class for Firebase authentication operations"""
    
    def __init__(self):
        self.firebase_app = firebase_app
    
    def authenticate_user(self, firebase_token):
        """
        Authenticate user with Firebase token and create custom JWT
        
        Args:
            firebase_token (str): Firebase ID token
            
        Returns:
            dict: Authentication result with custom JWT and user info
        """
        try:
            print(f"Verifying Firebase token...")
            # Verify Firebase token
            user_info = verify_firebase_token(firebase_token)
            
            print(f"User info from Firebase: {user_info}")
            
            if not user_info:
                print("Firebase token verification failed")
                return {
                    'success': False,
                    'error': 'Invalid Firebase token'
                }
            
            # Create custom JWT
            custom_jwt = create_custom_jwt(user_info)
            
            if not custom_jwt:
                return {
                    'success': False,
                    'error': 'Failed to create custom JWT'
                }
            
            # Store/update user in database
            self._store_user_info(user_info)
            
            return {
                'success': True,
                'jwt_token': custom_jwt,
                'user': {
                    'uid': user_info['uid'],
                    'email': user_info['email']
                },
                'expires_in': 24 * 60 * 60  # 24 hours in seconds
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': f'Authentication failed: {str(e)}'
            }
    
    def refresh_token(self, refresh_token):
        """
        Refresh user's JWT token
        
        Args:
            refresh_token (str): Refresh token
            
        Returns:
            dict: New JWT token and user info
        """
        try:
            # Verify refresh token (implement your refresh token logic)
            # For now, we'll use the same Firebase token verification
            user_info = verify_firebase_token(refresh_token)
            
            if not user_info:
                return {
                    'success': False,
                    'error': 'Invalid refresh token'
                }
            
            # Create new JWT
            new_jwt = create_custom_jwt(user_info)
            
            return {
                'success': True,
                'jwt_token': new_jwt,
                'user': {
                    'uid': user_info['uid'],
                    'email': user_info['email']
                }
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': f'Token refresh failed: {str(e)}'
            }
    
    def _store_user_info(self, user_info, created_by_user_id=None):
        """
        Store or update user information in the database
        
        Args:
            user_info (dict): User information from Firebase
            created_by_user_id (int, optional): User ID of the user who created this account (for admin-created users)
        """
        try:
            connection = get_db_connection()
            if not connection:
                print("No database connection for storing user info")
                return False
            
            cursor = connection.cursor()
            
            # Check if user exists
            check_query = """
            SELECT user_id FROM users WHERE firebase_uid = %s
            """
            cursor.execute(check_query, (user_info['uid'],))
            existing_user = cursor.fetchone()
            
            if existing_user:
                # Update existing user
                update_query = """
                UPDATE users SET 
                    email = %s,
                    last_login = %s
                WHERE firebase_uid = %s
                """
                cursor.execute(update_query, (
                    user_info['email'],
                    datetime.utcnow(),
                    user_info['uid']
                ))
            else:
                # Insert new user
                # If created_by_user_id is provided, use it; otherwise NULL (self-registration)
                insert_query = """
                INSERT INTO users (
                    firebase_uid, email, 
                    created_at, last_login, created_by
                ) VALUES (%s, %s, %s, %s, %s)
                """
                cursor.execute(insert_query, (
                    user_info['uid'],
                    user_info['email'],
                    datetime.utcnow(),
                    datetime.utcnow(),
                    created_by_user_id  # Can be None for self-registration
                ))
            
            connection.commit()
            print(f"User info stored/updated for: {user_info['email']}")
            return True
            
        except Exception as e:
            print(f"Error storing user info: {e}")
            return False
        finally:
            if connection:
                cursor.close()
                return_db_connection(connection)
    
    def get_user_by_uid(self, firebase_uid):
        """
        Get user information from database by Firebase UID
        
        Args:
            firebase_uid (str): Firebase user UID
            
        Returns:
            dict: User information or None
        """
        try:
            connection = get_db_connection()
            if not connection:
                return None
            
            cursor = connection.cursor()
            
            query = """
            SELECT user_id, firebase_uid, email, 
                   created_at, last_login
            FROM users WHERE firebase_uid = %s
            """
            cursor.execute(query, (firebase_uid,))
            user = cursor.fetchone()
            
            if user:
                return {
                    'user_id': user[0],
                    'firebase_uid': user[1],
                    'email': user[2],
                    'created_at': user[3],
                    'last_login': user[4]
                }
            
            return None
            
        except Exception as e:
            print(f"Error getting user by UID: {e}")
            return None
        finally:
            if connection:
                cursor.close()
                return_db_connection(connection)
    
    # Session management removed - using stateless JWT authentication

# Create global instance
firebase_auth_service = FirebaseAuthService()
