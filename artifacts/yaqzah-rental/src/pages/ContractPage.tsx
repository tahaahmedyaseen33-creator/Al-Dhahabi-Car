import { useState, useCallback, useRef } from 'react';
import headerImage from '@assets/IMG_٢٠٢٦٠٧٢٠_٠٢٠١٤٨_1784503186873.png';

// ─── Utility functions ────────────────────────────────────────────────────────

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

// ─── State type ───────────────────────────────────────────────────────────────

interface ContractState {
  contractDate: string;
  name: string;
  nationality: string;
  birthPlace: string;
  birthDate: string;
  maritalStatus: string;
  address: string;
  mahalla: string;
  zuqaq: string;
  dar: string;
  residenceCardNo: string;
  nearestPoint: string;
  phone: string;
  nationalId: string;
  issueAuthority: string;
  licenseIssueDate: string;
  licenseExpiry: string;
  carNo: string;
  carModel: string;
  carType: string;
  carColor: string;
  chassisNo: string;
  annualNo: string;
  rentalDuration: string;
  rentalAmount: string;
  departureTime: string;
  returnTime: string;
  departureDate: string;
  returnDate: string;
}

const initialState: ContractState = {
  contractDate: '',
  name: '',
  nationality: '',
  birthPlace: '',
  birthDate: '',
  maritalStatus: '',
  address: '',
  mahalla: '',
  zuqaq: '',
  dar: '',
  residenceCardNo: '',
  nearestPoint: '',
  phone: '',
  nationalId: '',
  issueAuthority: '',
  licenseIssueDate: '',
  licenseExpiry: '',
  carNo: '',
  carModel: '',
  carType: '',
  carColor: '',
  chassisNo: '',
  annualNo: '',
  rentalDuration: '',
  rentalAmount: '',
  departureTime: '',
  returnTime: '',
  departureDate: '',
  returnDate: '',
};

// ─── Field helpers ────────────────────────────────────────────────────────────

type FieldKey = keyof ContractState;

interface FieldProps {
  label: string;
  fieldKey: FieldKey;
  state: ContractState;
  onChange: (key: FieldKey, value: string) => void;
  style?: React.CSSProperties;
  type?: 'text' | 'date' | 'time' | 'select';
  selectOptions?: string[];
  ltr?: boolean;
}

