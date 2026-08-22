import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { employeesAPI } from '../services/api';
import { Users, Plus, Search, X, UserCircle, Briefcase, Landmark, DollarSign, Plane } from 'lucide-react';

import { StatusIndicator } from '../components/VectorIcons';

export default function Employees() {
  const { isAdmin } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Selected employee for view-only modal
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Create employee modal (for Admin)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [createForm, setCreateForm] = useState({
    first_name: '', last_name: '', email: '', date_of_joining: '',
    department_id: '', designation: '', base_salary: 50000, phone: '', password: ''
  });

  useEffect(() => { loadData(); }, [page, search, deptFilter]);

  const loadData = async () => {
    try {
      const [empRes, deptRes] = await Promise.all([
        employeesAPI.getAll({ page, search, department_id: deptFilter || undefined }),
        employeesAPI.getDepartments(),
      ]);
      setEmployees(empRes.data.employees);
      setTotalPages(empRes.data.pages);
      setDepartments(deptRes.data.departments);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleCardClick = async (empId) => {
    setModalLoading(true);
    try {
      const res = await employeesAPI.getById(empId);
      setSelectedEmp(res.data.employee);
    } catch (err) {
      alert('Failed to load employee details');
    } finally {
      setModalLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await employeesAPI.create(createForm);
      setShowCreateModal(false);
      setCreatedCredentials(response.data.credentials);
      setCreateForm({
        first_name: '', last_name: '', email: '', date_of_joining: '',
        department_id: '', designation: '', base_salary: 50000, phone: '', password: ''
      });
      loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create employee');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1><Users size={28} /> Employees Directory</h1>
          <p className="page-subtitle">View and inspect employee profiles, status indicators, and job assignments.</p>
        </div>
        {isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={18} /> Create Employee Account
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
          <Search size={18} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="form-input"
            placeholder="Search by name, email, or ID..."
            style={{ paddingLeft: 42 }}
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <select className="form-select" style={{ width: 180 }} value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setPage(1); }}>
          <option value="">All Departments</option>
          {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>

      {/* Employee Cards Grid */}
      {loading ? (
        <div className="stats-grid">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div className="skeleton" style={{ width: 48, height: 48, borderRadius: '50%' }}></div>
                <div style={{ flex: 1 }}>
                  <div className="skeleton" style={{ width: '70%', height: 16, marginBottom: 8 }}></div>
                  <div className="skeleton" style={{ width: '50%', height: 12 }}></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : employees.length === 0 ? (
        <div className="empty-state">
          <Users size={48} />
          <h3>No employees found</h3>
          <p>Try adjusting your search or filters.</p>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
            {employees.map(emp => (
              <div
                key={emp.id}
                className="card"
                style={{ cursor: 'pointer', position: 'relative', transition: 'all 0.2s' }}
                onClick={() => handleCardClick(emp.id)}
              >
                {/* Top Right Status Indicator per Excalidraw */}
                <div style={{ position: 'absolute', top: 16, right: 16 }}>
                  <StatusIndicator status={emp.status} />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div className="avatar" style={{ width: 48, height: 48, fontSize: '1rem' }}>
                    {emp.full_name?.[0] || 'E'}
                  </div>
                  <div style={{ flex: 1, paddingRight: 60 }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{emp.full_name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--accent-primary-light)', fontWeight: 600 }}>{emp.employee_id}</div>
                  </div>
                </div>

                <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Designation</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{emp.designation || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Department</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{emp.department || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Work Email</span>
                    <span style={{ fontWeight: 500, color: 'var(--text-accent)', fontSize: '0.75rem' }}>{emp.email}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div style={{ marginTop: 24, display: 'flex', justifyContent: 'center', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <span style={{ padding: '6px 14px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
              <button className="btn btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Create Employee Account</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowCreateModal(false)}><X size={20} /></button>
            </div>
            <p className="page-subtitle">HR/Admin creates the account. The Login ID and random password will be generated automatically.</p>
            <form onSubmit={handleCreateSubmit} className="login-form">
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">First Name</label>
                  <input className="form-input" name="first_name" value={createForm.first_name} onChange={e => setCreateForm({ ...createForm, first_name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Last Name</label>
                  <input className="form-input" name="last_name" value={createForm.last_name} onChange={e => setCreateForm({ ...createForm, last_name: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Work Email</label>
                <input type="email" className="form-input" name="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Initial Password</label>
                <input type="password" className="form-input" name="password" value={createForm.password} onChange={e => setCreateForm({ ...createForm, password: e.target.value })} minLength={6} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Date of Joining</label>
                  <input type="date" className="form-input" name="date_of_joining" value={createForm.date_of_joining} onChange={e => setCreateForm({ ...createForm, date_of_joining: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="tel" className="form-input" name="phone" value={createForm.phone} onChange={e => setCreateForm({ ...createForm, phone: e.target.value })} />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Designation</label>
                  <input className="form-input" name="designation" value={createForm.designation} onChange={e => setCreateForm({ ...createForm, designation: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select className="form-select" name="department_id" value={createForm.department_id} onChange={e => setCreateForm({ ...createForm, department_id: e.target.value })}>
                    <option value="">Select department</option>
                    {departments.map(department => <option key={department.id} value={department.id}>{department.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {createdCredentials && (
        <div className="modal-overlay" onClick={() => setCreatedCredentials(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Account Created</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setCreatedCredentials(null)}><X size={20} /></button>
            </div>
            <p>Share these temporary credentials with the employee. The password cannot be shown again.</p>
            <div className="card" style={{ marginTop: 16 }}>
              <p><strong>Login ID:</strong> {createdCredentials.login_id}</p>
              <p><strong>Email:</strong> {createdCredentials.email}</p>
              <p><strong>Temporary password:</strong> {createdCredentials.temporary_password}</p>
            </div>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => setCreatedCredentials(null)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* View-Only Employee Profile Modal (Excalidraw Requirement) */}
      {selectedEmp && (
        <div className="modal-overlay" onClick={() => setSelectedEmp(null)}>
          <div className="modal" style={{ maxWidth: 640 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Employee Profile (View Only)</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setSelectedEmp(null)}><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border-default)' }}>
              <div className="avatar avatar-lg">{selectedEmp.full_name?.[0]}</div>
              <div>
                <h3>{selectedEmp.full_name}</h3>
                <p style={{ color: 'var(--text-accent)', fontSize: '0.85rem', fontWeight: 600 }}>Login ID: {selectedEmp.employee_id}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{selectedEmp.designation} • {selectedEmp.department?.name || 'No Dept'}</p>
              </div>
              <div style={{ marginLeft: 'auto' }}>
                <StatusIndicator status={selectedEmp.status} />
              </div>
            </div>

            {/* Profile Info Columns */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: '60vh', overflowY: 'auto', paddingRight: 4 }}>
              <div>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-primary-light)', marginBottom: 8 }}>Personal & Contact</h4>
                <div className="grid-2" style={{ fontSize: '0.85rem' }}>
                  <div><span style={{ color: 'var(--text-muted)' }}>Email:</span> <strong>{selectedEmp.email}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Phone:</span> <strong>{selectedEmp.phone || 'N/A'}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Date of Birth:</span> <strong>{selectedEmp.date_of_birth || 'N/A'}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Gender:</span> <strong>{selectedEmp.gender || 'N/A'}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Nationality:</span> <strong>{selectedEmp.nationality || 'N/A'}</strong></div>
                  <div><span style={{ color: 'var(--text-muted)' }}>Marital Status:</span> <strong>{selectedEmp.marital_status || 'N/A'}</strong></div>
                </div>
              </div>

              {selectedEmp.address && (
                <div>
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-primary-light)', marginBottom: 4 }}>Residing Address</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedEmp.address}</p>
                </div>
              )}

              {selectedEmp.about && (
                <div>
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-primary-light)', marginBottom: 4 }}>About</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{selectedEmp.about}</p>
                </div>
              )}

              {selectedEmp.skills && (
                <div>
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--accent-primary-light)', marginBottom: 6 }}>Skills</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {selectedEmp.skills.split(',').map(s => s.trim()).filter(Boolean).map(skill => (
                      <span key={skill} className="badge badge-info">{skill}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Salary Info (Visible to Admin Only per Excalidraw spec) */}
              {isAdmin && (
                <div style={{ marginTop: 8, padding: 12, background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)' }}>
                  <h4 style={{ fontSize: '0.9rem', color: 'var(--warning)', marginBottom: 8 }}>Salary Structure (Admin Only)</h4>
                  <div className="grid-2" style={{ fontSize: '0.85rem' }}>
                    <div><span style={{ color: 'var(--text-muted)' }}>Monthly Wage:</span> <strong>₹ {selectedEmp.base_salary?.toLocaleString('en-IN')}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Yearly Wage:</span> <strong>₹ {(selectedEmp.base_salary * 12)?.toLocaleString('en-IN')}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>HRA:</span> <strong>₹ {selectedEmp.hra?.toLocaleString('en-IN')}</strong></div>
                    <div><span style={{ color: 'var(--text-muted)' }}>Performance Bonus:</span> <strong>₹ {selectedEmp.performance_bonus?.toLocaleString('en-IN')}</strong></div>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedEmp(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
