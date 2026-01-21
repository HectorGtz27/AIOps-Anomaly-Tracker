export interface User {
  user_id: number;
  email: string;
  role: string;
  role_id?: number | null;
  assigned_by: string | null;
  created_by: string | null;
}

export interface UsersResponse {
  success: boolean;
  users: User[];
  error?: string;
}

export interface Role {
  role_id: number;
  role_name: string;
  description: string;
}

export interface RolesResponse {
  success: boolean;
  roles: Role[];
  error?: string;
}

export interface UpdateRoleResponse {
  success: boolean;
  message?: string;
  user_id?: number;
  role_id?: number;
  error?: string;
}

const API_URL = import.meta.env.VITE_API_URL;

export async function getAllUsers(): Promise<UsersResponse> {
  const { authService } = await import('@/services/auth');
  
  const response = await authService.authenticatedRequest(`${API_URL}/auth/users`, {
    method: 'GET',
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to fetch users');
  }

  const data: UsersResponse = await response.json();
  return data;
}

export async function getRoles(): Promise<RolesResponse> {
  const { authService } = await import('@/services/auth');
  
  const response = await authService.authenticatedRequest(`${API_URL}/auth/roles`, {
    method: 'GET',
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to fetch roles');
  }

  const data: RolesResponse = await response.json();
  return data;
}

export async function updateUserRole(userId: number, roleId: number): Promise<UpdateRoleResponse> {
  const { authService } = await import('@/services/auth');
  
  const response = await authService.authenticatedRequest(`${API_URL}/auth/users/${userId}/role`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ role_id: roleId }),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to update user role');
  }

  const data: UpdateRoleResponse = await response.json();
  return data;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  role_id?: number;
}

export interface CreateUserResponse {
  success: boolean;
  message?: string;
  data?: {
    user_id: number;
    email: string;
    firebase_uid: string;
  };
  error?: string;
}

export async function createUser(userData: CreateUserRequest): Promise<CreateUserResponse> {
  const { authService } = await import('@/services/auth');
  
  const response = await authService.authenticatedRequest(`${API_URL}/auth/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to create user');
  }

  const data: CreateUserResponse = await response.json();
  return data;
}

export interface DeleteUserResponse {
  success: boolean;
  message?: string;
  user_id?: number;
  error?: string;
}

export async function deleteUser(userId: number): Promise<DeleteUserResponse> {
  const { authService } = await import('@/services/auth');
  
  const response = await authService.authenticatedRequest(`${API_URL}/auth/users/${userId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to delete user');
  }

  const data: DeleteUserResponse = await response.json();
  return data;
}

