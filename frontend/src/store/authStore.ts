import { create } from 'zustand';

interface User {
  name: string;
  email: string;
  role: string;
}

interface AuthState {
  token: string | null;
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, name: string, role: string, email: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Load initial state from localStorage
  const savedToken = localStorage.getItem('qagls_token');
  const savedUser = localStorage.getItem('qagls_user');
  
  let user: User | null = null;
  if (savedUser) {
    try {
      user = JSON.parse(savedUser);
    } catch (e) {
      console.error("Failed to parse user info");
    }
  }

  return {
    token: savedToken,
    user,
    isAuthenticated: !!savedToken,
    
    login: (token, name, role, email) => {
      localStorage.setItem('qagls_token', token);
      const userInfo = { name, role, email };
      localStorage.setItem('qagls_user', JSON.stringify(userInfo));
      set({ token, user: userInfo, isAuthenticated: true });
    },
    
    logout: () => {
      localStorage.removeItem('qagls_token');
      localStorage.removeItem('qagls_user');
      set({ token: null, user: null, isAuthenticated: false });
    }
  };
});
