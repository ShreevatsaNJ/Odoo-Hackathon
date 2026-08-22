import React from 'react';

export function DayflowLogo({ size = 36, className = "" }) {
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
        <linearGradient id="dfGradientPrimary" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <linearGradient id="dfGradientAccent" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#818cf8" />
        </linearGradient>
        <filter id="dfGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>
      
      {/* Background rounded squircle */}
      <rect width="48" height="48" rx="12" fill="url(#dfGradientPrimary)" />
      
      {/* Vector Dynamic D Symbol */}
      <path
        d="M14 12H24C30.6274 12 36 17.3726 36 24C36 30.6274 30.6274 36 24 36H14V12Z"
        fill="white"
        fillOpacity="0.15"
      />
      <path
        d="M16 15H23.5C28.1944 15 32 18.8056 32 23.5C32 28.1944 28.1944 32 23.5 32H16V15Z"
        stroke="white"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      
      {/* Flow Wave Accent */}
      <path
        d="M20 28C22 28 24 21 28 21C30 21 31.5 22.5 32 24"
        stroke="url(#dfGradientAccent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="24" r="2.5" fill="#38bdf8" filter="url(#dfGlow)" />
    </svg>
  );
}

export function StatusIndicator({ status, size = 14, className = "" }) {
  if (status === 'active' || status === 'present') {
    return (
      <span className={`badge badge-success ${className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600 }}>
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6" fill="#10b981" />
          <circle cx="8" cy="8" r="3" fill="#ffffff" />
        </svg>
        Present
      </span>
    );
  }

  if (status === 'on_leave') {
    return (
      <span className={`badge badge-warning ${className}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600 }}>
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z" />
        </svg>
        On Leave
      </span>
    );
  }

  return (
    <span className={`badge ${className}`} style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#eab308', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600 }}>
      <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <circle cx="8" cy="8" r="6" fill="#eab308" />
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
