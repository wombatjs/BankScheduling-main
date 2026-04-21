import type { Appointment, AppointmentStatus, AppointmentType, Branch, BranchBusinessHours } from '../data/mockData';

type ApiAppointment = {
  id: number;
  typeId: number;
  branchId: number;
  type: string;
  branch: string;
  date: string;
  time: string;
  status: string;
  customerName: string;
  email: string;
  notes?: string | null;
};

type ApiBranch = {
  id: number;
  name: string;
  address: string;
  phone: string;
  supportedTopicIds?: number[];
};

type ApiBranchBusinessHours = {
  dayOfWeek: string;
  closed: boolean;
  openTime: string | null;
  closeTime: string | null;
};

type ApiAppointmentType = {
  id: number;
  name: string;
  duration: number;
  description: string;
};

type ApiErrorResponse = {
  message?: string;
};

type AppointmentMutationInput = {
  typeId?: string;
  branchId?: string;
  date?: string;
  time?: string;
  status?: AppointmentStatus;
  customerName?: string;
  email?: string;
  notes?: string;
};

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

const buildUrl = (path: string) => `${apiBaseUrl}${path}`;

const normalizeStatus = (status: string): AppointmentStatus => {
  switch (status.toLowerCase()) {
    case 'cancelled':
      return 'cancelled';
    default:
      return 'confirmed';
  }
};

const normalizeAppointment = (appointment: ApiAppointment): Appointment => ({
  id: String(appointment.id),
  typeId: String(appointment.typeId),
  branchId: String(appointment.branchId),
  type: appointment.type,
  branch: appointment.branch,
  date: appointment.date,
  time: appointment.time,
  status: normalizeStatus(appointment.status),
  customerName: appointment.customerName,
  email: appointment.email,
  notes: appointment.notes ?? undefined,
});

const normalizeBranch = (branch: ApiBranch): Branch => ({
  id: String(branch.id),
  name: branch.name,
  address: branch.address,
  phone: branch.phone,
  supportedTopicIds: (branch.supportedTopicIds ?? []).map((topicId) => String(topicId)),
});

const normalizeBranchBusinessHours = (businessHours: ApiBranchBusinessHours): BranchBusinessHours => ({
  dayOfWeek: businessHours.dayOfWeek,
  closed: businessHours.closed,
  openTime: businessHours.openTime,
  closeTime: businessHours.closeTime,
});

const normalizeAppointmentType = (type: ApiAppointmentType): AppointmentType => ({
  id: String(type.id),
  name: type.name,
  duration: type.duration,
  description: type.description,
});

const serializeAppointmentMutation = (input: AppointmentMutationInput) => {
  const payload: Record<string, number | string | null> = {};

  if (input.typeId !== undefined) {
    payload.typeId = Number(input.typeId);
  }

  if (input.branchId !== undefined) {
    payload.branchId = Number(input.branchId);
  }

  if (input.date !== undefined) {
    payload.date = input.date;
  }

  if (input.time !== undefined) {
    payload.time = input.time;
  }

  if (input.status !== undefined) {
    payload.status = input.status.toUpperCase();
  }

  if (input.customerName !== undefined) {
    payload.customerName = input.customerName.trim();
  }

  if (input.email !== undefined) {
    payload.email = input.email.trim();
  }

  if (input.notes !== undefined) {
    payload.notes = input.notes.trim() ? input.notes.trim() : null;
  }

  return payload;
};

async function getErrorMessage(response: Response): Promise<string> {
  const contentType = response.headers.get('content-type') ?? '';

  if (contentType.includes('application/json')) {
    const errorBody = await response.json().catch(() => null) as ApiErrorResponse | null;
    if (errorBody?.message) {
      return errorBody.message;
    }
  }

  const text = await response.text().catch(() => '');
  return text || `Request failed with status ${response.status}`;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }

  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(buildUrl(path), {
    ...init,
    headers,
  });

  if (!response.ok) {
    throw new Error(await getErrorMessage(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const appointmentApi = {
  async getAppointments() {
    const appointments = await requestJson<ApiAppointment[]>('/api/appointments');
    return appointments.map(normalizeAppointment);
  },

  async getAppointment(id: string) {
    const appointment = await requestJson<ApiAppointment>(`/api/appointments/${id}`);
    return normalizeAppointment(appointment);
  },

  async getAvailableSlots(branchId: string, date: string) {
    const params = new URLSearchParams({ branchId, date });
    return requestJson<string[]>(`/api/appointments/available-slots?${params.toString()}`);
  },

  async createAppointment(
    input: Required<Pick<AppointmentMutationInput, 'typeId' | 'branchId' | 'date' | 'time' | 'customerName' | 'email'>> & AppointmentMutationInput
  ) {
    const appointment = await requestJson<ApiAppointment>('/api/appointments', {
      method: 'POST',
      body: JSON.stringify(serializeAppointmentMutation(input)),
    });

    return normalizeAppointment(appointment);
  },

  async updateAppointment(id: string, input: AppointmentMutationInput) {
    const appointment = await requestJson<ApiAppointment>(`/api/appointments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(serializeAppointmentMutation(input)),
    });

    return normalizeAppointment(appointment);
  },

  async getBranches(topicId?: string) {
    const suffix = topicId ? `?${new URLSearchParams({ topicId }).toString()}` : '';
    const branchList = await requestJson<ApiBranch[]>(`/api/branches${suffix}`);
    return branchList.map(normalizeBranch);
  },

  async updateBranchTopics(branchId: string, supportedTopicIds: string[]) {
    const branch = await requestJson<ApiBranch>(`/api/branches/${branchId}/topics`, {
      method: 'PUT',
      body: JSON.stringify(supportedTopicIds.map((topicId) => Number(topicId))),
    });

    return normalizeBranch(branch);
  },

  async getBranchHours(branchId: string) {
    const branchHours = await requestJson<ApiBranchBusinessHours[]>(`/api/branches/${branchId}/hours`);
    return branchHours.map(normalizeBranchBusinessHours);
  },

  async updateBranchHours(branchId: string, branchHours: BranchBusinessHours[]) {
    const updatedHours = await requestJson<ApiBranchBusinessHours[]>(`/api/branches/${branchId}/hours`, {
      method: 'PUT',
      body: JSON.stringify(branchHours),
    });

    return updatedHours.map(normalizeBranchBusinessHours);
  },

  async getAppointmentTypes() {
    const types = await requestJson<ApiAppointmentType[]>('/api/appointment-types');
    return types.map(normalizeAppointmentType);
  },
};
