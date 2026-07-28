import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '../hooks/useAuth';
import { api, Stats } from '../lib/api';

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    api.contracts.stats().then(setStats).catch(() => {});
  }, []);

  const cards = [
    { icon: '📄', title: 'تحرير عقد جديد', desc: 'إنشاء عقد إيجار سيارة جديد', path: '/contract/new', color: '#D4AF37' },
    { icon: '📋', title: 'العقود السابقة', desc: 'عرض وإدارة جميع العقود', path: '/contracts', color: '#4a9eff' },
    { icon: '🚗', title: 'إدارة السيارات', desc: 'إضافة وتعديل وحذف السيارات', path: '/cars', color: '#2ecc71' },
    { icon: '📊', title: 'التقارير', desc: 'تقارير يومية وشهرية ومخصصة', path: '/reports', color: '#e67e22' },
    { icon: '💸', title: 'سجل المصروفات', desc: 'تسجيل ومتابعة مصروفات المكتب', path: '/expenses', color: '#e74c3c' },
    { icon: '⚙️', title: 'الإعدادات', desc: 'تغيير رقم الهاتف وكلمة المرور', path: '/settings', color: '#9b59b6' },
  ];

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', fontFamily: "'Cairo', sans-serif", color: '#fff' }}>
      {/* Header */}
      <div style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ color: '#D4AF37', fontSize: '22px', fontWeight: 900, margin: 0 }}>🏢 مكتب اليقظة لتأجير السيارات</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <span style={{ color: '#888', fontSize: '13px' }}>📱 {user?.phone}</span>
          <button onClick={logout} style={btn('#c0392b')}>🚪 تسجيل الخروج</button>
        </div>
      </div>

      <div style={{ padding: '24px', maxWidth: '1100px', margin: '0 auto' }}>
        {/* Stats */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '14px', marginBottom: '32px' }}>
            {[
              { label: 'إجمالي السيارات', value: stats.totalCars, color: '#D4AF37', icon: '🚗' },
              { label: 'سيارات متاحة', value: stats.availableCars, color: '#2ecc71', icon: '✅' },
              { label: 'سيارات مؤجرة', value: stats.rentedCars, color: '#e74c3c', icon: '🔑' },
              { label: 'عقود نشطة', value: stats.activeContracts, color: '#3498db', icon: '📄' },
              { label: 'إجمالي الإيجارات', value: `${stats.totalRental.toLocaleString()} د.ع`, color: '#9b59b6', icon: '💰' },
            ].map(s => (
              <div key={s.label} style={{ background: '#1a1a1a', border: `1px solid ${s.color}40`, borderRadius: '12px', padding: '18px 16px', textAlign: 'center' }}>
                <div style={{ fontSize: '28px', marginBottom: '6px' }}>{s.icon}</div>
                <div style={{ fontSize: '22px', fontWeight: 900, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        {/* Menu cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          {cards.map(card => (
            <button key={card.path} onClick={() => setLocation(card.path)} style={{ background: '#1a1a1a', border: `1px solid ${card.color}40`, borderRadius: '14px', padding: '28px 20px', cursor: 'pointer', textAlign: 'center', fontFamily: "'Cairo', sans-serif", color: '#fff', transition: 'all 0.18s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.border = `1px solid ${card.color}`; (e.currentTarget as HTMLButtonElement).style.background = '#222'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.border = `1px solid ${card.color}40`; (e.currentTarget as HTMLButtonElement).style.background = '#1a1a1a'; }}>
              <div style={{ fontSize: '40px', marginBottom: '12px' }}>{card.icon}</div>
              <div style={{ fontSize: '16px', fontWeight: 700, color: card.color, marginBottom: '6px' }}>{card.title}</div>
              <div style={{ fontSize: '12px', color: '#888' }}>{card.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function btn(bg: string): React.CSSProperties {
  return { background: bg, color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' };
}
