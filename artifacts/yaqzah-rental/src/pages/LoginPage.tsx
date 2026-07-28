import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import logoImage from '@assets/Photoroom-٢٠٢٦٠٧١٤_٠٣٢٣٥٦_(1)_1784516144624.png';

export default function LoginPage() {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(phone.trim(), password.trim());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" style={{
      minHeight: '100vh',
      background: '#111',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Cairo', sans-serif",
      padding: '16px',
    }}>
      <div style={{
        background: '#1a1a1a',
        border: '1px solid #D4AF37',
        borderRadius: '16px',
        padding: '40px 32px',
        width: '100%',
        maxWidth: '420px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
      }}>
        {/* Logo */}
        <div style={{ marginBottom: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <img src={logoImage} alt="مكتب اليقظة" style={{ width: '140px', height: '140px', objectFit: 'contain', borderRadius: '16px' }} />
          <div style={{ color: '#D4AF37', fontSize: '18px', fontWeight: 900, textAlign: 'center', letterSpacing: '0.5px' }}>
            مكتب اليقظة لتأجير السيارات
          </div>
        </div>

        <h2 style={{ color: '#ccc', textAlign: 'center', marginBottom: '24px', fontSize: '16px', fontWeight: 600 }}>
          تسجيل الدخول
        </h2>

        <form onSubmit={handleSubmit}>
          {/* Phone */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ color: '#ccc', fontSize: '14px', display: 'block', marginBottom: '6px' }}>
              رقم الهاتف
            </label>
            <input
              type="text"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="07XXXXXXXXX"
              required
              dir="ltr"
              style={inputStyle}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ color: '#ccc', fontSize: '14px', display: 'block', marginBottom: '6px' }}>
              كلمة المرور
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                dir="ltr"
                style={{ ...inputStyle, paddingLeft: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#888',
                  fontSize: '18px',
                  padding: 0,
                }}
                title={showPass ? 'إخفاء' : 'إظهار'}
              >
                {showPass ? '🙈' : '👁'}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div style={{
              background: 'rgba(220,53,69,0.15)',
              border: '1px solid #dc3545',
              borderRadius: '8px',
              padding: '10px 14px',
              color: '#ff6b7a',
              fontSize: '14px',
              marginBottom: '16px',
              textAlign: 'center',
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px',
              background: loading ? '#555' : 'linear-gradient(135deg, #D4AF37, #b8941f)',
              color: '#111',
              border: 'none',
              borderRadius: '10px',
              fontSize: '16px',
              fontWeight: 700,
              fontFamily: "'Cairo', sans-serif",
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {loading ? '⏳ جاري تسجيل الدخول...' : '🔑 تسجيل الدخول'}
          </button>
        </form>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '11px 14px',
  background: '#111',
  border: '1px solid #333',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '15px',
  fontFamily: "'Cairo', sans-serif",
  outline: 'none',
  boxSizing: 'border-box',
};
