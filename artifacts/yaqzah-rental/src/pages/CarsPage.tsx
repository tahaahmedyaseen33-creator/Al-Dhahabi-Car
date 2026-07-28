import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'wouter';
import { api, Car } from '../lib/api';
import { fileToBase64 } from '../lib/images';

const STATUS_OPTIONS = ['متاحة', 'مؤجرة', 'صيانة', 'غير فعالة'];
const STATUS_COLORS: Record<string, string> = {
  'متاحة': '#2ecc71', 'مؤجرة': '#e74c3c', 'صيانة': '#f39c12', 'غير فعالة': '#888',
};

interface CarForm {
  carNo: string; carModel: string; carType: string; carColor: string;
  chassisNo: string; annualNo: string; status: string; imageUrl: string;
}

const emptyForm: CarForm = { carNo: '', carModel: '', carType: '', carColor: '', chassisNo: '', annualNo: '', status: 'متاحة', imageUrl: '' };

export default function CarsPage() {
  const [, setLocation] = useLocation();
  const [cars, setCars] = useState<Car[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('الكل');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Car | null>(null);
  const [form, setForm] = useState<CarForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<Car | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const imgRef = useRef<HTMLInputElement>(null);

  const load = () => {
    setLoading(true);
    api.cars.list().then(setCars).catch(() => setCars([])).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const filtered = cars.filter(c => {
    const q = search.toLowerCase();
    const matchQ = !q || c.carNo.includes(q) || c.carType.toLowerCase().includes(q) || c.carModel.toLowerCase().includes(q);
    const matchS = filterStatus === 'الكل' || c.status === filterStatus;
    return matchQ && matchS;
  });

  const openAdd = () => { setEditing(null); setForm(emptyForm); setError(''); setShowModal(true); };
  const openEdit = (car: Car) => {
    setEditing(car);
    setForm({ carNo: car.carNo, carModel: car.carModel, carType: car.carType, carColor: car.carColor, chassisNo: car.chassisNo, annualNo: car.annualNo, status: car.status, imageUrl: car.imageUrl || '' });
    setError('');
    setShowModal(true);
  };

  const handleImgUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      // Convert to Base64 — self-contained, works everywhere (no server path dependency)
      const base64 = await fileToBase64(file);
      setForm(f => ({ ...f, imageUrl: base64 }));
    } catch { setError('فشل تحميل الصورة'); }
    finally { setUploadingImg(false); }
  };

  const handleSave = async () => {
    if (!form.carNo.trim() || !form.carModel.trim() || !form.carType.trim() || !form.carColor.trim() || !form.chassisNo.trim() || !form.annualNo.trim()) {
      setError('يرجى ملء جميع الحقول المطلوبة'); return;
    }
    setSaving(true); setError('');
    try {
      const data = { ...form, imageUrl: form.imageUrl || null };
      if (editing) {
        const updated = await api.cars.update(editing.id, data);
        setCars(cs => cs.map(c => c.id === updated.id ? updated : c));
      } else {
        const created = await api.cars.create(data);
        setCars(cs => [created, ...cs]);
      }
      setShowModal(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطأ في الحفظ');
    } finally { setSaving(false); }
  };

  const handleDelete = async (car: Car) => {
    try {
      await api.cars.delete(car.id);
      setCars(cs => cs.filter(c => c.id !== car.id));
      setDeleteConfirm(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'فشل الحذف');
    }
  };

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', fontFamily: "'Cairo', sans-serif", color: '#fff' }}>
      {/* Header */}
      <div style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <button onClick={() => setLocation('/dashboard')} style={smallBtn('#333')}>← لوحة التحكم</button>
        <h2 style={{ color: '#D4AF37', margin: 0, flex: 1, fontSize: '18px' }}>🚗 إدارة السيارات</h2>
        <button onClick={openAdd} style={smallBtn('#D4AF37', '#111')}>+ إضافة سيارة جديدة</button>
      </div>

      <div style={{ padding: '20px', maxWidth: '1100px', margin: '0 auto' }}>
        {/* Search + filter */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 ابحث برقم أو نوع أو موديل..." style={{ ...inputSt, flex: 1, minWidth: '200px' }} />
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={inputSt}>
            <option value="الكل">الكل</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>⏳ جاري التحميل...</div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#888' }}>لا توجد سيارات</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {filtered.map(car => (
              <div key={car.id} style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '12px', overflow: 'hidden' }}>
                {car.imageUrl && (
                  <img src={car.imageUrl} alt={car.carNo} style={{ width: '100%', height: '140px', objectFit: 'cover' }} />
                )}
                <div style={{ padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontWeight: 900, fontSize: '16px', color: '#D4AF37' }}>{car.carNo}</span>
                    <span style={{ background: STATUS_COLORS[car.status] + '33', color: STATUS_COLORS[car.status], border: `1px solid ${STATUS_COLORS[car.status]}`, borderRadius: '20px', padding: '2px 10px', fontSize: '12px' }}>{car.status}</span>
                  </div>
                  <div style={{ color: '#ccc', fontSize: '13px', lineHeight: '1.8' }}>
                    <div>النوع: {car.carType} | الموديل: {car.carModel}</div>
                    <div>اللون: {car.carColor}</div>
                    <div style={{ color: '#888', fontSize: '11px' }}>شاصي: {car.chassisNo} | سنوية: {car.annualNo}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                    <button onClick={() => openEdit(car)} style={{ ...smallBtn('#4a9eff'), flex: 1 }}>✏️ تعديل</button>
                    <button onClick={() => setDeleteConfirm(car)} style={{ ...smallBtn('#e74c3c'), flex: 1 }}>🗑️ حذف</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div style={modalOverlay}>
          <div style={modalBox}>
            <h3 style={{ color: '#D4AF37', marginBottom: '20px' }}>{editing ? '✏️ تعديل سيارة' : '➕ إضافة سيارة جديدة'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {([['carNo', 'رقم السيارة *'], ['carModel', 'الموديل *'], ['carType', 'النوع *'], ['carColor', 'اللون *'], ['chassisNo', 'رقم الشاصي *'], ['annualNo', 'رقم السنوية *']] as [keyof CarForm, string][]).map(([key, label]) => (
                <div key={key}>
                  <label style={{ color: '#ccc', fontSize: '13px' }}>{label}</label>
                  <input value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} style={inputSt} />
                </div>
              ))}
              <div>
                <label style={{ color: '#ccc', fontSize: '13px' }}>حالة السيارة</label>
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))} style={inputSt}>
                  {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ color: '#ccc', fontSize: '13px' }}>صورة السيارة</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input ref={imgRef} type="file" accept="image/*" onChange={handleImgUpload} style={{ display: 'none' }} />
                  <button onClick={() => imgRef.current?.click()} style={smallBtn('#555')}>{uploadingImg ? '⏳' : '📷 اختيار'}</button>
                  {form.imageUrl && <span style={{ color: '#2ecc71', fontSize: '12px' }}>✓ تم الرفع</span>}
                </div>
              </div>
            </div>
            {error && <div style={{ color: '#e74c3c', marginTop: '12px', fontSize: '13px' }}>⚠️ {error}</div>}
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowModal(false)} style={smallBtn('#555')}>إلغاء</button>
              <button onClick={handleSave} disabled={saving} style={smallBtn('#D4AF37', '#111')}>{saving ? '⏳ جاري الحفظ...' : '💾 حفظ'}</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteConfirm && (
        <div style={modalOverlay}>
          <div style={{ ...modalBox, maxWidth: '400px' }}>
            <h3 style={{ color: '#e74c3c' }}>⚠️ تأكيد الحذف</h3>
            <p style={{ color: '#ccc' }}>هل أنت متأكد من حذف السيارة <strong style={{ color: '#D4AF37' }}>{deleteConfirm.carNo}</strong>؟</p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button onClick={() => setDeleteConfirm(null)} style={smallBtn('#555')}>إلغاء</button>
              <button onClick={() => handleDelete(deleteConfirm)} style={smallBtn('#e74c3c')}>🗑️ تأكيد الحذف</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputSt: React.CSSProperties = { background: '#111', border: '1px solid #333', borderRadius: '8px', color: '#fff', padding: '10px 12px', fontSize: '14px', fontFamily: "'Cairo', sans-serif", width: '100%', boxSizing: 'border-box' };
function smallBtn(bg: string, color = '#fff'): React.CSSProperties {
  return { background: bg, color, border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' };
}
const modalOverlay: React.CSSProperties = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' };
const modalBox: React.CSSProperties = { background: '#1a1a1a', border: '1px solid #D4AF37', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' };
