import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore session from localStorage
    const token = localStorage.getItem('dayflow_token');
    if (token) {
      authAPI.me()
        .then((res) => {
          setUser(res.data.user);
          setEmployee(res.data.employee);
        })
        .catch(() => {
          localStorage.removeItem('dayflow_token');
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password, role, adminSecret) => {
    const res = await authAPI.login({ email, password, role, admin_secret: adminSecret });
    localStorage.setItem('dayflow_token', res.data.access_token);
    localStorage.setItem('dayflow_login_role', role);
    setUser(res.data.user);
    setEmployee(res.data.employee);
    return res.data;
  };

  const signup = async (data) => {
    const res = await authAPI.signup(data);
    localStorage.setItem('dayflow_token', res.data.access_token);
    localStorage.setItem('dayflow_login_role', 'admin');
    setUser(res.data.user);
    setEmployee(res.data.employee);
    return res.data;
  };

  const logout = async () => {
    try {
      if (localStorage.getItem('dayflow_token')) await authAPI.logout();
    } catch (error) {
      console.error('Failed to record logout:', error);
    }
    localStorage.removeItem('dayflow_token');
    localStorage.removeItem('dayflow_login_role');
    localStorage.removeItem('dayflow_user');
    localStorage.removeItem('dayflow_employee');
    setUser(null);
    setEmployee(null);
  };

  const isAdmin = user?.role === 'admin' || user?.role === 'hr';
  const isManager = user?.role === 'manager';

  return (
    <AuthContext.Provider value={{
      user, employee, loading, login, signup, logout,
      isAdmin, isManager, setUser, setEmployee,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
