import { useState } from 'react';
import { useLocation } from 'wouter';
import { api, ReportData } from '../lib/api';

type Period = 'daily' | 'weekly' | 'monthly' | 'custom';

function getRange(period: Period): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  if (period === 'daily') return { from: to, to };
  if (period === 'weekly') {
    const d = new Date(now); d.setDate(d.getDate() - 7);
    return { from: d.toISOString().slice(0, 10), to };
  }
  if (period === 'monthly') {
    const d = new Date(now); d.setDate(d.getDate() - 30);
    return { from: d.toISOString().slice(0, 10), to };
  }
  return { from: '', to: '' };
}

export default function ReportsPage() {
  const [, setLocation] = useLocation();
  const [period, setPeriod] = useState<Period>('monthly');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'contracts' | 'cars' | 'expenses'>('contracts');

  const fetchReport = async () => {
    setError(''); setLoading(true);
    try {
      const range = period === 'custom' ? { from, to } : getRange(period);
      const result = await api.reports.get(range.from || undefined, range.to || undefined);
      setData(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطأ في التحميل');
    } finally { setLoading(false); }
  };

  const periodLabels: Record<Period, string> = { daily: 'يومي', weekly: 'أسبوعي', monthly: 'شهري', custom: 'مخصص' };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', fontFamily: "'Cairo', sans-serif", color: '#fff' }}>
      <div className="no-print" style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => setLocation('/dashboard')} style={sb('#333')}>← لوحة التحكم</button>
        <h2 style={{ color: '#D4AF37', margin: 0, flex: 1, fontSize: '18px' }}>📊 التقارير</h2>
        {data && <button onClick={() => window.print()} style={sb('#D4AF37', '#111')}>🖨️ طباعة التقرير</button>}
      </div>

      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* Period selector */}
        <div className="no-print" style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '14px', padding: '20px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
            {(Object.keys(periodLabels) as Period[]).map(p => (
              <button key={p} onClick={() => setPeriod(p)} style={{ ...sb(period === p ? '#D4AF37' : '#333', period === p ? '#111' : '#fff'), borderRadius: '20px' }}>
                {periodLabels[p]}
              </button>
            ))}
          </div>
          {period === 'custom' && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <div>
                <label style={{ color: '#888', fontSize: '12px', display: 'block', marginBottom: '4px' }}>من تاريخ</label>
                <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={inp} />
              </div>
              <div>
                <label style={{ color: '#888', fontSize: '12px', display: 'block', marginBottom: '4px' }}>إلى تاريخ</label>
                <input type="date" value={to} onChange={e => setTo(e.target.value)} style={inp} />
              </div>
            </div>
          )}
          <button onClick={fetchReport} disabled={loading} style={sb('#4a9eff')}>
            {loading ? '⏳ جاري التحميل...' : '🔍 عرض التقرير'}
          </button>
          {error && <div style={{ color: '#e74c3c', marginTop: '10px' }}>⚠️ {error}</div>}
        </div>

        {data && (
          <div id="report-content">
            {/* Summary cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '12px', marginBottom: '24px' }}>
              {[
                { label: 'إجمالي العقود', value: data.summary.total, color: '#D4AF37', icon: '📄' },
                { label: 'عقود نشطة', value: data.summary.active, color: '#2ecc71', icon: '✅' },
                { label: 'عقود منتهية', value: data.summary.finished, color: '#888', icon: '🏁' },
                { label: 'عقود ملغاة', value: data.summary.cancelled, color: '#e74c3c', icon: '❌' },
                { label: 'سيارات مؤجرة', value: data.summary.rentedCars, color: '#3498db', icon: '🔑' },
                { label: 'سيارات متاحة', value: data.summary.availableCars, color: '#2ecc71', icon: '🚗' },
              ].map((item) => (
                <div key={item.label} style={{ background: '#1a1a1a', border: `1px solid ${item.color}40`, borderRadius: '12px', padding: '16px', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', marginBottom: '4px' }}>{item.icon}</div>
                  <div style={{ fontSize: '24px', fontWeight: 900, color: item.color }}>{item.value}</div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>{item.label}</div>
                </div>
              ))}
            </div>

            {/* Financial summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '28px' }}>
              <div style={{ background: '#1a1a1a', border: '1px solid #2ecc7140', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', marginBottom: '6px' }}>💰</div>
                <div style={{ fontSize: '22px', fontWeight: 900, color: '#2ecc71' }}>{data.summary.totalRental.toLocaleString()}</div>
                <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>إجمالي الإيجارات (د.ع)</div>
              </div>
              <div style={{ background: '#1a1a1a', border: '1px solid #e74c3c40', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', marginBottom: '6px' }}>💸</div>
                <div style={{ fontSize: '22px', fontWeight: 900, color: '#e74c3c' }}>{data.summary.totalExpenses.toLocaleString()}</div>
                <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>إجمالي المصروفات (د.ع)</div>
              </div>
              <div style={{ background: '#1a1a1a', border: `1px solid ${data.summary.netProfit >= 0 ? '#9b59b6' : '#e74c3c'}40`, borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', marginBottom: '6px' }}>📈</div>
                <div style={{ fontSize: '22px', fontWeight: 900, color: data.summary.netProfit >= 0 ? '#9b59b6' : '#e74c3c' }}>
                  {data.summary.netProfit >= 0 ? '' : '−'}{Math.abs(data.summary.netProfit).toLocaleString()}
                </div>
                <div style={{ fontSize: '11px', color: '#888', marginTop: '4px' }}>صافي الربح (د.ع)</div>
              </div>
            </div>

            {/* Tabs */}
            <div className="no-print" style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              {([['contracts', '📄 العقود'], ['cars', '🚗 أداء السيارات'], ['expenses', '💸 المصروفات']] as const).map(([tab, label]) => (
                <button key={tab} onClick={() => setActiveTab(tab)}
                  style={{ ...sb(activeTab === tab ? '#D4AF37' : '#333', activeTab === tab ? '#111' : '#fff'), borderRadius: '20px', padding: '8px 18px' }}>
                  {label}
                </button>
              ))}
            </div>

            {/* Tab: Contracts */}
            {activeTab === 'contracts' && data.contracts.length > 0 && (
              <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '14px', overflow: 'hidden', marginBottom: '24px' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#D4AF37', fontWeight: 700 }}>📄 تفاصيل العقود</span>
                  <span style={{ color: '#555', fontSize: '13px' }}>({data.contracts.length} عقد)</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ background: '#111', borderBottom: '2px solid #D4AF37' }}>
                        {['رقم العقد', 'الاسم', 'السيارة', 'مدة الإيجار', 'تاريخ الخروج', 'تاريخ الدخول', 'مبلغ الإيجار', 'الحالة'].map(h => (
                          <th key={h} style={{ padding: '10px 10px', color: '#D4AF37', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.contracts.map((c, i) => (
                        <tr key={c.id} style={{ borderBottom: '1px solid #222', background: i % 2 === 0 ? 'transparent' : '#0a0a0a' }}>
                          <td style={tdc}><span style={{ color: '#D4AF37', fontSize: '11px' }}>{c.contractNo}</span></td>
                          <td style={tdc}>{c.name || '—'}</td>
                          <td style={tdc}>{c.carNo ? `${c.carNo}` : '—'}</td>
                          <td style={tdc}>{c.rentalDuration || '—'}</td>
                          <td style={tdc}>{c.departureDate || '—'}</td>
                          <td style={tdc}>{c.returnDate || '—'}</td>
                          <td style={{ ...tdc, color: '#2ecc71', fontWeight: 700 }}>{c.rentalAmount ? `${c.rentalAmount}` : '—'}</td>
                          <td style={tdc}>
                            <span style={{ background: c.status === 'نشط' ? '#2ecc7120' : c.status === 'منتهٍ' ? '#88888820' : c.status === 'ملغى' ? '#e74c3c20' : '#D4AF3720', color: c.status === 'نشط' ? '#2ecc71' : c.status === 'منتهٍ' ? '#aaa' : c.status === 'ملغى' ? '#e74c3c' : '#D4AF37', padding: '3px 8px', borderRadius: '10px', fontSize: '11px', fontWeight: 700 }}>
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Tab: Car performance */}
            {activeTab === 'cars' && (
              <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '14px', overflow: 'hidden', marginBottom: '24px' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #333' }}>
                  <span style={{ color: '#D4AF37', fontWeight: 700 }}>🚗 أداء السيارات</span>
                  <span style={{ color: '#555', fontSize: '13px', marginRight: '8px' }}>— عدد مرات التأجير والأرباح لكل سيارة</span>
                </div>
                {data.carStats.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#555' }}>لا توجد بيانات للفترة المحددة</div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ background: '#111', borderBottom: '2px solid #D4AF37' }}>
                          {['#', 'رقم السيارة', 'النوع', 'الموديل', 'عدد مرات التأجير', 'إجمالي الربح (د.ع)'].map(h => (
                            <th key={h} style={{ padding: '10px 12px', color: '#D4AF37', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.carStats.map((cs, i) => (
                          <tr key={cs.carNo} style={{ borderBottom: '1px solid #222', background: i % 2 === 0 ? 'transparent' : '#0a0a0a' }}>
                            <td style={{ ...tdc, color: '#D4AF37', fontWeight: 700 }}>{i + 1}</td>
                            <td style={{ ...tdc, fontWeight: 700 }}>{cs.carNo}</td>
                            <td style={tdc}>{cs.carType || '—'}</td>
                            <td style={tdc}>{cs.carModel || '—'}</td>
                            <td style={{ ...tdc, textAlign: 'center' }}>
                              <span style={{ background: '#3498db20', color: '#3498db', padding: '4px 12px', borderRadius: '12px', fontWeight: 700, fontSize: '14px' }}>{cs.count}</span>
                            </td>
                            <td style={{ ...tdc, color: '#2ecc71', fontWeight: 700, fontSize: '14px' }}>{cs.totalRental.toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#111', borderTop: '2px solid #D4AF37' }}>
                          <td colSpan={4} style={{ padding: '10px 12px', color: '#D4AF37', fontWeight: 700, textAlign: 'right' }}>الإجمالي</td>
                          <td style={{ ...tdc, textAlign: 'center' }}>
                            <span style={{ background: '#3498db20', color: '#3498db', padding: '4px 12px', borderRadius: '12px', fontWeight: 900, fontSize: '14px' }}>
                              {data.carStats.reduce((s, c) => s + c.count, 0)}
                            </span>
                          </td>
                          <td style={{ ...tdc, color: '#2ecc71', fontWeight: 900, fontSize: '14px' }}>
                            {data.carStats.reduce((s, c) => s + c.totalRental, 0).toLocaleString()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Tab: Expenses */}
            {activeTab === 'expenses' && (
              <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '14px', overflow: 'hidden', marginBottom: '24px' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid #333', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ color: '#D4AF37', fontWeight: 700 }}>💸 المصروفات</span>
                  <span style={{ color: '#555', fontSize: '13px' }}>({data.expenses.length} مصروف)</span>
                </div>
                {data.expenses.length === 0 ? (
                  <div style={{ padding: '40px', textAlign: 'center', color: '#555' }}>لا توجد مصروفات للفترة المحددة</div>
                ) : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                      <thead>
                        <tr style={{ background: '#111', borderBottom: '2px solid #D4AF37' }}>
                          {['التاريخ', 'المبلغ (د.ع)', 'الملاحظات'].map(h => (
                            <th key={h} style={{ padding: '10px 12px', color: '#D4AF37', textAlign: 'right', fontWeight: 700 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {data.expenses.map((e, i) => (
                          <tr key={e.id} style={{ borderBottom: '1px solid #222', background: i % 2 === 0 ? 'transparent' : '#0a0a0a' }}>
                            <td style={tdc}>{e.date || '—'}</td>
                            <td style={{ ...tdc, color: '#e74c3c', fontWeight: 700 }}>{(parseFloat(e.amount.replace(/[^0-9.]/g, '')) || 0).toLocaleString()}</td>
                            <td style={{ ...tdc, color: '#ccc' }}>{e.notes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr style={{ background: '#111', borderTop: '2px solid #D4AF37' }}>
                          <td style={{ padding: '10px 12px', color: '#D4AF37', fontWeight: 700 }}>الإجمالي</td>
                          <td style={{ ...tdc, color: '#e74c3c', fontWeight: 900, fontSize: '14px' }}>{data.summary.totalExpenses.toLocaleString()}</td>
                          <td></td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; color: #000 !important; }
          #report-content { color: #000 !important; }
          table { color: #000 !important; }
          th, td { color: #000 !important; border-color: #000 !important; }
          div[style*="background: #1a1a1a"] { background: #fff !important; border: 1px solid #ccc !important; }
        }
      `}</style>
    </div>
  );
}

const inp: React.CSSProperties = { background: '#111', border: '1px solid #333', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif" };
const tdc: React.CSSProperties = { padding: '10px 12px', color: '#ccc', verticalAlign: 'middle' };
function sb(bg: string, color = '#fff'): React.CSSProperties { return { background: bg, color, border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
