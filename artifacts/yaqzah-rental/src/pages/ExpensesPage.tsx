import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { api, Expense } from '../lib/api';

export default function ExpensesPage() {
  const [, setLocation] = useLocation();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ amount: '', notes: '', date: '' });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    try { setExpenses(await api.expenses.list()); }
    catch { alert('خطأ في تحميل المصروفات'); }
    finally { setLoading(false); }
  };

  const totalExpenses = expenses.reduce((s, e) => s + (parseFloat(e.amount.replace(/[^0-9.]/g, '')) || 0), 0);

  const openNew = () => {
    setEditId(null);
    setForm({ amount: '', notes: '', date: new Date().toISOString().slice(0, 10) });
    setShowForm(true);
  };

  const openEdit = (e: Expense) => {
    setEditId(e.id);
    setForm({ amount: e.amount, notes: e.notes, date: e.date });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.amount) { alert('أدخل المبلغ'); return; }
    setSaving(true);
    try {
      if (editId !== null) {
        const updated = await api.expenses.update(editId, form);
        setExpenses(prev => prev.map(e => e.id === editId ? updated : e));
      } else {
        const created = await api.expenses.create(form);
        setExpenses(prev => [created, ...prev]);
      }
      setShowForm(false);
    } catch { alert('خطأ في الحفظ'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('هل تريد حذف هذا المصروف؟')) return;
    setDeletingId(id);
    try {
      await api.expenses.delete(id);
      setExpenses(prev => prev.filter(e => e.id !== id));
    } catch { alert('خطأ في الحذف'); }
    finally { setDeletingId(null); }
  };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', fontFamily: "'Cairo', sans-serif", color: '#fff' }}>
      {/* Header */}
      <div style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => setLocation('/dashboard')} style={sb('#333')}>← لوحة التحكم</button>
        <h2 style={{ color: '#D4AF37', margin: 0, flex: 1, fontSize: '18px' }}>💸 سجل المصروفات</h2>
        <button onClick={openNew} style={sb('#D4AF37', '#111')}>＋ إضافة مصروف</button>
      </div>

      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px 16px' }}>
        {/* Total card */}
        <div style={{ background: '#1a1a1a', border: '1px solid #e74c3c60', borderRadius: '14px', padding: '20px 24px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ fontSize: '36px' }}>💸</div>
          <div>
            <div style={{ color: '#888', fontSize: '13px' }}>إجمالي المصروفات</div>
            <div style={{ color: '#e74c3c', fontSize: '28px', fontWeight: 900 }}>{totalExpenses.toLocaleString()} <span style={{ fontSize: '14px' }}>د.ع</span></div>
          </div>
          <div style={{ flex: 1, textAlign: 'left', color: '#555', fontSize: '13px' }}>{expenses.length} مصروف مسجّل</div>
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div style={{ background: '#1a1a1a', border: `1px solid ${editId ? '#D4AF37' : '#2ecc71'}60`, borderRadius: '14px', padding: '20px', marginBottom: '24px' }}>
            <h3 style={{ color: editId ? '#D4AF37' : '#2ecc71', margin: '0 0 16px', fontSize: '16px' }}>
              {editId ? '✏️ تعديل المصروف' : '＋ إضافة مصروف جديد'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: '12px', marginBottom: '14px' }}>
              <div>
                <label style={lbl}>المبلغ (د.ع)</label>
                <input type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                  placeholder="مثال: 50000" style={inp} />
              </div>
              <div>
                <label style={lbl}>التاريخ</label>
                <input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} style={inp} />
              </div>
              <div>
                <label style={lbl}>الملاحظات</label>
                <input type="text" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
                  placeholder="وصف المصروف..." style={inp} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleSave} disabled={saving} style={sb(editId ? '#D4AF37' : '#2ecc71', '#111')}>
                {saving ? '⏳ جاري الحفظ...' : '💾 حفظ'}
              </button>
              <button onClick={() => setShowForm(false)} style={sb('#555')}>إلغاء</button>
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div style={{ textAlign: 'center', color: '#D4AF37', padding: '40px' }}>⏳ جاري التحميل...</div>
        ) : expenses.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px', color: '#555' }}>
            <div style={{ fontSize: '48px', marginBottom: '12px' }}>💸</div>
            <div>لا توجد مصروفات مسجّلة بعد</div>
            <button onClick={openNew} style={{ ...sb('#D4AF37', '#111'), marginTop: '16px' }}>＋ سجّل أول مصروف</button>
          </div>
        ) : (
          <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '14px', overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                <thead>
                  <tr style={{ background: '#111', borderBottom: '2px solid #D4AF37' }}>
                    {['التاريخ', 'المبلغ (د.ع)', 'الملاحظات', 'الإجراءات'].map(h => (
                      <th key={h} style={{ padding: '12px 14px', color: '#D4AF37', textAlign: 'right', whiteSpace: 'nowrap', fontWeight: 700 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((e, i) => (
                    <tr key={e.id} style={{ borderBottom: '1px solid #222', background: i % 2 === 0 ? 'transparent' : '#0a0a0a' }}>
                      <td style={tdc}>{e.date || '—'}</td>
                      <td style={{ ...tdc, color: '#e74c3c', fontWeight: 700 }}>{(parseFloat(e.amount.replace(/[^0-9.]/g, '')) || 0).toLocaleString()}</td>
                      <td style={{ ...tdc, color: '#ccc' }}>{e.notes || '—'}</td>
                      <td style={tdc}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button onClick={() => openEdit(e)} style={sb('#D4AF37', '#111', '6px', '6px 10px')}>✏️ تعديل</button>
                          <button onClick={() => handleDelete(e.id)} disabled={deletingId === e.id} style={sb('#e74c3c', '#fff', '6px', '6px 10px')}>
                            {deletingId === e.id ? '⏳' : '🗑️ حذف'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ borderTop: '2px solid #D4AF37', background: '#111' }}>
                    <td style={{ ...tdc, fontWeight: 700, color: '#D4AF37' }}>الإجمالي</td>
                    <td style={{ ...tdc, color: '#e74c3c', fontWeight: 900, fontSize: '15px' }}>{totalExpenses.toLocaleString()}</td>
                    <td colSpan={2}></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const lbl: React.CSSProperties = { color: '#888', fontSize: '12px', display: 'block', marginBottom: '5px' };
const inp: React.CSSProperties = { background: '#111', border: '1px solid #333', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif", width: '100%', boxSizing: 'border-box' };
const tdc: React.CSSProperties = { padding: '11px 14px', verticalAlign: 'middle' };
function sb(bg: string, color = '#fff', radius = '8px', padding = '8px 14px'): React.CSSProperties {
  return { background: bg, color, border: 'none', borderRadius: radius, padding, fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' };
}
