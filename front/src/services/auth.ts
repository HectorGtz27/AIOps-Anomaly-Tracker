import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail
} from 'firebase/auth';

// Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// API URL from environment variables
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export interface AuthResponse {
  success: boolean;
  data?: {
    jwt_token: string;
    user: AuthUser;
    expires_in: number;
  };
  error?: string;
}

class AuthService {
  private jwtToken: string | null = null;
  private user: AuthUser | null = null;
  private authListeners: ((user: AuthUser | null) => void)[] = [];
  private readonly JWT_TOKEN_KEY = 'aiops_jwt_token';

  constructor() {
    // Restore JWT token from localStorage
    this.restoreTokenFromStorage();

    // Listen for auth state changes
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        this.user = {
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL
        };

        // If we have a Firebase user but no JWT token, try to get a new one
        if (!this.jwtToken) {
          await this.refreshTokenFromFirebase();
        }
        // Note: We don't verify the token on page load to avoid unnecessary API calls
        // The token will be verified/refreshed automatically when making authenticated requests
      } else {
        this.user = null;
        this.jwtToken = null;
        this.clearTokenFromStorage();
      }
      
      // Notify listeners
      this.authListeners.forEach(listener => listener(this.user));
    });
  }

  private restoreTokenFromStorage(): void {
    try {
      const storedToken = localStorage.getItem(this.JWT_TOKEN_KEY);
      if (storedToken) {
        this.jwtToken = storedToken;
      }
    } catch (error) {
      console.error('Error restoring token from storage:', error);
    }
  }

  private saveTokenToStorage(token: string): void {
    try {
      localStorage.setItem(this.JWT_TOKEN_KEY, token);
    } catch (error) {
      console.error('Error saving token to storage:', error);
    }
  }

  private clearTokenFromStorage(): void {
    try {
      localStorage.removeItem(this.JWT_TOKEN_KEY);
    } catch (error) {
      console.error('Error clearing token from storage:', error);
    }
  }

  private async refreshTokenFromFirebase(): Promise<void> {
    try {
      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        return;
      }

      const idToken = await firebaseUser.getIdToken(true);
      const result = await this.authenticateWithBackend(idToken);
      
      if (result.success && result.data?.jwt_token) {
        this.jwtToken = result.data.jwt_token;
        this.saveTokenToStorage(this.jwtToken);
      }
    } catch (error) {
      console.error('Error refreshing token from Firebase:', error);
    }
  }

  async signInWithEmail(email: string, password: string): Promise<AuthResponse> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();
      
      return await this.authenticateWithBackend(idToken);
    } catch (error: any) {
      // Provide user-friendly error messages
      let errorMessage = 'Invalid email or password. Please check your credentials and try again.';
      
      // Check error code (Firebase v9+ uses error.code)
      const errorCode = error?.code || '';
      
      // Handle specific Firebase error codes
      if (errorCode === 'auth/invalid-credential') {
        errorMessage = 'Invalid email or password. Please check your credentials and try again.';
      } else if (errorCode === 'auth/wrong-password' || errorCode === 'auth/invalid-password') {
        errorMessage = 'Invalid password. Please try again.';
      } else if (errorCode === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.';
      } else if (errorCode === 'auth/invalid-email') {
        errorMessage = 'Invalid email address format.';
      } else if (errorCode === 'auth/user-disabled') {
        errorMessage = 'This account has been disabled. Please contact support.';
      } else if (errorCode === 'auth/too-many-requests') {
        errorMessage = 'Too many failed login attempts. Please try again later.';
      } else if (errorCode === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (error?.message) {
        // Check if the error message contains common password-related terms
        const errorMsg = error.message.toLowerCase();
        if (errorMsg.includes('password') || errorMsg.includes('credential') || errorMsg.includes('invalid')) {
          errorMessage = 'Invalid email or password. Please check your credentials and try again.';
        } else {
          errorMessage = error.message;
        }
      }
      
      // Only log unexpected errors (not common authentication failures)
      if (!errorCode.startsWith('auth/')) {
        console.error('Unexpected sign in error:', error);
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  async createUser(email: string, password: string): Promise<AuthResponse> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();
      
      return await this.authenticateWithBackend(idToken);
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Account creation failed'
      };
    }
  }

  async signOut(): Promise<void> {
    try {
      await signOut(auth);
      this.jwtToken = null;
      this.user = null;
      this.clearTokenFromStorage();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  }

  async resetPassword(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error: any) {
      // Provide user-friendly error messages
      let errorMessage = 'Password reset failed';
      
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  private async authenticateWithBackend(idToken: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firebase_token: idToken
        })
      });

      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        // Handle non-JSON responses (e.g., HTML error pages)
        if (response.status === 429) {
          return {
            success: false,
            error: 'Too many login attempts. Please wait a minute and try again.'
          };
        }
        const text = await response.text();
        return {
          success: false,
          error: `Server error: ${response.status} ${response.statusText}`
        };
      }

      const data = await response.json();

      // Handle 429 rate limit errors
      if (response.status === 429) {
        return {
          success: false,
          error: data.error || data.message || 'Too many login attempts. Please wait a minute and try again.'
        };
      }

      if (data.success && data.data?.jwt_token) {
        const token = data.data.jwt_token;
        this.jwtToken = token;
        this.saveTokenToStorage(token);
        return data;
      } else {
        return {
          success: false,
          error: data.error || 'Backend authentication failed'
        };
      }
    } catch (error: any) {
      // Handle JSON parsing errors
      if (error.message && error.message.includes('JSON')) {
        return {
          success: false,
          error: 'Server returned an invalid response. Please try again later.'
        };
      }
      return {
        success: false,
        error: error.message || 'Backend authentication failed'
      };
    }
  }

  getCurrentUser(): AuthUser | null {
    return this.user;
  }

  getJwtToken(): string | null {
    return this.jwtToken;
  }

  isAuthenticated(): boolean {
    return this.user !== null && this.jwtToken !== null;
  }

  onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
    this.authListeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      const index = this.authListeners.indexOf(callback);
      if (index > -1) {
        this.authListeners.splice(index, 1);
      }
    };
  }

  async authenticatedRequest(url: string, options: RequestInit = {}): Promise<Response> {
    if (!this.jwtToken) {
      throw new Error('No authentication token available');
    }

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.jwtToken}`,
      ...options.headers
    };

    const response = await fetch(url, {
      ...options,
      headers
    });

    // If we get a 401, the token might be expired
    if (response.status === 401 && this.user) {
      // Try to refresh the token
      await this.refreshTokenFromFirebase();
      // Retry the request with the new token if we have one
      if (this.jwtToken) {
        const newHeaders = {
          ...headers,
          'Authorization': `Bearer ${this.jwtToken}`
        };
        return fetch(url, {
          ...options,
          headers: newHeaders
        });
      }
    }

    return response;
  }

  async refreshToken(): Promise<AuthResponse> {
    try {
      if (!this.user) {
        return {
          success: false,
          error: 'No user logged in'
        };
      }

      const firebaseUser = auth.currentUser;
      if (!firebaseUser) {
        return {
          success: false,
          error: 'No Firebase user found'
        };
      }

      const idToken = await firebaseUser.getIdToken(true);
      
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refresh_token: idToken
        })
      });

      // Check if response is JSON before parsing
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        if (response.status === 429) {
          return {
            success: false,
            error: 'Too many token refresh requests. Please wait a minute and try again.'
          };
        }
        const text = await response.text();
        return {
          success: false,
          error: `Server error: ${response.status} ${response.statusText}`
        };
      }

      const data = await response.json();

      // Handle 429 rate limit errors
      if (response.status === 429) {
        return {
          success: false,
          error: data.error || data.message || 'Too many token refresh requests. Please wait a minute and try again.'
        };
      }

      if (data.success && data.data?.jwt_token) {
        const token = data.data.jwt_token;
        this.jwtToken = token;
        this.saveTokenToStorage(token);
        return data;
      } else {
        return {
          success: false,
          error: data.error || 'Token refresh failed'
        };
      }
    } catch (error: any) {
      // Handle JSON parsing errors
      if (error.message && error.message.includes('JSON')) {
        return {
          success: false,
          error: 'Server returned an invalid response. Please try again later.'
        };
      }
      return {
        success: false,
        error: error.message || 'Token refresh failed'
      };
    }
  }

  async verifyToken(): Promise<AuthResponse> {
    try {
      if (!this.jwtToken) {
        return {
          success: false,
          error: 'No token available'
        };
      }

      const response = await this.authenticatedRequest(`${API_URL}/auth/verify`);
      const data = await response.json();

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Token verification failed'
      };
    }
  }

  async getUserProfile(): Promise<{
    success: boolean;
    data?: {
      user: {
        user_id: number;
        firebase_uid: string;
        email: string;
        created_at: string;
        last_login: string | null;
      };
      roles: Array<{
        role_id: number;
        role_name: string;
        description: string;
      }>;
      permissions: Record<string, string[]>;
      authenticated: boolean;
    };
    error?: string;
  }> {
    try {
      if (!this.jwtToken) {
        return {
          success: false,
          error: 'No token available'
        };
      }

      const response = await this.authenticatedRequest(`${API_URL}/auth/profile`);
      const data = await response.json();

      return data;
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to get user profile'
      };
    }
  }
}

// Create and export singleton instance
export const authService = new AuthService();
export default authService;