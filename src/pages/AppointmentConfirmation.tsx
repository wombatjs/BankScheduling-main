import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock3, Mail, MapPin, NotebookPen, User } from 'lucide-react';
import { Appointment } from '../data/mockData';
import { appointmentApi } from '../lib/api';
import { badgeSuccess, button, buttonSecondary, card, errorBanner, page, pageTitle } from '../styles/shared';

type ConfirmationState = {
  appointment?: Appointment;
};

const summaryRow = "flex items-start gap-4 rounded-[22px] border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-4";

function AppointmentConfirmation() {
  const location = useLocation();
  const { id } = useParams<{ id: string }>();
  const [appointment, setAppointment] = useState<Appointment | null>(
    (location.state as ConfirmationState | null)?.appointment ?? null
  );
  const [loading, setLoading] = useState(appointment === null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (appointment || !id) {
      return;
    }

    let isMounted = true;

    const loadAppointment = async () => {
      try {
        const data = await appointmentApi.getAppointment(id);
        if (!isMounted) {
          return;
        }

        setAppointment(data);
        setLoadError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setLoadError(error instanceof Error ? error.message : 'Confirmation details could not be loaded.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadAppointment();

    return () => {
      isMounted = false;
    };
  }, [appointment, id]);

  if (loading) {
    return (
      <div className={page}>
        <div className={card}>Loading confirmation...</div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className={page}>
        {loadError && <div className={errorBanner}>{loadError}</div>}
        <div className={card + " mt-6 text-center"}>
          <h1 className="text-3xl font-bold text-[var(--ink-strong)]">Confirmation unavailable</h1>
          <Link to="/" className={button + " mt-6"}>
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={page}>
      <section className="rounded-[36px] border border-[rgba(255,255,255,0.3)] bg-[linear-gradient(145deg,rgba(1,77,51,0.98),rgba(0,120,75,0.92))] p-8 text-white shadow-[0_30px_80px_rgba(1,77,51,0.2)]">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold uppercase tracking-[0.18em] text-white/90">
          <CheckCircle2 size={18} />
          Appointment confirmed
        </div>
        <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">Your branch visit is reserved.</h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-white/82">
          The selected 30-minute slot is now unavailable to other customers. Keep this confirmation
          handy for your upcoming appointment.
        </p>
      </section>

      <section className={card + " mt-8"}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">Confirmation summary</p>
            <h2 className={pageTitle + " mt-3"}>{appointment.type}</h2>
          </div>
          <span className={badgeSuccess}>Confirmed</span>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2">
          <div className={summaryRow}>
            <User size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Customer</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.customerName}</p>
            </div>
          </div>

          <div className={summaryRow}>
            <Mail size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Email</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.email}</p>
            </div>
          </div>

          <div className={summaryRow}>
            <MapPin size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Branch</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.branch}</p>
            </div>
          </div>

          <div className={summaryRow}>
            <Calendar size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Date</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.date}</p>
            </div>
          </div>

          <div className={summaryRow}>
            <Clock3 size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Time</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.time}</p>
            </div>
          </div>

          <div className={summaryRow}>
            <NotebookPen size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Notes</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">
                {appointment.notes ?? 'No additional notes were included.'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/" className={button}>
            Back to home
          </Link>
          <Link to="/appointments/create" className={buttonSecondary}>
            Book another appointment
          </Link>
        </div>
      </section>
    </div>
  );
}

export default AppointmentConfirmation;
