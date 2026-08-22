import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { attendanceAPI, leaveAPI, analyticsAPI } from '../services/api';
import { Link } from 'react-router-dom';
import {
  Users, CalendarCheck, CalendarOff, DollarSign,
  Clock, TrendingUp, ArrowUpRight, ArrowDownRight, Sparkles,
  ChevronDown, ChevronUp, FileText, Bot, ShieldCheck, Activity,
  CheckCircle2, AlertCircle, SunMedium
} from 'lucide-react';
import { SuccessCheckmark, AirplaneIcon } from '../components/VectorIcons';

export default function Dashboard() {
  const { user, employee, isAdmin } = useAuth();
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [todaySessions, setTodaySessions] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [leaveBalance, setLeaveBalance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAllSessions, setShowAllSessions] = useState(false);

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
      setLeaveBalance(leaveRes.data.balances || []);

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

  // Limit sessions to 6-7 items
  const MAX_DISPLAYED_SESSIONS = 6;
  const displayedSessions = showAllSessions ? todaySessions : todaySessions.slice(0, MAX_DISPLAYED_SESSIONS);

  // Compute work progress towards 8 hours
  const currentHours = Number(todayAttendance?.work_hours || 0);
  const targetHours = 8.0;
  const workProgressPercent = Math.min(100, Math.round((currentHours / targetHours) * 100));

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
    <div className="page-container" style={{ maxWidth: 1240 }}>
      {/* Top Welcome Banner */}
      <div className="page-header" style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '1.75rem', fontWeight: 700 }}>
            <SunMedium size={26} color="#eab308" />
            Welcome back, {employee?.first_name || 'Team Member'}!
          </h1>
          <p className="page-subtitle" style={{ fontSize: '0.88rem' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • {employee?.designation || 'Staff'} • {employee?.department?.name || 'Operations'}
          </p>
        </div>

        {/* Quick Shortcut Buttons */}
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/leave" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CalendarOff size={14} /> Time Off
          </Link>
          <Link to="/payroll" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <DollarSign size={14} /> Payslips
          </Link>
          <Link to="/ai-assistant" className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Bot size={14} /> Ask AI
          </Link>
        </div>
      </div>

      {/* Admin KPI Quick Stats Grid */}
      {isAdmin && dashboardStats && (
        <div className="stats-grid" style={{ marginBottom: 22 }}>
          <div className="stat-card" style={{ borderLeft: '4px solid #0284c7' }}>
            <div className="stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Users size={22} />
            </div>
            <div className="stat-value">{dashboardStats.total_employees}</div>
            <div className="stat-label">Total Workforce</div>
          </div>

          <div className="stat-card" style={{ borderLeft: '4px solid #059669' }}>
            <div className="stat-icon" style={{ background: '#d1fae5', color: '#059669' }}>
              <CalendarCheck size={22} />
            </div>
            <div className="stat-value">{dashboardStats.present_today}</div>
            <div className="stat-label">Present Today</div>
          </div>

          <div className="stat-card" style={{ borderLeft: '4px solid #d97706' }}>
            <div className="stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
              <CalendarOff size={22} />
            </div>
            <div className="stat-value">{dashboardStats.pending_leave_requests}</div>
            <div className="stat-label">Pending Time Off Requests</div>
          </div>

          <div className="stat-card" style={{ borderLeft: '4px solid #9333ea' }}>
            <div className="stat-icon" style={{ background: '#f3e8ff', color: '#9333ea' }}>
              <DollarSign size={22} />
            </div>
            <div className="stat-value">₹{(dashboardStats.monthly_payroll / 1000).toFixed(0)}K</div>
            <div className="stat-label">Monthly Payroll Outlay</div>
          </div>
        </div>
      )}

      {/* Main 2-Column Dashboard Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20, alignItems: 'start', marginBottom: 22 }}>
        
        {/* Left Card: Today's Shift & Compact Login/Logout Activity */}
        <div className="card" style={{ padding: '22px 24px', background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
          
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div>
              <p style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                Live Attendance & Punch Records
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                <span className={`badge ${todayAttendance?.status === 'present' ? 'badge-success' : todayAttendance?.status === 'late' ? 'badge-warning' : 'badge-default'}`} style={{ padding: '4px 10px', fontSize: '0.8rem', fontWeight: 700 }}>
                  <span className={`badge-dot ${todayAttendance?.status === 'present' ? 'success' : todayAttendance?.status === 'late' ? 'warning' : ''}`}></span>
                  {todayAttendance?.status === 'present' ? 'Checked In' : todayAttendance?.status === 'late' ? 'Late Arrival' : 'Not Checked In'}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  IST Timezone (UTC+5:30)
                </span>
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f0fdf4', color: '#059669', display: 'grid', placeItems: 'center' }}>
              <Clock size={24} />
            </div>
          </div>

          {/* Time Metric Badges */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #f1f5f9', marginBottom: 16 }}>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>FIRST PUNCH IN</span>
              <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>{formatTime(todayAttendance?.check_in)}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>LAST PUNCH OUT</span>
              <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>{formatTime(todayAttendance?.check_out)}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#64748b', display: 'block', fontWeight: 600 }}>HOURS LOGGED</span>
              <strong style={{ fontSize: '1rem', color: '#059669' }}>{todayAttendance?.work_hours || 0} hrs</strong>
            </div>
          </div>

          {/* 8-Hour Daily Shift Progress Bar */}
          <div style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 6 }}>
              <span style={{ color: '#64748b', fontWeight: 600 }}>Daily Shift Target (8.0 Hours)</span>
              <span style={{ color: '#059669', fontWeight: 700 }}>{workProgressPercent}% Completed</span>
            </div>
            <div style={{ width: '100%', height: 7, background: '#e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ width: `${workProgressPercent}%`, height: '100%', background: 'linear-gradient(90deg, #10b981, #059669)', borderRadius: 10, transition: 'width 0.4s' }}></div>
            </div>
          </div>

          {/* Login/Logout Activity Table - Limited to 6-7 items with View All button */}
          <div style={{ paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Session Log History ({todaySessions.length} total)
              </span>
              {todaySessions.length > MAX_DISPLAYED_SESSIONS && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ fontSize: '0.75rem', padding: '2px 8px', color: '#0284c7', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                  onClick={() => setShowAllSessions(!showAllSessions)}
                >
                  {showAllSessions ? (
                    <>Show Less <ChevronUp size={12} /></>
                  ) : (
                    <>View All ({todaySessions.length}) <ChevronDown size={12} /></>
                  )}
                </button>
              )}
            </div>

            {todaySessions.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: '#94a3b8', padding: '12px 0', textAlign: 'center' }}>
                No active session logs recorded for today yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: showAllSessions ? 260 : 'none', overflowY: showAllSessions ? 'auto' : 'visible' }}>
                {displayedSessions.map((session, index) => (
                  <div
                    key={session.id || index}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.78rem',
                      padding: '6px 12px',
                      background: index % 2 === 0 ? '#f8fafc' : '#ffffff',
                      borderRadius: 6,
                      border: '1px solid #f1f5f9'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: session.logout_at ? '#94a3b8' : '#10b981' }}></span>
                      <span style={{ color: '#475569', fontWeight: 600 }}>Punch #{index + 1}:</span>
                      <strong style={{ color: 'var(--text-primary)' }}>{formatTime(session.login_at)}</strong>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: '#64748b' }}>Logout:</span>
                      <strong style={{ color: session.logout_at ? 'var(--text-primary)' : '#059669' }}>
                        {session.logout_at ? formatTime(session.logout_at) : 'Active Session'}
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Punch Actions */}
          <div style={{ display: 'flex', gap: 10, marginTop: 18, paddingTop: 14, borderTop: '1px solid #f1f5f9' }}>
            {!todayAttendance?.check_in && (
              <button className="btn btn-primary" onClick={handleCheckIn} style={{ flex: 1 }}>
                <Clock size={16} /> Punch In (Start Workday)
              </button>
            )}
            {todayAttendance?.check_in && !todayAttendance?.check_out && (
              <button className="btn btn-danger" onClick={handleCheckOut} style={{ flex: 1 }}>
                <Clock size={16} /> Punch Out (End Shift)
              </button>
            )}
            {todayAttendance?.check_out && (
              <div style={{ width: '100%', padding: '10px 16px', background: '#f0fdf4', borderRadius: 8, color: '#059669', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, border: '1px solid #a7f3d0' }}>
                <SuccessCheckmark size={18} /> Shift Completed for Today
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Leave Snapshot & Insights */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* Leave & Time Off Snapshot Card */}
          <div className="card" style={{ padding: '22px 24px', background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <p style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', margin: 0 }}>
                Time Off & Leave Balance
              </p>
              <Link to="/leave" style={{ fontSize: '0.75rem', color: '#0284c7', fontWeight: 700 }}>
                Open Calendar →
              </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {leaveBalance.slice(0, 4).map((b, i) => {
                const used = b.used || 0;
                const total = b.total_allowed || 24;
                const rem = b.remaining ?? (total - used);
                const percent = Math.min(100, Math.round((rem / total) * 100));

                return (
                  <div key={i} style={{ padding: '10px 12px', background: '#f8fafc', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-primary)' }}>{b.leave_type.name}</span>
                      <div style={{ fontSize: '0.82rem' }}>
                        <strong style={{ color: rem > 0 ? '#059669' : '#dc2626' }}>{rem}</strong>
                        <span style={{ color: '#94a3b8' }}> / {total} Days</span>
                      </div>
                    </div>
                    <div style={{ width: '100%', height: 5, background: '#e2e8f0', borderRadius: 6, overflow: 'hidden' }}>
                      <div style={{ width: `${percent}%`, height: '100%', background: percent > 40 ? '#059669' : '#f59e0b', borderRadius: 6 }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* HR Key Insights & Quick Guide */}
          <div className="card" style={{ padding: '20px 22px', background: '#f8fafc', borderRadius: 12, border: '1px solid #e2e8f0' }}>
            <p style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12 }}>
              Workplace Notice & Insights
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.8rem', color: '#475569' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>ReportLab Payslips</strong>: Monthly PDF salary slips are available for immediate download in the Payroll tab.</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>IST Attendance</strong>: Real-time clock records follow Indian Standard Time (IST) with 15-minute grace tolerance.</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <Bot size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: 2 }} />
                <span><strong>AI Assistant</strong>: Ask any HR questions regarding leaves, policies, or salary details 24/7.</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Department Distribution (for Admin/HR) */}
      {isAdmin && dashboardStats?.department_stats?.length > 0 && (
        <div className="card" style={{ padding: '20px 24px', background: '#ffffff', borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 14, color: 'var(--text-primary)' }}>
            Organization Department Distribution
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {dashboardStats.department_stats.map((dept, i) => (
              <div
                key={i}
                style={{
                  padding: '12px 16px',
                  background: '#f8fafc',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #f1f5f9'
                }}
              >
                <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{dept.name}</span>
                <span style={{ fontWeight: 800, color: 'var(--accent-primary, #059669)', fontSize: '1.05rem' }}>{dept.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
