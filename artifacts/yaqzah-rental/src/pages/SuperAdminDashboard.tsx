import { useState, useEffect, useCallback } from 'react';

const BASE = (import.meta.env.BASE_URL?.replace(/\/$/, '') || '');

interface SubData {
  id: number;
  status: string;
  startDate: string;
  endDate: string;
  daysLeft: number;
  isExpired: boolean;
}

async function apiCall(path: string, method = 'GET', body?: object) {
  const res = await fetch(`${BASE}/api/super${path}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'خطأ');
  return res.json();
}

function fmtDate(d: string) {
  const dt = new Date(d);
  return `${dt.getFullYear()}/${String(dt.getMonth() + 1).padStart(2, '0')}/${String(dt.getDate()).padStart(2, '0')}`;
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{
      background: '#141414', border: '1px solid #2a2a2a',
      borderRadius: '16px', padding: '24px', ...style,
    }}>
      {children}
    </div>
  );
}

function RenewBtn({ label, months, onRenew, loading }: {
  label: string; months: number; onRenew: (m: number) => void; loading: boolean;
}) {
  return (
    <button
      onClick={() => onRenew(months)}
      disabled={loading}
      style={{
        flex: '1 1 calc(50% - 6px)', minWidth: '120px',
        background: loading ? '#222' : 'linear-gradient(135deg, #1a1a1a, #222)',
        border: '1px solid #D4AF37',
        borderRadius: '12px', padding: '14px 10px',
        color: '#D4AF37', fontSize: '14px', fontWeight: '700',
        cursor: loading ? 'not-allowed' : 'pointer',
        fontFamily: "'Cairo', sans-serif",
        transition: 'all 0.2s',
      }}
      onMouseEnter={e => { if (!loading) e.currentTarget.style.background = 'linear-gradient(135deg,#D4AF37,#b8942a)'; e.currentTarget.style.color = '#000'; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg, #1a1a1a, #222)'; e.currentTarget.style.color = '#D4AF37'; }}
    >
      {label}
    </button>
  );
}

interface Props { onLogout: () => void }

export default function SuperAdminDashboard({ onLogout }: Props) {
  const [sub, setSub] = useState<SubData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [msg, setMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [customDate, setCustomDate] = useState('');

  const loadSub = useCallback(async () => {
    try {
      const data = await apiCall('/subscription');
      setSub(data);
    } catch {
      setMsg({ text: 'فشل تحميل بيانات الاشتراك', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSub(); }, [loadSub]);

  const showMsg = (text: string, type: 'success' | 'error') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3500);
  };

  const handleRenew = async (months: number) => {
    setActionLoading(true);
    try {
      const data = await apiCall('/subscription/renew', 'POST', { months });
      setSub(data);
      showMsg(`✅ تم تجديد الاشتراك بنجاح لمدة ${months === 1 ? 'شهر' : months === 3 ? '3 أشهر' : months === 6 ? '6 أشهر' : 'سنة'}`, 'success');
    } catch (e: any) {
      showMsg(e.message || 'فشل التجديد', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleStop = async () => {
    if (!confirm('هل أنت متأكد من إيقاف الاشتراك؟ لن يستطيع المدير الدخول.')) return;
    setActionLoading(true);
    try {
      await apiCall('/subscription/stop', 'POST');
      setSub(prev => prev ? { ...prev, status: 'stopped' } : null);
      showMsg('⛔ تم إيقاف الاشتراك', 'success');
    } catch (e: any) {
      showMsg(e.message || 'فشل الإيقاف', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSetDate = async () => {
    if (!customDate) { showMsg('اختر تاريخ الانتهاء أولاً', 'error'); return; }
    setActionLoading(true);
    try {
      const data = await apiCall('/subscription/set-date', 'POST', { endDate: customDate });
      setSub(data);
      setCustomDate('');
      showMsg(`✅ تم تحديد تاريخ الانتهاء: ${fmtDate(data.endDate)}`, 'success');
    } catch (e: any) {
      showMsg(e.message || 'فشل تحديد التاريخ', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleActivate = async () => {
    setActionLoading(true);
    try {
      await apiCall('/subscription/activate', 'POST');
      await loadSub();
      showMsg('✅ تم إعادة تفعيل الاشتراك', 'success');
    } catch (e: any) {
      showMsg(e.message || 'فشل التفعيل', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch(`${BASE}/api/super/logout`, { method: 'POST', credentials: 'include' });
    onLogout();
  };

  // ─── Status helpers ────────────────────────────────────────────────────────
  const isActive = sub?.status === 'active' && !sub?.isExpired;
  const isStopped = sub?.status === 'stopped';
  const isExpiredDate = sub?.isExpired && sub?.status === 'active';

  const statusColor = isActive ? '#22c55e' : '#ef4444';
  const statusLabel = isActive ? '✅ فعال' : isStopped ? '⛔ متوقف' : '❌ منتهي';
  const statusBg = isActive ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)';
  const statusBorder = isActive ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)';

  const daysLeft = sub?.daysLeft ?? 0;
  const warnColor = daysLeft < 0 ? '#ef4444' : daysLeft < 7 ? '#f97316' : '#22c55e';

  return (
    <div dir="rtl" style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #111 60%, #0a0a0a 100%)',
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      padding: '24px 16px',
      color: '#fff',
    }}>
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: '800', color: '#D4AF37' }}>
              🔐 لوحة المشرف العام
            </h1>
            <p style={{ margin: '4px 0 0', color: '#666', fontSize: '13px' }}>إدارة اشتراك النظام</p>
          </div>
          <button onClick={handleLogout} style={{
            background: 'transparent', border: '1px solid #333',
            borderRadius: '10px', padding: '8px 16px', color: '#aaa',
            cursor: 'pointer', fontSize: '13px', fontFamily: "'Cairo', sans-serif",
          }}>
            تسجيل الخروج
          </button>
        </div>

        {/* Notification */}
        {msg && (
          <div style={{
            background: msg.type === 'success' ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
            border: `1px solid ${msg.type === 'success' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
            borderRadius: '12px', padding: '12px 16px', marginBottom: '20px',
            color: msg.type === 'success' ? '#86efac' : '#fca5a5',
            fontSize: '14px', textAlign: 'center', fontWeight: '600',
          }}>
            {msg.text}
          </div>
        )}

        {loading ? (
          <Card>
            <div style={{ textAlign: 'center', padding: '40px 0', color: '#D4AF37' }}>⏳ جاري التحميل...</div>
          </Card>
        ) : sub ? (
          <>
            {/* Status Card */}
            <Card style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: '0 0 20px', color: '#D4AF37', fontSize: '15px', fontWeight: '700' }}>
                📋 حالة الاشتراك
              </h3>

              {/* Status Badge */}
              <div style={{
                background: statusBg, border: `1px solid ${statusBorder}`,
                borderRadius: '12px', padding: '14px 20px', marginBottom: '20px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{ color: statusColor, fontSize: '18px', fontWeight: '800' }}>{statusLabel}</span>
              </div>

              {/* Days warning */}
              {isActive && daysLeft <= 7 && (
                <div style={{
                  background: daysLeft < 0 ? 'rgba(239,68,68,0.1)' : 'rgba(249,115,22,0.1)',
                  border: `1px solid ${daysLeft < 0 ? 'rgba(239,68,68,0.3)' : 'rgba(249,115,22,0.3)'}`,
                  borderRadius: '10px', padding: '10px 14px', marginBottom: '20px',
                  color: warnColor, fontSize: '14px', fontWeight: '600', textAlign: 'center',
                }}>
                  {daysLeft < 0 ? '⛔ الاشتراك منتهي!' : `⚠️ تنبيه: تبقى ${daysLeft} أيام فقط على انتهاء الاشتراك`}
                </div>
              )}

              {/* Details Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {[
                  { label: 'تاريخ البداية', value: fmtDate(sub.startDate) },
                  { label: 'تاريخ الانتهاء', value: fmtDate(sub.endDate) },
                  {
                    label: 'الأيام المتبقية',
                    value: daysLeft > 0 ? `${daysLeft} يوم` : 'منتهي',
                    color: warnColor,
                  },
                  { label: 'الحالة', value: statusLabel, color: statusColor },
                ].map(item => (
                  <div key={item.label} style={{
                    background: '#1a1a1a', border: '1px solid #2a2a2a',
                    borderRadius: '10px', padding: '12px 14px',
                  }}>
                    <div style={{ color: '#666', fontSize: '11px', marginBottom: '4px' }}>{item.label}</div>
                    <div style={{ color: item.color || '#fff', fontSize: '14px', fontWeight: '700', direction: 'ltr', textAlign: 'right' }}>
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Renew Card */}
            <Card style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: '0 0 16px', color: '#D4AF37', fontSize: '15px', fontWeight: '700' }}>
                🔄 تجديد الاشتراك
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                <RenewBtn label="تجديد شهر" months={1} onRenew={handleRenew} loading={actionLoading} />
                <RenewBtn label="تجديد 3 أشهر" months={3} onRenew={handleRenew} loading={actionLoading} />
                <RenewBtn label="تجديد 6 أشهر" months={6} onRenew={handleRenew} loading={actionLoading} />
                <RenewBtn label="تجديد سنة" months={12} onRenew={handleRenew} loading={actionLoading} />
              </div>
            </Card>

            {/* Custom Date Card */}
            <Card style={{ marginBottom: '16px' }}>
              <h3 style={{ margin: '0 0 16px', color: '#D4AF37', fontSize: '15px', fontWeight: '700' }}>
                📅 تحديد تاريخ انتهاء مخصص
              </h3>
              <p style={{ margin: '0 0 14px', color: '#888', fontSize: '13px', lineHeight: '1.7' }}>
                يمكنك تحديد أي تاريخ (تقليل أو تمديد الاشتراك يدوياً).
              </p>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <input
                  type="date"
                  value={customDate}
                  onChange={e => setCustomDate(e.target.value)}
                  min="2020-01-01"
                  style={{
                    flex: '1 1 160px',
                    background: '#1a1a1a', border: '1px solid #333',
                    borderRadius: '10px', padding: '11px 14px',
                    color: '#fff', fontSize: '14px',
                    outline: 'none', fontFamily: "'Cairo', sans-serif",
                    direction: 'ltr',
                    colorScheme: 'dark',
                  }}
                />
                <button
                  onClick={handleSetDate}
                  disabled={actionLoading || !customDate}
                  style={{
                    flex: '0 0 auto',
                    background: (!customDate || actionLoading) ? '#222' : 'linear-gradient(135deg, #D4AF37, #b8942a)',
                    border: 'none', borderRadius: '10px', padding: '11px 22px',
                    color: (!customDate || actionLoading) ? '#555' : '#000',
                    fontSize: '14px', fontWeight: '700',
                    cursor: (!customDate || actionLoading) ? 'not-allowed' : 'pointer',
                    fontFamily: "'Cairo', sans-serif",
                    whiteSpace: 'nowrap',
                  }}
                >
                  تطبيق التاريخ
                </button>
              </div>
            </Card>

            {/* Control Card */}
            <Card>
              <h3 style={{ margin: '0 0 16px', color: '#D4AF37', fontSize: '15px', fontWeight: '700' }}>
                ⚙️ التحكم في الاشتراك
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {(isStopped || isExpiredDate) ? (
                  <button
                    onClick={handleActivate}
                    disabled={actionLoading}
                    style={{
                      background: actionLoading ? '#222' : 'linear-gradient(135deg, #22c55e, #16a34a)',
                      border: 'none', borderRadius: '12px', padding: '14px',
                      color: '#fff', fontSize: '15px', fontWeight: '700',
                      cursor: actionLoading ? 'not-allowed' : 'pointer',
                      fontFamily: "'Cairo', sans-serif",
                      boxShadow: '0 4px 16px rgba(34,197,94,0.2)',
                    }}
                  >
                    ✅ إعادة تفعيل الاشتراك
                  </button>
                ) : (
                  <button
                    onClick={handleStop}
                    disabled={actionLoading}
                    style={{
                      background: actionLoading ? '#222' : 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.4)',
                      borderRadius: '12px', padding: '14px',
                      color: '#f87171', fontSize: '15px', fontWeight: '700',
                      cursor: actionLoading ? 'not-allowed' : 'pointer',
                      fontFamily: "'Cairo', sans-serif",
                    }}
                  >
                    ⛔ إيقاف الاشتراك
                  </button>
                )}
              </div>

              {/* Disclaimer */}
              <div style={{
                marginTop: '16px', padding: '12px 14px',
                background: '#1a1a1a', borderRadius: '10px',
                color: '#666', fontSize: '12px', lineHeight: '1.8',
              }}>
                📌 لن يتم حذف أي بيانات أو عقود أو سيارات عند الإيقاف.
                <br />
                بمجرد إعادة التفعيل يعود النظام للعمل فوراً.
              </div>
            </Card>
          </>
        ) : (
          <Card>
            <div style={{ textAlign: 'center', color: '#ef4444', padding: '20px' }}>
              فشل تحميل البيانات
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
