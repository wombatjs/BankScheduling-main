export type AppointmentStatus = 'confirmed' | 'cancelled';

export interface Appointment {
  id: string;
  typeId: string;
  branchId: string;
  type: string;
  branch: string;
  date: string;
  time: string;
  status: AppointmentStatus;
  customerName: string;
  email: string;
  notes?: string;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  supportedTopicIds: string[];
}

export interface AppointmentType {
  id: string;
  name: string;
  duration: number;
  description: string;
}

export interface BranchBusinessHours {
  dayOfWeek: string;
  closed: boolean;
  openTime: string | null;
  closeTime: string | null;
}
