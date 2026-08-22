import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, ArrowRight, ArrowLeft, ShieldCheck, Users, Sparkles, UserPlus, LogIn } from 'lucide-react';
import { WorkSphereLogo } from '../components/VectorIcons';
import './Login.css';

export default function Login() {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    confirm_password: '',
    admin_secret: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const queryRole = searchParams.get('role');
  const loginRole = queryRole === 'admin' ? 'admin' : queryRole === 'employee' ? 'employee' : (localStorage.getItem('dayflow_login_role') || 'admin');
  const [authMode, setAuthMode] = useState(searchParams.get('mode') === 'signup' && loginRole === 'admin' ? 'signup' : 'signin');

  const isSignUp = loginRole === 'admin' && authMode === 'signup';

  const handleRoleChange = (role) => {
    setError('');
    setAuthMode('signin');
    navigate(`/login?role=${role}`, { replace: true });
  };

  const handleModeToggle = (mode) => {
    setError('');
    setAuthMode(mode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSignUp) {
      if (formData.password !== formData.confirm_password) {
        setError('Passwords do not match');
        return;
      }
      if (formData.password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
      if (formData.admin_secret && formData.admin_secret.length < 8) {
        setError('Admin secret key must be at least 8 characters');
        return;
      }

      setLoading(true);
      try {
        await signup({
          first_name: formData.first_name,
          last_name: formData.last_name,
          email: formData.email,
          password: formData.password,
          admin_secret: formData.admin_secret || undefined,
        });
        navigate('/dashboard', { replace: true });
      } catch (err) {
        setError(err.response?.data?.error || 'Admin sign up failed');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Standard Sign In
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
    setFormData({
      ...formData,
      email: 'admin@dayflow.com',
      password: 'admin123',
      admin_secret: 'MyAdminKey2026',
    });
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
          <div className="showcase-mark"><WorkSphereLogo size={26} /></div>
          <p className="showcase-kicker">WorkSphere / 360</p>
          <h1>Make every<br /><em>workday</em> count.</h1>
          <p className="showcase-copy">One calm command center for people, time, and progress.</p>
          <div className="showcase-rule"></div>
          <div className="showcase-metrics">
            <div><ShieldCheck size={15} /><span>Secure access</span></div>
            <div><Users size={15} /><span>One connected team</span></div>
            <div><Sparkles size={15} /><span>Smarter decisions</span></div>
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
              <WorkSphereLogo size={28} />
              <div>
                <h1 className="login-brand-name">WorkSphere</h1>
                <p className="login-brand-tag">360° Workforce Ecosystem</p>
              </div>
            </div>

            {/* Header */}
            <div className="login-header">
              <h2>{isSignUp ? 'Create Admin Account' : 'Welcome back'}</h2>
              <p>
                {loginRole === 'admin'
                  ? (isSignUp
                      ? 'Register your organization admin workspace. You can configure your secret key now or in your Profile.'
                      : 'Admin and HR access to the complete workforce workspace')
                  : 'Employee access using your generated Login ID or work email'}
              </p>
            </div>

            {/* Role switch */}
            <div className="login-mode-switch" aria-label="Choose login type">
              <button
                type="button"
                className={loginRole === 'admin' ? 'active' : ''}
                onClick={() => handleRoleChange('admin')}
              >
                Admin Access
              </button>
              <button
                type="button"
                className={loginRole === 'employee' ? 'active' : ''}
                onClick={() => handleRoleChange('employee')}
              >
                Employee Login
              </button>
            </div>

            {/* Admin Sub-mode (Sign In vs Sign Up) */}
            {loginRole === 'admin' && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 16, background: '#f1f5f9', padding: 4, borderRadius: 8 }}>
                <button
                  type="button"
                  style={{
                    flex: 1,
                    padding: '6px 12px',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: authMode === 'signin' ? '#ffffff' : 'transparent',
                    color: authMode === 'signin' ? '#0f172a' : '#64748b',
                    boxShadow: authMode === 'signin' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                  onClick={() => handleModeToggle('signin')}
                >
                  <LogIn size={14} /> Sign In
                </button>
                <button
                  type="button"
                  style={{
                    flex: 1,
                    padding: '6px 12px',
                    border: 'none',
                    borderRadius: 6,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: authMode === 'signup' ? '#ffffff' : 'transparent',
                    color: authMode === 'signup' ? '#059669' : '#64748b',
                    boxShadow: authMode === 'signup' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                  onClick={() => handleModeToggle('signup')}
                >
                  <UserPlus size={14} /> Sign Up
                </button>
              </div>
            )}

            {error && <div className="login-error">{error}</div>}

            <form onSubmit={handleSubmit} className="login-form">
              {isSignUp && (
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input
                      type="text"
                      name="first_name"
                      className="form-input"
                      placeholder="e.g. John"
                      value={formData.first_name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input
                      type="text"
                      name="last_name"
                      className="form-input"
                      placeholder="e.g. Doe"
                      value={formData.last_name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="form-group">
                <label className="form-label">
                  {loginRole === 'admin'
                    ? (isSignUp ? 'Admin Work Email' : 'Admin Email')
                    : 'Employee Login ID or Email'}
                </label>
                <input
                  type={loginRole === 'admin' ? 'email' : 'text'}
                  name="email"
                  className="form-input"
                  placeholder={
                    loginRole === 'admin'
                      ? 'admin@yourcompany.com'
                      : 'e.g. JODO20250001 or employee@company.com'
                  }
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">{isSignUp ? 'Create Password' : 'Password'}</label>
                <div className="password-wrapper">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    className="form-input"
                    placeholder={isSignUp ? 'Min. 6 characters' : 'Enter your password'}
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

              {isSignUp && (
                <div className="form-group">
                  <label className="form-label">Confirm Password</label>
                  <input
                    type="password"
                    name="confirm_password"
                    className="form-input"
                    placeholder="Confirm your password"
                    value={formData.confirm_password}
                    onChange={handleChange}
                    required
                  />
                </div>
              )}

              {loginRole === 'admin' && (
                <div className="form-group">
                  <label className="form-label">
                    Admin Secret Key{' '}
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 400 }}>
                      (Optional — can also be set in Profile)
                    </span>
                  </label>
                  <input
                    type="password"
                    name="admin_secret"
                    className="form-input"
                    placeholder={isSignUp ? 'Optional secret key (min 8 chars)' : 'Enter admin secret key (if set)'}
                    value={formData.admin_secret}
                    onChange={handleChange}
                  />
                </div>
              )}

              <button type="submit" className="login-submit-btn" disabled={loading}>
                {loading ? (
                  <span className="spinner"></span>
                ) : (
                  <>
                    {isSignUp ? 'Create Admin Account' : 'Sign In'}
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>

            <div className="login-footer">
              {loginRole === 'admin' ? (
                <p>
                  {isSignUp ? (
                    <>
                      Already have an Admin account?
                      <button
                        type="button"
                        className="toggle-auth-btn"
                        onClick={() => handleModeToggle('signin')}
                      >
                        Sign in
                      </button>
                    </>
                  ) : (
                    <>
                      First time setting up your organization?
                      <button
                        type="button"
                        className="toggle-auth-btn"
                        onClick={() => handleModeToggle('signup')}
                      >
                        Sign up as Admin
                      </button>
                    </>
                  )}
                </p>
              ) : (
                <p>Employee accounts are created by your HR or Admin team.</p>
              )}
            </div>

            {loginRole === 'admin' && !isSignUp && (
              <div className="demo-hint">
                <div className="demo-hint-title">Demo admin access</div>
                <div className="demo-hint-row"><span>Email</span><strong>admin@dayflow.com</strong></div>
                <div className="demo-hint-row"><span>Password</span><strong>admin123</strong></div>
                <button type="button" className="demo-fill-btn" onClick={fillDemoCredentials}>Use demo admin credentials</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