function Field({ label, fieldKey, state, onChange, style, type = 'text', selectOptions, ltr }: FieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      onChange(fieldKey, e.target.value);
    },
    [fieldKey, onChange]
  );

  const displayValue = (): string => {
    const raw = state[fieldKey];
    if (type === 'date') return formatContractDate(raw);
    if (type === 'time') return formatContractTime(raw);
    return raw;
  };

  // Open the native picker when the display area is clicked
  const handleDisplayClick = useCallback(() => {
    if (inputRef.current) {
      try {
        // showPicker() is well-supported in modern browsers
        (inputRef.current as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
      } catch {
        inputRef.current.focus();
        inputRef.current.click();
      }
    }
  }, []);

  const inputDir: React.CSSProperties = ltr || type === 'date' || type === 'time'
    ? { direction: 'ltr', unicodeBidi: 'plaintext' }
    : {};

  return (
    <div className="cf" style={style}>
      <span className="cf-label">{label}{label ? ':' : ''}</span>
      {type === 'select' ? (
        <select className="cf-input cf-select" value={state[fieldKey]} onChange={handleChange}>
          <option value=""></option>
          {selectOptions?.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      ) : type === 'date' || type === 'time' ? (
        <div className="cf-date-wrapper" onClick={handleDisplayClick}>
          {/* Hidden native input — NOT positioned over display to avoid hit-test mismatch with CSS scale */}
          <input
            ref={inputRef}
            type={type}
            className="cf-date-native"
            value={state[fieldKey]}
            onChange={handleChange}
            tabIndex={-1}
            aria-hidden="true"
          />
          {/* Visible display area — click triggers showPicker via handleDisplayClick */}
          <span className="cf-date-display" style={inputDir}>
            {displayValue() || <span className="cf-date-placeholder">&nbsp;</span>}
          </span>
        </div>
      ) : (
        <input
          type="text"
          className="cf-input"
          value={state[fieldKey]}
          onChange={handleChange}
          style={inputDir}
        />
      )}
    </div>
  );
}

// ─── Contract body (shared between normal & print-preview mode) ───────────────

function ContractBody({ state, onChange }: { state: ContractState; onChange: (k: FieldKey, v: string) => void }) {
  return (
    <>
      {/* Header image */}
      <div className="header-wrap">
        <img
          src={headerImage}
          alt="رأس مكتب اليقظة"
          className="header-img"
        />
        <div className="client-photo-box">
          <span>صورة العميل</span>
        </div>
      </div>

      {/* Contract title + date row */}
      <div className="title-row">
        {/* Right (RTL primary): date */}
        <div className="date-field-row">
          <span className="date-label">التاريخ :</span>
          <Field
            label=""
            fieldKey="contractDate"
            state={state}
            onChange={onChange}
            type="date"
            style={{ flex: 1, minWidth: 0 }}
          />
        </div>
        {/* Center: yellow title */}
        <div className="contract-title">عقد إيجار سيارات</div>
        {/* Left: spacer to balance */}
        <div className="title-spacer"></div>
      </div>

      {/* ══ Fields table ══ */}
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
          {/* Row 1 */}
          <tr>
            <td colSpan={3}>
              <Field label="الاسم" fieldKey="name" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="الجنسية" fieldKey="nationality" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="محل الولادة" fieldKey="birthPlace" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="تاريخ الولادة" fieldKey="birthDate" state={state} onChange={onChange} type="date" />
            </td>
          </tr>

          {/* Row 2 */}
          <tr>
            <td>
              <Field label="الحالة الاجتماعية" fieldKey="maritalStatus" state={state} onChange={onChange} type="select" selectOptions={['أعزب', 'متزوج', 'مطلق', 'أرمل']} />
            </td>
            <td colSpan={2}>
              <Field label="عنوان السكن" fieldKey="address" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="محلة" fieldKey="mahalla" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="زقاق" fieldKey="zuqaq" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="دار" fieldKey="dar" state={state} onChange={onChange} />
            </td>
          </tr>

          {/* Row 3 */}
          <tr>
            <td colSpan={2}>
              <Field label="رقم بطاقة السكن" fieldKey="residenceCardNo" state={state} onChange={onChange} ltr />
            </td>
            <td colSpan={2}>
              <Field label="أقرب نقطة دالة" fieldKey="nearestPoint" state={state} onChange={onChange} />
            </td>
            <td colSpan={2}>
              <Field label="رقم الهاتف" fieldKey="phone" state={state} onChange={onChange} ltr />
            </td>
          </tr>

          {/* Row 4 */}
          <tr>
            <td colSpan={4}>
              <Field label="رقم هوية الأحوال / البطاقة الوطنية" fieldKey="nationalId" state={state} onChange={onChange} ltr />
            </td>
            <td colSpan={2}>
              <Field label="جهة الاصداد" fieldKey="issueAuthority" state={state} onChange={onChange} />
            </td>
          </tr>

          {/* Row 5 */}
          <tr>
            <td colSpan={4}>
              <Field label="تاريخ اصدار اجازة السوق" fieldKey="licenseIssueDate" state={state} onChange={onChange} type="date" />
            </td>
            <td colSpan={2}>
              <Field label="تاريخ النفاذ" fieldKey="licenseExpiry" state={state} onChange={onChange} type="date" />
            </td>
          </tr>

          {/* Row 6 */}
          <tr>
            <td colSpan={2}>
              <Field label="رقم السيارة" fieldKey="carNo" state={state} onChange={onChange} ltr />
            </td>
            <td>
              <Field label="موديل السيارة" fieldKey="carModel" state={state} onChange={onChange} />
            </td>
            <td>
              <Field label="نوع السيارة" fieldKey="carType" state={state} onChange={onChange} />
            </td>
            <td colSpan={2}>
              <Field label="لون السيارة" fieldKey="carColor" state={state} onChange={onChange} />
            </td>
          </tr>

          {/* Row 7 */}
          <tr>
            <td colSpan={2}>
              <Field label="رقم الشاصي" fieldKey="chassisNo" state={state} onChange={onChange} ltr />
            </td>
            <td colSpan={2}>
              <Field label="رقم السنوية" fieldKey="annualNo" state={state} onChange={onChange} ltr />
            </td>
            <td colSpan={2}>
              <Field label="مدة الايجار" fieldKey="rentalDuration" state={state} onChange={onChange} />
            </td>
          </tr>

          {/* Row 8 */}
          <tr>
            <td colSpan={2}>
              <Field label="مبلغ الايجار" fieldKey="rentalAmount" state={state} onChange={onChange} ltr />
            </td>
            <td colSpan={2}>
              <Field label="وقت الخروج" fieldKey="departureTime" state={state} onChange={onChange} type="time" />
            </td>
            <td colSpan={2}>
              <Field label="وقت الدخول" fieldKey="returnTime" state={state} onChange={onChange} type="time" />
            </td>
          </tr>

          {/* Row 9 */}
          <tr>
            <td colSpan={3}>
              <Field label="تاريخ الخروج" fieldKey="departureDate" state={state} onChange={onChange} type="date" />
            </td>
            <td colSpan={3}>
              <Field label="تاريخ الدخول" fieldKey="returnDate" state={state} onChange={onChange} type="date" />
            </td>
          </tr>
        </tbody>
      </table>

      {/* ══ Legal clauses box ══ */}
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
          <li>
            في حال مصادرة السيارة من قبل اي جهة كان او اذا وقع حادث والسائق تحت تأثير الكحول
            او اي مخدر يترتب عليه دفع تعويض شامل عن اضرار السيارة او للغير ويتحمل كامل
            المسؤولية امام القانون .
          </li>
          <li>يتحمل المستأجر الغرامات والمخالفات المرورية المترتبة على السيارة خلال فترة العقد .</li>
          <li>
            في حال عدم ابلاغ الشركة بالحادث يكون المستأجر ملزماً ومسؤولاً بدفع كافة المصاريف
            والتبعات القانونية والفنية التي تنشأ عنه والتي تراها الشركة ضماناً للمصلحة .
          </li>
          <li>لا يوجد استرداد في حال اعادة السيارة قبل تاريخ الاستحقاق .</li>
          <li>
            في حال تعرض السيارة لحادث بنسبة اقل من{' '}
            <span className="red-text">35%</span>{' '}
            يتعهد المستأجر بتصليح الضرر او تحمل مصاريفها ، وفي حال تعرض السيارة لضرر اكثر من{' '}
            <span className="red-text">35%</span>{' '}
            يتعهد المستأجر بدفع مبلغ السيارة بالكامل .
          </li>
          <li>
            في حال فقدان السيارة او سرقتها او تلف السيارة جراء حادث خلال فترة التأجير يتحمل
            المستأجر مبلغ السيارة بالكامل .
          </li>
          <li>الادارة غير مسؤولة عن فقدان اي غرض من السيارة بعد التسليم .</li>
          <li>
            يغرم المستأجر{' '}
            <span className="red-text">50.000 دينار عراقي</span>{' '}
            عند العبث بعداد الكيلومتر ويكون{' '}
            <span className="red-text">150 KM</span>{' '}
            معدل استخدام السيارة اليومي و{' '}
            <span className="red-text">5000 KM</span>{' '}
            معدل استخدام السيارة شهرياً وعند تجاوز الحد يتم حساب كل{' '}
            <span className="red-text">1 KM</span>{' '}
            مقابل{' '}
            <span className="red-text">1,000 دينار عراقي</span> .
          </li>
          <li>
            في حالة حدوث حادثة للسيارة يجب على المستأجر اخبار الشركة فوراً حدوثها وتحمل جميع
            تكاليف التصليح واحتساب مدة الاصلاح على عاتق المستأجر وعند حدوث ضرر لاحد الاجزاء التي
            لا يمكن تبديلها وثابتة في السيارة يجب دفع التعويض اي الضرر الذي يؤدي الى نزول قيمة
            السيارة بعد تقييمها من الخبراء ، اما بالنسبة للقطع المتحركة فيجب تبديلها بقطع اصلية ،
            وعند حصول حادثة ادت الى قلب السيارة او تضرر السقف باي شكل كان من الحوادث يلزم الزبون
            بدفع ثمن السيارة كاملة .
          </li>
          <li>
            على المستأجر دفع مبلغ الايجار عند سحب سنوية السيارة وحجزها من قبل نظام الدولة لحين
            استردادها عند قيامه باي مخالفة قانونية .
          </li>
          <li>
            عند حصول اي مشكلة قانونية للسيارة مع المستأجر يلزم المستأجر بدفع مصاريف وتكاليف
            المحامي لحين انتهاء المشكلة القانونية مع السيارة .
          </li>
          <li>
            يلزم الزبون بتصليح اي ضرر في سيارة ناتجة عن سوء استعمال مثل
            (دبل - صدر - ويل - روت - شفت) او اي جزء اخر يتضرر نتيجة سوء استعمال وسرعة غير عادية .
          </li>
          <li>
            لا يجوز للمستأجر استخدام السيارة في اغراض غير قانونية او غير شرعية وبعكسه يتحمل
            المستأجر كافة المسؤوليات القانونية المترتبة على السيارة .
          </li>
        </ol>

        {/* Note + signature row */}
        <div className="note-sig-row">
          <div className="note-col">
            <div className="note-line note-red">
              <span className="bold-label">ملاحظة :</span>
              &nbsp;السيارة مستأجرة لمدة ...................................
            </div>
            <div className="note-line note-red" style={{ marginTop: '2.5mm' }}>
              يجب على المستأجر غسل السيارة قبل تسليمها الى الشركة.
            </div>
          </div>
          <div className="sig-col">
            <div className="sig-row">
              {/* Right side in RTL: توقيع المؤجر */}
              <div className="sig-block">
                <div className="sig-dots-line"></div>
                <div className="sig-title">توقيع المؤجر</div>
              </div>
              {/* Left side in RTL: بصمة المؤجر */}
              <div className="sig-block">
                <div className="sig-stamp-box"></div>
                <div className="sig-title">بصمة المؤجر</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ContractPage() {
  const [state, setState] = useState<ContractState>(initialState);
  const [scale, setScale] = useState(1);
  const [printPreview, setPrintPreview] = useState(false);

  const handleChange = useCallback((key: FieldKey, value: string) => {
    setState((prev) => ({ ...prev, [key]: value }));
  }, []);

  // ── Print preview mode ────────────────────────────────────────────────────
  if (printPreview) {
    return (
      <div className="print-preview-wrapper" dir="rtl">
        {/* Top bar — hidden during actual print */}
        <div className="print-preview-bar no-print">
          <div className="print-preview-warning">
            ⚠️&nbsp; <strong>تنبيه قبل الطباعة:</strong> من إعدادات الطباعة، ألغِ خيار
            &quot;<strong>الرؤوس والتذييلات</strong>&quot; <em>(Headers and footers)</em> حتى لا يظهر
            اسم الموقع والرابط والتاريخ على العقد.
          </div>
          <div className="print-preview-actions">
            <button className="ctrl-btn preview-btn" onClick={() => window.print()}>
              🖨 طباعة
            </button>
            <button className="ctrl-btn" onClick={() => setPrintPreview(false)}>
              ✕ إغلاق المعاينة
            </button>
          </div>
        </div>

        {/* A4 contract — the only thing that prints */}
        <div className="a4-page" dir="rtl">
          <ContractBody state={state} onChange={handleChange} />
        </div>
      </div>
    );
  }

  // ── Normal editing mode ───────────────────────────────────────────────────
  return (
    <div className="app-wrapper">
      {/* Controls outside A4 */}
      <div className="controls-bar" dir="rtl">
        <button className="ctrl-btn" onClick={() => setScale((s) => Math.min(s + 0.1, 2))}>تكبير +</button>
        <button className="ctrl-btn" onClick={() => setScale((s) => Math.max(s - 0.1, 0.4))}>تصغير −</button>
        <button className="ctrl-btn" onClick={() => setScale(1)}>حجم عادي</button>
        <button className="ctrl-btn preview-btn" onClick={() => { setScale(1); setPrintPreview(true); window.scrollTo(0, 0); }}>
          معاينة العقد 🖨
        </button>
      </div>

      {/* A4 scroll wrapper */}
      <div className="a4-scroll-wrapper">
        <div
          className="a4-page"
          style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
          dir="rtl"
        >
          <ContractBody state={state} onChange={handleChange} />
        </div>
      </div>
    </div>
  );
}
