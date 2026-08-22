import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';
import { WorkSphereLogo } from '../components/VectorIcons';
import './Login.css';

export default function Login() {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(formData.email, formData.password);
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
            <p>Sign in with your Login ID or email to access your HR workspace</p>
          </div>

          {error && <div className="login-error">{error}</div>}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label className="form-label">Login ID or Email</label>
              <input
                type="text"
                name="email"
                className="form-input"
                placeholder="e.g. WSDO20250001 or admin@dayflow.com"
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
            <span>Demo: <strong>admin@dayflow.com</strong> / <strong>admin123</strong></span>
          </div>
        </div>
      </div>
    </div>
  );
}
