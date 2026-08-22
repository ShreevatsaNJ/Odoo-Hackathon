import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { analyticsAPI } from '../services/api';
import { BarChart3, TrendingUp, Calendar } from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement, BarElement,
  Title, Tooltip, Legend, ArcElement, Filler
);

export default function Analytics() {
  const { user } = useAuth();
  const [attTrend, setAttTrend] = useState([]);
  const [leaveSum, setLeaveSum] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [trendRes, leaveRes, dbRes] = await Promise.all([
        analyticsAPI.getAttendanceTrend(),
        analyticsAPI.getLeaveSummary(),
        analyticsAPI.getDashboard(),
      ]);
      setAttTrend(trendRes.data.trend);
      setLeaveSum(leaveRes.data.leave_summary);
      setDashboardStats(dbRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Line Chart options and data
  const trendChartData = {
    labels: attTrend.map(t => new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })),
    datasets: [
      {
        label: 'Employees Present',
        data: attTrend.map(t => t.count),
        borderColor: '#818cf8',
        backgroundColor: 'rgba(129, 140, 248, 0.1)',
        tension: 0.3,
        fill: true,
      }
    ]
  };

  const trendChartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
    }
  };

  // Doughnut Chart data
  const leaveChartData = {
    labels: leaveSum.map(l => l.status),
    datasets: [
      {
        data: leaveSum.map(l => l.count),
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#6b7280'],
        borderWidth: 0,
      }
    ]
  };

  if (loading) {
    return <div className="page-container flex-center" style={{ height: '50vh' }}><div className="spinner"></div></div>;
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1><BarChart3 size={28} /> HR Analytics</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24, marginBottom: 24 }}>
        {/* Attendance Trend Line Chart */}
        <div className="card">
          <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={20} className="icon-text" /> Attendance Trend (Last 30 Days)
          </h3>
          <div style={{ height: 260 }}>
            {attTrend.length > 0 ? (
              <Line data={trendChartData} options={trendChartOptions} />
            ) : (
              <div className="flex-center" style={{ height: '100%', color: 'var(--text-muted)' }}>No data available</div>
            )}
          </div>
        </div>

        {/* Leave Status Chart */}
        <div className="card">
          <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={20} className="icon-text" /> Leave Requests Summary
          </h3>
          <div style={{ height: 220, display: 'flex', justifyContent: 'center' }}>
            {leaveSum.length > 0 ? (
              <Doughnut data={leaveChartData} options={{ responsive: true, plugins: { legend: { position: 'bottom', labels: { color: '#f1f5f9' } } } }} />
            ) : (
              <div className="flex-center" style={{ height: '100%', color: 'var(--text-muted)' }}>No data available</div>
            )}
          </div>
        </div>
      </div>

      {/* Headcount Bar Chart */}
      {dashboardStats?.department_stats?.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: 20 }}>Department Headcount</h3>
          <div style={{ height: 280 }}>
            <Bar
              data={{
                labels: dashboardStats.department_stats.map(d => d.name),
                datasets: [{
                  label: 'Employees',
                  data: dashboardStats.department_stats.map(d => d.count),
                  backgroundColor: '#6366f1',
                  borderRadius: 6
                }]
              }}
              options={{
                responsive: true,
                plugins: { legend: { display: false } },
                scales: {
                  y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8', stepSize: 1 } },
                  x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
                }
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
