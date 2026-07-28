import { useState, useCallback, useRef, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import headerImage from '@assets/IMG_٢٠٢٦٠٧٢٠_٠٢٠١٤٨_1784503186873.png';
import '../contract.css';
import { api, Car, Contract, CompanyStamp } from '../lib/api';
import { fileToBase64 } from '../lib/images';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface StampInstance {
  instanceId: string;
  stampImageSnapshot: string; // URL of stamp at time of creation
  x: number; // fraction of A4 width  0.0–1.0
  y: number; // fraction of A4 height 0.0–1.0
  w: number; // fraction of A4 width  0.0–1.0
  h: number; // fraction of A4 height 0.0–1.0
  rotation: number;
  opacity: number;
  zIndex: number;
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function formatContractDate(value: string): string {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return `${Number(year)}/${Number(month)}/${Number(day)}`;
}

function formatContractTime(value: string): string {
  if (!value) return '';
  const [hStr, mStr] = value.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const period = h < 12 ? 'صباحاً' : 'مساءً';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m.toString().padStart(2, '0')} ${period}`;
}

function parseDuration(dur: string): { value: string; unit: string } {
  if (!dur) return { value: '', unit: 'يوم' };
  const parts = dur.trim().split(' ');
  if (parts.length >= 2) {
    const unit = parts[parts.length - 1];
    if (unit === 'يوم' || unit === 'ساعة') return { value: parts.slice(0, -1).join(' '), unit };
  }
  return { value: dur, unit: 'يوم' };
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(v, max)); }

// ─── ContractState ────────────────────────────────────────────────────────────

interface ContractState {
  contractDate: string; name: string; nationality: string; birthPlace: string;
  birthDate: string; maritalStatus: string; address: string; mahalla: string;
  zuqaq: string; dar: string; residenceCardNo: string; nearestPoint: string;
  phone: string; nationalId: string; issueAuthority: string; licenseIssueDate: string;
  licenseExpiry: string; carNo: string; carModel: string; carType: string;
  carColor: string; chassisNo: string; annualNo: string; rentalDuration: string;
  rentalAmount: string; departureTime: string; returnTime: string;
  departureDate: string; returnDate: string;
}

const emptyState: ContractState = {
  contractDate: '', name: '', nationality: '', birthPlace: '', birthDate: '',
  maritalStatus: '', address: '', mahalla: '', zuqaq: '', dar: '',
  residenceCardNo: '', nearestPoint: '', phone: '', nationalId: '', issueAuthority: '',
  licenseIssueDate: '', licenseExpiry: '', carNo: '', carModel: '', carType: '',
  carColor: '', chassisNo: '', annualNo: '', rentalDuration: '', rentalAmount: '',
  departureTime: '', returnTime: '', departureDate: '', returnDate: '',
};

type FieldKey = keyof ContractState;

// ─── Field component ──────────────────────────────────────────────────────────

interface FieldProps {
  label: string; fieldKey: FieldKey; state: ContractState;
  onChange: (key: FieldKey, value: string) => void;
  style?: React.CSSProperties; type?: 'text' | 'date' | 'time' | 'select';
  selectOptions?: string[]; ltr?: boolean; readOnly?: boolean;
}

function Field({ label, fieldKey, state, onChange, style, type = 'text', selectOptions, ltr, readOnly }: FieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { if (!readOnly) onChange(fieldKey, e.target.value); },
    [fieldKey, onChange, readOnly]
  );
  const displayValue = (): string => {
    const raw = state[fieldKey];
    if (type === 'date') return formatContractDate(raw);
    if (type === 'time') return formatContractTime(raw);
    return raw;
  };
  const handleDisplayClick = useCallback(() => {
    if (readOnly) return;
    if (inputRef.current) {
      try { (inputRef.current as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); }
      catch { inputRef.current.focus(); inputRef.current.click(); }
    }
  }, [readOnly]);
  const inputDir: React.CSSProperties = ltr || type === 'date' || type === 'time' ? { direction: 'ltr', unicodeBidi: 'plaintext' } : {};

  return (
    <div className="cf" style={style}>
      <span className="cf-label">{label}{label ? ':' : ''}</span>
      {type === 'select' ? (
        <select className="cf-input cf-select" value={state[fieldKey]} onChange={handleChange} disabled={readOnly}>
          <option value=""></option>
          {selectOptions?.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      ) : type === 'date' || type === 'time' ? (
        <div className="cf-date-wrapper" onClick={handleDisplayClick}>
          <input ref={inputRef} type={type} className="cf-date-native" value={state[fieldKey]} onChange={handleChange} tabIndex={-1} aria-hidden="true" readOnly={readOnly} />
          <span className="cf-date-display" style={inputDir}>{displayValue() || <span className="cf-date-placeholder">&nbsp;</span>}</span>
        </div>
      ) : (
        <input type="text" className="cf-input" value={state[fieldKey]} onChange={handleChange} style={inputDir} readOnly={readOnly} />
      )}
    </div>
  );
}

// ─── CameraModal ──────────────────────────────────────────────────────────────

function CameraModal({ onCapture, onClose }: { onCapture: (f: File) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const startStream = useCallback(async (deviceId?: string) => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setReady(false); setError('');
    try {
      const constraints: MediaStreamConstraints = { video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: 'environment' } }, audio: false };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.onloadedmetadata = () => setReady(true); }
      const all = await navigator.mediaDevices.enumerateDevices();
      const videoDevs = all.filter(d => d.kind === 'videoinput');
      setDevices(videoDevs);
      if (!deviceId && videoDevs.length > 0) setSelectedDevice(videoDevs[0].deviceId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      setError(msg.includes('Permission') || msg.includes('NotAllowed') ? 'لم يتم السماح بالوصول إلى الكاميرا' : 'لا توجد كاميرا متاحة أو تعذّر الاتصال بها');
    }
  }, []);

  useEffect(() => { startStream(); return () => { streamRef.current?.getTracks().forEach(t => t.stop()); }; }, [startStream]);

  const handleCapture = () => {
    const video = videoRef.current; const canvas = canvasRef.current;
    if (!video || !canvas) return;
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (!blob) return;
      onCapture(new File([blob], `camera_${Date.now()}.jpg`, { type: 'image/jpeg' }));
    }, 'image/jpeg', 0.92);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.92)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: '#1a1a1a', border: '1px solid #D4AF37', borderRadius: '16px', padding: '20px', width: '90%', maxWidth: '560px', direction: 'rtl' }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '14px', gap: '10px' }}>
          <span style={{ color: '#D4AF37', fontSize: '18px', fontWeight: 700, flex: 1 }}>📷 التقاط صورة</span>
          <button onClick={onClose} style={{ background: '#333', color: '#fff', border: 'none', borderRadius: '50%', width: '30px', height: '30px', cursor: 'pointer', fontSize: '14px' }}>✕</button>
        </div>
        {devices.length > 1 && (
          <select value={selectedDevice} onChange={e => { setSelectedDevice(e.target.value); startStream(e.target.value); }}
            style={{ background: '#111', border: '1px solid #555', borderRadius: '8px', color: '#fff', padding: '8px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif", width: '100%', marginBottom: '12px' }}>
            {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || `كاميرا ${devices.indexOf(d) + 1}`}</option>)}
          </select>
        )}
        {error ? (
          <div style={{ background: 'rgba(231,76,60,0.15)', border: '1px solid #e74c3c', borderRadius: '10px', padding: '20px', textAlign: 'center', color: '#ff6b7a', marginBottom: '14px' }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🚫</div><div>{error}</div>
          </div>
        ) : (
          <div style={{ position: 'relative', marginBottom: '14px', background: '#000', borderRadius: '10px', overflow: 'hidden' }}>
            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', maxHeight: '340px', objectFit: 'contain', display: 'block' }} />
            {!ready && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4AF37', fontSize: '14px' }}>⏳ جاري تشغيل الكاميرا...</div>}
          </div>
        )}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
        <div style={{ display: 'flex', gap: '10px' }}>
          {!error && <button onClick={handleCapture} disabled={!ready} style={{ flex: 1, background: ready ? '#D4AF37' : '#555', color: '#111', border: 'none', borderRadius: '10px', padding: '12px', fontSize: '15px', fontWeight: 700, fontFamily: "'Cairo', sans-serif", cursor: ready ? 'pointer' : 'not-allowed' }}>📸 التقاط</button>}
          <button onClick={onClose} style={{ flex: error ? 1 : 0, background: '#333', color: '#fff', border: 'none', borderRadius: '10px', padding: '12px 18px', fontSize: '14px', fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }}>إلغاء</button>
        </div>
      </div>
    </div>
  );
}

// ─── DocUploader ──────────────────────────────────────────────────────────────

function DocUploader({ label, url, onUpload }: { label: string; url: string | null; onUpload: (url: string | null) => void }) {
  const [uploading, setUploading] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const studioRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      // Base64 — self-contained, works in print/PDF/archive reopen
      onUpload(await fileToBase64(file));
    } catch { alert('فشل تحميل الصورة'); } finally { setUploading(false); }
  };

  return (
    <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '10px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ color: '#D4AF37', fontSize: '13px', fontWeight: 700 }}>{label}</div>
      {url ? (
        <div style={{ position: 'relative' }}>
          <img src={url} alt={label} style={{ width: '100%', height: '100px', objectFit: 'contain', borderRadius: '6px', background: '#111' }} />
          <button onClick={() => onUpload(null)} style={{ position: 'absolute', top: '4px', left: '4px', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '50%', width: '22px', height: '22px', cursor: 'pointer', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>
      ) : <div style={{ height: '80px', background: '#111', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#444', fontSize: '12px' }}>لا توجد صورة</div>}
      <input ref={studioRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files?.[0])} />
      <div style={{ display: 'flex', gap: '6px' }}>
        <button onClick={() => setShowCamera(true)} disabled={uploading} style={xb2('#2ecc71')}>📷 {uploading ? '⏳' : 'كاميرا'}</button>
        <button onClick={() => studioRef.current?.click()} disabled={uploading} style={xb2('#4a9eff')}>🖼️ {uploading ? '⏳' : 'استديو'}</button>
        {url && <button onClick={() => studioRef.current?.click()} disabled={uploading} style={xb2('#f39c12')}>🔄 استبدال</button>}
      </div>
      {showCamera && <CameraModal onCapture={async f => { setShowCamera(false); await handleFile(f); }} onClose={() => setShowCamera(false)} />}
    </div>
  );
}

function xb2(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '6px', padding: '6px 10px', fontSize: '12px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }

// ─── DraggableStamp ───────────────────────────────────────────────────────────

type ResizeDir = 'drag' | 'nw' | 'ne' | 'sw' | 'se';

interface DraggableStampProps {
  instance: StampInstance;
  a4W: number; // a4 offsetWidth (natural pixels, pre-scale)
  a4H: number; // a4 offsetHeight (natural pixels, pre-scale)
  scale: number;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<StampInstance>) => void;
}

function DraggableStamp({ instance, a4W, a4H, scale, selected, onSelect, onUpdate }: DraggableStampProps) {
  const dragRef = useRef<{ dir: ResizeDir; startX: number; startY: number; ox: number; oy: number; ow: number; oh: number } | null>(null);

  const px = { x: instance.x * a4W, y: instance.y * a4H, w: instance.w * a4W, h: instance.h * a4H };

  const startInteraction = (e: React.MouseEvent, dir: ResizeDir) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    dragRef.current = { dir, startX: e.clientX, startY: e.clientY, ox: instance.x, oy: instance.y, ow: instance.w, oh: instance.h };

    const onMove = (ev: MouseEvent) => {
      const dr = dragRef.current!;
      // Divide by scale: mouse is in screen space, a4 is in pre-scale space
      const dxF = (ev.clientX - dr.startX) / scale / a4W;
      const dyF = (ev.clientY - dr.startY) / scale / a4H;

      let upd: Partial<StampInstance> = {};
      if (dr.dir === 'drag') {
        upd = { x: clamp(dr.ox + dxF, 0, 1 - dr.ow), y: clamp(dr.oy + dyF, 0, 1 - dr.oh) };
      } else if (dr.dir === 'se') {
        const nw = Math.max(0.04, dr.ow + dxF); const nh = Math.max(0.03, dr.oh + dyF);
        upd = { w: Math.min(nw, 1 - dr.ox), h: Math.min(nh, 1 - dr.oy) };
      } else if (dr.dir === 'sw') {
        const nw = Math.max(0.04, dr.ow - dxF); const nx = dr.ox + dr.ow - nw;
        const nh = Math.max(0.03, dr.oh + dyF);
        upd = { x: Math.max(0, nx), w: nw, h: Math.min(nh, 1 - dr.oy) };
      } else if (dr.dir === 'ne') {
        const nw = Math.max(0.04, dr.ow + dxF); const nh = Math.max(0.03, dr.oh - dyF);
        const ny = dr.oy + dr.oh - nh;
        upd = { w: Math.min(nw, 1 - dr.ox), h: nh, y: Math.max(0, ny) };
      } else if (dr.dir === 'nw') {
        const nw = Math.max(0.04, dr.ow - dxF); const nx = dr.ox + dr.ow - nw;
        const nh = Math.max(0.03, dr.oh - dyF); const ny = dr.oy + dr.oh - nh;
        upd = { x: Math.max(0, nx), w: nw, h: nh, y: Math.max(0, ny) };
      }
      onUpdate(upd);
    };

    const onUp = () => {
      dragRef.current = null;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  };

  const handleSz: React.CSSProperties = { position: 'absolute', width: 10, height: 10, background: '#D4AF37', border: '1.5px solid #222', borderRadius: 2, zIndex: 2, boxSizing: 'border-box' };

  return (
    <div
      style={{
        position: 'absolute',
        left: px.x, top: px.y, width: px.w, height: px.h,
        transform: `rotate(${instance.rotation}deg)`,
        transformOrigin: 'center',
        opacity: instance.opacity,
        zIndex: instance.zIndex,
        cursor: 'move',
        boxSizing: 'border-box',
        outline: selected ? '1.5px dashed #D4AF37' : 'none',
        userSelect: 'none',
      }}
      onMouseDown={e => startInteraction(e, 'drag')}
      onClick={e => { e.stopPropagation(); onSelect(); }}
    >
      <img src={instance.stampImageSnapshot} alt="ختم" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none', background: 'transparent' }} />
      {selected && (
        <>
          <div className="stamp-handle" style={{ ...handleSz, top: -5, right: -5, cursor: 'ne-resize' }} onMouseDown={e => { e.preventDefault(); startInteraction(e, 'ne'); }} />
          <div className="stamp-handle" style={{ ...handleSz, top: -5, left: -5, cursor: 'nw-resize' }} onMouseDown={e => { e.preventDefault(); startInteraction(e, 'nw'); }} />
          <div className="stamp-handle" style={{ ...handleSz, bottom: -5, right: -5, cursor: 'se-resize' }} onMouseDown={e => { e.preventDefault(); startInteraction(e, 'se'); }} />
          <div className="stamp-handle" style={{ ...handleSz, bottom: -5, left: -5, cursor: 'sw-resize' }} onMouseDown={e => { e.preventDefault(); startInteraction(e, 'sw'); }} />
        </>
      )}
    </div>
  );
}

// ─── PrintStamp ───────────────────────────────────────────────────────────────

function PrintStamp({ instance }: { instance: StampInstance }) {
  return (
    <div style={{
      position: 'absolute',
      left: `${instance.x * 100}%`,
      top: `${instance.y * 100}%`,
      width: `${instance.w * 100}%`,
      height: `${instance.h * 100}%`,
      transform: `rotate(${instance.rotation}deg)`,
      transformOrigin: 'center',
      opacity: instance.opacity,
      zIndex: instance.zIndex,
      pointerEvents: 'none',
      boxSizing: 'border-box',
    }}>
      <img src={instance.stampImageSnapshot} alt="ختم" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', background: 'transparent' }} />
    </div>
  );
}

// ─── ContractBody ─────────────────────────────────────────────────────────────

function ContractBody({ state, onChange, clientPhotoUrl, printMode = false }: {
  state: ContractState; onChange: (k: FieldKey, v: string) => void;
  clientPhotoUrl?: string | null; printMode?: boolean;
}) {
  const noteLine = state.rentalDuration ? state.rentalDuration : '...................................';

  return (
    <>
      {/* New header */}
      <div className="contract-header">
        <img src={headerImage} alt="رأس مكتب اليقظة" className="contract-header-image" />
        {clientPhotoUrl && (
          <div className="customer-photo-overlay">
            <img src={clientPhotoUrl} alt="صورة العميل" />
          </div>
        )}
      </div>

      <div className="title-row">
        <div className="date-field-row">
          <span className="date-label">التاريخ :</span>
          <Field label="" fieldKey="contractDate" state={state} onChange={onChange} type="date" style={{ flex: 1, minWidth: 0 }} readOnly={printMode} />
        </div>
        <div className="contract-title">عقد إيجار سيارات</div>
        <div className="title-spacer"></div>
      </div>

      <table className="contract-table">
        <colgroup>
          <col style={{width:'19%'}} />
          <col style={{width:'11%'}} />
          <col style={{width:'17%'}} />
          <col style={{width:'19%'}} />
          <col style={{width:'17%'}} />
          <col style={{width:'17%'}} />
        </colgroup>
        <tbody>
          <tr>
            <td colSpan={3}><Field label="الاسم" fieldKey="name" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="الجنسية" fieldKey="nationality" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="محل الولادة" fieldKey="birthPlace" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="تاريخ الولادة" fieldKey="birthDate" state={state} onChange={onChange} type="date" readOnly={printMode} /></td>
          </tr>
          <tr>
            <td><Field label="الحالة الاجتماعية" fieldKey="maritalStatus" state={state} onChange={onChange} type="select" selectOptions={['أعزب', 'متزوج', 'مطلق', 'أرمل']} readOnly={printMode} /></td>
            <td colSpan={2}><Field label="عنوان السكن" fieldKey="address" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="محلة" fieldKey="mahalla" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="زقاق" fieldKey="zuqaq" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="دار" fieldKey="dar" state={state} onChange={onChange} readOnly={printMode} /></td>
          </tr>
          <tr>
            <td colSpan={2}><Field label="رقم بطاقة السكن" fieldKey="residenceCardNo" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
            <td colSpan={2}><Field label="أقرب نقطة دالة" fieldKey="nearestPoint" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td colSpan={2}><Field label="رقم الهاتف" fieldKey="phone" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
          </tr>
          <tr>
            <td colSpan={4}><Field label="رقم هوية الأحوال / البطاقة الوطنية" fieldKey="nationalId" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
            <td colSpan={2}><Field label="جهة الاصداد" fieldKey="issueAuthority" state={state} onChange={onChange} readOnly={printMode} /></td>
          </tr>
          <tr>
            <td colSpan={4}><Field label="تاريخ اصدار اجازة السوق" fieldKey="licenseIssueDate" state={state} onChange={onChange} type="date" readOnly={printMode} /></td>
            <td colSpan={2}><Field label="تاريخ النفاذ" fieldKey="licenseExpiry" state={state} onChange={onChange} type="date" readOnly={printMode} /></td>
          </tr>
          <tr>
            <td colSpan={2}><Field label="رقم السيارة" fieldKey="carNo" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
            <td><Field label="موديل السيارة" fieldKey="carModel" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td><Field label="نوع السيارة" fieldKey="carType" state={state} onChange={onChange} readOnly={printMode} /></td>
            <td colSpan={2}><Field label="لون السيارة" fieldKey="carColor" state={state} onChange={onChange} readOnly={printMode} /></td>
          </tr>
          <tr>
            <td colSpan={2}><Field label="رقم الشاصي" fieldKey="chassisNo" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
            <td colSpan={2}><Field label="رقم السنوية" fieldKey="annualNo" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
            <td colSpan={2}><Field label="مدة الايجار" fieldKey="rentalDuration" state={state} onChange={onChange} readOnly={true} /></td>
          </tr>
          <tr>
            <td colSpan={2}><Field label="مبلغ الايجار" fieldKey="rentalAmount" state={state} onChange={onChange} ltr readOnly={printMode} /></td>
            <td colSpan={2}><Field label="وقت الخروج" fieldKey="departureTime" state={state} onChange={onChange} type="time" readOnly={printMode} /></td>
            <td colSpan={2}><Field label="وقت الدخول" fieldKey="returnTime" state={state} onChange={onChange} type="time" readOnly={printMode} /></td>
          </tr>
          <tr>
            <td colSpan={3}><Field label="تاريخ الخروج" fieldKey="departureDate" state={state} onChange={onChange} type="date" readOnly={printMode} /></td>
            <td colSpan={3}><Field label="تاريخ الدخول" fieldKey="returnDate" state={state} onChange={onChange} type="date" readOnly={printMode} /></td>
          </tr>
        </tbody>
      </table>

      <div className="clauses-box">
        <div className="clauses-header">اقر الطرفان بالاهلية القانونية واتفقوا على</div>
        <p className="clauses-intro">
          تعهد انا الموقع ادناه مستلم السيارة المذكورة بهذه الورقة بدفع ما يترتب علي من مخالفات سير
          وأية مبالغ تطلب مني نتيجة اي مخالفة او حادث سير او نقص من السيارة المسلمة لي والتزم
          بدفع كامل الاستحقاقات المالية المترتبة علي عن الفترة التي تبقى فيها السيارة بحوزتي من جراء
          اصابتها بالاضرار او تعطلها جراء استعمالي الخاطئ والتعهد بعدم ادخال السيارة اي كراج للتصليح
          وخلاف ذلك التعهد بان اكون ماثلاً امام القانون من جراء اي حادث مما يؤدي الى اضرار بشرية
          للجهة المقابلة لاجلة وقعت ادناه .
        </p>
        <div className="clauses-title-red">شروط التأجير</div>
        <p className="clauses-subintro">واتفق الطرفان على شروط العقد المذكور ادناه :</p>
        <ol className="clauses-list">
          <li>يتعهد المستأجر بدفع مبلغ الايجار كاملاً ومقدماً الى المؤجر .</li>
          <li>على المؤجر تسليم السيارة للمستأجر جاهزة للاستعمال وخالية من العطلات .</li>
          <li>على المستأجر فحص السيارة قبل استلامها من المؤجر .</li>
          <li>في حال مصادرة السيارة من قبل اي جهة كان او اذا وقع حادث والسائق تحت تأثير الكحول او اي مخدر يترتب عليه دفع تعويض شامل عن اضرار السيارة او للغير ويتحمل كامل المسؤولية امام القانون .</li>
          <li>يتحمل المستأجر الغرامات والمخالفات المرورية المترتبة على السيارة خلال فترة العقد .</li>
          <li>في حال عدم ابلاغ الشركة بالحادث يكون المستأجر ملزماً ومسؤولاً بدفع كافة المصاريف والتبعات القانونية والفنية التي تنشأ عنه والتي تراها الشركة ضماناً للمصلحة .</li>
          <li>لا يوجد استرداد في حال اعادة السيارة قبل تاريخ الاستحقاق .</li>
          <li>في حال تعرض السيارة لحادث بنسبة اقل من <span className="red-text">35%</span> يتعهد المستأجر بتصليح الضرر او تحمل مصاريفها ، وفي حال تعرض السيارة لضرر اكثر من <span className="red-text">35%</span> يتعهد المستأجر بدفع مبلغ السيارة بالكامل .</li>
          <li>في حال فقدان السيارة او سرقتها او تلف السيارة جراء حادث خلال فترة التأجير يتحمل المستأجر مبلغ السيارة بالكامل .</li>
          <li>الادارة غير مسؤولة عن فقدان اي غرض من السيارة بعد التسليم .</li>
          <li>يغرم المستأجر <span className="red-text">50.000 دينار عراقي</span> عند العبث بعداد الكيلومتر ويكون <span className="red-text">150 KM</span> معدل استخدام السيارة اليومي و <span className="red-text">5000 KM</span> معدل استخدام السيارة شهرياً وعند تجاوز الحد يتم حساب كل <span className="red-text">1 KM</span> مقابل <span className="red-text">1,000 دينار عراقي</span> .</li>
          <li>في حالة حدوث حادثة للسيارة يجب على المستأجر اخبار الشركة فوراً حدوثها وتحمل جميع تكاليف التصليح واحتساب مدة الاصلاح على عاتق المستأجر وعند حدوث ضرر لاحد الاجزاء التي لا يمكن تبديلها وثابتة في السيارة يجب دفع التعويض اي الضرر الذي يؤدي الى نزول قيمة السيارة بعد تقييمها من الخبراء ، اما بالنسبة للقطع المتحركة فيجب تبديلها بقطع اصلية ، وعند حصول حادثة ادت الى قلب السيارة او تضرر السقف باي شكل كان من الحوادث يلزم الزبون بدفع ثمن السيارة كاملة .</li>
          <li>على المستأجر دفع مبلغ الايجار عند سحب سنوية السيارة وحجزها من قبل نظام الدولة لحين استردادها عند قيامه باي مخالفة قانونية .</li>
          <li>عند حصول اي مشكلة قانونية للسيارة مع المستأجر يلزم المستأجر بدفع مصاريف وتكاليف المحامي لحين انتهاء المشكلة القانونية مع السيارة .</li>
          <li>يلزم الزبون بتصليح اي ضرر في سيارة ناتجة عن سوء استعمال مثل (دبل - صدر - ويل - روت - شفت) او اي جزء اخر يتضرر نتيجة سوء استعمال وسرعة غير عادية .</li>
          <li>لا يجوز للمستأجر استخدام السيارة في اغراض غير قانونية او غير شرعية وبعكسه يتحمل المستأجر كافة المسؤوليات القانونية المترتبة على السيارة .</li>
        </ol>
        <div className="note-sig-row">
          <div className="note-col">
            <div className="note-line note-red"><span className="bold-label">ملاحظة :</span>&nbsp;السيارة مستأجرة لمدة {noteLine}</div>
            <div className="note-line note-red" style={{ marginTop: '2.5mm' }}>يجب على المستأجر غسل السيارة قبل تسليمها الى الشركة.</div>
          </div>
          <div className="sig-col">
            <div className="sig-row">
              <div className="sig-block"><div className="sig-dots-line"></div><div className="sig-title">توقيع المؤجر</div></div>
              <div className="sig-block"><div className="sig-stamp-box"></div><div className="sig-title">بصمة المؤجر</div></div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Main ContractEditorPage ──────────────────────────────────────────────────

export default function ContractEditorPage() {
  const params = useParams<{ id?: string }>();
  const [, setLocation] = useLocation();
  const isNew = !params.id || params.id === 'new';
  const contractId = isNew ? null : Number(params.id);

  const [state, setState] = useState<ContractState>(emptyState);
  const [scale, setScale] = useState(1);
  const [printMode, setPrintMode] = useState(false);
  const [availableCars, setAvailableCars] = useState<Car[]>([]);
  const [selectedCarId, setSelectedCarId] = useState<number | null>(null);

  // Duration
  const [durationValue, setDurationValue] = useState('');
  const [durationUnit, setDurationUnit] = useState<'يوم' | 'ساعة'>('يوم');

  // Photos / docs
  const [clientPhotoUrl, setClientPhotoUrl] = useState<string | null>(null);
  const [idFrontUrl, setIdFrontUrl] = useState<string | null>(null);
  const [idBackUrl, setIdBackUrl] = useState<string | null>(null);
  const [residenceFrontUrl, setResidenceFrontUrl] = useState<string | null>(null);
  const [residenceBackUrl, setResidenceBackUrl] = useState<string | null>(null);
  const [showClientCamera, setShowClientCamera] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Stamps
  const [stampInstances, setStampInstances] = useState<StampInstance[]>([]);
  const [selectedStampId, setSelectedStampId] = useState<string | null>(null);
  const [companyStamp, setCompanyStamp] = useState<CompanyStamp | null>(null);
  const a4Ref = useRef<HTMLDivElement>(null);

  // Contract status / save
  const [contractStatus, setContractStatus] = useState('نشط');
  const [savedContract, setSavedContract] = useState<Contract | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [loadingContract, setLoadingContract] = useState(!isNew);
  const saveLockRef = useRef(false);

  // Sync duration
  useEffect(() => {
    const combined = durationValue ? `${durationValue} ${durationUnit}` : '';
    setState(prev => ({ ...prev, rentalDuration: combined }));
  }, [durationValue, durationUnit]);

  const handleChange = useCallback((key: FieldKey, value: string) => {
    setState(prev => {
      const next: ContractState = { ...prev, [key]: value };
      // Auto-calculate license expiry: 10 years minus 1 day from issue date
      if (key === 'licenseIssueDate' && value) {
        const issue = new Date(value);
        if (!isNaN(issue.getTime())) {
          const expiry = new Date(issue);
          expiry.setFullYear(expiry.getFullYear() + 10);
          expiry.setDate(expiry.getDate() - 1);
          next.licenseExpiry = expiry.toISOString().slice(0, 10);
        }
      }
      return next;
    });
  }, []);

  // Load cars + company stamp
  useEffect(() => {
    api.cars.available().then(cars => setAvailableCars(cars)).catch(() => {});
    api.stamps.get().then(s => setCompanyStamp(s)).catch(() => {});
  }, []);

  // Load existing contract
  useEffect(() => {
    if (contractId === null) return;
    setLoadingContract(true);
    api.contracts.get(contractId).then(c => {
      setState({
        contractDate: c.contractDate, name: c.name, nationality: c.nationality,
        birthPlace: c.birthPlace, birthDate: c.birthDate, maritalStatus: c.maritalStatus,
        address: c.address, mahalla: c.mahalla, zuqaq: c.zuqaq, dar: c.dar,
        residenceCardNo: c.residenceCardNo, nearestPoint: c.nearestPoint, phone: c.phone,
        nationalId: c.nationalId, issueAuthority: c.issueAuthority,
        licenseIssueDate: c.licenseIssueDate, licenseExpiry: c.licenseExpiry,
        carNo: c.carNo, carModel: c.carModel, carType: c.carType, carColor: c.carColor,
        chassisNo: c.chassisNo, annualNo: c.annualNo, rentalDuration: c.rentalDuration,
        rentalAmount: c.rentalAmount, departureTime: c.departureTime, returnTime: c.returnTime,
        departureDate: c.departureDate, returnDate: c.returnDate,
      });
      const parsed = parseDuration(c.rentalDuration);
      setDurationValue(parsed.value);
      setDurationUnit(parsed.unit as 'يوم' | 'ساعة');
      setContractStatus(c.status);
      setClientPhotoUrl(c.clientPhotoUrl);
      setIdFrontUrl(c.idFrontUrl);
      setIdBackUrl(c.idBackUrl);
      setResidenceFrontUrl(c.residenceFrontUrl);
      setResidenceBackUrl(c.residenceBackUrl);
      if (c.carId) setSelectedCarId(c.carId);
      // Load saved stamps (use snapshot — never override with current company stamp)
      if (c.stampInstances) {
        try { setStampInstances(JSON.parse(c.stampInstances)); } catch { /* ignore */ }
      }
      setSavedContract(c);
    }).catch(() => {}).finally(() => setLoadingContract(false));
  }, [contractId]);

  const handleSelectCar = (carId: number) => {
    const car = availableCars.find(c => c.id === carId);
    if (!car) return;
    setSelectedCarId(carId);
    setState(prev => ({ ...prev, carNo: car.carNo, carModel: car.carModel, carType: car.carType, carColor: car.carColor, chassisNo: car.chassisNo, annualNo: car.annualNo }));
  };

  const handlePhotoFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      // Convert to compressed Base64 — works in editor, print preview, PDF,
      // and when reopening from archive (no server-path dependency).
      const base64 = await fileToBase64(file);
      setClientPhotoUrl(base64);
    } catch {
      alert('فشل تحميل الصورة');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // ── Stamp operations ─────────────────────────────────────────────────────────

  const getA4Size = () => {
    const el = a4Ref.current;
    return { w: el?.offsetWidth || 794, h: el?.offsetHeight || 1123 };
  };

  const addStamp = () => {
    if (!companyStamp) { alert('لم يتم تعيين ختم الشركة بعد. يرجى رفع الختم من الإعدادات.'); return; }
    const offset = stampInstances.length * 0.025;
    const inst: StampInstance = {
      instanceId: uid(),
      stampImageSnapshot: companyStamp.imageUrl,
      x: clamp(0.3 + offset, 0, 0.7),
      y: clamp(0.68 + offset, 0, 0.87),
      w: 32 / 210,  // 32mm
      h: 32 / 297,  // 32mm
      rotation: 0,
      opacity: 1,
      zIndex: 10 + stampInstances.length,
    };
    setStampInstances(prev => [...prev, inst]);
    setSelectedStampId(inst.instanceId);
  };

  const updateStamp = (id: string, updates: Partial<StampInstance>) => {
    setStampInstances(prev => prev.map(s => s.instanceId === id ? { ...s, ...updates } : s));
  };

  const deleteStamp = (id: string) => {
    setStampInstances(prev => prev.filter(s => s.instanceId !== id));
    if (selectedStampId === id) setSelectedStampId(null);
  };

  const duplicateStamp = (id: string) => {
    const src = stampInstances.find(s => s.instanceId === id);
    if (!src) return;
    const copy: StampInstance = { ...src, instanceId: uid(), x: clamp(src.x + 0.03, 0, 1 - src.w), y: clamp(src.y + 0.03, 0, 1 - src.h), zIndex: src.zIndex + 1 };
    setStampInstances(prev => [...prev, copy]);
    setSelectedStampId(copy.instanceId);
  };

  const bringForward = (id: string) => {
    setStampInstances(prev => prev.map(s => s.instanceId === id ? { ...s, zIndex: s.zIndex + 1 } : s));
  };

  const sendBackward = (id: string) => {
    setStampInstances(prev => prev.map(s => s.instanceId === id ? { ...s, zIndex: Math.max(1, s.zIndex - 1) } : s));
  };

  const resetStampSize = (id: string) => {
    updateStamp(id, { w: 32 / 210, h: 32 / 297 });
  };

  const selectedStamp = stampInstances.find(s => s.instanceId === selectedStampId) || null;

  // ── Save ─────────────────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (saveLockRef.current) return;
    saveLockRef.current = true;
    setSaving(true); setSaveError('');
    try {
      const payload = {
        ...state,
        status: contractStatus,
        carId: selectedCarId || null,
        clientPhotoUrl, idFrontUrl, idBackUrl, residenceFrontUrl, residenceBackUrl,
        stampInstances: stampInstances.length > 0 ? JSON.stringify(stampInstances) : null,
      };
      let result: Contract;
      if (savedContract) {
        result = await api.contracts.update(savedContract.id, payload);
      } else {
        result = await api.contracts.create(payload);
      }
      setSavedContract(result);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'خطأ في الحفظ');
    } finally { setSaving(false); saveLockRef.current = false; }
  };

  // ── Print mode ────────────────────────────────────────────────────────────────

  if (printMode) {
    const hasAnyDoc = idFrontUrl || idBackUrl || residenceFrontUrl || residenceBackUrl;
    return (
      <div className="print-preview-wrapper" dir="rtl">
        <div className="print-preview-bar no-print">
          <div className="print-preview-warning">
            ⚠️&nbsp; <strong>تنبيه:</strong> ألغِ خيار &quot;<strong>الرؤوس والتذييلات</strong>&quot; قبل الطباعة.
          </div>
          <div className="print-preview-actions">
            <button className="ctrl-btn preview-btn" onClick={() => window.print()}>🖨 طباعة</button>
            <button className="ctrl-btn" onClick={() => setPrintMode(false)}>✕ إغلاق</button>
          </div>
        </div>

        <div className="print-document">
          {/* Page 1: Contract */}
          <section className="print-page contract-page">
            <div className="a4-page" dir="rtl">
              <ContractBody state={state} onChange={handleChange} clientPhotoUrl={clientPhotoUrl} printMode />
              {stampInstances.map(inst => <PrintStamp key={inst.instanceId} instance={inst} />)}
            </div>
          </section>

          {/* Page 2: Documents — always included so the second print page appears */}
          <section className="print-page documents-page">
            <div style={{ width: '100%', height: '100%', padding: '8mm', boxSizing: 'border-box', display: 'flex', flexDirection: 'column' }}>

              {/* Page header */}
              <div style={{ textAlign: 'center', marginBottom: '4mm', borderBottom: '2px solid #000', paddingBottom: '3mm', flexShrink: 0 }}>
                <strong style={{ fontSize: '14px', fontFamily: "'Cairo', sans-serif" }}>مستمسكات العميل</strong>
                {state.name && <span style={{ fontSize: '11px', marginRight: '8mm', color: '#333', fontFamily: "'Cairo', sans-serif" }}> — {state.name}</span>}
                {savedContract && <span style={{ fontSize: '10px', color: '#555', marginRight: '6mm', fontFamily: "'Cairo', sans-serif" }}>رقم العقد: {savedContract.contractNo}</span>}
              </div>

              {!hasAnyDoc ? (
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: '12px', fontFamily: "'Cairo', sans-serif" }}>
                  لم يتم رفع أي مستمسكات
                </div>
              ) : (
                /* 2 × 2 grid — rows stretch to fill remaining page height */
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gridTemplateRows: '1fr 1fr',
                  gap: '4mm',
                  flex: 1,
                  overflow: 'hidden',
                }}>
                  {[
                    { label: 'الوجه الأمامي للبطاقة الوطنية', url: idFrontUrl },
                    { label: 'الوجه الخلفي للبطاقة الوطنية', url: idBackUrl },
                    { label: 'الوجه الأمامي لبطاقة السكن', url: residenceFrontUrl },
                    { label: 'الوجه الخلفي لبطاقة السكن', url: residenceBackUrl },
                  ].map(doc => (
                    <div key={doc.label} style={{
                      border: '1px solid #000',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                      boxSizing: 'border-box',
                    }}>
                      {/* Card label */}
                      <div style={{
                        fontSize: '8px',
                        fontWeight: 700,
                        padding: '1.5mm 2mm',
                        borderBottom: '0.5px solid #ccc',
                        flexShrink: 0,
                        background: '#f0f0f0',
                        fontFamily: "'Cairo', sans-serif",
                        textAlign: 'center',
                      }}>{doc.label}</div>
                      {/* Card image area — fills remaining card height */}
                      <div style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: '#fafafa',
                        overflow: 'hidden',
                      }}>
                        {doc.url
                          ? <img
                              src={doc.url}
                              alt={doc.label}
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                            />
                          : <span style={{ color: '#bbb', fontSize: '9px', fontFamily: "'Cairo', sans-serif" }}>لا توجد صورة</span>
                        }
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <style>{`
          @page { size: A4 portrait; margin: 6mm 8mm; }
          @media print {
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            .no-print { display: none !important; }
            html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; height: auto !important; overflow: visible !important; width: auto !important; }
            .print-preview-wrapper { padding: 0 !important; background: #fff !important; }
            .print-document { display: block !important; }
            .print-page { width: 194mm !important; height: 285mm !important; min-height: 285mm !important; max-height: 285mm !important; margin: 0 auto !important; padding: 0 !important; box-sizing: border-box !important; overflow: hidden !important; display: block !important; page-break-after: always !important; break-after: page !important; page-break-inside: avoid !important; break-inside: avoid !important; }
            .print-page:last-child { page-break-after: auto !important; break-after: auto !important; }
            .documents-page { page-break-before: always !important; break-before: page !important; }
            .contract-page .a4-page { width: 194mm !important; height: 285mm !important; min-height: 285mm !important; max-height: 285mm !important; overflow: hidden !important; box-shadow: none !important; margin: 0 auto !important; page-break-after: auto !important; break-after: auto !important; page-break-before: auto !important; break-before: auto !important; }
          }
        `}</style>
      </div>
    );
  }

  if (loadingContract) {
    return <div dir="rtl" style={{ minHeight: '100vh', background: '#0f0f0f', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D4AF37', fontFamily: "'Cairo', sans-serif", fontSize: '18px' }}>⏳ جاري تحميل العقد...</div>;
  }

  // ── A4 size for stamp renderer ────────────────────────────────────────────────
  const a4Size = getA4Size();

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: '#b8b8b8', fontFamily: "'Cairo', sans-serif" }} onClick={() => setSelectedStampId(null)}>

      {/* ── Top bar ── */}
      <div style={{ background: '#1a1a1a', borderBottom: '2px solid #D4AF37', padding: '10px 16px', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }} className="no-print">
        <button onClick={() => setLocation('/dashboard')} style={tsb('#333')}>← لوحة التحكم</button>
        <button onClick={() => setLocation('/contracts')} style={tsb('#555')}>📋 العقود</button>
        <div style={{ flex: 1 }} />
        {savedContract && <span style={{ color: '#2ecc71', fontSize: '12px', fontWeight: 700 }}>✓ محفوظ — {savedContract.contractNo}</span>}
        <button onClick={() => setScale(s => Math.min(s + 0.1, 2))} style={tsb('#2b5282')}>تكبير +</button>
        <button onClick={() => setScale(s => Math.max(s - 0.1, 0.4))} style={tsb('#2b5282')}>تصغير −</button>
        <button onClick={() => setScale(1)} style={tsb('#2b5282')}>حجم عادي</button>
        <button onClick={() => { setScale(1); setPrintMode(true); window.scrollTo(0, 0); }} style={tsb('#c0392b')}>معاينة العقد 🖨</button>
      </div>

      {/* ── Car selector ── */}
      <div style={{ maxWidth: '860px', margin: '16px auto 0', padding: '0 16px' }} className="no-print">
        <div style={{ background: '#1a1a1a', border: '1px solid #D4AF37', borderRadius: '10px', padding: '14px 18px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ color: '#D4AF37', fontWeight: 700, fontSize: '14px' }}>🚗 اختيار السيارة:</span>
          <select value={selectedCarId || ''} onChange={e => e.target.value ? handleSelectCar(Number(e.target.value)) : setSelectedCarId(null)}
            style={{ flex: 1, minWidth: '200px', background: '#111', border: '1px solid #555', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif" }}>
            <option value="">— اختر سيارة من المتاحة —</option>
            {availableCars.map(c => <option key={c.id} value={c.id}>{c.carNo} — {c.carType} — {c.carModel} — {c.carColor}</option>)}
          </select>
          {savedContract && (
            <select value={contractStatus} onChange={e => setContractStatus(e.target.value)}
              style={{ background: '#111', border: '1px solid #555', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif" }}>
              {['مسودة', 'نشط', 'منتهٍ', 'ملغى'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          )}
        </div>
      </div>

      {/* ── Duration ── */}
      <div style={{ maxWidth: '860px', margin: '10px auto 0', padding: '0 16px' }} className="no-print">
        <div style={{ background: '#1a1a1a', border: '1px solid #555', borderRadius: '10px', padding: '14px 18px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ color: '#D4AF37', fontWeight: 700, fontSize: '14px' }}>⏱️ مدة الإيجار:</span>
          <input type="number" min="0" value={durationValue} onChange={e => setDurationValue(e.target.value)} placeholder="مثال: 5"
            style={{ width: '100px', background: '#111', border: '1px solid #555', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '14px', fontFamily: "'Cairo', sans-serif", textAlign: 'center' }} />
          <select value={durationUnit} onChange={e => setDurationUnit(e.target.value as 'يوم' | 'ساعة')}
            style={{ background: '#111', border: '1px solid #555', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '14px', fontFamily: "'Cairo', sans-serif" }}>
            <option value="يوم">يوم</option>
            <option value="ساعة">ساعة</option>
          </select>
          {state.rentalDuration && (
            <span style={{ color: durationUnit === 'ساعة' ? '#e74c3c' : '#2ecc71', fontWeight: 700, fontSize: '14px', background: '#111', padding: '7px 14px', borderRadius: '8px', border: `1px solid ${durationUnit === 'ساعة' ? '#e74c3c40' : '#2ecc7140'}` }}>
              {durationUnit === 'ساعة' ? '⚠️' : '✅'} {state.rentalDuration}
            </span>
          )}
        </div>
      </div>

      {/* ── Client photo ── */}
      <div style={{ maxWidth: '860px', margin: '10px auto 0', padding: '0 16px' }} className="no-print">
        <div style={{ background: '#1a1a1a', border: '1px solid #555', borderRadius: '10px', padding: '14px 18px', display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ color: '#ccc', fontWeight: 700, fontSize: '14px' }}>📸 صورة العميل:</span>
          {clientPhotoUrl && <img src={clientPhotoUrl} alt="صورة العميل" style={{ width: '50px', height: '65px', objectFit: 'contain', border: '1px solid #555', borderRadius: '4px', background: '#111' }} />}
          <input ref={photoInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handlePhotoFile(e.target.files?.[0])} />
          <button onClick={() => setShowClientCamera(true)} disabled={uploadingPhoto} style={xbtn('#2ecc71')}>📷 {uploadingPhoto ? '⏳' : 'كاميرا'}</button>
          <button onClick={() => photoInputRef.current?.click()} disabled={uploadingPhoto} style={xbtn('#4a9eff')}>🖼️ {uploadingPhoto ? '⏳' : 'اختيار من الاستديو'}</button>
          {clientPhotoUrl && (
            <>
              <button onClick={() => photoInputRef.current?.click()} disabled={uploadingPhoto} style={xbtn('#f39c12')}>🔄 استبدال</button>
              <button onClick={() => setClientPhotoUrl(null)} style={xbtn('#e74c3c')}>🗑️ حذف الصورة</button>
            </>
          )}
        </div>
      </div>

      {/* ── A4 scroll area ── */}
      <div className="a4-scroll-wrapper" style={{ paddingTop: '16px', paddingBottom: '16px' }}>
        <div
          ref={a4Ref}
          className="a4-page"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
          dir="rtl"
          onClick={e => e.stopPropagation()}
        >
          <ContractBody state={state} onChange={handleChange} clientPhotoUrl={clientPhotoUrl} />
          {/* Draggable stamps inside A4 */}
          {stampInstances.map(inst => (
            <DraggableStamp
              key={inst.instanceId}
              instance={inst}
              a4W={a4Size.w}
              a4H={a4Size.h}
              scale={scale}
              selected={selectedStampId === inst.instanceId}
              onSelect={() => setSelectedStampId(inst.instanceId)}
              onUpdate={updates => updateStamp(inst.instanceId, updates)}
            />
          ))}
        </div>
      </div>

      {/* ── Stamp management panel ── */}
      <div style={{ maxWidth: '860px', margin: '0 auto', padding: '0 16px 0' }} className="no-print">
        <div style={{ background: '#111', border: '1px solid #D4AF37', borderRadius: '12px', padding: '18px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: selectedStamp ? '16px' : 0 }}>
            <div style={{ flex: 1 }}>
              <div style={{ color: '#D4AF37', fontWeight: 700, fontSize: '15px' }}>🔏 ختم الشركة</div>
              {companyStamp && <div style={{ color: '#888', fontSize: '12px', marginTop: '2px' }}>{companyStamp.name} — الإصدار {companyStamp.version}</div>}
              {!companyStamp && <div style={{ color: '#e74c3c', fontSize: '12px', marginTop: '2px' }}>لم يتم تعيين ختم. يرجى رفع ختم من الإعدادات.</div>}
            </div>
            {companyStamp && (
              <img src={companyStamp.imageUrl} alt="ختم" style={{ width: '60px', height: '60px', objectFit: 'contain', background: '#1a1a1a', borderRadius: '8px', border: '1px solid #333' }} />
            )}
            <button onClick={addStamp} disabled={!companyStamp} style={{ background: companyStamp ? '#D4AF37' : '#555', color: '#111', border: 'none', borderRadius: '10px', padding: '10px 18px', fontSize: '14px', fontWeight: 700, fontFamily: "'Cairo', sans-serif", cursor: companyStamp ? 'pointer' : 'not-allowed', whiteSpace: 'nowrap' }}>
              ＋ إضافة الختم إلى العقد
            </button>
            {stampInstances.length > 0 && (
              <span style={{ color: '#888', fontSize: '12px' }}>{stampInstances.length} نسخة في العقد</span>
            )}
          </div>

          {/* ── Selected stamp control panel ── */}
          {selectedStamp && (
            <div style={{ background: '#1a1a1a', border: '1px solid #555', borderRadius: '10px', padding: '14px 16px' }}>
              <div style={{ color: '#D4AF37', fontWeight: 700, fontSize: '13px', marginBottom: '12px' }}>🎛️ التحكم في الختم المحدد</div>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                {/* Width */}
                <div>
                  <label style={{ color: '#999', fontSize: '11px', display: 'block', marginBottom: '4px' }}>العرض (mm)</label>
                  <input type="number" min="5" max="200" step="1"
                    value={Math.round(selectedStamp.w * 210)}
                    onChange={e => updateStamp(selectedStamp.instanceId, { w: Number(e.target.value) / 210 })}
                    style={{ width: '70px', background: '#111', border: '1px solid #555', borderRadius: '6px', color: '#fff', padding: '6px 8px', fontSize: '13px', fontFamily: "'Cairo', sans-serif", textAlign: 'center' }} />
                </div>
                {/* Height */}
                <div>
                  <label style={{ color: '#999', fontSize: '11px', display: 'block', marginBottom: '4px' }}>الارتفاع (mm)</label>
                  <input type="number" min="5" max="280" step="1"
                    value={Math.round(selectedStamp.h * 297)}
                    onChange={e => updateStamp(selectedStamp.instanceId, { h: Number(e.target.value) / 297 })}
                    style={{ width: '70px', background: '#111', border: '1px solid #555', borderRadius: '6px', color: '#fff', padding: '6px 8px', fontSize: '13px', fontFamily: "'Cairo', sans-serif", textAlign: 'center' }} />
                </div>
                {/* Rotation */}
                <div>
                  <label style={{ color: '#999', fontSize: '11px', display: 'block', marginBottom: '4px' }}>الدوران (°)</label>
                  <input type="number" min="-180" max="180" step="5"
                    value={selectedStamp.rotation}
                    onChange={e => updateStamp(selectedStamp.instanceId, { rotation: Number(e.target.value) })}
                    style={{ width: '70px', background: '#111', border: '1px solid #555', borderRadius: '6px', color: '#fff', padding: '6px 8px', fontSize: '13px', fontFamily: "'Cairo', sans-serif", textAlign: 'center' }} />
                </div>
                {/* Opacity */}
                <div>
                  <label style={{ color: '#999', fontSize: '11px', display: 'block', marginBottom: '4px' }}>الشفافية ({Math.round(selectedStamp.opacity * 100)}%)</label>
                  <input type="range" min="0.1" max="1" step="0.05"
                    value={selectedStamp.opacity}
                    onChange={e => updateStamp(selectedStamp.instanceId, { opacity: Number(e.target.value) })}
                    style={{ width: '90px' }} />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}>
                <button onClick={() => duplicateStamp(selectedStamp.instanceId)} style={stampBtn('#4a9eff')}>📋 نسخ</button>
                <button onClick={() => bringForward(selectedStamp.instanceId)} style={stampBtn('#2ecc71')}>⬆️ إلى الأمام</button>
                <button onClick={() => sendBackward(selectedStamp.instanceId)} style={stampBtn('#f39c12')}>⬇️ إلى الخلف</button>
                <button onClick={() => resetStampSize(selectedStamp.instanceId)} style={stampBtn('#888')}>↩️ الحجم الافتراضي</button>
                <button onClick={() => deleteStamp(selectedStamp.instanceId)} style={stampBtn('#e74c3c')}>🗑️ حذف</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Documents section ── */}
      <div style={{ maxWidth: '860px', margin: '16px auto 0', padding: '0 16px 16px' }} className="no-print">
        <div style={{ background: '#111', border: '1px solid #333', borderRadius: '12px', padding: '20px' }}>
          <h3 style={{ color: '#D4AF37', marginBottom: '16px', fontSize: '16px' }}>📁 مستمسكات العميل</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
            <DocUploader label="الوجه الأمامي للبطاقة الوطنية" url={idFrontUrl} onUpload={setIdFrontUrl} />
            <DocUploader label="الوجه الخلفي للبطاقة الوطنية" url={idBackUrl} onUpload={setIdBackUrl} />
            <DocUploader label="الوجه الأمامي لبطاقة السكن" url={residenceFrontUrl} onUpload={setResidenceFrontUrl} />
            <DocUploader label="الوجه الخلفي لبطاقة السكن" url={residenceBackUrl} onUpload={setResidenceBackUrl} />
          </div>
        </div>
      </div>

      {/* ── Save section ── */}
      <div style={{ maxWidth: '860px', margin: '16px auto', padding: '0 16px 40px' }} className="no-print">
        <div style={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: '12px', padding: '20px' }}>
          {!savedContract && (
            <div style={{ marginBottom: '14px' }}>
              <label style={{ color: '#ccc', fontSize: '13px', marginBottom: '6px', display: 'block' }}>حالة العقد</label>
              <select value={contractStatus} onChange={e => setContractStatus(e.target.value)}
                style={{ background: '#111', border: '1px solid #333', borderRadius: '8px', color: '#fff', padding: '9px 12px', fontSize: '13px', fontFamily: "'Cairo', sans-serif" }}>
                {['مسودة', 'نشط', 'منتهٍ', 'ملغى'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          )}
          {saveError && <div style={{ background: 'rgba(231,76,60,0.15)', border: '1px solid #e74c3c', borderRadius: '8px', padding: '10px', color: '#ff6b7a', marginBottom: '12px', fontSize: '13px' }}>⚠️ {saveError}</div>}
          {savedContract ? (
            <div>
              <div style={{ background: 'rgba(46,204,113,0.1)', border: '1px solid #2ecc71', borderRadius: '8px', padding: '14px', marginBottom: '14px', textAlign: 'center' }}>
                <div style={{ color: '#2ecc71', fontWeight: 900, fontSize: '16px' }}>✅ تم حفظ العقد بنجاح</div>
                <div style={{ color: '#888', fontSize: '12px', marginTop: '4px' }}>رقم العقد: {savedContract.contractNo}</div>
              </div>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button onClick={handleSave} disabled={saving} style={{ ...mainBtn('#D4AF37', '#111'), flex: 1 }}>{saving ? '⏳ جاري الحفظ...' : '💾 تحديث العقد'}</button>
                <button onClick={() => { setScale(1); setPrintMode(true); window.scrollTo(0, 0); }} style={{ ...mainBtn('#c0392b'), flex: 1 }}>🖨️ طباعة العقد الآن</button>
                <button onClick={() => setLocation('/dashboard')} style={{ ...mainBtn('#555'), flex: 1 }}>🏠 لوحة التحكم</button>
                <button onClick={() => setLocation('/contracts')} style={{ ...mainBtn('#4a9eff'), flex: 1 }}>📋 العقود السابقة</button>
              </div>
            </div>
          ) : (
            <button onClick={handleSave} disabled={saving} style={{ ...mainBtn('#D4AF37', '#111'), width: '100%' }}>
              {saving ? '⏳ جاري الحفظ...' : '💾 حفظ العقد'}
            </button>
          )}
        </div>
      </div>

      {/* Client camera modal */}
      {showClientCamera && (
        <CameraModal
          onCapture={async file => { setShowClientCamera(false); await handlePhotoFile(file); }}
          onClose={() => setShowClientCamera(false)}
        />
      )}
    </div>
  );
}

function tsb(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '8px', padding: '7px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
function xbtn(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '8px', padding: '8px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
function mainBtn(bg: string, color = '#fff'): React.CSSProperties { return { background: bg, color, border: 'none', borderRadius: '10px', padding: '13px 20px', fontSize: '15px', fontWeight: 700, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
function stampBtn(bg: string): React.CSSProperties { return { background: bg, color: '#fff', border: 'none', borderRadius: '8px', padding: '7px 14px', fontSize: '13px', fontWeight: 600, fontFamily: "'Cairo', sans-serif", cursor: 'pointer' }; }
