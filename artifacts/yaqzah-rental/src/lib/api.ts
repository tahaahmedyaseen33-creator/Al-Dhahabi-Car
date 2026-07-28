// API client - uses proxy (Vite forwards /api to API server)
const BASE = '/api';

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'خطأ غير معروف' }));
    throw new Error((err as { error: string }).error || 'خطأ في الخادم');
  }
  return res.json();
}

export const api = {
  auth: {
    login: (phone: string, password: string) =>
      request<{ ok: boolean; phone: string }>('POST', '/auth/login', { phone, password }),
    logout: () => request<{ ok: boolean }>('POST', '/auth/logout'),
    me: () => request<{ phone: string; userId: number }>('GET', '/auth/me'),
    update: (data: { phone: string; password?: string; confirmPassword?: string }) =>
      request<{ ok: boolean }>('PATCH', '/auth/update', data),
  },
  cars: {
    list: () => request<Car[]>('GET', '/cars'),
    available: () => request<Car[]>('GET', '/cars/available'),
    get: (id: number) => request<Car>('GET', `/cars/${id}`),
    create: (data: Partial<Car>) => request<Car>('POST', '/cars', data),
    update: (id: number, data: Partial<Car>) => request<Car>('PATCH', `/cars/${id}`, data),
    delete: (id: number) => request<{ ok: boolean }>('DELETE', `/cars/${id}`),
  },
  contracts: {
    list: () => request<Contract[]>('GET', '/contracts'),
    get: (id: number) => request<Contract>('GET', `/contracts/${id}`),
    create: (data: Partial<Contract>) => request<Contract>('POST', '/contracts', data),
    update: (id: number, data: Partial<Contract>) => request<Contract>('PATCH', `/contracts/${id}`, data),
    delete: (id: number) => request<{ ok: boolean }>('DELETE', `/contracts/${id}`),
    deleteAll: () => request<{ ok: boolean }>('DELETE', '/contracts'),
    stats: () => request<Stats>('GET', '/contracts/stats/summary'),
  },
  reports: {
    get: (from?: string, to?: string) => {
      const params = new URLSearchParams();
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      return request<ReportData>('GET', `/reports?${params}`);
    },
  },
  expenses: {
    list: () => request<Expense[]>('GET', '/expenses'),
    create: (data: Partial<Expense>) => request<Expense>('POST', '/expenses', data),
    update: (id: number, data: Partial<Expense>) => request<Expense>('PATCH', `/expenses/${id}`, data),
    delete: (id: number) => request<{ ok: boolean }>('DELETE', `/expenses/${id}`),
  },
  stamps: {
    get: () => request<CompanyStamp>('GET', '/stamps'),
    // Accepts a Base64 data URL (already converted by the caller via fileToBase64).
    // Stored directly in DB — no file-system dependency, works in all environments.
    replace: (base64Url: string, name?: string) =>
      request<CompanyStamp>('PATCH', '/stamps', { imageUrl: base64Url, name }),
  },
  upload: async (file: File): Promise<string> => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${BASE}/upload`, {
      method: 'POST',
      credentials: 'include',
      body: form,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'فشل الرفع' }));
      throw new Error((err as { error: string }).error);
    }
    const { url } = await res.json();
    return url;
  },
};

export interface Car {
  id: number;
  carNo: string;
  carModel: string;
  carType: string;
  carColor: string;
  chassisNo: string;
  annualNo: string;
  imageUrl: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contract {
  id: number;
  contractNo: string;
  status: string;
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
  carId: number | null;
  rentalDuration: string;
  rentalAmount: string;
  departureTime: string;
  returnTime: string;
  departureDate: string;
  returnDate: string;
  clientPhotoUrl: string | null;
  idFrontUrl: string | null;
  idBackUrl: string | null;
  residenceFrontUrl: string | null;
  residenceBackUrl: string | null;
  stampInstances: string | null; // JSON array of StampInstance
  createdAt: string;
  updatedAt: string;
}

export interface CompanyStamp {
  id: number;
  name: string;
  imageUrl: string;
  version: number;
  updatedAt: string;
}

export interface Expense {
  id: number;
  amount: string;
  notes: string;
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface Stats {
  totalCars: number;
  availableCars: number;
  rentedCars: number;
  activeContracts: number;
  totalRental: number;
}

export interface CarStat {
  carNo: string;
  carType: string;
  carModel: string;
  count: number;
  totalRental: number;
}

export interface ReportData {
  contracts: Contract[];
  expenses: Expense[];
  carStats: CarStat[];
  summary: {
    total: number;
    active: number;
    finished: number;
    cancelled: number;
    draft: number;
    rentedCars: number;
    availableCars: number;
    totalRental: number;
    totalExpenses: number;
    netProfit: number;
  };
}
