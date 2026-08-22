import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { leaveAPI } from '../services/api';
import { CalendarOff, Plus, Check, X, Upload, ChevronLeft, ChevronRight, Calendar, AlertCircle, FileText } from 'lucide-react';

const PUBLIC_HOLIDAYS_2026 = [
  { date: '2026-01-14', name: 'Kite Festival' },
  { date: '2026-01-26', name: 'Republic Day' },
  { date: '2026-03-04', name: 'Dhuleti / Holi' },
  { date: '2026-08-15', name: 'Independence Day' },
  { date: '2026-08-28', name: 'Rakhi' },
  { date: '2026-10-02', name: 'Gandhi Jayanti' },
  { date: '2026-11-08', name: 'Diwali' },
  { date: '2026-11-10', name: 'New Year' },
  { date: '2026-11-11', name: 'Bhai Duj' },
  { date: '2026-12-25', name: 'Christmas' },
];

export default function Leave() {
  const { employee, user, isAdmin, isManager } = useAuth();
  const [requests, setRequests] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [balances, setBalances] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeYear, setActiveYear] = useState(2026);
  const [statusFilter, setStatusFilter] = useState('');
  const [balanceOwner, setBalanceOwner] = useState('');

  // Modal Form state matching Image 1
  const [formData, setFormData] = useState({
    leave_type_id: '',
    start_date: '',
    end_date: '',
    reason: '',
    attachment_name: '',
    attachment_url: ''
  });

  useEffect(() => { loadData(); }, [statusFilter]);

  const loadData = async () => {
    try {
      const [reqRes, typesRes, balRes] = await Promise.all([
        leaveAPI.getRequests({ status: statusFilter }),
        leaveAPI.getTypes(),
        leaveAPI.getBalance(),
      ]);
      setRequests(reqRes.data.leave_requests || []);
      setLeaveTypes(typesRes.data.leave_types || []);
      setBalances(balRes.data.balances || []);
      if (!formData.leave_type_id && typesRes.data.leave_types?.length > 0) {
        setFormData(prev => ({ ...prev, leave_type_id: typesRes.data.leave_types[0].id }));
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  // Calculate allocation days
  const calculateAllocation = () => {
    if (!formData.start_date || !formData.end_date) return '00.00 Days';
    const start = new Date(formData.start_date);
    const end = new Date(formData.end_date);
    if (isNaN(start) || isNaN(end)) return '00.00 Days';
    const diffTime = end - start;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    if (diffDays <= 0) return '00.00 Days';
    return `${String(diffDays).padStart(2, '0')}.00 Days`;
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        attachment_name: file.name,
        attachment_url: `uploaded_${file.name}`
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await leaveAPI.createRequest({
        leave_type_id: formData.leave_type_id,
        start_date: formData.start_date,
        end_date: formData.end_date,
        reason: formData.reason || 'Time off request',
        attachment_url: formData.attachment_url
      });
      setShowModal(false);
      setFormData({
        leave_type_id: leaveTypes[0]?.id || '',
        start_date: '',
        end_date: '',
        reason: '',
        attachment_name: '',
        attachment_url: ''
      });
      await loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to submit time off request');
    }
  };

  const handleApprove = async (id) => {
    try {
      const res = await leaveAPI.approve(id);
      const empId = res.data.leave_request?.employee_id;
      await loadData();
      if (empId) {
        const balRes = await leaveAPI.getBalance({ employee_id: empId });
        setBalances(balRes.data.balances);
        setBalanceOwner(balRes.data.employee_name || '');
      }
    } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const handleReject = async (id) => {
    const reason = prompt('Rejection reason (optional):');
    try { await leaveAPI.reject(id, { reason: reason || '' }); await loadData(); }
    catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const openDateInModal = (dateStr) => {
    setFormData(prev => ({
      ...prev,
      start_date: dateStr,
      end_date: dateStr,
      leave_type_id: prev.leave_type_id || leaveTypes[0]?.id || ''
    }));
    setShowModal(true);
  };

  // Build leave date status map
  const getDayStatus = (year, monthIdx, dayNum) => {
    const dStr = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    
    // Check holiday
    const holiday = PUBLIC_HOLIDAYS_2026.find(h => h.date === dStr);
    if (holiday) return { type: 'holiday', label: holiday.name };

    // Check user's leave requests
    for (const req of requests) {
      const reqStart = req.start_date;
      const reqEnd = req.end_date;
      if (dStr >= reqStart && dStr <= reqEnd) {
        if (req.status === 'approved') return { type: 'validated', req };
        if (req.status === 'pending') return { type: 'to_approve', req };
        if (req.status === 'rejected') return { type: 'refused', req };
      }
    }
    return null;
  };

  // Helper for 12 months
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Specific KPI balances
  const paidLeave = balances.find(b => b.leave_type?.name?.toLowerCase().includes('paid') || b.leave_type?.name?.toLowerCase().includes('casual') || b.leave_type?.name?.toLowerCase().includes('earned')) || balances[0];
  const sickLeave = balances.find(b => b.leave_type?.name?.toLowerCase().includes('sick')) || balances[1];

  return (
    <div className="page-container" style={{ maxWidth: 1280 }}>
      {/* Top Header Navigation matching Image 1 */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            Time Off
          </h1>
          <button
            className="btn"
            style={{
              background: '#9333ea',
              color: '#ffffff',
              fontWeight: 800,
              padding: '6px 18px',
              borderRadius: 6,
              fontSize: '0.85rem',
              letterSpacing: '0.04em',
              boxShadow: '0 2px 8px rgba(147, 51, 234, 0.3)'
            }}
            onClick={() => setShowModal(true)}
          >
            NEW
          </button>
        </div>

        {balanceOwner && (isAdmin || isManager) && (
          <div style={{ fontSize: '0.82rem', color: '#64748b', background: '#f8fafc', padding: '6px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
            Showing balance for: <strong style={{ color: 'var(--text-primary)' }}>{balanceOwner}</strong>
            <button className="btn btn-ghost btn-sm" style={{ marginLeft: 8, fontSize: '0.72rem', padding: '2px 6px' }} onClick={() => { setBalanceOwner(''); loadData(); }}>Show mine</button>
          </div>
        )}
      </div>

      {/* Top KPI Cards (Paid Time Off & Sick Time Off) matching Image 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Paid Time Off Card */}
        <div
          style={{
            background: '#0f172a',
            borderRadius: 10,
            padding: '18px 24px',
            textAlign: 'center',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            border: '1px solid #1e293b'
          }}
        >
          <div style={{ color: '#38bdf8', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 6 }}>
            {paidLeave?.leave_type?.name || 'Paid time Off'}
          </div>
          <div style={{ color: '#ffffff', fontSize: '1.5rem', fontWeight: 800 }}>
            {String(Math.round(paidLeave?.remaining || 24)).padStart(2, '0')} Days Available
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 4 }}>
            Used: {paidLeave?.used || 0} / Total: {paidLeave?.total_allowed || 24} Days
          </div>
        </div>

        {/* Sick Time Off Card */}
        <div
          style={{
            background: '#0f172a',
            borderRadius: 10,
            padding: '18px 24px',
            textAlign: 'center',
            boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
            border: '1px solid #1e293b'
          }}
        >
          <div style={{ color: '#38bdf8', fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 6 }}>
            {sickLeave?.leave_type?.name || 'Sick time off'}
          </div>
          <div style={{ color: '#ffffff', fontSize: '1.5rem', fontWeight: 800 }}>
            {String(Math.round(sickLeave?.remaining || 7)).padStart(2, '0')} Days Available
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: 4 }}>
            Used: {sickLeave?.used || 0} / Total: {sickLeave?.total_allowed || 12} Days
          </div>
        </div>
      </div>

      {/* Main Calendar View & Legend Container */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 16, background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 12, padding: '20px 24px', marginBottom: 24 }}>
        
        {/* 12 Months Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '18px 16px' }}>
          {monthNames.map((mName, mIdx) => {
            const firstDay = new Date(activeYear, mIdx, 1).getDay();
            const daysInMonth = new Date(activeYear, mIdx + 1, 0).getDate();
            const weeks = [];
            let currentDay = 1;

            // Generate calendar weeks
            for (let w = 0; w < 6; w++) {
              const week = [];
              for (let d = 0; d < 7; d++) {
                if ((w === 0 && d < firstDay) || currentDay > daysInMonth) {
                  week.push(null);
                } else {
                  week.push(currentDay);
                  currentDay++;
                }
              }
              weeks.push(week);
              if (currentDay > daysInMonth) break;
            }

            return (
              <div key={mName} style={{ background: '#fdfdfd', border: '1px solid #f1f5f9', borderRadius: 8, padding: '10px 8px' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#1e293b', marginBottom: 6, textAlign: 'center' }}>
                  {mName} {activeYear}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center', fontSize: '0.65rem', fontWeight: 700, color: '#94a3b8', marginBottom: 4 }}>
                  <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {weeks.map((week, wIdx) => (
                    <div key={wIdx} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', textAlign: 'center' }}>
                      {week.map((day, dIdx) => {
                        if (!day) return <span key={dIdx} style={{ height: 18 }}></span>;
                        
                        const status = getDayStatus(activeYear, mIdx, day);
                        const dateStr = `${activeYear}-${String(mIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

                        let bgStyle = 'transparent';
                        let textColor = '#334155';
                        let borderStyle = 'none';

                        if (status?.type === 'validated') {
                          bgStyle = '#ef4444'; // Red solid circle from Image 1
                          textColor = '#ffffff';
                        } else if (status?.type === 'to_approve') {
                          bgStyle = '#fef08a'; // Striped/yellow
                          borderStyle = '1px dashed #ca8a04';
                          textColor = '#854d0e';
                        } else if (status?.type === 'refused') {
                          borderStyle = '1px solid #ef4444';
                          textColor = '#ef4444';
                        } else if (status?.type === 'holiday') {
                          bgStyle = '#e0f2fe';
                          textColor = '#0369a1';
                        }

                        return (
                          <span
                            key={dIdx}
                            title={status ? `${dateStr}: ${status.label || status.type}` : dateStr}
                            onClick={() => openDateInModal(dateStr)}
                            style={{
                              height: 18,
                              lineHeight: '18px',
                              fontSize: '0.68rem',
                              fontWeight: status ? 700 : 500,
                              borderRadius: '50%',
                              background: bgStyle,
                              color: textColor,
                              border: borderStyle,
                              cursor: 'pointer',
                              display: 'inline-block',
                              margin: '0 auto',
                              width: 18
                            }}
                          >
                            {day}
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Side: Legend & Public Holidays List matching Image 1 */}
        <div style={{ borderLeft: '1px solid #f1f5f9', paddingLeft: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0f172a', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Legend
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#ef4444' }}></span>
                <span style={{ fontWeight: 600, color: '#334155' }}>Validated</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', background: '#fef08a', border: '1px dashed #ca8a04' }}></span>
                <span style={{ fontWeight: 600, color: '#334155' }}>To Approve</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 12, height: 12, borderRadius: '50%', border: '1.5px solid #ef4444' }}></span>
                <span style={{ fontWeight: 600, color: '#334155' }}>Refused</span>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Public Holidays
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.72rem', color: '#64748b', maxHeight: 340, overflowY: 'auto' }}>
              {PUBLIC_HOLIDAYS_2026.map(h => (
                <div key={h.date} style={{ lineHeight: 1.3 }}>
                  <strong style={{ color: '#0f172a' }}>{new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</strong>: {h.name}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Admin / Manager Approval Table */}
      {(isAdmin || isManager) && requests.length > 0 && (
        <div className="table-container" style={{ marginTop: 20 }}>
          <div className="table-header">
            <h3>Pending & Recent Time Off Requests ({requests.length})</h3>
          </div>
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Time Off Type</th>
                <th>Validity Period</th>
                <th>Days</th>
                <th>Status</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(req => (
                <tr key={req.id}>
                  <td style={{ fontWeight: 600 }}>{req.employee_name}</td>
                  <td>{req.leave_type?.name}</td>
                  <td>{req.start_date} → {req.end_date}</td>
                  <td style={{ fontWeight: 700 }}>{req.total_days} Days</td>
                  <td>
                    <span className={`badge ${req.status === 'approved' ? 'badge-success' : req.status === 'pending' ? 'badge-warning' : 'badge-danger'}`}>
                      {req.status}
                    </span>
                  </td>
                  <td>{req.reason}</td>
                  <td>
                    {req.status === 'pending' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-success" onClick={() => handleApprove(req.id)} title="Approve Request">
                          <Check size={14} /> Approve
                        </button>
                        <button className="btn btn-sm btn-danger" onClick={() => handleReject(req.id)} title="Reject Request">
                          <X size={14} /> Reject
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* POPUP MODAL: Time off Type Request (Exactly matches Image 1 modal) */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div
            className="modal"
            style={{
              maxWidth: 500,
              background: '#0f172a',
              color: '#f8fafc',
              border: '1px solid #334155',
              borderRadius: 14,
              padding: '24px 28px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, borderBottom: '1px solid #334155', paddingBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 600, color: '#f8fafc' }}>
                Time off Type Request
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{ background: 'transparent', border: 0, color: '#94a3b8', fontSize: '1.4rem', cursor: 'pointer', lineHeight: 1 }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                
                {/* Employee Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.9rem', color: '#f8fafc', fontWeight: 500 }}>Employee</label>
                  <span style={{ fontSize: '0.95rem', color: '#38bdf8', fontWeight: 700 }}>
                    [{employee?.full_name || user?.email?.split('@')[0] || 'Employee'}]
                  </span>
                </div>

                {/* Time off Type Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.9rem', color: '#f8fafc', fontWeight: 500 }}>Time off Type</label>
                  <select
                    className="form-select"
                    style={{
                      background: '#1e293b',
                      color: '#38bdf8',
                      borderColor: '#38bdf8',
                      fontWeight: 700,
                      width: 220,
                      padding: '6px 12px',
                      fontSize: '0.9rem'
                    }}
                    value={formData.leave_type_id}
                    onChange={e => setFormData({ ...formData, leave_type_id: e.target.value })}
                    required
                  >
                    {leaveTypes.map(lt => (
                      <option key={lt.id} value={lt.id}>[{lt.name}]</option>
                    ))}
                  </select>
                </div>

                {/* Validity Period Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.9rem', color: '#f8fafc', fontWeight: 500 }}>Validity Period</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="date"
                      className="form-input"
                      style={{ background: '#1e293b', color: '#38bdf8', borderColor: '#334155', padding: '4px 8px', fontSize: '0.82rem', width: 130 }}
                      value={formData.start_date}
                      onChange={e => setFormData({ ...formData, start_date: e.target.value })}
                      required
                    />
                    <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>To</span>
                    <input
                      type="date"
                      className="form-input"
                      style={{ background: '#1e293b', color: '#38bdf8', borderColor: '#334155', padding: '4px 8px', fontSize: '0.82rem', width: 130 }}
                      value={formData.end_date}
                      onChange={e => setFormData({ ...formData, end_date: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Allocation Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.9rem', color: '#f8fafc', fontWeight: 500 }}>Allocation</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ color: '#38bdf8', fontSize: '1rem', fontWeight: 700 }}>
                      {calculateAllocation().split(' ')[0]}
                    </span>
                    <span style={{ color: '#38bdf8', fontSize: '0.95rem', fontWeight: 600 }}>
                      Days
                    </span>
                  </div>
                </div>

                {/* Attachment Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ fontSize: '0.9rem', color: '#f8fafc', fontWeight: 500 }}>Attachment:</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <label
                      htmlFor="sick-cert-upload"
                      style={{
                        background: '#2563eb',
                        color: '#ffffff',
                        padding: '6px 10px',
                        borderRadius: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <Upload size={16} />
                    </label>
                    <input
                      id="sick-cert-upload"
                      type="file"
                      style={{ display: 'none' }}
                      onChange={handleFileUpload}
                    />
                    <span style={{ fontSize: '0.75rem', color: '#94a3b8', fontStyle: 'italic' }}>
                      {formData.attachment_name || '(For sick leave certificate)'}
                    </span>
                  </div>
                </div>

                {/* Reason optional */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <label style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Reason / Notes</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Brief reason for time off..."
                    style={{ background: '#1e293b', color: '#f8fafc', borderColor: '#334155', fontSize: '0.85rem' }}
                    value={formData.reason}
                    onChange={e => setFormData({ ...formData, reason: e.target.value })}
                  />
                </div>

              </div>

              {/* Modal Buttons (Purple Submit + Discard) matching Image 1 */}
              <div style={{ display: 'flex', gap: 10, marginTop: 24, paddingTop: 14, borderTop: '1px solid #334155' }}>
                <button
                  type="submit"
                  className="btn"
                  style={{
                    background: '#9333ea',
                    color: '#ffffff',
                    fontWeight: 700,
                    padding: '8px 20px',
                    borderRadius: 6,
                    border: 0,
                    cursor: 'pointer'
                  }}
                >
                  Submit
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{
                    background: '#334155',
                    color: '#f8fafc',
                    fontWeight: 600,
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: 0,
                    cursor: 'pointer'
                  }}
                  onClick={() => setShowModal(false)}
                >
                  Discard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
