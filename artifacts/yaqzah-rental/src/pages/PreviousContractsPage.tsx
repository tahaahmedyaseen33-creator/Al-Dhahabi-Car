import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { api, Contract } from '../lib/api';

const STATUS_COLORS: Record<string, string> = {
  'نشط': '#2ecc71', 'مسودة': '#f39c12', 'منتهٍ': '#888', 'ملغى': '#e74c3c',
};

export default function PreviousContractsPage() {
  const [, setLocation] = useLocation();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('الكل');
  const [filterCar, setFilterCar] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [deleteAll, setDeleteAll] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = () => {
    setLoading(true);
    api.contracts.list().then(setContracts).catch(() => setContracts([])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = contracts.filter(c => {
    const q = search.toLowerCase();
    const matchQ = !q || c.contractNo.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.carNo.includes(q);
    const matchS = filterStatus === 'الكل' || c.status === filterStatus;
    const matchCar = !filterCar || c.carNo.includes(filterCar);
    const matchFrom = !fromDate || new Date(c.createdAt) >= new Date(fromDate);
    const matchTo = !toDate || new Date(c.createdAt) <= new Date(toDate + 'T23:59:59');
    return matchQ && matchS && matchCar && matchFrom && matchTo;
  });

  const handleStatusChange = async (contract: Contract, newStatus: string) => {
    try {
      const updated = await api.contracts.update(contract.id, { status: newStatus });
      setContracts(cs => cs.map(c => c.id === updated.id ? updated : c));
    } catch (err: unknown) { alert(err instanceof Error ? err.message : 'خطأ'); }
  };

  const handleDelete = async (id: number) => {
    setActionLoading(true);
    try {
      await api.contracts.delete(id);
      setContracts(cs => cs.filter(c => c.id !== id));
      setDeleteId(null);
    } catch (err: unknown) { alert(err instanceof Error ? err.message : 'فشل الحذف'); }
    finally { setActionLoading(false); }
  };

  const handleDeleteAll = async () => {
    setActionLoading(true);
    try {
      await api.contracts.deleteAll();
      setContracts([]);
      setDeleteAll(false);
    } catch (err: unknown) { alert(err instanceof Error ? err.message : 'فشل الحذف'); }
    finally { setActionLoading(false); }
  };

  const handlePrint = (contract: Contract) => {
    setLocation(`/contract/${contract.id}/print`);
  };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', fontFamily: "'Cairo', sans-serif", color: '#fff' }}>
      <div style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => setLocation('/dashboard')} style={sb('#333')}>← لوحة التحكم</button>
        <h2 style={{ color: '#D4AF37', margin: 0, flex: 1, fontSize: '18px' }}>📋 العقود السابقة</h2>
        <button onClick={() => setDeleteAll(true)} style={sb('#e74c3c')}>🗑️ حذف جميع العقود</button>
      </div>

      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        {/* Filters */}
        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 رقم عقد / اسم / هاتف / سيارة..." style={{ ...inp, flex: 1, minWidth: '200px' }} />
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={inp}>
            {['الكل', 'نشط', 'مسودة', 'منتهٍ', 'ملغى'].map(s => <option key={s}>{s}</option>)}
          </select>
          <input value={filterCar} onChange={e => setFilterCar(e.target.value)} placeholder="رقم السيارة" style={{ ...inp, width: '130px' }} />
          <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} style={{ ...inp, width: '150px' }} />
          <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} style={{ ...inp, width: '150px' }} />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>⏳ جاري التحميل...</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>لا توجد عقود</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37' }}>
                  {['رقم العقد', 'الاسم', 'الهاتف', 'السيارة', 'النوع', 'تاريخ العقد', 'خروج', 'دخول', 'مبلغ الإيجار', 'الحالة', 'الإجراءات'].map(h => (
                    <th key={h} style={{ padding: '10px 8px', color: '#D4AF37', textAlign: 'right', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #222' }}>
                    <td style={td}><span style={{ color: '#D4AF37', fontWeight: 700, fontSize: '11px' }}>{c.contractNo}</span></td>
                    <td style={td}>{c.name || '-'}</td>
                    <td style={td} dir="ltr">{c.phone || '-'}</td>
                    <td style={td}>{c.carNo || '-'}</td>
                    <td style={td}>{c.carType || '-'}</td>
                    <td style={td}>{c.contractDate || '-'}</td>
                    <td style={td}>{c.departureDate || '-'}</td>
                    <td style={td}>{c.returnDate || '-'}</td>
                    <td style={td}>{c.rentalAmount || '-'}</td>
                    <td style={td}>
                      <span style={{ color: STATUS_COLORS[c.status], fontWeight: 700, whiteSpace: 'nowrap' }}>{c.status}</span>
                    </td>
                    <td style={{ ...td, whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        <button onClick={() => setLocation(`/contract/${c.id}`)} style={xb('#4a9eff')}>عرض</button>
                        <button onClick={() => setLocation(`/contract/${c.id}/edit`)} style={xb('#f39c12')}>تعديل</button>
                        <button onClick={() => handlePrint(c)} style={xb('#9b59b6')}>طباعة</button>
                        {c.status === 'نشط' && <button onClick={() => handleStatusChange(c, 'منتهٍ')} style={xb('#2ecc71')}>إنهاء</button>}
                        {c.status !== 'ملغى' && c.status !== 'منتهٍ' && <button onClick={() => handleStatusChange(c, 'ملغى')} style={xb('#e67e22')}>إلغاء</button>}
                        <button onClick={() => setDeleteId(c.id)} style={xb('#e74c3c')}>حذف</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete single confirm */}
      {deleteId !== null && (
        <div style={overlay}>
          <div style={box}>
            <h3 style={{ color: '#e74c3c' }}>⚠️ تأكيد الحذف</h3>
            <p style={{ color: '#ccc' }}>هل أنت متأكد من حذف هذا العقد؟</p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button onClick={() => setDeleteId(null)} style={sb('#555')}>إلغاء</button>
              <button onClick={() => handleDelete(deleteId)} disabled={actionLoading} style={sb('#e74c3c')}>{actionLoading ? '⏳' : '🗑️ حذف'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete all confirm */}
      {deleteAll && (
        <div style={overlay}>
          <div style={box}>
            <h3 style={{ color: '#e74c3c' }}>⚠️ تحذير: حذف جميع العقود</h3>
            <p style={{ color: '#ccc', lineHeight: 1.8 }}>هل أنت متأكد من حذف جميع العقود؟<br /><strong style={{ color: '#e74c3c' }}>لا يمكن التراجع عن هذا الإجراء.</strong></p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button onClick={() => setDeleteAll(false)} style={sb('#555')}>إلغاء</button>
              <button onClick={handleDeleteAll} disabled={actionLoading} style={sb('#e74c3c')}>{actionLoading ? '⏳' : '🗑️ حذف الكل'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const td: React.CSSProperties = { padding: '10px 8px', color: '#ccc', verticalAlign: 'middle' };
const inp: React.CSSProperties = { background: '#111', border: '1px solid #333', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif", boxSizing: 'border-box' };
function sb(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
function xb(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '11px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
const overlay: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 };
const box: React.CSSProperties = { background: '#1a1a1a', border: '1px solid #D4AF37', borderRadius: '14px', padding: '28px', maxWidth: '440px', width: '90%' };
