import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { employeesAPI, authAPI } from '../services/api';
import { UserCircle, Shield, KeyRound, Briefcase, Plus, Landmark, DollarSign, BookOpen, Trash2, Edit3, Camera } from 'lucide-react';
import { SuccessCheckmark } from '../components/VectorIcons';

export default function Profile() {
  const { employee, user, setEmployee } = useAuth();
  
  // Tab control: matches drawing (Resume, Private Info, Salary Info, Security)
  const [activeTab, setActiveTab] = useState('private');
  
  // Password change state
  const [passData, setPassData] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [passLoading, setPassLoading] = useState(false);
  const [passSuccess, setPassSuccess] = useState('');
  const [passError, setPassError] = useState('');
  const [secretData, setSecretData] = useState({ current_secret: '', new_secret: '', confirm_secret: '' });
  const [secretLoading, setSecretLoading] = useState(false);
  const [secretMessage, setSecretMessage] = useState('');
  const [secretError, setSecretError] = useState('');
  const [secretConfigured, setSecretConfigured] = useState(false);

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'hr') {
      authAPI.getAdminSecretStatus()
        .then(res => setSecretConfigured(res.data.is_set))
        .catch(() => {});
    }
  }, [user]);

  // Editable Profile Form states
  const [profileData, setProfileData] = useState({
    first_name: employee?.first_name || '',
    last_name: employee?.last_name || '',
    phone: employee?.phone || '',
    personal_email: employee?.personal_email || '',
    nationality: employee?.nationality || 'Indian',
    marital_status: employee?.marital_status || 'Single',
    gender: employee?.gender || 'Male',
    date_of_birth: employee?.date_of_birth || '',
    date_of_joining: employee?.date_of_joining || '',
    address: employee?.address || '',
    company_name: employee?.company_name || 'WorkSphere Corp',
    location: employee?.location || 'Headquarters / Bengaluru',
    designation: employee?.designation || '',
    bank_account_number: employee?.bank_account_number || '',
    bank_name: employee?.bank_name || '',
    bank_ifsc_code: employee?.bank_ifsc_code || '',
    pan_no: employee?.pan_no || '',
    uan_no: employee?.uan_no || '',
    about: employee?.about || '',
    job_love: employee?.job_love || '',
    interests: employee?.interests || '',
    skills: employee?.skills || '',
    certifications: employee?.certifications || ''
  });

  useEffect(() => {
    if (employee) {
      setProfileData({
        first_name: employee.first_name || '',
        last_name: employee.last_name || '',
        phone: employee.phone || '',
        personal_email: employee.personal_email || '',
        nationality: employee.nationality || 'Indian',
        marital_status: employee.marital_status || 'Single',
        gender: employee.gender || 'Male',
        date_of_birth: employee.date_of_birth || '',
        date_of_joining: employee.date_of_joining || '',
        address: employee.address || '',
        company_name: employee.company_name || 'WorkSphere Corp',
        location: employee.location || 'Headquarters / Bengaluru',
        designation: employee.designation || '',
        bank_account_number: employee.bank_account_number || '',
        bank_name: employee.bank_name || '',
        bank_ifsc_code: employee.bank_ifsc_code || '',
        pan_no: employee.pan_no || '',
        uan_no: employee.uan_no || '',
        about: employee.about || '',
        job_love: employee.job_love || '',
        interests: employee.interests || '',
        skills: employee.skills || '',
        certifications: employee.certifications || ''
      });
    }
  }, [employee]);
  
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
      setTimeout(() => setSaveSuccess(false), 3500);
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
    if (secretData.new_secret.length < 8) {
      setSecretError('Admin secret must be at least 8 characters');
      return;
    }
    setSecretLoading(true);
    try {
      await authAPI.setAdminSecret({
        current_secret: secretData.current_secret,
        new_secret: secretData.new_secret,
      });
      setSecretMessage('Admin secret key saved successfully! You can now use it during Admin Login.');
      setSecretConfigured(true);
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
    <div className="page-container" style={{ maxWidth: 1100 }}>
      {/* Top Header */}
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem' }}>My Profile</h1>
          <p className="page-subtitle">View and update employee details, private credentials, bank data, and compensation.</p>
        </div>
        {saveSuccess && (
          <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', animation: 'fadeIn 0.3s' }}>
            <SuccessCheckmark size={18} /> Profile changes saved successfully!
          </span>
        )}
      </div>

      <form onSubmit={handleProfileSave}>
        {/* Top Hero Card - Exactly matches Image 2 Header layout */}
        <div className="card" style={{ padding: '24px 28px', marginBottom: 20, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr 1fr', gap: 24, alignItems: 'center' }}>
            
            {/* Avatar with pencil edit button */}
            <div style={{ position: 'relative', width: 104, height: 104, margin: '0 auto' }}>
              <div
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #374151, #1f2937)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: '2.4rem',
                  fontWeight: 700,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.12)'
                }}
              >
                {employee?.first_name?.[0] || 'U'}
              </div>
              <div
                title="Edit Avatar"
                style={{
                  position: 'absolute',
                  bottom: 2,
                  right: 2,
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'var(--accent-primary, #059669)',
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                  cursor: 'pointer'
                }}
              >
                <Edit3 size={15} />
              </div>
            </div>

            {/* Center Info: Name, Job Position, Email, Mobile */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h2 style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                {employee?.full_name || 'My Name'}
              </h2>
              
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Job Position</span>
                <input
                  type="text"
                  name="designation"
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: '0.85rem', height: 32, maxWidth: 260 }}
                  value={profileData.designation}
                  onChange={handleProfileChange}
                  placeholder="e.g. Software Engineer"
                />
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Work Email</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--accent-primary, #059669)', fontWeight: 600 }}>{employee?.email || 'email@company.com'}</span>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Mobile</span>
                <input
                  type="tel"
                  name="phone"
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: '0.85rem', height: 32, maxWidth: 260 }}
                  value={profileData.phone}
                  onChange={handleProfileChange}
                  placeholder="e.g. +91 98765 43210"
                />
              </div>
            </div>

            {/* Right Info: Company, Department, Manager, Location */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingLeft: 16, borderLeft: '1px solid #f1f5f9' }}>
              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Company</span>
                <input
                  type="text"
                  name="company_name"
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: '0.85rem', height: 32, maxWidth: 260 }}
                  value={profileData.company_name}
                  onChange={handleProfileChange}
                />
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Department</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                  {employee?.department?.name || 'General Operations'}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Manager</span>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-primary)', fontWeight: 600 }}>
                  {employee?.manager_name || 'Management Team'}
                </span>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, display: 'block' }}>Location</span>
                <input
                  type="text"
                  name="location"
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: '0.85rem', height: 32, maxWidth: 260 }}
                  value={profileData.location}
                  onChange={handleProfileChange}
                />
              </div>
            </div>

          </div>
        </div>

        {/* Tab Navigation - Exactly matches Image 2 (Resume, Private Info, Salary Info, Security) */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: '2px solid #e2e8f0', paddingBottom: 0 }}>
          <button
            type="button"
            className="btn"
            style={{
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'resume' ? '3px solid var(--accent-primary, #059669)' : '3px solid transparent',
              background: activeTab === 'resume' ? '#ffffff' : 'transparent',
              fontWeight: 700,
              fontSize: '0.88rem',
              color: activeTab === 'resume' ? 'var(--accent-primary, #059669)' : '#64748b',
              padding: '10px 20px'
            }}
            onClick={() => setActiveTab('resume')}
          >
            <BookOpen size={16} /> Resume
          </button>

          <button
            type="button"
            className="btn"
            style={{
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'private' ? '3px solid var(--accent-primary, #059669)' : '3px solid transparent',
              background: activeTab === 'private' ? '#ffffff' : 'transparent',
              fontWeight: 700,
              fontSize: '0.88rem',
              color: activeTab === 'private' ? 'var(--accent-primary, #059669)' : '#64748b',
              padding: '10px 20px'
            }}
            onClick={() => setActiveTab('private')}
          >
            <Briefcase size={16} /> Private Info
          </button>

          <button
            type="button"
            className="btn"
            style={{
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'salary' ? '3px solid var(--accent-primary, #059669)' : '3px solid transparent',
              background: activeTab === 'salary' ? '#ffffff' : 'transparent',
              fontWeight: 700,
              fontSize: '0.88rem',
              color: activeTab === 'salary' ? 'var(--accent-primary, #059669)' : '#64748b',
              padding: '10px 20px'
            }}
            onClick={() => setActiveTab('salary')}
          >
            <DollarSign size={16} /> Salary Info
          </button>

          <button
            type="button"
            className="btn"
            style={{
              borderRadius: '8px 8px 0 0',
              borderBottom: activeTab === 'security' ? '3px solid var(--accent-primary, #059669)' : '3px solid transparent',
              background: activeTab === 'security' ? '#ffffff' : 'transparent',
              fontWeight: 700,
              fontSize: '0.88rem',
              color: activeTab === 'security' ? 'var(--accent-primary, #059669)' : '#64748b',
              padding: '10px 20px'
            }}
            onClick={() => setActiveTab('security')}
          >
            <Shield size={16} /> Security
          </button>
        </div>

        {/* Tab Body Card */}
        <div className="card" style={{ padding: '24px 28px', background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0' }}>

          {/* TAB 1: PRIVATE INFO (Matches Image 2 2-column layout exactly) */}
          {activeTab === 'private' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36, animation: 'fadeInUp 0.3s' }}>
              
              {/* Left Column: Personal & General Identity Details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h4 style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 700, margin: 0, paddingBottom: 8, borderBottom: '1px solid #f1f5f9' }}>
                  Personal Information
                </h4>

                <div className="form-group">
                  <label className="form-label">Date of Birth</label>
                  <input type="date" name="date_of_birth" className="form-input" value={profileData.date_of_birth} onChange={handleProfileChange} />
                </div>

                <div className="form-group">
                  <label className="form-label">Residing Address</label>
                  <textarea name="address" className="form-textarea" rows={2} value={profileData.address} onChange={handleProfileChange} placeholder="Enter your full residential address..."></textarea>
                </div>

                <div className="form-group">
                  <label className="form-label">Nationality</label>
                  <input type="text" name="nationality" className="form-input" value={profileData.nationality} onChange={handleProfileChange} placeholder="e.g. Indian" />
                </div>

                <div className="form-group">
                  <label className="form-label">Personal Email</label>
                  <input type="email" name="personal_email" className="form-input" value={profileData.personal_email} onChange={handleProfileChange} placeholder="personal@example.com" />
                </div>

                <div className="form-group">
                  <label className="form-label">Gender</label>
                  <select name="gender" className="form-select" value={profileData.gender} onChange={handleProfileChange}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Marital Status</label>
                  <select name="marital_status" className="form-select" value={profileData.marital_status} onChange={handleProfileChange}>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date of Joining</label>
                  <input type="date" name="date_of_joining" className="form-input" value={profileData.date_of_joining} onChange={handleProfileChange} />
                </div>
              </div>

              {/* Right Column: Bank Details & Statutory Identifiers */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h4 style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 700, margin: 0, paddingBottom: 8, borderBottom: '1px solid #f1f5f9' }}>
                  Bank Details & Identifiers
                </h4>

                <div className="form-group">
                  <label className="form-label">Account Number</label>
                  <input type="text" name="bank_account_number" className="form-input" value={profileData.bank_account_number} onChange={handleProfileChange} placeholder="e.g. 10001928374" />
                </div>

                <div className="form-group">
                  <label className="form-label">Bank Name</label>
                  <input type="text" name="bank_name" className="form-input" value={profileData.bank_name} onChange={handleProfileChange} placeholder="e.g. HDFC Bank, SBI" />
                </div>

                <div className="form-group">
                  <label className="form-label">IFSC Code</label>
                  <input type="text" name="bank_ifsc_code" className="form-input" value={profileData.bank_ifsc_code} onChange={handleProfileChange} placeholder="e.g. HDFC0001234" />
                </div>

                <div className="form-group">
                  <label className="form-label">PAN No</label>
                  <input type="text" name="pan_no" className="form-input" value={profileData.pan_no} onChange={handleProfileChange} placeholder="e.g. ABCDE1234F" style={{ textTransform: 'uppercase' }} />
                </div>

                <div className="form-group">
                  <label className="form-label">UAN NO (Universal Account Number)</label>
                  <input type="text" name="uan_no" className="form-input" value={profileData.uan_no} onChange={handleProfileChange} placeholder="e.g. 100987654321" />
                </div>

                <div className="form-group">
                  <label className="form-label">Emp Code (Employee Login ID)</label>
                  <input type="text" className="form-input" value={employee?.employee_id || ''} disabled style={{ background: '#f8fafc', fontWeight: 700, color: 'var(--accent-primary, #059669)', cursor: 'not-allowed' }} />
                </div>

                <div style={{ marginTop: 12, padding: 12, background: '#f0fdf4', borderRadius: 8, border: '1px solid #d1fae5', fontSize: '0.8rem', color: '#065f46', lineHeight: 1.4 }}>
                  Ensure your banking and PAN details match your official legal records for seamless payroll processing and tax reporting.
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: RESUME (About, Skills, Certifications, Interests) */}
          {activeTab === 'resume' && (
            <div style={{ animation: 'fadeInUp 0.3s', display: 'flex', flexDirection: 'column', gap: 18 }}>
              <h4 style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 700, margin: 0, paddingBottom: 8, borderBottom: '1px solid #f1f5f9' }}>
                Professional Biography & Skills
              </h4>

              <div className="form-group">
                <label className="form-label">About Me</label>
                <textarea name="about" className="form-textarea" rows={3} value={profileData.about} onChange={handleProfileChange} placeholder="Share a brief overview of your background and achievements..."></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">What I Love About My Job</label>
                <textarea name="job_love" className="form-textarea" rows={2} value={profileData.job_love} onChange={handleProfileChange} placeholder="What drives you every day at work?"></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">Interests & Hobbies</label>
                <textarea name="interests" className="form-textarea" rows={2} value={profileData.interests} onChange={handleProfileChange} placeholder="Music, photography, open-source development, hiking..."></textarea>
              </div>

              {/* Skills Tags */}
              <div className="form-group">
                <label className="form-label">Skills & Core Competencies</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  {profileData.skills.split(',').map(s => s.trim()).filter(Boolean).map(skill => (
                    <span key={skill} className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: '0.8rem' }}>
                      {skill}
                      <button type="button" onClick={() => removeSkill(skill)} style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: 0, display: 'grid', placeItems: 'center' }}>×</button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, maxWidth: 400 }}>
                  <input type="text" className="form-input" placeholder="Add a skill (e.g. React, Python, Accounting)..." value={newSkill} onChange={e => setNewSkill(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} />
                  <button type="button" className="btn btn-secondary" onClick={addSkill}><Plus size={16} /> Add</button>
                </div>
              </div>

              {/* Certifications */}
              <div className="form-group">
                <label className="form-label">Certifications & Licenses</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  {profileData.certifications.split(',').map(c => c.trim()).filter(Boolean).map(cert => (
                    <span key={cert} className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: '0.8rem' }}>
                      {cert}
                      <button type="button" onClick={() => removeCert(cert)} style={{ background: 'transparent', border: 0, color: 'inherit', cursor: 'pointer', padding: 0, display: 'grid', placeItems: 'center' }}>×</button>
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8, maxWidth: 400 }}>
                  <input type="text" className="form-input" placeholder="Add certification (e.g. AWS Certified, PMP)..." value={newCert} onChange={e => setNewCert(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCert(); } }} />
                  <button type="button" className="btn btn-secondary" onClick={addCert}><Plus size={16} /> Add</button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SALARY INFO (2-column breakdown of additions & deductions) */}
          {activeTab === 'salary' && (
            <div style={{ animation: 'fadeInUp 0.3s' }}>
              <h4 style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 700, margin: 0, paddingBottom: 8, borderBottom: '1px solid #f1f5f9', marginBottom: 16 }}>
                Compensation & Benefits Structure
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                {/* Earnings */}
                <div style={{ background: '#f8fafc', padding: 16, borderRadius: 10, border: '1px solid #e2e8f0' }}>
                  <h5 style={{ color: '#059669', fontSize: '0.85rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>+</span> EARNINGS (ADDITIONS)
                  </h5>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Basic Base Salary:</span> <strong>₹ {employee?.base_salary?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>House Rent Allowance (HRA):</span> <strong>₹ {employee?.hra?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Dearness Allowance (DA):</span> <strong>₹ {employee?.da?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Special Allowance:</span> <strong>₹ {employee?.special_allowance?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Medical Allowance:</span> <strong>₹ {employee?.medical_allowance?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Performance Bonus:</span> <strong>₹ {employee?.performance_bonus?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Leave Travel Allowance (LTA):</span> <strong>₹ {employee?.lta?.toLocaleString('en-IN') || 0}</strong></div>
                  </div>
                </div>

                {/* Deductions */}
                <div style={{ background: '#fef2f2', padding: 16, borderRadius: 10, border: '1px solid #fee2e2' }}>
                  <h5 style={{ color: '#dc2626', fontSize: '0.85rem', fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>−</span> DEDUCTIONS
                  </h5>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Provident Fund (PF):</span> <strong>₹ {employee?.pf?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Income Tax / TDS:</span> <strong>₹ {employee?.tax?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Health & Life Insurance:</span> <strong>₹ {employee?.insurance?.toLocaleString('en-IN') || 0}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Other Deductions:</span> <strong>₹ {employee?.other_deductions?.toLocaleString('en-IN') || 0}</strong></div>
                  </div>
                  <div style={{ marginTop: 24, padding: 10, background: 'rgba(255,255,255,0.7)', borderRadius: 6, fontSize: '0.75rem', color: '#64748b' }}>
                    Statutory deductions are regulated per Ministry of Labour & Employment guidelines.
                  </div>
                </div>
              </div>

              <div style={{ padding: 14, background: '#f0fdf4', border: '1.5px solid #a7f3d0', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', color: '#047857', fontWeight: 700 }}>ESTIMATED NET MONTHLY SALARY</div>
                  <div style={{ fontSize: '0.75rem', color: '#065f46' }}>Gross Total minus All Statutory Deductions</div>
                </div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#047857' }}>
                  ₹ {((Number(employee?.base_salary || 0) + Number(employee?.hra || 0) + Number(employee?.da || 0) + Number(employee?.special_allowance || 0) + Number(employee?.medical_allowance || 0) + Number(employee?.performance_bonus || 0) + Number(employee?.lta || 0)) - (Number(employee?.pf || 0) + Number(employee?.tax || 0) + Number(employee?.insurance || 0) + Number(employee?.other_deductions || 0))).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY (Password and Admin Secret Key) */}
          {activeTab === 'security' && (
            <div style={{ animation: 'fadeInUp 0.3s', maxWidth: 540 }}>
              <h4 style={{ fontSize: '0.92rem', color: 'var(--text-primary)', fontWeight: 700, margin: 0, paddingBottom: 8, borderBottom: '1px solid #f1f5f9', marginBottom: 16 }}>
                Security Credentials & Authentication
              </h4>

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
              
              <button type="button" className="btn btn-primary" onClick={handlePasswordChange} disabled={passLoading} style={{ marginTop: 8 }}>
                {passLoading ? <span className="spinner"></span> : <><KeyRound size={16} /> Update Password</>}
              </button>

              {(user?.role === 'admin' || user?.role === 'hr') && (
                <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--border-default)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <h5 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
                      <Shield size={18} color="#059669" /> Admin Secret Key
                    </h5>
                    <span className={`badge ${secretConfigured ? 'badge-success' : 'badge-warning'}`} style={{ padding: '4px 10px', fontSize: '0.75rem' }}>
                      {secretConfigured ? 'Key Active' : 'Not Configured'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                    Custom secret key required during Admin Login verification.
                  </p>

                  {secretMessage && <div className="badge badge-success" style={{ width: '100%', padding: 12, marginBottom: 16 }}>{secretMessage}</div>}
                  {secretError && <div className="badge badge-danger" style={{ width: '100%', padding: 12, marginBottom: 16 }}>{secretError}</div>}

                  <div className="form-group">
                    <label className="form-label">Current Admin Secret (if set)</label>
                    <input type="password" name="current_secret" className="form-input" value={secretData.current_secret} onChange={e => setSecretData({ ...secretData, current_secret: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">New Admin Secret</label>
                    <input type="password" name="new_secret" className="form-input" value={secretData.new_secret} onChange={e => setSecretData({ ...secretData, new_secret: e.target.value })} placeholder="Min 8 characters" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm New Admin Secret</label>
                    <input type="password" name="confirm_secret" className="form-input" value={secretData.confirm_secret} onChange={e => setSecretData({ ...secretData, confirm_secret: e.target.value })} />
                  </div>

                  <button type="button" className="btn btn-secondary" onClick={handleSecretChange} disabled={secretLoading} style={{ marginTop: 8 }}>
                    {secretLoading ? <span className="spinner"></span> : <><Shield size={16} /> Save Admin Secret</>}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Bottom Save Bar */}
          <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={saveLoading} style={{ minWidth: 140 }}>
              {saveLoading ? <span className="spinner"></span> : 'Save Changes'}
            </button>
          </div>

        </div>
      </form>
    </div>
  );
}
