import { Calendar, Clock3, Mail, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Appointment } from '../../data/mockData';
import { badgeCancelled, badgeSuccess, buttonGhost, card } from '../../styles/shared';

interface AppointmentCardProps {
  appointment: Appointment;
}

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'confirmed':
      return <span className={badgeSuccess}>Confirmed</span>;
    case 'cancelled':
      return <span className={badgeCancelled}>Cancelled</span>;
    default:
      return null;
  }
};

function AppointmentCard({ appointment }: AppointmentCardProps) {
  return (
    <article className={card}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--brand-strong)]">Topic</p>
          <h3 className="mt-2 text-2xl font-bold text-[var(--ink-strong)]">{appointment.type}</h3>
        </div>
        {getStatusBadge(appointment.status)}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex items-center gap-3 text-sm text-[var(--ink-soft)]">
          <MapPin size={16} className="text-[var(--brand)]" />
          {appointment.branch}
        </div>
        <div className="flex items-center gap-3 text-sm text-[var(--ink-soft)]">
          <Calendar size={16} className="text-[var(--brand)]" />
          {appointment.date}
        </div>
        <div className="flex items-center gap-3 text-sm text-[var(--ink-soft)]">
          <Clock3 size={16} className="text-[var(--brand)]" />
          {appointment.time}
        </div>
        <div className="flex items-center gap-3 text-sm text-[var(--ink-soft)]">
          <Mail size={16} className="text-[var(--brand)]" />
          {appointment.email}
        </div>
      </div>

      {appointment.notes && (
        <p className="mt-5 rounded-[22px] bg-[var(--surface-muted)] px-4 py-3 text-sm leading-7 text-[var(--ink-soft)]">
          {appointment.notes}
        </p>
      )}

      <div className="mt-6 border-t border-[var(--line)] pt-5">
        <Link to={`/appointments/${appointment.id}`} className={buttonGhost}>
          View Appointment
        </Link>
      </div>
    </article>
  );
}

export default AppointmentCard;
