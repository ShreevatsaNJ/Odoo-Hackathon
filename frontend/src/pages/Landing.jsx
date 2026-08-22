import { useNavigate } from 'react-router-dom';
import {
  Users, CalendarCheck, CalendarOff, DollarSign,
  Bot, ShieldCheck, ArrowRight, ChevronRight, Zap, Globe, BarChart3
} from 'lucide-react';
import { WorkSphereLogo } from '../components/VectorIcons';
import './Landing.css';

export default function Landing() {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Users size={24} />,
      title: "Employee Directory",
      desc: "Full profile management with real-time status indicators and auto-generated employee IDs.",
      color: "#6366f1"
    },
    {
      icon: <CalendarCheck size={24} />,
      title: "Smart Attendance",
      desc: "One-click systray check-in/out with work hours tracking and monthly reports.",
      color: "#06b6d4"
    },
    {
      icon: <CalendarOff size={24} />,
      title: "Time Off & Leaves",
      desc: "Multi-tier leave allocation, balance tracking, and manager approval workflows.",
      color: "#10b981"
    },
    {
      icon: <DollarSign size={24} />,
      title: "Automated Payroll",
      desc: "Auto-calculated salary with Basic, HRA, LTA, PF, and Professional Tax breakdowns.",
      color: "#f59e0b"
    },
    {
      icon: <Bot size={24} />,
      title: "AI HR Assistant",
      desc: "Gemini-powered chatbot for company policies, leave queries, and payslip insights.",
      color: "#a855f7"
    },
    {
      icon: <ShieldCheck size={24} />,
      title: "Role-Based Access",
      desc: "Secure JWT authentication with dedicated views for Employees, Managers, and Admins.",
      color: "#ef4444"
    }
  ];

  const stats = [
    { value: "360°", label: "Workforce Coverage" },
    { value: "6+", label: "Core HR Modules" },
    { value: "AI", label: "Powered Insights" },
    { value: "24/7", label: "Cloud Access" }
  ];

  return (
    <div className="landing">
      {/* Animated Background Elements */}
      <div className="landing-bg">
        <div className="bg-orb bg-orb-1"></div>
        <div className="bg-orb bg-orb-2"></div>
        <div className="bg-orb bg-orb-3"></div>
        <div className="bg-grid"></div>
      </div>

      {/* ===== NAVBAR ===== */}
      <header className="land-nav">
        <div className="land-nav-inner">
          <div className="land-nav-brand">
            <WorkSphereLogo size={28} />
            <span className="land-nav-name">WorkSphere</span>
          </div>
          <div className="land-nav-actions">
            <a href="#features" className="land-btn-ghost">
              Explore Features
            </a>
            <button className="land-btn-primary" onClick={() => navigate('/login')}>
              Get Started Now <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* ===== HERO SECTION ===== */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-badge">
            <Zap size={14} />
            <span>Intelligent HR Management Platform</span>
          </div>
          <h1 className="hero-title">
            Your <span className="hero-gradient">360° Workforce</span><br />
            Management Ecosystem
          </h1>
          <p className="hero-subtitle">
            From first check-in to automated payroll — WorkSphere connects every dimension 
            of your HR operations into one intelligent, seamless platform.
          </p>
          <div className="hero-actions">
            <button className="hero-btn-primary" onClick={() => navigate('/login')}>
              Get Started Now <ArrowRight size={18} />
            </button>
            <a href="#features" className="hero-btn-outline" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              Explore Features
            </a>
          </div>

          {/* Floating Stats Bar */}
          <div className="hero-stats">
            {stats.map((stat, i) => (
              <div key={i} className="hero-stat-item">
                <span className="hero-stat-value">{stat.value}</span>
                <span className="hero-stat-label">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FEATURES SECTION ===== */}
      <section className="features-section" id="features">
        <div className="features-inner">
          <div className="features-header">
            <p className="features-kicker">Unified HR Suite</p>
            <h2 className="features-title">Everything your team needs to thrive</h2>
            <p className="features-subtitle">
              Six tightly integrated modules designed to automate administrative overhead 
              so your people can focus on what matters most.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feat, i) => (
              <div key={i} className="feat-card" style={{ '--accent': feat.color }}>
                <div className="feat-icon-wrap" style={{ background: `${feat.color}15`, color: feat.color }}>
                  {feat.icon}
                </div>
                <h3 className="feat-card-title">{feat.title}</h3>
                <p className="feat-card-desc">{feat.desc}</p>
                <div className="feat-arrow">
                  <span>Learn more</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA SECTION ===== */}
      <section className="cta-section" id="stats">
        <div className="cta-inner">
          <div className="cta-card">
            <div className="cta-content">
              <h2 className="cta-title">Ready to transform your HR workflows?</h2>
              <p className="cta-desc">
                Join WorkSphere and experience the future of workforce management — 
                intelligent, automated, and beautifully designed.
              </p>
              <div className="cta-actions">
                <button className="hero-btn-primary" onClick={() => navigate('/login')}>
                  Get Started Now <ArrowRight size={18} />
                </button>
                <a href="#features" className="hero-btn-outline" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  Explore Features
                </a>
              </div>
              <p className="cta-demo-hint">
                Demo credentials: <strong>admin@dayflow.com</strong> / <strong>admin123</strong>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="land-footer">
        <div className="land-footer-inner">
          <div className="land-footer-brand">
            <WorkSphereLogo size={22} />
            <span>WorkSphere</span>
          </div>
          <p className="land-footer-copy">
            © 2025 WorkSphere. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
