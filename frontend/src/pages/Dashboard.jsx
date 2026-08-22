import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceAPI, leaveAPI, analyticsAPI } from '../services/api';
import {
  Users, CalendarCheck, CalendarOff, DollarSign,
  Clock, TrendingUp, ArrowUpRight, ArrowDownRight, Sparkles
} from 'lucide-react';
import { SuccessCheckmark } from '../components/VectorIcons';

export default function Dashboard() {
  const { user, employee, isAdmin } = useAuth();
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [leaveBalance, setLeaveBalance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [attendanceRes, leaveRes] = await Promise.all([
        attendanceAPI.getToday(),
        leaveAPI.getBalance(),
      ]);
      setTodayAttendance(attendanceRes.data.attendance);
      setTodaySessions(attendanceRes.data.sessions || []);
      setLeaveBalance(leaveRes.data.balances);

      if (isAdmin) {
        const statsRes = await analyticsAPI.getDashboard();
        setDashboardStats(statsRes.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      const res = await attendanceAPI.checkIn();
      setTodayAttendance(res.data.attendance);
      setTodaySessions(res.data.sessions || todaySessions);
    } catch (err) {
      alert(err.response?.data?.error || 'Check-in failed');
    }
  };

  const handleCheckOut = async () => {
    try {
      const res = await attendanceAPI.checkOut();
      setTodayAttendance(res.data.attendance);
      setTodaySessions(res.data.sessions || todaySessions);
    } catch (err) {
      alert(err.response?.data?.error || 'Check-out failed');
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="stats-grid">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="stat-card">
              <div className="skeleton" style={{ width: 44, height: 44, marginBottom: 16 }}></div>
              <div className="skeleton" style={{ width: '60%', height: 28, marginBottom: 8 }}></div>
              <div className="skeleton" style={{ width: '40%', height: 14 }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={24} style={{ color: 'var(--accent-primary-light)' }} />
            Welcome, {employee?.first_name || 'User'}
          </h1>
          <p className="page-subtitle">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Attendance Quick Action */}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(139,92,246,0.1))' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Today's Attendance
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <span className={`badge ${todayAttendance?.status === 'present' ? 'badge-success' : todayAttendance?.status === 'late' ? 'badge-warning' : 'badge-default'}`}>
                  <span className={`badge-dot ${todayAttendance?.status === 'present' ? 'success' : todayAttendance?.status === 'late' ? 'warning' : ''}`}></span>
                  {todayAttendance?.status || 'Not checked in'}
                </span>
              </div>
            </div>
            <Clock size={28} style={{ color: 'var(--accent-primary-light)' }} />
          </div>

          <div style={{ display: 'flex', gap: 16, marginBottom: 16, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            <span>In: <strong style={{ color: 'var(--text-primary)' }}>{formatTime(todayAttendance?.check_in)}</strong></span>
            <span>Out: <strong style={{ color: 'var(--text-primary)' }}>{formatTime(todayAttendance?.check_out)}</strong></span>
            {todayAttendance?.work_hours > 0 && (
              <span>Hours: <strong style={{ color: 'var(--success)' }}>{todayAttendance.work_hours}h</strong></span>
            )}
          </div>

          <div style={{ marginBottom: 16, paddingTop: 12, borderTop: '1px solid var(--border-default)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <strong style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>Today's login activity</strong>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{todaySessions.filter(session => session.logout_at).length} logout(s)</span>
            </div>
            {todaySessions.length === 0 ? (
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No login activity recorded yet</span>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {todaySessions.map((session, index) => (
                  <div key={session.id || index} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    <span>Login {index + 1}: <strong style={{ color: 'var(--text-primary)' }}>{formatTime(session.login_at)}</strong></span>
                    <span>Logout: <strong style={{ color: 'var(--text-primary)' }}>{formatTime(session.logout_at)}</strong></span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            {!todayAttendance?.check_in && (
              <button className="btn btn-primary" onClick={handleCheckIn}>
                <Clock size={16} /> Check In
              </button>
            )}
            {todayAttendance?.check_in && !todayAttendance?.check_out && (
              <button className="btn btn-danger" onClick={handleCheckOut}>
                <Clock size={16} /> Check Out
              </button>
            )}
            {todayAttendance?.check_out && (
              <span style={{ color: 'var(--success)', fontWeight: 600, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <SuccessCheckmark size={18} /> Completed for today
              </span>
            )}
          </div>
        </div>

        {/* Leave Balance Summary */}
        <div className="card">
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>
            Leave Balance
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {leaveBalance.slice(0, 3).map((b, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{b.leave_type.name}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>{b.remaining}</span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>/ {b.total_allowed}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Admin Stats */}
      {isAdmin && dashboardStats && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>
                <Users size={22} />
              </div>
              <div className="stat-value">{dashboardStats.total_employees}</div>
              <div className="stat-label">Total Employees</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
                <CalendarCheck size={22} />
              </div>
              <div className="stat-value">{dashboardStats.present_today}</div>
              <div className="stat-label">Present Today</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
                <CalendarOff size={22} />
              </div>
              <div className="stat-value">{dashboardStats.pending_leave_requests}</div>
              <div className="stat-label">Pending Leaves</div>
            </div>

            <div className="stat-card">
              <div className="stat-icon" style={{ background: 'rgba(139, 92, 246, 0.12)', color: '#a78bfa' }}>
                <DollarSign size={22} />
              </div>
              <div className="stat-value">₹{(dashboardStats.monthly_payroll / 1000).toFixed(0)}K</div>
              <div className="stat-label">Monthly Payroll</div>
            </div>
          </div>

          {/* Department Stats */}
          {dashboardStats.department_stats?.length > 0 && (
            <div className="card" style={{ marginBottom: 24 }}>
              <h3 style={{ marginBottom: 20 }}>Department Headcount</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {dashboardStats.department_stats.map((dept, i) => (
                  <div key={i} style={{
                    padding: '12px 20px',
                    background: 'var(--bg-elevated)',
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex', alignItems: 'center', gap: 10,
                    border: '1px solid var(--border-default)'
                  }}>
                    <span style={{ fontWeight: 700, color: 'var(--accent-primary-light)', fontSize: '1.1rem' }}>{dept.count}</span>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{dept.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
