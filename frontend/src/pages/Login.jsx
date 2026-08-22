import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { WorkSphereLogo } from '../components/VectorIcons';
import './Login.css';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '', admin_secret: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const loginRole = searchParams.get('role') === 'admin' ? 'admin' : 'employee';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData.email, formData.password, loginRole, formData.admin_secret);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="login-page">
      {/* Animated Background */}
      <div className="login-bg-effects">
        <div className="login-orb login-orb-1"></div>
        <div className="login-orb login-orb-2"></div>
      </div>

      <div className="login-wrapper">
        {/* Back to Landing */}
        <button className="back-to-landing" onClick={() => navigate('/')}>
          <ArrowLeft size={18} />
          <span>Back to Home</span>
        </button>

        {/* Auth Card */}
        <div className="login-card">
          {/* Brand */}
          <div className="login-brand">
            <WorkSphereLogo size={36} />
            <div>
              <h1 className="login-brand-name">WorkSphere</h1>
              <p className="login-brand-tag">360° Workforce Ecosystem</p>
            </div>
          </div>

          {/* Header */}
          <div className="login-header">
            <h2>Welcome back</h2>
            <p>{loginRole === 'admin' ? 'Admin and HR access to the complete workforce workspace' : 'Employee access using your generated Login ID or work email'}</p>
          </div>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label className="form-label">{loginRole === 'admin' ? 'Admin Email' : 'Employee Login ID or Email'}</label>
              <input
                type="text"
                name="email"
                className="form-input"
                placeholder={loginRole === 'admin' ? 'admin@dayflow.com' : 'e.g. JODO20250001 or employee@company.com'}
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="password-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  className="form-input"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {loginRole === 'admin' && (
              <div className="form-group">
                <label className="form-label">Admin Secret Key</label>
                <input
                  type="password"
                  name="admin_secret"
                  className="form-input"
                  placeholder="Enter your private admin key"
                  value={formData.admin_secret}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <button type="submit" className="login-submit-btn" disabled={loading}>
              {loading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  Sign In
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <div className="login-footer">
            <p>Accounts are created by your HR or Admin team.</p>
          </div>

          <div className="demo-hint">
            <span>Demo password: <strong>admin123</strong>. The admin secret key is private and configurable in Profile → Security.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
