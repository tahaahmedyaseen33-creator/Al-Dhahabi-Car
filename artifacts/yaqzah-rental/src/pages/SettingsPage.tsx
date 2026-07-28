import { useState, useRef, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../hooks/useAuth';
import { api, CompanyStamp } from '../lib/api';
import { fileToBase64 } from '../lib/images';

export default function SettingsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  // ── Account settings ──────────────────────────────────────────────────────
  const [phone, setPhone] = useState(user?.phone || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // ── Stamp management ──────────────────────────────────────────────────────
  const [stamp, setStamp] = useState<CompanyStamp | null>(null);
  const [stampLoading, setStampLoading] = useState(true);
  const [stampUploading, setStampUploading] = useState(false);
  const [stampSuccess, setStampSuccess] = useState('');
  const [stampError, setStampError] = useState('');
  const [pendingStampFile, setPendingStampFile] = useState<File | null>(null);
  const [pendingStampPreview, setPendingStampPreview] = useState<string | null>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const stampCameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.stamps.get()
      .then(s => { setStamp(s); setStampLoading(false); })
      .catch(() => { setStampLoading(false); });
  }, []);

  const handleAccountSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!phone.trim()) { setError('رقم الهاتف مطلوب'); return; }
    if (password && password !== confirmPassword) { setError('كلمتا المرور غير متطابقتان'); return; }
    if (password && password.length < 6) { setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل'); return; }
    setSaving(true);
    try {
      await api.auth.update({ phone: phone.trim(), password: password || undefined, confirmPassword: confirmPassword || undefined });
      setSuccess('تم حفظ التغييرات بنجاح ✅');
      setPassword(''); setConfirmPassword('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطأ في الحفظ');
    } finally { setSaving(false); }
  };

  const handleStampFileSelect = (file: File | undefined) => {
    if (!file) return;
    setPendingStampFile(file);
    const url = URL.createObjectURL(file);
    setPendingStampPreview(url);
    setStampSuccess('');
    setStampError('');
  };

  const handleStampSave = async () => {
    if (!pendingStampFile) return;
    setStampUploading(true);
    setStampError('');
    setStampSuccess('');
    try {
      // PNG format preserves the stamp's transparent background.
      // JPEG would fill transparency with black, ruining the stamp appearance.
      const base64 = await fileToBase64(pendingStampFile, 600, 1.0, 'png');
      const updated = await api.stamps.replace(base64);
      setStamp(updated);
      setPendingStampFile(null);
      if (pendingStampPreview) URL.revokeObjectURL(pendingStampPreview);
      setPendingStampPreview(null);
      setStampSuccess('تم تحديث ختم الشركة بنجاح ✅');
    } catch (err: unknown) {
      setStampError(err instanceof Error ? err.message : 'فشل رفع الختم');
    } finally { setStampUploading(false); }
  };

  const cancelPending = () => {
    if (pendingStampPreview) URL.revokeObjectURL(pendingStampPreview);
    setPendingStampFile(null);
    setPendingStampPreview(null);
  };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', fontFamily: "'Cairo', sans-serif", color: '#fff' }}>
      {/* Header */}
      <div style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => setLocation('/dashboard')} style={sb('#333')}>← لوحة التحكم</button>
        <h2 style={{ color: '#D4AF37', margin: 0, fontSize: '18px' }}>⚙️ الإعدادات</h2>
      </div>

      <div style={{ padding: '24px', maxWidth: '700px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* ── Stamp Management ── */}
        <div style={{ background: '#1a1a1a', border: '1px solid #D4AF37', borderRadius: '14px', padding: '28px' }}>
          <h3 style={{ color: '#D4AF37', marginBottom: '6px', fontSize: '17px' }}>🔏 إدارة ختم الشركة</h3>
          <p style={{ color: '#888', fontSize: '13px', marginBottom: '20px', lineHeight: 1.6 }}>
            الختم الرسمي الوحيد للشركة. استبداله يطبّق على العقود الجديدة فقط ولا يغير العقود القديمة.
          </p>

          {stampLoading ? (
            <div style={{ color: '#888', fontSize: '14px', padding: '20px', textAlign: 'center' }}>⏳ جاري التحميل...</div>
          ) : (
            <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
              {/* Current stamp */}
              <div style={{ flex: '0 0 auto' }}>
                <div style={{ color: '#ccc', fontSize: '12px', marginBottom: '8px', fontWeight: 700 }}>الختم الحالي</div>
                <div style={{ width: '140px', height: '140px', background: '#111', border: '1px solid #333', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {stamp ? (
                    <img src={stamp.imageUrl} alt="ختم الشركة" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ color: '#555', fontSize: '12px', textAlign: 'center', padding: '10px' }}>لا يوجد ختم</span>
                  )}
                </div>
                {stamp && (
                  <div style={{ marginTop: '6px', color: '#666', fontSize: '11px', textAlign: 'center' }}>
                    {stamp.name} — الإصدار {stamp.version}
                  </div>
                )}
              </div>

              {/* New stamp preview */}
              {pendingStampPreview && (
                <div style={{ flex: '0 0 auto' }}>
                  <div style={{ color: '#D4AF37', fontSize: '12px', marginBottom: '8px', fontWeight: 700 }}>الختم الجديد (معاينة)</div>
                  <div style={{ width: '140px', height: '140px', background: '#111', border: '2px solid #D4AF37', borderRadius: '10px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img src={pendingStampPreview} alt="معاينة الختم" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                </div>
              )}

              {/* Controls */}
              <div style={{ flex: 1, minWidth: '200px', display: 'flex', flexDirection: 'column', gap: '10px', justifyContent: 'flex-end' }}>
                {/* File inputs */}
                <input ref={stampInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleStampFileSelect(e.target.files?.[0])} />
                <input ref={stampCameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={e => handleStampFileSelect(e.target.files?.[0])} />

                <button onClick={() => stampInputRef.current?.click()} style={xb('#4a9eff')}>🖼️ اختيار صورة الختم</button>
                <button onClick={() => stampCameraRef.current?.click()} style={xb('#2ecc71')}>📷 التقاط بالكاميرا</button>

                {pendingStampFile && (
                  <>
                    <button onClick={handleStampSave} disabled={stampUploading} style={xb(stampUploading ? '#555' : '#D4AF37', stampUploading ? '#fff' : '#111')}>
                      {stampUploading ? '⏳ جاري الحفظ...' : '💾 حفظ الختم الجديد'}
                    </button>
                    <button onClick={cancelPending} disabled={stampUploading} style={xb('#555')}>إلغاء</button>
                  </>
                )}

                {stampSuccess && <div style={{ color: '#2ecc71', fontSize: '13px', fontWeight: 700 }}>{stampSuccess}</div>}
                {stampError && <div style={{ color: '#e74c3c', fontSize: '13px' }}>⚠️ {stampError}</div>}
              </div>
            </div>
          )}
        </div>

        {/* ── Account Settings ── */}
        <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '14px', padding: '28px' }}>
          <h3 style={{ color: '#D4AF37', marginBottom: '24px' }}>تغيير رقم الهاتف وكلمة المرور</h3>
          <form onSubmit={handleAccountSave}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ color: '#ccc', fontSize: '14px', display: 'block', marginBottom: '6px' }}>رقم الهاتف الجديد</label>
              <input type="text" value={phone} onChange={e => setPhone(e.target.value)} style={inp} dir="ltr" />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ color: '#ccc', fontSize: '14px', display: 'block', marginBottom: '6px' }}>كلمة المرور الجديدة (اتركها فارغة للإبقاء على الحالية)</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={inp} dir="ltr" />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ color: '#ccc', fontSize: '14px', display: 'block', marginBottom: '6px' }}>تأكيد كلمة المرور</label>
              <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="••••••••" style={inp} dir="ltr" />
            </div>
            {error && <div style={{ background: 'rgba(231,76,60,0.15)', border: '1px solid #e74c3c', borderRadius: '8px', padding: '10px', color: '#ff6b7a', marginBottom: '16px' }}>⚠️ {error}</div>}
            {success && <div style={{ background: 'rgba(46,204,113,0.15)', border: '1px solid #2ecc71', borderRadius: '8px', padding: '10px', color: '#2ecc71', marginBottom: '16px' }}>{success}</div>}
            <button type="submit" disabled={saving} style={{ width: '100%', padding: '12px', background: saving ? '#555' : 'linear-gradient(135deg, #D4AF37, #b8941f)', color: '#111', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: 700, fontFamily: "'Cairo', sans-serif", cursor: saving ? 'not-allowed' : 'pointer' }}>
              {saving ? '⏳ جاري الحفظ...' : '💾 حفظ التغييرات'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

const inp: React.CSSProperties = { width: '100%', padding: '11px 14px', background: '#111', border: '1px solid #333', borderRadius: '8px', color: '#fff', fontSize: '14px', fontFamily: "'Cairo', sans-serif", boxSizing: 'border-box' };
function sb(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
function xb(bg: string, color = '#fff'): React.CSSProperties { return { background: bg, color, border: 'none', borderRadius: '8px', padding: '10px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer', width: '100%' }; }
