import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays } from 'lucide-react';
import AppointmentCard from '../components/ui/AppointmentCard';
import { Appointment } from '../data/mockData';
import { appointmentApi } from '../lib/api';
import { button, card, errorBanner, page, pageTitle } from '../styles/shared';

function AppointmentList() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadAppointments = async () => {
      try {
        const data = await appointmentApi.getAppointments();
        if (!isMounted) {
          return;
        }

        setAppointments(data);
        setLoadError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setAppointments([]);
        setLoadError(error instanceof Error ? error.message : 'Appointments could not be loaded.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadAppointments();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className={page}>
      <section className="flex flex-col gap-5 rounded-[32px] border border-[var(--line)] bg-[color:var(--surface-elevated)] p-6 shadow-[var(--shadow-card)] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">Appointments</p>
          <h1 className={pageTitle + " mt-3"}>Upcoming banking visits</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--ink-soft)]">
            Review booked appointments, open the full details, or reserve another branch visit.
          </p>
        </div>

        <Link to="/appointments/create" className={button}>
          Book Appointment
          <ArrowRight size={18} />
        </Link>
      </section>

      {loadError && <div className={errorBanner + " mt-6"}>{loadError}</div>}

      {loading ? (
        <div className={card + " mt-6"}>
          <p className="text-base text-[var(--ink-soft)]">Loading appointments...</p>
        </div>
      ) : appointments.length === 0 ? (
        <div className={card + " mt-6 text-center"}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[rgba(0,102,60,0.1)] text-[var(--brand)]">
            <CalendarDays size={28} />
          </div>
          <h2 className="mt-5 text-2xl font-bold text-[var(--ink-strong)]">No appointments booked yet</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[var(--ink-soft)]">
            Once a customer reserves a topic, branch, and time slot, their appointment will appear here.
          </p>
          <Link to="/appointments/create" className={button + " mt-6"}>
            Reserve the first appointment
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          {appointments.map((appointment) => (
            <AppointmentCard key={appointment.id} appointment={appointment} />
          ))}
        </div>
      )}
    </div>
  );
}

export default AppointmentList;
