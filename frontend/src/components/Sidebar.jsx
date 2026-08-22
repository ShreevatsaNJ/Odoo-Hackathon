import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Users, CalendarCheck, CalendarOff, DollarSign,
  BarChart3, Bot, UserCircle, LogOut, ChevronLeft, Menu
} from 'lucide-react';
import { useState } from 'react';
import './Sidebar.css';

import { WorkSphereLogo } from './VectorIcons';

export default function Sidebar() {
  const { user, logout, isAdmin } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const employeeLinks = [
    { to: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/attendance', icon: <CalendarCheck size={20} />, label: 'Attendance' },
    { to: '/leave', icon: <CalendarOff size={20} />, label: 'Leave' },
    { to: '/payroll', icon: <DollarSign size={20} />, label: 'Payroll' },
    { to: '/ai-assistant', icon: <Bot size={20} />, label: 'AI Assistant' },
    { to: '/profile', icon: <UserCircle size={20} />, label: 'Profile' },
  ];

  const adminLinks = [
    { to: '/dashboard', icon: <LayoutDashboard size={20} />, label: 'Dashboard' },
    { to: '/employees', icon: <Users size={20} />, label: 'Employees' },
    { to: '/attendance', icon: <CalendarCheck size={20} />, label: 'Attendance' },
    { to: '/leave', icon: <CalendarOff size={20} />, label: 'Leave' },
    { to: '/payroll', icon: <DollarSign size={20} />, label: 'Payroll' },
    { to: '/analytics', icon: <BarChart3 size={20} />, label: 'Analytics' },
    { to: '/ai-assistant', icon: <Bot size={20} />, label: 'AI Assistant' },
    { to: '/profile', icon: <UserCircle size={20} />, label: 'Profile' },
  ];

  const links = isAdmin ? adminLinks : employeeLinks;

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-brand">
        <WorkSphereLogo size={34} />
        {!collapsed && <span className="brand-text">WorkSphere</span>}
        <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <Menu size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
            title={collapsed ? link.label : undefined}
          >
            <span className="nav-icon">{link.icon}</span>
            {!collapsed && <span className="nav-label">{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-link logout-btn" onClick={logout} title="Logout">
          <span className="nav-icon"><LogOut size={20} /></span>
          {!collapsed && <span className="nav-label">Logout</span>}
        </button>
      </div>
    </aside>
  );
}
