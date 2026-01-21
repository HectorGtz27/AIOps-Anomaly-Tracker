import { useState, useEffect } from 'react';
import { authService } from '@/services/auth';

export interface UserRole {
  role_id: number;
  role_name: string;
  description: string;
}

export interface UserProfile {
  user: {
    user_id: number;
    firebase_uid: string;
    email: string;
    created_at: string;
    last_login: string | null;
  };
  roles: UserRole[];
  permissions: Record<string, string[]>;
  authenticated: boolean;
}

export function useUserRoles() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const response = await authService.getUserProfile();
        
        if (response.success && response.data) {
          setProfile(response.data);
          setError(null);
        } else {
          setError(response.error || 'Failed to load user profile');
          setProfile(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load user profile');
        setProfile(null);
      } finally {
        setLoading(false);
      }
    };

    // Only fetch if user is authenticated
    if (authService.isAuthenticated()) {
      fetchProfile();
    } else {
      setLoading(false);
      setProfile(null);
    }
  }, []);

  // Check if user has a specific role_id
  const hasRoleId = (roleId: number): boolean => {
    if (!profile) return false;
    
    // Use role_id directly from backend (no hardcoded mapping)
    return profile.roles.some(role => role.role_id === roleId);
  };

  // Check if user has a specific role name
  const hasRole = (roleName: string): boolean => {
    if (!profile) return false;
    return profile.roles.some(role => role.role_name === roleName);
  };

  // Check if user has a specific permission
  const hasPermission = (resource: string, action: string): boolean => {
    if (!profile) return false;
    return profile.permissions[resource]?.includes(action) ?? false;
  };

  return {
    profile,
    loading,
    error,
    hasRoleId,
    hasRole,
    hasPermission
  };
}

