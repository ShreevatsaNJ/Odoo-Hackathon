import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { payrollAPI } from '../services/api';
import { DollarSign, Download, FileText, CheckCircle2, AlertCircle } from 'lucide-react';

export default function Payroll() {
  const { isAdmin } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => { loadData(); }, [selectedMonth, selectedYear]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await payrollAPI.getAll({ month: selectedMonth, year: selectedYear });
      setRecords(res.data.payroll_records);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleBulkGenerate = async () => {
    if (!confirm('Generate payroll for all active employees?')) return;
    try {
      const res = await payrollAPI.bulkGenerate({ month: selectedMonth, year: selectedYear });
      alert(res.data.message);
      loadData();
    } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const handleProcess = async (id, status) => {
    try {
      await payrollAPI.process(id, { status });
      loadData();
    } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const handleDownloadPayslip = async (payrollId, empName) => {
    setDownloadingId(payrollId);
    try {
      const response = await payrollAPI.downloadPayslip(payrollId);
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const cleanName = (empName || 'Employee').replace(/\s+/g, '_');
      link.setAttribute('download', `Payslip_${cleanName}_${months[selectedMonth - 1]}_${selectedYear}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to download payslip');
    } finally {
      setDownloadingId(null);
    }
  };

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const getStatusBadge = (s) => ({ draft: 'badge-default', processed: 'badge-warning', paid: 'badge-success' }[s] || 'badge-default');

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1><DollarSign size={28} /> Payroll & Payslips</h1>
          <p className="page-subtitle">Inspect salary computations, breakdown allowances/deductions, and download official PDF payslips.</p>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select className="form-select" style={{ width: 100 }} value={selectedMonth} onChange={e => setSelectedMonth(+e.target.value)}>
            {months.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
          <select className="form-select" style={{ width: 100 }} value={selectedYear} onChange={e => setSelectedYear(+e.target.value)}>
            {[2024, 2025, 2026, 2027, 2028].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {isAdmin && (
            <button className="btn btn-primary" onClick={handleBulkGenerate}>
              <FileText size={16} /> Generate All
            </button>
          )}
        </div>
      </div>

      <div className="table-container">
        <div className="table-header">
          <h3>Payroll Records — {months[selectedMonth - 1]} {selectedYear}</h3>
        </div>

        {loading ? (
          <div style={{ padding: 40 }} className="flex-center"><div className="spinner"></div></div>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <DollarSign size={48} />
            <h3>No payroll records</h3>
            <p>Payroll has not been generated for this period yet.</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Base Salary</th>
                <th>Earnings (+)</th>
                <th>Deductions (-)</th>
                <th>Net Salary</th>
                <th>Status</th>
                <th>Payslip</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {records.map(p => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.employee_name}</td>
                  <td>₹{p.base_salary?.toLocaleString('en-IN')}</td>
                  <td style={{ color: 'var(--success)', fontWeight: 600 }}>+₹{p.total_earnings?.toLocaleString('en-IN')}</td>
                  <td style={{ color: 'var(--danger)', fontWeight: 600 }}>-₹{p.total_deductions?.toLocaleString('en-IN')}</td>
                  <td style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>₹{p.net_salary?.toLocaleString('en-IN')}</td>
                  <td><span className={`badge ${getStatusBadge(p.status)}`}>{p.status}</span></td>
                  <td>
                    <button
                      className="btn btn-sm btn-ghost"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--accent-primary, #059669)' }}
                      onClick={() => handleDownloadPayslip(p.id, p.employee_name)}
                      disabled={downloadingId === p.id}
                      title="Download Official PDF Payslip"
                    >
                      <Download size={14} /> {downloadingId === p.id ? 'Generating...' : 'Download Slip'}
                    </button>
                  </td>
                  {isAdmin && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {p.status === 'draft' && <button className="btn btn-sm btn-secondary" onClick={() => handleProcess(p.id, 'processed')}>Process</button>}
                        {p.status === 'processed' && <button className="btn btn-sm btn-success" onClick={() => handleProcess(p.id, 'paid')}>Mark Paid</button>}
                        {p.status === 'paid' && <span style={{ fontSize: '0.75rem', color: 'var(--success)', fontWeight: 600 }}>Completed</span>}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

