"""
Authentication Routes
Handles user login, registration, and token management with Firebase
"""

from flask import Blueprint, request, jsonify
from services.firebase import firebase_auth_service
from config.firebase import require_auth, get_current_user
import os

auth_bp = Blueprint('auth', __name__, url_prefix='/auth')

@auth_bp.route('/login', methods=['POST'])
def login():
    """
    Authenticate user with Firebase token and return custom JWT
    
    Expected JSON payload:
    {
        "firebase_token": "firebase_id_token_here"
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'firebase_token' not in data:
            return jsonify({
                'success': False,
                'error': 'Firebase token is required'
            }), 400
        
        firebase_token = data['firebase_token']
        
        # Authenticate user
        auth_result = firebase_auth_service.authenticate_user(firebase_token)
        
        if not auth_result['success']:
            return jsonify({
                'success': False,
                'error': auth_result['error']
            }), 401
        
        # User session not needed - using stateless JWT authentication
        
        return jsonify({
            'success': True,
            'message': 'Authentication successful',
            'data': {
                'jwt_token': auth_result['jwt_token'],
                'user': auth_result['user'],
                'expires_in': auth_result['expires_in']
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Login failed: {str(e)}'
        }), 500

@auth_bp.route('/refresh', methods=['POST'])
def refresh_token():
    """
    Refresh user's JWT token
    
    Expected JSON payload:
    {
        "refresh_token": "firebase_token_or_refresh_token"
    }
    """
    try:
        data = request.get_json()
        
        if not data or 'refresh_token' not in data:
            return jsonify({
                'success': False,
                'error': 'Refresh token is required'
            }), 400
        
        refresh_token = data['refresh_token']
        
        # Refresh token
        refresh_result = firebase_auth_service.refresh_token(refresh_token)
        
        if not refresh_result['success']:
            return jsonify({
                'success': False,
                'error': refresh_result['error']
            }), 401
        
        return jsonify({
            'success': True,
            'message': 'Token refreshed successfully',
            'data': {
                'jwt_token': refresh_result['jwt_token'],
                'user': refresh_result['user']
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Token refresh failed: {str(e)}'
        }), 500

@auth_bp.route('/verify', methods=['GET'])
@require_auth
def verify_token():
    """
    Verify current user's token and return user information
    Requires valid JWT token in Authorization header
    """
    try:
        current_user = get_current_user()
        
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        return jsonify({
            'success': True,
            'message': 'Token is valid',
            'data': {
                'user': current_user,
                'authenticated': True
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Token verification failed: {str(e)}'
        }), 500

@auth_bp.route('/profile', methods=['GET'])
@require_auth
def get_user_profile():
    """
    Get current user's profile information including roles and permissions
    Requires valid JWT token in Authorization header
    """
    try:
        from config.postgre import get_db_connection, return_db_connection
        
        current_user = get_current_user()
        
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get additional user info from database
        user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        
        if not user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        # Get user roles and permissions from database
        connection = get_db_connection()
        if connection:
            try:
                cursor = connection.cursor()
                
                # Create the view if it doesn't exist
                create_view_query = """
                CREATE OR REPLACE VIEW user_info_with_roles AS
                SELECT 
                    u.user_id,
                    u.firebase_uid,
                    u.email,
                    u.created_at,
                    u.last_login,
                    u.is_active,
                    COALESCE(
                        jsonb_agg(
                            jsonb_build_object(
                                'role_id', ur.role_id,
                                'role_name', ur.role_name,
                                'description', ur.description,
                                'assigned_at', ura.assigned_at
                            )
                        ) FILTER (WHERE ur.role_id IS NOT NULL),
                        '[]'::jsonb
                    ) as roles
                FROM users u
                LEFT JOIN user_role_assignments ura ON u.user_id = ura.user_id AND ura.is_active = TRUE
                LEFT JOIN user_roles ur ON ura.role_id = ur.role_id
                GROUP BY u.user_id, u.firebase_uid, u.email, u.created_at, u.last_login, u.is_active;
                """
                try:
                    cursor.execute(create_view_query)
                    connection.commit()
                except Exception:
                    connection.rollback()
                
                # Get roles using the view
                query = """
                SELECT roles FROM user_info_with_roles WHERE user_id = %s
                """
                cursor.execute(query, (user_info['user_id'],))
                result = cursor.fetchone()
                
                roles = []
                permissions = {}
                
                if result and result[0]:
                    roles_data = result[0]
                    
                    if roles_data and isinstance(roles_data, list):
                        for role in roles_data:
                            if isinstance(role, dict):
                                role_name = role.get('role_name')
                                role_id = role.get('role_id')
                                if role_name:
                                    roles.append({
                                        'role_id': role_id,
                                        'role_name': role_name,
                                        'description': role.get('description', '')
                                    })
                                    
                                    # Get permissions from user_roles table
                                    try:
                                        perm_query = """
                                        SELECT permissions FROM user_roles WHERE role_name = %s
                                        """
                                        cursor.execute(perm_query, (role_name,))
                                        perm_result = cursor.fetchone()
                                        if perm_result and perm_result[0] and isinstance(perm_result[0], dict):
                                            role_perms = perm_result[0]
                                            for resource, actions in role_perms.items():
                                                if resource not in permissions:
                                                    permissions[resource] = []
                                                if isinstance(actions, list):
                                                    for action in actions:
                                                        if action not in permissions[resource]:
                                                            permissions[resource].append(action)
                                    except Exception:
                                        continue
                
                # Print user roles in console
                if roles:
                    print(f"User has {len(roles)} role(s):")
                    for role in roles:
                        print(f"   - {role.get('role_name', 'Unknown')}: {role.get('description', 'No description')}")
                else:
                    print("User has no roles assigned")
                
                cursor.close()
                return_db_connection(connection)
            except Exception as db_error:
                print(f"Database error in get_user_profile: {db_error}")
                if connection:
                    try:
                        if 'cursor' in locals():
                            cursor.close()
                    except:
                        pass
                    try:
                        return_db_connection(connection)
                    except:
                        pass
                # Return with empty roles/permissions instead of failing
                roles = []
                permissions = {}
            
            return jsonify({
                'success': True,
                'data': {
                    'user': user_info,
                    'roles': roles,
                    'permissions': permissions,
                    'authenticated': True
                }
            }), 200
        else:
            # Fallback if database connection fails
            return jsonify({
                'success': True,
                'data': {
                    'user': user_info,
                    'roles': [],
                    'permissions': {},
                    'authenticated': True
                }
            }), 200
        
    except Exception as e:
        print(f"Exception in get_user_profile: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to get user profile: {str(e)}'
        }), 500

@auth_bp.route('/logout', methods=['POST'])
@require_auth
def logout():
    """
    Logout user and invalidate session
    Requires valid JWT token in Authorization header
    """
    try:
        current_user = get_current_user()
        
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Invalidate user session (implement session invalidation logic)
        # For now, we'll just return success
        
        return jsonify({
            'success': True,
            'message': 'Logout successful'
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Logout failed: {str(e)}'
        }), 500

@auth_bp.route('/users', methods=['GET'])
@require_auth
def get_all_users():
    """
    Get all users with their roles
    Requires authentication and administrator role (role_id = 1)
    """
    try:
        from config.postgre import get_db_connection, return_db_connection
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get current user info to check role
        user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        # Check if current user is administrator
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # Check if current user has administrator role
            check_admin_query = """
            SELECT COUNT(*) FROM user_role_assignments ura
            JOIN user_roles ur ON ura.role_id = ur.role_id
            WHERE ura.user_id = %s AND ur.role_id = 1 AND ura.is_active = TRUE
            """
            cursor.execute(check_admin_query, (user_info['user_id'],))
            is_admin = cursor.fetchone()[0] > 0
            
            if not is_admin:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Access denied. Administrator role required.'
                }), 403
            
            # Get all users with their roles and who assigned them
            query = """
            SELECT 
                u.user_id,
                u.email,
                ur.role_id,
                ur.role_name,
                ur.description,
                ura.assigned_at,
                ura.assigned_by,
                assigned_by_user.email as assigned_by_email,
                u.created_by,
                created_by_user.email as created_by_email
            FROM users u
            LEFT JOIN user_role_assignments ura ON u.user_id = ura.user_id AND ura.is_active = TRUE
            LEFT JOIN user_roles ur ON ura.role_id = ur.role_id
            LEFT JOIN users assigned_by_user ON ura.assigned_by = assigned_by_user.user_id
            LEFT JOIN users created_by_user ON u.created_by = created_by_user.user_id
            ORDER BY u.email
            """
            cursor.execute(query)
            results = cursor.fetchall()
            
            users = []
            for row in results:
                user_id, email, role_id, role_name, role_description, assigned_at, assigned_by, assigned_by_email, created_by, created_by_email = row
                
                # Get role display name
                role_display = 'Sin rol'
                if role_name:
                    if role_name == 'administrator':
                        role_display = 'Administrador'
                    elif role_name == 'analista':
                        role_display = 'Analista'
                    else:
                        role_display = role_name.capitalize()
                
                users.append({
                    'user_id': user_id,
                    'email': email,
                    'role': role_display,
                    'role_id': role_id,  # Include role_id for editing
                    'assigned_by': assigned_by_email if assigned_by_email else None,
                    'created_by': created_by_email if created_by_email else None
                })
            
            cursor.close()
            return_db_connection(connection)
            
            return jsonify({
                'success': True,
                'users': users
            }), 200
            
        except Exception as db_error:
            print(f"Database error in get_all_users: {db_error}")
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
        print(f"Exception in get_all_users: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to get users: {str(e)}'
        }), 500

@auth_bp.route('/roles', methods=['GET'])
@require_auth
def get_roles():
    """
    Get all available roles
    Requires authentication and administrator role (role_id = 1)
    """
    try:
        from config.postgre import get_db_connection, return_db_connection
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get current user info to check role
        user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        # Check if current user is administrator
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # Check if current user has administrator role
            check_admin_query = """
            SELECT COUNT(*) FROM user_role_assignments ura
            JOIN user_roles ur ON ura.role_id = ur.role_id
            WHERE ura.user_id = %s AND ur.role_id = 1 AND ura.is_active = TRUE
            """
            cursor.execute(check_admin_query, (user_info['user_id'],))
            is_admin = cursor.fetchone()[0] > 0
            
            if not is_admin:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Access denied. Administrator role required.'
                }), 403
            
            # Get all roles
            query = """
            SELECT role_id, role_name, description
            FROM user_roles
            ORDER BY role_id
            """
            cursor.execute(query)
            results = cursor.fetchall()
            
            roles = []
            for row in results:
                role_id, role_name, description = row
                roles.append({
                    'role_id': role_id,
                    'role_name': role_name,
                    'description': description
                })
            
            cursor.close()
            return_db_connection(connection)
            
            return jsonify({
                'success': True,
                'roles': roles
            }), 200
            
        except Exception as db_error:
            print(f"Database error in get_roles: {db_error}")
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
        print(f"Exception in get_roles: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to get roles: {str(e)}'
        }), 500

@auth_bp.route('/users/<int:user_id>/role', methods=['PUT'])
@require_auth
def update_user_role(user_id):
    """
    Update a user's role
    Requires authentication and administrator role (role_id = 1)
    
    Expected JSON payload:
    {
        "role_id": 1  // New role_id to assign
    }
    """
    try:
        from config.postgre import get_db_connection, return_db_connection
        from datetime import datetime
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get current user info to check role
        current_user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not current_user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        # Check if current user is administrator
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # Check if current user has administrator role
            check_admin_query = """
            SELECT COUNT(*) FROM user_role_assignments ura
            JOIN user_roles ur ON ura.role_id = ur.role_id
            WHERE ura.user_id = %s AND ur.role_id = 1 AND ura.is_active = TRUE
            """
            cursor.execute(check_admin_query, (current_user_info['user_id'],))
            is_admin = cursor.fetchone()[0] > 0
            
            if not is_admin:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Access denied. Administrator role required.'
                }), 403
            
            # Get request data
            data = request.get_json()
            if not data or 'role_id' not in data:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'role_id is required in request body'
                }), 400
            
            new_role_id = data['role_id']
            
            # Validate that the role exists
            check_role_query = """
            SELECT role_id FROM user_roles WHERE role_id = %s
            """
            cursor.execute(check_role_query, (new_role_id,))
            role_exists = cursor.fetchone()
            
            if not role_exists:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': f'Role with ID {new_role_id} does not exist'
                }), 400
            
            # Check if target user exists
            check_user_query = """
            SELECT user_id FROM users WHERE user_id = %s
            """
            cursor.execute(check_user_query, (user_id,))
            user_exists = cursor.fetchone()
            
            if not user_exists:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': f'User with ID {user_id} does not exist'
                }), 404
            
            # Deactivate existing role assignments
            deactivate_query = """
            UPDATE user_role_assignments
            SET is_active = FALSE
            WHERE user_id = %s AND is_active = TRUE
            """
            cursor.execute(deactivate_query, (user_id,))
            
            # Check if role assignment already exists (even if inactive)
            check_existing_query = """
            SELECT assignment_id FROM user_role_assignments
            WHERE user_id = %s AND role_id = %s
            """
            cursor.execute(check_existing_query, (user_id, new_role_id))
            existing_assignment = cursor.fetchone()
            
            if existing_assignment:
                # Reactivate existing assignment
                reactivate_query = """
                UPDATE user_role_assignments
                SET is_active = TRUE,
                    assigned_at = %s,
                    assigned_by = %s
                WHERE user_id = %s AND role_id = %s
                """
                cursor.execute(reactivate_query, (
                    datetime.utcnow(),
                    current_user_info['user_id'],
                    user_id,
                    new_role_id
                ))
            else:
                # Create new assignment
                insert_query = """
                INSERT INTO user_role_assignments (user_id, role_id, assigned_by, assigned_at, is_active)
                VALUES (%s, %s, %s, %s, TRUE)
                """
                cursor.execute(insert_query, (
                    user_id,
                    new_role_id,
                    current_user_info['user_id'],
                    datetime.utcnow()
                ))
            
            connection.commit()
            cursor.close()
            return_db_connection(connection)
            
            print(f"Role updated for user {user_id} to role_id {new_role_id} by user {current_user_info['user_id']}")
            
            return jsonify({
                'success': True,
                'message': f'User role updated successfully',
                'user_id': user_id,
                'role_id': new_role_id
            }), 200
            
        except Exception as db_error:
            print(f"Database error in update_user_role: {db_error}")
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
        print(f"Exception in update_user_role: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to update user role: {str(e)}'
        }), 500

@auth_bp.route('/users', methods=['POST'])
@require_auth
def create_user():
    """
    Create a new user
    Requires authentication and administrator role (role_id = 1)
    
    Expected JSON payload:
    {
        "email": "user@example.com",
        "password": "secure_password",
        "role_id": 2  // Optional, defaults to 2 (analista) if not provided
    }
    """
    try:
        from config.postgre import get_db_connection, return_db_connection
        from datetime import datetime
        import firebase_admin
        from firebase_admin import auth as firebase_auth_admin
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get current user info to check role
        current_user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not current_user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        # Check if current user is administrator
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # Check if current user has administrator role
            check_admin_query = """
            SELECT COUNT(*) FROM user_role_assignments ura
            JOIN user_roles ur ON ura.role_id = ur.role_id
            WHERE ura.user_id = %s AND ur.role_id = 1 AND ura.is_active = TRUE
            """
            cursor.execute(check_admin_query, (current_user_info['user_id'],))
            is_admin = cursor.fetchone()[0] > 0
            
            if not is_admin:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Access denied. Administrator role required.'
                }), 403
            
            # Get request data
            data = request.get_json()
            if not data:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Request body is required'
                }), 400
            
            email = data.get('email', '').strip()
            password = data.get('password', '')
            role_id = data.get('role_id', 2)  # Default to analista role
            
            # Validate input
            if not email:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Email is required'
                }), 400
            
            if not password:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Password is required'
                }), 400
            
            if len(password) < 6:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Password must be at least 6 characters long'
                }), 400
            
            # Validate role_id if provided
            if role_id:
                check_role_query = """
                SELECT role_id FROM user_roles WHERE role_id = %s
                """
                cursor.execute(check_role_query, (role_id,))
                role_exists = cursor.fetchone()
                
                if not role_exists:
                    cursor.close()
                    return_db_connection(connection)
                    return jsonify({
                        'success': False,
                        'error': f'Role with ID {role_id} does not exist'
                    }), 400
            
            # Check if user already exists in database
            check_existing_query = """
            SELECT user_id FROM users WHERE email = %s
            """
            cursor.execute(check_existing_query, (email,))
            existing_user = cursor.fetchone()
            
            if existing_user:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'User with this email already exists'
                }), 400
            
            # Create Firebase user using Admin SDK
            try:
                if not firebase_admin._apps:
                    cursor.close()
                    return_db_connection(connection)
                    return jsonify({
                        'success': False,
                        'error': 'Firebase Admin SDK not initialized'
                    }), 500
                
                # Create user in Firebase
                firebase_user = firebase_auth_admin.create_user(
                    email=email,
                    password=password,
                    email_verified=False  # User will need to verify email
                )
                
                print(f"Firebase user created: {firebase_user.uid}")
                
            except firebase_auth_admin.EmailAlreadyExistsError:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'User with this email already exists in Firebase'
                }), 400
            except Exception as firebase_error:
                cursor.close()
                return_db_connection(connection)
                print(f"Firebase error creating user: {firebase_error}")
                return jsonify({
                    'success': False,
                    'error': f'Failed to create Firebase user: {str(firebase_error)}'
                }), 500
            
            # Store user in database with created_by set to current admin
            user_info = {
                'uid': firebase_user.uid,
                'email': email
            }
            
            # Store user with created_by set to current admin
            store_success = firebase_auth_service._store_user_info(
                user_info, 
                created_by_user_id=current_user_info['user_id']
            )
            
            if not store_success:
                # If database insert fails, try to delete Firebase user
                try:
                    firebase_auth_admin.delete_user(firebase_user.uid)
                except:
                    pass
                
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Failed to store user in database'
                }), 500
            
            # Get the newly created user_id
            get_user_query = """
            SELECT user_id FROM users WHERE firebase_uid = %s
            """
            cursor.execute(get_user_query, (firebase_user.uid,))
            new_user_result = cursor.fetchone()
            
            if not new_user_result:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Failed to retrieve created user'
                }), 500
            
            new_user_id = new_user_result[0]
            
            # Assign role to the new user (no trigger, so we must do it explicitly)
            # Check if role assignment already exists (shouldn't happen for new users, but check anyway)
            check_role_assignment_query = """
            SELECT assignment_id FROM user_role_assignments
            WHERE user_id = %s AND role_id = %s
            """
            cursor.execute(check_role_assignment_query, (new_user_id, role_id))
            existing_assignment = cursor.fetchone()
            
            if existing_assignment:
                # Reactivate existing assignment if it exists
                reactivate_query = """
                UPDATE user_role_assignments
                SET is_active = TRUE,
                    assigned_at = %s,
                    assigned_by = %s
                WHERE user_id = %s AND role_id = %s
                """
                cursor.execute(reactivate_query, (
                    datetime.utcnow(),
                    current_user_info['user_id'],
                    new_user_id,
                    role_id
                ))
            else:
                # Create new role assignment
                insert_role_query = """
                INSERT INTO user_role_assignments (user_id, role_id, assigned_by, assigned_at, is_active)
                VALUES (%s, %s, %s, %s, TRUE)
                """
                cursor.execute(insert_role_query, (
                    new_user_id,
                    role_id,
                    current_user_info['user_id'],
                    datetime.utcnow()
                ))
            
            connection.commit()
            cursor.close()
            return_db_connection(connection)
            
            print(f"User created successfully: {email} by admin {current_user_info['user_id']}")
            
            return jsonify({
                'success': True,
                'message': 'User created successfully',
                'data': {
                    'user_id': new_user_id,
                    'email': email,
                    'firebase_uid': firebase_user.uid
                }
            }), 201
            
        except Exception as db_error:
            print(f"Database error in create_user: {db_error}")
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
        print(f"Exception in create_user: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to create user: {str(e)}'
        }), 500

@auth_bp.route('/users/<int:user_id>', methods=['DELETE'])
@require_auth
def delete_user(user_id):
    """
    Delete a user
    Requires authentication and administrator role (role_id = 1)
    
    This will:
    1. Delete the user from Firebase
    2. Delete the user from the database (cascade will handle role assignments)
    """
    try:
        from config.postgre import get_db_connection, return_db_connection
        import firebase_admin
        from firebase_admin import auth as firebase_auth_admin
        
        current_user = get_current_user()
        if not current_user:
            return jsonify({
                'success': False,
                'error': 'No authenticated user found'
            }), 401
        
        # Get current user info to check role
        current_user_info = firebase_auth_service.get_user_by_uid(current_user['user_id'])
        if not current_user_info:
            return jsonify({
                'success': False,
                'error': 'User profile not found'
            }), 404
        
        # Prevent users from deleting themselves
        if current_user_info['user_id'] == user_id:
            return jsonify({
                'success': False,
                'error': 'You cannot delete your own account'
            }), 400
        
        # Check if current user is administrator
        connection = get_db_connection()
        if not connection:
            return jsonify({
                'success': False,
                'error': 'Database connection failed'
            }), 500
        
        try:
            cursor = connection.cursor()
            
            # Check if current user has administrator role
            check_admin_query = """
            SELECT COUNT(*) FROM user_role_assignments ura
            JOIN user_roles ur ON ura.role_id = ur.role_id
            WHERE ura.user_id = %s AND ur.role_id = 1 AND ura.is_active = TRUE
            """
            cursor.execute(check_admin_query, (current_user_info['user_id'],))
            is_admin = cursor.fetchone()[0] > 0
            
            if not is_admin:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': 'Access denied. Administrator role required.'
                }), 403
            
            # Get user information before deletion
            get_user_query = """
            SELECT user_id, firebase_uid, email FROM users WHERE user_id = %s
            """
            cursor.execute(get_user_query, (user_id,))
            user_to_delete = cursor.fetchone()
            
            if not user_to_delete:
                cursor.close()
                return_db_connection(connection)
                return jsonify({
                    'success': False,
                    'error': f'User with ID {user_id} not found'
                }), 404
            
            user_id_db, firebase_uid, email = user_to_delete
            
            # Delete user from Firebase first
            try:
                if not firebase_admin._apps:
                    cursor.close()
                    return_db_connection(connection)
                    return jsonify({
                        'success': False,
                        'error': 'Firebase Admin SDK not initialized'
                    }), 500
                
                # Delete user from Firebase
                firebase_auth_admin.delete_user(firebase_uid)
                print(f"Firebase user deleted: {firebase_uid}")
                
            except firebase_auth_admin.UserNotFoundError:
                # User doesn't exist in Firebase, but continue with database deletion
                print(f"Firebase user not found: {firebase_uid}, continuing with database deletion")
            except Exception as firebase_error:
                cursor.close()
                return_db_connection(connection)
                print(f"Firebase error deleting user: {firebase_error}")
                return jsonify({
                    'success': False,
                    'error': f'Failed to delete Firebase user: {str(firebase_error)}'
                }), 500
            
            # Delete user from database (cascade will handle role assignments)
            delete_user_query = """
            DELETE FROM users WHERE user_id = %s
            """
            cursor.execute(delete_user_query, (user_id,))
            
            connection.commit()
            cursor.close()
            return_db_connection(connection)
            
            print(f"User deleted successfully: {email} (ID: {user_id}) by admin {current_user_info['user_id']}")
            
            return jsonify({
                'success': True,
                'message': f'User {email} deleted successfully',
                'user_id': user_id
            }), 200
            
        except Exception as db_error:
            print(f"Database error in delete_user: {db_error}")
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
        print(f"Exception in delete_user: {str(e)}")
        return jsonify({
            'success': False,
            'error': f'Failed to delete user: {str(e)}'
        }), 500

@auth_bp.route('/health', methods=['GET'])
def auth_health():
    """
    Health check for authentication service
    """
    try:
        # Check if Firebase is initialized
        firebase_status = "connected" if firebase_auth_service.firebase_app else "disconnected"
        
        return jsonify({
            'success': True,
            'message': 'Authentication service is healthy',
            'data': {
                'firebase_status': firebase_status,
                'service': 'authentication'
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': f'Authentication service health check failed: {str(e)}'
        }), 500
