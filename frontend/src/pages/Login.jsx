import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, ArrowRight, ArrowLeft, ShieldCheck, Users, Sparkles } from 'lucide-react';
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

  const fillDemoCredentials = () => {
    setFormData({ ...formData, email: 'admin@dayflow.com', password: 'admin123', admin_secret: 'MyAdminKey2026' });
    setError('');
  };

  return (
    <div className="login-page">
      {/* Animated Background */}
      <div className="login-bg-effects">
        <div className="login-orb login-orb-1"></div>
        <div className="login-orb login-orb-2"></div>
      </div>

      <div className="login-wrapper">
        <section className="login-showcase">
          <div className="showcase-mark"><WorkSphereLogo size={44} /></div>
          <p className="showcase-kicker">WorkSphere / 360</p>
          <h1>Make every<br /><em>workday</em> count.</h1>
          <p className="showcase-copy">One calm command center for people, time, and progress.</p>
          <div className="showcase-rule"></div>
          <div className="showcase-metrics">
            <div><ShieldCheck size={17} /><span>Secure access</span></div>
            <div><Users size={17} /><span>One connected team</span></div>
            <div><Sparkles size={17} /><span>Smarter decisions</span></div>
          </div>
          <div className="showcase-orbit orbit-one"></div>
          <div className="showcase-orbit orbit-two"></div>
        </section>

        <div className="login-panel">
          <button className="back-to-landing" onClick={() => navigate('/')}>
            <ArrowLeft size={17} />
            <span>Back to Home</span>
          </button>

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

          <div className="login-mode-switch" aria-label="Choose login type">
            <button type="button" className={loginRole === 'admin' ? 'active' : ''} onClick={() => navigate('/login?role=admin')}>Admin Login</button>
            <button type="button" className={loginRole === 'employee' ? 'active' : ''} onClick={() => navigate('/login?role=employee')}>Employee Login</button>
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
            {loginRole === 'admin' ? (
              <>
                <div className="demo-hint-title">Demo admin access</div>
                <div className="demo-hint-row"><span>Email</span><strong>admin@dayflow.com</strong></div>
                <div className="demo-hint-row"><span>Password</span><strong>admin123</strong></div>
                <p>Enter your private admin secret key above.</p>
                <div className="demo-hint-row"><span>Demo key</span><strong>MyAdminKey2026</strong></div>
                <button type="button" className="demo-fill-btn" onClick={fillDemoCredentials}>Use all demo credentials</button>
              </>
            ) : (
              <span>Use the Login ID and password given to you by your HR or Admin team.</span>
            )}
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}
