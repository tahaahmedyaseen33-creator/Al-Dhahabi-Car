export default function SubscriptionExpiredPage() {
  const waMsg = encodeURIComponent(
    'السلام عليكم،\nأرغب بتجديد اشتراك نظام إدارة مكتب تأجير السيارات.'
  );
  const waUrl = `https://wa.me/9647819090033?text=${waMsg}`;

  return (
    <div dir="rtl" style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0a0a 0%, #111 50%, #0a0a0a 100%)',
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
        maxWidth: '480px',
        width: '100%',
        textAlign: 'center',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
      }}>
        {/* Icon */}
        <div style={{
          width: '80px', height: '80px',
          borderRadius: '50%',
          background: 'rgba(220,38,38,0.1)',
          border: '2px solid rgba(220,38,38,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 28px',
          fontSize: '36px',
        }}>⚠️</div>

        {/* Title */}
        <h1 style={{
          color: '#fff',
          fontSize: '22px',
          fontWeight: '700',
          margin: '0 0 12px',
          lineHeight: '1.4',
        }}>
          انتهى اشتراككم في النظام
        </h1>

        {/* Divider */}
        <div style={{
          width: '60px', height: '3px',
          background: 'linear-gradient(90deg, #D4AF37, #f0cc6a)',
          borderRadius: '2px',
          margin: '0 auto 20px',
        }} />

        <p style={{
          color: '#aaa',
          fontSize: '15px',
          lineHeight: '1.8',
          margin: '0 0 28px',
        }}>
          يرجى تجديد الاشتراك للاستمرار باستخدام النظام.
          <br />
          للتجديد يرجى التواصل مع المطور.
        </p>

        {/* Phone */}
        <div style={{
          background: '#1a1a1a',
          border: '1px solid #2a2a2a',
          borderRadius: '12px',
          padding: '14px 20px',
          marginBottom: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
        }}>
          <span style={{ fontSize: '20px' }}>📞</span>
          <span style={{ color: '#D4AF37', fontSize: '18px', fontWeight: '600', letterSpacing: '1px', direction: 'ltr' }}>
            07819090033
          </span>
        </div>

        {/* WhatsApp Button */}
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            background: 'linear-gradient(135deg, #25D366, #128C7E)',
            color: '#fff',
            textDecoration: 'none',
            borderRadius: '14px',
            padding: '16px 28px',
            fontSize: '17px',
            fontWeight: '700',
            fontFamily: "'Cairo', sans-serif",
            boxShadow: '0 4px 20px rgba(37,211,102,0.3)',
            transition: 'all 0.2s',
          }}
          onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-2px)')}
          onMouseLeave={e => (e.currentTarget.style.transform = 'translateY(0)')}
        >
          <span style={{ fontSize: '22px' }}>📱</span>
          تجديد الاشتراك عبر واتساب
        </a>
      </div>
    </div>
  );
}
