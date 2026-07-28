import { useState } from 'react';

interface Props { onLogin: () => void }

export default function SuperAdminLoginPage({ onLogin }: Props) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const BASE = import.meta.env.BASE_URL?.replace(/\/$/, '') || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${BASE}/api/super/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), password: password.trim() }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || 'بيانات الدخول غير صحيحة');
        return;
      }
      onLogin();
    } catch {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #111 60%, #0a0a0a 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Cairo', 'Segoe UI', sans-serif",
      padding: '20px',
    }}>
      <div style={{
        background: '#141414',
        border: '1px solid #2a2a2a',
        borderRadius: '20px',
        padding: '48px 40px',
        maxWidth: '420px',
        width: '100%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.6)',
      }}>
        {/* Icon */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '72px', height: '72px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #D4AF37, #b8942a)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: '32px',
            boxShadow: '0 4px 20px rgba(212,175,55,0.3)',
          }}>🔐</div>
          <h1 style={{ color: '#fff', fontSize: '20px', fontWeight: '700', margin: '0 0 4px' }}>
            لوحة المشرف العام
          </h1>
          <p style={{ color: '#666', fontSize: '13px', margin: 0 }}>Super Admin Panel</p>
        </div>

        {/* Divider */}
        <div style={{ width: '50px', height: '2px', background: 'linear-gradient(90deg,#D4AF37,#f0cc6a)', borderRadius: '2px', margin: '0 auto 28px' }} />

        <form onSubmit={handleSubmit}>
          {/* Phone */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#aaa', fontSize: '13px', display: 'block', marginBottom: '8px' }}>
              رقم الهاتف
            </label>
            <input
              type="text"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="07xxxxxxxxx"
              required
              dir="ltr"
              style={{
                width: '100%', boxSizing: 'border-box',
                background: '#1a1a1a', border: '1px solid #333',
                borderRadius: '10px', padding: '12px 14px',
                color: '#fff', fontSize: '15px',
                outline: 'none', fontFamily: "'Cairo', sans-serif",
              }}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#aaa', fontSize: '13px', display: 'block', marginBottom: '8px' }}>
              كلمة المرور
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              dir="ltr"
              style={{
                width: '100%', boxSizing: 'border-box',
                background: '#1a1a1a', border: '1px solid #333',
                borderRadius: '10px', padding: '12px 14px',
                color: '#fff', fontSize: '15px',
                outline: 'none', fontFamily: "'Cairo', sans-serif",
              }}
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(220,38,38,0.1)', border: '1px solid rgba(220,38,38,0.3)',
              borderRadius: '10px', padding: '12px 14px', marginBottom: '16px',
              color: '#f87171', fontSize: '14px', textAlign: 'center',
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              background: loading ? '#666' : 'linear-gradient(135deg, #D4AF37, #b8942a)',
              color: '#000', fontWeight: '700', fontSize: '16px',
              border: 'none', borderRadius: '12px', padding: '14px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: "'Cairo', sans-serif",
              boxShadow: loading ? 'none' : '0 4px 16px rgba(212,175,55,0.3)',
              transition: 'all 0.2s',
            }}
          >
            {loading ? '⏳ جاري التحقق...' : 'تسجيل الدخول'}
          </button>
        </form>
      </div>
    </div>
  );
}
