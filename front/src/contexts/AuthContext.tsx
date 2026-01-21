import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authService, type AuthUser, type AuthResponse } from '../services/auth';

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signInWithEmail: (email: string, password: string) => Promise<AuthResponse>;
  createUser: (email: string, password: string) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  refreshToken: () => Promise<AuthResponse>;
  verifyToken: () => Promise<AuthResponse>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Set up auth state listener
    const unsubscribe = authService.onAuthStateChange((authUser) => {
      setUser(authUser);
      setIsLoading(false);
    });

    // Cleanup listener on unmount
    return unsubscribe;
  }, []);

  const signInWithEmail = async (email: string, password: string): Promise<AuthResponse> => {
    try {
      const result = await authService.signInWithEmail(email, password);
      return result;
    } catch (error) {
      // Re-throw to let LoginForm handle it
      throw error;
    }
  };

  const createUser = async (email: string, password: string): Promise<AuthResponse> => {
    setIsLoading(true);
    try {
      const result = await authService.createUser(email, password);
      return result;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    setIsLoading(true);
    try {
      await authService.signOut();
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string }> => {
    return await authService.resetPassword(email);
  };

  const refreshToken = async (): Promise<AuthResponse> => {
    return await authService.refreshToken();
  };

  const verifyToken = async (): Promise<AuthResponse> => {
    return await authService.verifyToken();
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: authService.isAuthenticated(),
    isLoading,
    signInWithEmail,
    createUser,
    signOut,
    resetPassword,
    refreshToken,
    verifyToken
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
