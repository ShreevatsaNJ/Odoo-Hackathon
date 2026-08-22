import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { employeesAPI, authAPI } from '../services/api';
import { UserCircle, Shield, KeyRound, Briefcase, Plus, Landmark, DollarSign, BookOpen, Trash2 } from 'lucide-react';
import { SuccessCheckmark } from '../components/VectorIcons';

export default function Profile() {
  const { employee, user, setEmployee } = useAuth();
  
  // Tab control
  const [activeTab, setActiveTab] = useState('personal'); // personal, private, bank, salary, security
  
  // Password change state
  const [passData, setPassData] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passLoading, setPassLoading] = useState(false);
  const [passSuccess, setPassSuccess] = useState('');
  const [passError, setPassError] = useState('');
  const [secretData, setSecretData] = useState({ current_secret: '', new_secret: '', confirm_secret: '' });
  const [secretLoading, setSecretLoading] = useState(false);
  const [secretMessage, setSecretMessage] = useState('');
  const [secretError, setSecretError] = useState('');

  // Editable Profile Form states
  const [profileData, setProfileData] = useState({
    first_name: employee?.first_name || '',
    last_name: employee?.last_name || '',
    phone: employee?.phone || '',
    personal_email: employee?.personal_email || '',
    nationality: employee?.nationality || '',
    marital_status: employee?.marital_status || '',
    date_of_birth: employee?.date_of_birth || '',
    address: employee?.address || '',
    bank_account_number: employee?.bank_account_number || '',
    bank_name: employee?.bank_name || '',
    bank_ifsc_code: employee?.bank_ifsc_code || '',
    about: employee?.about || 'Tell us about yourself...',
    job_love: employee?.job_love || 'What do you love about your job?',
    interests: employee?.interests || 'Your interests and hobbies...',
    skills: employee?.skills || '',
    certifications: employee?.certifications || ''
  });
  
  const [saveLoading, setSaveLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Skills input helper
  const [newSkill, setNewSkill] = useState('');
  const [newCert, setNewCert] = useState('');

  const handleProfileChange = (e) => {
    setProfileData({ ...profileData, [e.target.name]: e.target.value });
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaveLoading(true);
    setSaveSuccess(false);
    try {
      const res = await employeesAPI.update(employee.id, profileData);
      setEmployee(res.data.employee);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaveLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPassError('');
    setPassSuccess('');

    if (passData.new_password !== passData.confirm_password) {
      setPassError('Passwords do not match');
      return;
    }

    setPassLoading(true);
    try {
      await authAPI.changePassword({
        current_password: passData.current_password,
        new_password: passData.new_password,
      });
      setPassSuccess('Password changed successfully');
      setPassData({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      setPassError(err.response?.data?.error || 'Password update failed');
    } finally {
      setPassLoading(false);
    }
  };

  const handleSecretChange = async (e) => {
    e.preventDefault();
    setSecretError('');
    setSecretMessage('');
    if (secretData.new_secret !== secretData.confirm_secret) {
      setSecretError('Secret keys do not match');
      return;
    }
    setSecretLoading(true);
    try {
      await authAPI.setAdminSecret({
        current_secret: secretData.current_secret,
        new_secret: secretData.new_secret,
      });
      setSecretMessage('Admin secret updated successfully. Use the new key next time you log in.');
      setSecretData({ current_secret: '', new_secret: '', confirm_secret: '' });
    } catch (err) {
      setSecretError(err.response?.data?.error || 'Admin secret update failed');
    } finally {
      setSecretLoading(false);
    }
  };

  const addSkill = () => {
    if (!newSkill.trim()) return;
    const currentSkills = profileData.skills ? profileData.skills.split(',').map(s => s.trim()) : [];
    if (!currentSkills.includes(newSkill.trim())) {
      const updated = [...currentSkills, newSkill.trim()].join(', ');
      setProfileData({ ...profileData, skills: updated });
    }
    setNewSkill('');
  };

  const removeSkill = (skillToRemove) => {
    const updated = profileData.skills
      .split(',')
      .map(s => s.trim())
      .filter(s => s !== skillToRemove)
      .join(', ');
    setProfileData({ ...profileData, skills: updated });
  };

  const addCert = () => {
    if (!newCert.trim()) return;
    const currentCerts = profileData.certifications ? profileData.certifications.split(',').map(c => c.trim()) : [];
    if (!currentCerts.includes(newCert.trim())) {
      const updated = [...currentCerts, newCert.trim()].join(', ');
      setProfileData({ ...profileData, certifications: updated });
    }
    setNewCert('');
  };

  const removeCert = (certToRemove) => {
    const updated = profileData.certifications
      .split(',')
      .map(c => c.trim())
      .filter(c => c !== certToRemove)
      .join(', ');
    setProfileData({ ...profileData, certifications: updated });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1><UserCircle size={28} /> My Profile</h1>
          <p className="page-subtitle">Manage your HR profile, private information, bank details, and skills.</p>
        </div>
        {saveSuccess && (
          <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', animation: 'fadeIn 0.3s' }}>
            <SuccessCheckmark size={18} /> Changes saved successfully!
          </span>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 24, alignItems: 'start' }}>
        {/* Left Card: Summary & Navigation Tabs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ textAlign: 'center' }}>
            <div className="avatar avatar-xl" style={{ margin: '0 auto 16px', width: 80, height: 80, fontSize: '1.75rem' }}>
              {employee?.first_name?.[0]}{employee?.last_name?.[0]}
            </div>
            <h2>{employee?.full_name}</h2>
            <p style={{ color: 'var(--text-accent)', fontSize: '0.85rem', fontWeight: 600 }}>{employee?.employee_id}</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>{employee?.designation}</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{employee?.department?.name || 'Unassigned'}</p>
          </div>

          <div className="card" style={{ padding: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <button type="button" className={`btn ${activeTab === 'personal' ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('personal')}>
                <UserCircle size={16} /> Personal Info
              </button>
              <button type="button" className={`btn ${activeTab === 'private' ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('private')}>
                <Briefcase size={16} /> Private Info
              </button>
              <button type="button" className={`btn ${activeTab === 'bank' ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('bank')}>
                <Landmark size={16} /> Bank Details
              </button>
              <button type="button" className={`btn ${activeTab === 'salary' ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('salary')}>
                <DollarSign size={16} /> Salary Info
              </button>
              <button type="button" className={`btn ${activeTab === 'security' ? 'btn-primary' : 'btn-ghost'}`} style={{ justifyContent: 'flex-start', width: '100%' }} onClick={() => setActiveTab('security')}>
                <Shield size={16} /> Security
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Tab Contents inside form */}
        <div className="card">
          <form onSubmit={handleProfileSave}>
            
            {/* Tab: Personal Info */}
            {activeTab === 'personal' && (
              <div style={{ animation: 'fadeInUp 0.3s' }}>
                <h3 style={{ marginBottom: 20, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>Personal Information</h3>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">First Name</label>
                    <input type="text" name="first_name" className="form-input" value={profileData.first_name} onChange={handleProfileChange} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name</label>
                    <input type="text" name="last_name" className="form-input" value={profileData.last_name} onChange={handleProfileChange} required />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Mobile Phone</label>
                    <input type="text" name="phone" className="form-input" value={profileData.phone} onChange={handleProfileChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Work Email</label>
                    <input type="email" className="form-input" value={employee?.email} disabled style={{ opacity: 0.6, cursor: 'not-allowed' }} />
                  </div>
                </div>

                <h4 style={{ marginTop: 24, marginBottom: 12 }}>About & Bios</h4>
                <div className="form-group">
                  <label className="form-label">About Me</label>
                  <textarea name="about" className="form-textarea" rows={3} value={profileData.about} onChange={handleProfileChange}></textarea>
                </div>
                <div className="form-group">
                  <label className="form-label">What I Love About My Job</label>
                  <textarea name="job_love" className="form-textarea" rows={2} value={profileData.job_love} onChange={handleProfileChange}></textarea>
                </div>
                <div className="form-group">
                  <label className="form-label">My Interests & Hobbies</label>
                  <textarea name="interests" className="form-textarea" rows={2} value={profileData.interests} onChange={handleProfileChange}></textarea>
                </div>
              </div>
            )}

            {/* Tab: Private Info */}
            {activeTab === 'private' && (
              <div style={{ animation: 'fadeInUp 0.3s' }}>
                <h3 style={{ marginBottom: 20, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>Private Information</h3>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Date of Birth</label>
                    <input type="date" name="date_of_birth" className="form-input" value={profileData.date_of_birth} onChange={handleProfileChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select name="gender" className="form-select" value={profileData.gender} onChange={handleProfileChange}>
                      <option value="">Select Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Personal Email</label>
                    <input type="email" name="personal_email" className="form-input" value={profileData.personal_email} onChange={handleProfileChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Nationality</label>
                    <input type="text" name="nationality" className="form-input" value={profileData.nationality} onChange={handleProfileChange} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Marital Status</label>
                  <select name="marital_status" className="form-select" value={profileData.marital_status} onChange={handleProfileChange}>
                    <option value="">Select Status</option>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Residing Address</label>
                  <textarea name="address" className="form-textarea" rows={3} value={profileData.address} onChange={handleProfileChange}></textarea>
                </div>

                {/* Skills & Certifications Section */}
                <h4 style={{ marginTop: 24, marginBottom: 12 }}>Skills & Qualifications</h4>
                <div className="form-group">
                  <label className="form-label">Skills</label>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    <input type="text" className="form-input" placeholder="Add a skill (e.g. Odoo, Python)" value={newSkill} onChange={e => setNewSkill(e.target.value)} />
                    <button type="button" className="btn btn-secondary" onClick={addSkill}><Plus size={16} /> Add</button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {profileData.skills ? profileData.skills.split(',').map(s => s.trim()).filter(Boolean).map(skill => (
                      <span key={skill} className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {skill}
                        <Trash2 size={12} style={{ cursor: 'pointer', color: 'var(--danger)' }} onClick={() => removeSkill(skill)} />
                      </span>
                    )) : <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No skills added.</span>}
                  </div>
                </div>

                <div className="form-group" style={{ marginTop: 16 }}>
                  <label className="form-label">Certifications</label>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    <input type="text" className="form-input" placeholder="Add certification (e.g. AWS Developer)" value={newCert} onChange={e => setNewCert(e.target.value)} />
                    <button type="button" className="btn btn-secondary" onClick={addCert}><Plus size={16} /> Add</button>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {profileData.certifications ? profileData.certifications.split(',').map(c => c.trim()).filter(Boolean).map(cert => (
                      <span key={cert} className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        {cert}
                        <Trash2 size={12} style={{ cursor: 'pointer', color: 'var(--danger)' }} onClick={() => removeCert(cert)} />
                      </span>
                    )) : <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No certifications added.</span>}
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Bank Info */}
            {activeTab === 'bank' && (
              <div style={{ animation: 'fadeInUp 0.3s' }}>
                <h3 style={{ marginBottom: 20, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>Bank Details</h3>
                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input type="text" name="bank_name" className="form-input" value={profileData.bank_name} onChange={handleProfileChange} placeholder="e.g. State Bank of India" />
                </div>
                <div className="form-group">
                  <label className="form-label">Account Number</label>
                  <input type="text" name="bank_account_number" className="form-input" value={profileData.bank_account_number} onChange={handleProfileChange} placeholder="e.g. 10001928374" />
                </div>
                <div className="form-group">
                  <label className="form-label">IFSC Code</label>
                  <input type="text" name="bank_ifsc_code" className="form-input" value={profileData.bank_ifsc_code} onChange={handleProfileChange} placeholder="e.g. SBIN0001234" />
                </div>
              </div>
            )}

            {/* Tab: Salary Info */}
            {activeTab === 'salary' && (
              <div style={{ animation: 'fadeInUp 0.3s' }}>
                <h3 style={{ marginBottom: 20, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>Salary & Allowance Breakdown</h3>
                
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Month Wage (Base Salary)</label>
                    <input type="text" className="form-input" value={`₹ ${employee?.base_salary?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7, cursor: 'not-allowed', fontWeight: 600 }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Yearly Wage</label>
                    <input type="text" className="form-input" value={`₹ ${(employee?.base_salary * 12)?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7, cursor: 'not-allowed', fontWeight: 600 }} />
                  </div>
                </div>

                <h4 style={{ marginTop: 24, marginBottom: 12 }}>Allowances</h4>
                <div className="grid-2">
                  <div className="form-group">
                    <label className="form-label">Performance Bonus</label>
                    <input type="text" className="form-input" value={`₹ ${employee?.performance_bonus?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7 }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">House Rent Allowance (HRA)</label>
                    <input type="text" className="form-input" value={`₹ ${employee?.hra?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7 }} />
                  </div>
                </div>

                <div className="grid-3">
                  <div className="form-group">
                    <label className="form-label">Leave Travel Allowance</label>
                    <input type="text" className="form-input" value={`₹ ${employee?.lta?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7 }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Medical Allowance</label>
                    <input type="text" className="form-input" value={`₹ ${employee?.medical_allowance?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7 }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Special Allowance</label>
                    <input type="text" className="form-input" value={`₹ ${employee?.special_allowance?.toLocaleString('en-IN')}`} disabled style={{ opacity: 0.7 }} />
                  </div>
                </div>
                
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>* Salary and Allowance settings are handled by HR and system administrators.</p>
              </div>
            )}

            {/* Tab: Security */}
            {activeTab === 'security' && (
              <div style={{ animation: 'fadeInUp 0.3s' }}>
                <h3 style={{ marginBottom: 20, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>Update Security Credentials</h3>
                {passSuccess && <div className="badge badge-success" style={{ width: '100%', padding: 12, marginBottom: 16 }}>{passSuccess}</div>}
                {passError && <div className="badge badge-danger" style={{ width: '100%', padding: 12, marginBottom: 16 }}>{passError}</div>}
                
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input type="password" name="current_password" className="form-input" value={passData.current_password} onChange={e => setPassData({ ...passData, current_password: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input type="password" name="new_password" className="form-input" value={passData.new_password} onChange={e => setPassData({ ...passData, new_password: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input type="password" name="confirm_password" className="form-input" value={passData.confirm_password} onChange={e => setPassData({ ...passData, confirm_password: e.target.value })} />
                </div>
                
                <button type="button" className="btn btn-primary" onClick={handlePasswordChange} disabled={passLoading}>
                  {passLoading ? <span className="spinner"></span> : <><KeyRound size={16} /> Update Password</>}
                </button>

                {(user?.role === 'admin' || user?.role === 'hr') && (
                  <form onSubmit={handleSecretChange} style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border-default)' }}>
                    <h4 style={{ marginBottom: 8 }}>Admin Secret Key</h4>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16 }}>Set your personal admin key. It protects Admin Login from employee accounts.</p>
                    {secretMessage && <div className="badge badge-success" style={{ width: '100%', padding: 12, marginBottom: 16 }}>{secretMessage}</div>}
                    {secretError && <div className="badge badge-danger" style={{ width: '100%', padding: 12, marginBottom: 16 }}>{secretError}</div>}
                    <div className="form-group">
                      <label className="form-label">Current Admin Secret</label>
                      <input type="password" className="form-input" value={secretData.current_secret} onChange={e => setSecretData({ ...secretData, current_secret: e.target.value })} required />
                    </div>
                    <div className="grid-2">
                      <div className="form-group">
                        <label className="form-label">New Admin Secret</label>
                        <input type="password" className="form-input" minLength={8} value={secretData.new_secret} onChange={e => setSecretData({ ...secretData, new_secret: e.target.value })} required />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Confirm New Secret</label>
                        <input type="password" className="form-input" minLength={8} value={secretData.confirm_secret} onChange={e => setSecretData({ ...secretData, confirm_secret: e.target.value })} required />
                      </div>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={secretLoading}>
                      {secretLoading ? <span className="spinner"></span> : <><Shield size={16} /> Save Admin Secret</>}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Form actions (Don't show for security/salary tabs) */}
            {activeTab !== 'security' && activeTab !== 'salary' && (
              <div style={{ borderTop: '1px solid var(--border-default)', marginTop: 28, paddingTop: 20, display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" disabled={saveLoading}>
                  {saveLoading ? <span className="spinner"></span> : 'Save Changes'}
                </button>
              </div>
            )}

          </form>
        </div>
      </div>
    </div>
  );
}
