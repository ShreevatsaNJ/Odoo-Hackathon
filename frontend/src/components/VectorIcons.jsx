import React from 'react';

export function WorkSphereLogo({ size = 36, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <defs>
        {/* Core Sphere Gradients - Emerald & Teal */}
        <linearGradient id="wsCoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#059669" />
          <stop offset="50%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>

        <linearGradient id="wsOrbitGradient1" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>

        <linearGradient id="wsOrbitGradient2" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>

        <radialGradient id="wsSphereShine" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.25" />
        </radialGradient>

        <filter id="wsGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Central Modern Sphere */}
      <circle cx="24" cy="24" r="13" fill="url(#wsCoreGradient)" />
      <circle cx="24" cy="24" r="13" fill="url(#wsSphereShine)" />

      {/* Dynamic Work 'W' Ribbon across the Sphere */}
      <path
        d="M17 19L21 28L24 22L27 28L31 19"
        stroke="#ffffff"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Orbital Ring 1 (Slight Angle) */}
      <ellipse
        cx="24"
        cy="24"
        rx="21"
        ry="8"
        transform="rotate(-25 24 24)"
        stroke="url(#wsOrbitGradient1)"
        strokeWidth="2"
        strokeDasharray="40 10 20 8"
        strokeLinecap="round"
      />

      {/* Satellite Node / Orbital Energy Dot */}
      <circle
        cx="41"
        cy="16"
        r="3"
        fill="#38bdf8"
        filter="url(#wsGlow)"
      />

      <circle
        cx="7"
        cy="32"
        r="2"
        fill="#818cf8"
        filter="url(#wsGlow)"
      />
    </svg>
  );
}

// Alias for backwards compatibility if needed
export const DayflowLogo = WorkSphereLogo;

export function AirplaneIcon({ size = 16, color = "currentColor", className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
    </svg>
  );
}

export function StatusIndicator({ status, size = 14, className = "" }) {
  // 1. On Leave -> Airplane Vector Icon
  if (status === 'on_leave' || status === 'leave' || status === 'vacation') {
    return (
      <span
        className={`badge ${className}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          fontSize: '0.75rem',
          fontWeight: 700,
          background: 'rgba(56, 189, 248, 0.15)',
          color: '#0284c7',
          border: '1px solid rgba(56, 189, 248, 0.35)',
          borderRadius: 20
        }}
      >
        <AirplaneIcon size={size + 2} color="#0284c7" />
        On Leave
      </span>
    );
  }

  // 2. Present -> Green Indicator
  if (status === 'present' || status === 'active') {
    return (
      <span
        className={`badge badge-success ${className}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          fontSize: '0.75rem',
          fontWeight: 700,
          background: 'rgba(16, 185, 129, 0.15)',
          color: '#059669',
          border: '1px solid rgba(16, 185, 129, 0.35)',
          borderRadius: 20
        }}
      >
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6" fill="#10b981" />
          <circle cx="8" cy="8" r="2.5" fill="#ffffff" />
        </svg>
        Present
      </span>
    );
  }

  // 3. Absent without info -> Red Indicator
  return (
    <span
      className={`badge ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        fontSize: '0.75rem',
        fontWeight: 700,
        background: 'rgba(239, 68, 68, 0.15)',
        color: '#dc2626',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        borderRadius: 20
      }}
    >
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6" fill="#ef4444" />
        <circle cx="8" cy="8" r="2.5" fill="#ffffff" />
      </svg>
      Absent
    </span>
  );
}

export function SuccessCheckmark({ size = 16, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <circle cx="10" cy="10" r="9" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="1.5" />
      <path d="M6 10L8.5 12.5L14 7" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
