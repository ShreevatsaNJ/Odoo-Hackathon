import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { leaveAPI } from '../services/api';
import { CalendarOff, Plus, Check, X } from 'lucide-react';

export default function Leave() {
  const { isAdmin, isManager } = useAuth();
  const [requests, setRequests] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [balances, setBalances] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    leave_type_id: '', start_date: '', end_date: '', reason: ''
  });
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => { loadData(); }, [statusFilter]);

  const loadData = async () => {
    try {
      const [reqRes, typesRes, balRes] = await Promise.all([
        leaveAPI.getRequests({ status: statusFilter }),
        leaveAPI.getTypes(),
        leaveAPI.getBalance(),
      ]);
      setRequests(reqRes.data.leave_requests);
      setLeaveTypes(typesRes.data.leave_types);
      setBalances(balRes.data.balances);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await leaveAPI.createRequest(formData);
      setShowModal(false);
      setFormData({ leave_type_id: '', start_date: '', end_date: '', reason: '' });
      loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to submit');
    }
  };

  const handleApprove = async (id) => {
    try { await leaveAPI.approve(id); loadData(); }
    catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const handleReject = async (id) => {
    const reason = prompt('Rejection reason (optional):');
    try { await leaveAPI.reject(id, { reason: reason || '' }); loadData(); }
    catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const getStatusBadge = (status) => {
    const map = { pending: 'badge-warning', approved: 'badge-success', rejected: 'badge-danger', cancelled: 'badge-default' };
    return map[status] || 'badge-default';
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1><CalendarOff size={28} /> Leave Management</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} /> Request Leave
        </button>
      </div>

      {/* Leave Balance Cards */}
      <div className="stats-grid" style={{ marginBottom: 24 }}>
        {balances.slice(0, 4).map((b, i) => (
          <div key={i} className="stat-card">
            <div className="stat-value">{b.remaining}</div>
            <div className="stat-label">{b.leave_type.name}</div>
            <div style={{ marginTop: 8, display: 'flex', gap: 16, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span>Used: {b.used}</span>
              <span>Total: {b.total_allowed}</span>
            </div>
            <div style={{ marginTop: 8, height: 4, background: 'var(--bg-elevated)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${(b.used / b.total_allowed) * 100}%`, height: '100%', background: b.remaining > 3 ? 'var(--success)' : 'var(--warning)', borderRadius: 4, transition: 'width 0.5s ease' }}></div>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {['', 'pending', 'approved', 'rejected'].map(s => (
          <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setStatusFilter(s)}>
            {s === '' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {/* Requests Table */}
      <div className="table-container">
        <div className="table-header">
          <h3>Leave Requests</h3>
        </div>
        {loading ? (
          <div style={{ padding: 40 }} className="flex-center"><div className="spinner"></div></div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <CalendarOff size={48} />
            <h3>No leave requests</h3>
            <p>Click "Request Leave" to submit a new request.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                {(isAdmin || isManager) && <th>Employee</th>}
                <th>Leave Type</th>
                <th>From</th>
                <th>To</th>
                <th>Days</th>
                <th>Status</th>
                <th>Reason</th>
                {(isAdmin || isManager) && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {requests.map(req => (
                <tr key={req.id}>
                  {(isAdmin || isManager) && <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{req.employee_name}</td>}
                  <td>{req.leave_type?.name}</td>
                  <td>{new Date(req.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                  <td>{new Date(req.end_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</td>
                  <td style={{ fontWeight: 600 }}>{req.total_days}</td>
                  <td><span className={`badge ${getStatusBadge(req.status)}`}>{req.status}</span></td>
                  <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{req.reason}</td>
                  {(isAdmin || isManager) && (
                    <td>
                      {req.status === 'pending' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-success btn-sm" onClick={() => handleApprove(req.id)}><Check size={14} /></button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleReject(req.id)}><X size={14} /></button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Request Leave Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Request Leave</h2>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Leave Type</label>
                <select className="form-select" value={formData.leave_type_id} onChange={e => setFormData({ ...formData, leave_type_id: e.target.value })} required>
                  <option value="">Select type</option>
                  {leaveTypes.map(lt => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Start Date</label>
                  <input type="date" className="form-input" value={formData.start_date} onChange={e => setFormData({ ...formData, start_date: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">End Date</label>
                  <input type="date" className="form-input" value={formData.end_date} onChange={e => setFormData({ ...formData, end_date: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <textarea className="form-textarea" placeholder="Reason for leave..." value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} required></textarea>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
