import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { attendanceAPI } from '../services/api';
import { Search, UserCircle, LogOut, Clock } from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
  const { employee, user, logout } = useAuth();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [attendance, setAttendance] = useState(null);
  const [loadingAtt, setLoadingAtt] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    attendanceAPI.getToday()
      .then(res => setAttendance(res.data.attendance))
      .catch(() => {});
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggleAttendance = async () => {
    setLoadingAtt(true);
    try {
      if (!attendance?.check_in) {
        const res = await attendanceAPI.checkIn();
        setAttendance(res.data.attendance);
      } else if (!attendance?.check_out) {
        const res = await attendanceAPI.checkOut();
        setAttendance(res.data.attendance);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Attendance action failed');
    } finally {
      setLoadingAtt(false);
    }
  };

  const getInitials = () => {
    if (employee) {
      return `${employee.first_name?.[0] || ''}${employee.last_name?.[0] || ''}`.toUpperCase();
    }
    return user?.email?.[0]?.toUpperCase() || 'U';
  };

  const isCheckedIn = Boolean(attendance?.check_in && !attendance?.check_out);

  return (
    <header className="navbar">
      <div className="navbar-search">
        <Search size={18} className="search-icon" />
        <input
          type="text"
          placeholder="Search employees, records..."
          className="search-input"
        />
      </div>

      <div className="navbar-right">
        {/* Attendance Systray per Excalidraw */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--bg-card)', padding: '6px 14px', borderRadius: 'var(--radius-full)', border: '1px solid var(--border-default)' }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: isCheckedIn ? 'var(--success)' : 'var(--danger)',
              boxShadow: isCheckedIn ? '0 0 8px var(--success)' : 'none',
              display: 'inline-block'
            }}
            title={isCheckedIn ? 'Checked In' : 'Checked Out'}
          />
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleToggleAttendance}
            disabled={loadingAtt || attendance?.check_out}
            style={{ padding: '2px 6px', fontSize: '0.8rem', color: 'var(--text-primary)', fontWeight: 600 }}
          >
            <Clock size={14} style={{ marginRight: 4 }} />
            {loadingAtt
              ? '...'
              : !attendance?.check_in
              ? 'Check In'
              : !attendance?.check_out
              ? 'Check Out'
              : 'Completed'}
          </button>
        </div>

        {/* User Avatar with Dropdown per Excalidraw */}
        <div className="navbar-user-wrapper" ref={dropdownRef} style={{ position: 'relative' }}>
          <div className="navbar-user" onClick={() => setDropdownOpen(!dropdownOpen)}>
            <div className="avatar avatar-sm">{getInitials()}</div>
            <div className="user-info">
              <span className="user-name">{employee?.full_name || user?.email}</span>
              <span className="user-role">{user?.role}</span>
            </div>
          </div>

          {dropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: '110%',
                right: 0,
                width: 180,
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-lg)',
                padding: '6px',
                zIndex: 1000,
                animation: 'fadeInUp 0.15s ease'
              }}
            >
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--text-primary)' }}
                onClick={() => { setDropdownOpen(false); navigate('/profile'); }}
              >
                <UserCircle size={16} /> My Profile
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm logout-btn"
                style={{ width: '100%', justifyContent: 'flex-start', marginTop: 4 }}
                onClick={() => { setDropdownOpen(false); logout(); }}
              >
                <LogOut size={16} /> Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
