import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || (
  import.meta.env.PROD ? '/api' : 'http://localhost:5000/api'
);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dayflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('dayflow_token');
      localStorage.removeItem('dayflow_user');
      localStorage.removeItem('dayflow_employee');

      const isLoginRequest = error.config?.url?.includes('/auth/login');
      const isOnLoginPage = typeof window !== 'undefined' && window.location.pathname === '/login';

      if (!isLoginRequest && !isOnLoginPage && typeof window !== 'undefined') {
        const searchParams = new URLSearchParams(window.location.search);
        const currentRole = searchParams.get('role') || localStorage.getItem('dayflow_login_role') || 'employee';
        window.location.href = `/login?role=${currentRole}`;
      }
    }
    return Promise.reject(error);
  }
);

// --- Auth ---
export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  signup: (data) => api.post('/auth/admin-signup', data),
  logout: () => api.post('/auth/logout'),
  getAdminSecretStatus: () => api.get('/auth/admin-secret/status'),
  setAdminSecret: (data) => api.put('/auth/admin-secret', data),
  provision: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// --- Employees ---
export const employeesAPI = {
  getAll: (params) => api.get('/employees/', { params }),
  create: (data) => authAPI.provision(data),
  getById: (id) => api.get(`/employees/${id}`),
  update: (id, data) => api.put(`/employees/${id}`, data),
  delete: (id) => api.delete(`/employees/${id}`),
  getDepartments: () => api.get('/employees/departments'),
  createDepartment: (data) => api.post('/employees/departments', data),
};

// --- Attendance ---
export const attendanceAPI = {
  checkIn: () => api.post('/attendance/check-in'),
  checkOut: () => api.post('/attendance/check-out'),
  getToday: () => api.get('/attendance/today'),
  getHistory: (params) => api.get('/attendance/history', { params }),
  getTeamToday: () => api.get('/attendance/team-today'),
};

// --- Leave ---
export const leaveAPI = {
  getTypes: () => api.get('/leave/types'),
  createType: (data) => api.post('/leave/types', data),
  createRequest: (data) => api.post('/leave/request', data),
  getRequests: (params) => api.get('/leave/requests', { params }),
  approve: (id) => api.put(`/leave/requests/${id}/approve`),
  reject: (id, data) => api.put(`/leave/requests/${id}/reject`, data),
  getBalance: (params) => api.get('/leave/balance', { params }),
};

// --- Payroll ---
export const payrollAPI = {
  generate: (data) => api.post('/payroll/generate', data),
  bulkGenerate: (data) => api.post('/payroll/bulk-generate', data),
  getAll: (params) => api.get('/payroll/', { params }),
  process: (id, data) => api.put(`/payroll/${id}/process`, data),
  downloadPayslip: (id) => api.get(`/payroll/${id}/payslip`, { responseType: 'blob' }),
};

// --- Analytics ---
export const analyticsAPI = {
  getDashboard: () => api.get('/analytics/dashboard'),
  getAttendanceTrend: () => api.get('/analytics/attendance-trend'),
  getLeaveSummary: () => api.get('/analytics/leave-summary'),
};

// --- AI ---
export const aiAPI = {
  chat: (message, apiKey) => api.post('/ai/chat', { message, api_key: apiKey }),
  setKey: (apiKey) => api.post('/ai/set-key', { api_key: apiKey }),
};

export default api;
