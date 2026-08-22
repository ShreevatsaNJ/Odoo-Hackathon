import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceAPI } from '../services/api';
import { CalendarCheck, Clock, Filter } from 'lucide-react';

export default function Attendance() {
  const { isAdmin } = useAuth();
  const [history, setHistory] = useState([]);
  const [teamToday, setTeamToday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadData();
  }, [page]);

  const loadData = async () => {
    try {
      const histRes = await attendanceAPI.getHistory({ page, per_page: 15 });
      setHistory(histRes.data.records);
      setTotalPages(histRes.data.pages);

      if (isAdmin) {
        const teamRes = await attendanceAPI.getTeamToday();
        setTeamToday(teamRes.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      present: 'badge-success',
      late: 'badge-warning',
      absent: 'badge-danger',
      half_day: 'badge-info',
      on_leave: 'badge-default',
    };
    return map[status] || 'badge-default';
  };

  const formatTime = (value) => value
    ? new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : '--';

  return (
    <div className="page-container">
      <div className="page-header">
        <h1><CalendarCheck size={28} /> Attendance</h1>
      </div>

      {/* Admin: Team Summary */}
      {isAdmin && teamToday && (
        <>
        <div className="stats-grid" style={{ marginBottom: 24 }}>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>
              <CalendarCheck size={22} />
            </div>
            <div className="stat-value">{teamToday.summary.present}</div>
            <div className="stat-label">Present Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
              <CalendarCheck size={22} />
            </div>
            <div className="stat-value">{teamToday.summary.absent}</div>
            <div className="stat-label">Absent Today</div>
          </div>
          <div className="stat-card">
            <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
              <CalendarCheck size={22} />
            </div>
            <div className="stat-value">{teamToday.summary.total_employees}</div>
            <div className="stat-label">Total Employees</div>
          </div>
        </div>
        <div className="table-container" style={{ marginBottom: 24 }}>
          <div className="table-header">
            <h3><Clock size={18} /> Today's Login/Logout Activity</h3>
          </div>
          <table>
            <thead>
              <tr><th>Employee</th><th>Login Times</th><th>Logout Times</th><th>Logout Count</th></tr>
            </thead>
            <tbody>
              {teamToday.records.map(record => (
                <tr key={record.employee_code}>
                  <td><strong>{record.employee_name}</strong><br /><span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{record.employee_code}</span></td>
                  <td>{record.sessions?.map(session => formatTime(session.login_at)).join(', ') || '--'}</td>
                  <td>{record.sessions?.filter(session => session.logout_at).map(session => formatTime(session.logout_at)).join(', ') || '--'}</td>
                  <td><span className="badge badge-info">{record.logout_count || 0}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}

      {/* Attendance History Table */}
      <div className="table-container">
        <div className="table-header">
          <h3><Clock size={18} /> Attendance History</h3>
        </div>

        {loading ? (
          <div style={{ padding: 40 }} className="flex-center">
            <div className="spinner"></div>
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            <CalendarCheck size={48} />
            <h3>No attendance records</h3>
            <p>Your attendance records will appear here once you start checking in.</p>
          </div>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Work Hours</th>
                  <th>Overtime</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((record) => (
                  <tr key={record.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {new Date(record.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td>{record.check_in ? new Date(record.check_in).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--'}</td>
                    <td>{record.check_out ? new Date(record.check_out).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '--'}</td>
                    <td style={{ fontWeight: 600 }}>{record.work_hours > 0 ? `${record.work_hours}h` : '--'}</td>
                    <td>{record.overtime_hours > 0 ? <span style={{ color: 'var(--warning)' }}>{record.overtime_hours}h</span> : '--'}</td>
                    <td>
                      <span className={`badge ${getStatusBadge(record.status)}`}>
                        <span className={`badge-dot ${record.status === 'present' ? 'success' : record.status === 'late' ? 'warning' : record.status === 'absent' ? 'danger' : 'info'}`}></span>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPages > 1 && (
              <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'center', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
                <span style={{ padding: '6px 14px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
                <button className="btn btn-ghost btn-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
