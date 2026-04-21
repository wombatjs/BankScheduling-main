import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock3, Mail, MapPin, NotebookPen, User } from 'lucide-react';
import { Appointment } from '../data/mockData';
import { appointmentApi } from '../lib/api';
import { badgeCancelled, badgeSuccess, button, buttonSecondary, card, errorBanner, page, pageTitle } from '../styles/shared';

const backLink = "inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-strong)] transition hover:text-[var(--brand)]";

const detailRow = "flex items-start gap-4 rounded-[22px] border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-4";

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

function AppointmentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadAppointment = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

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

        setAppointment(null);
        setLoadError(error instanceof Error ? error.message : 'Appointment details could not be loaded.');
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
  }, [id]);

  const handleCancel = async () => {
    if (!appointment || !window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    setActionError(null);
    setCancelling(true);

    try {
      const updatedAppointment = await appointmentApi.updateAppointment(appointment.id, { status: 'cancelled' });
      setAppointment(updatedAppointment);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not cancel the appointment.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className={page}>
        <div className={card}>Loading appointment details...</div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className={page}>
        {loadError && <div className={errorBanner}>{loadError}</div>}
        <div className={card + " mt-6 text-center"}>
          <h2 className="text-2xl font-bold text-[var(--ink-strong)]">Appointment not found</h2>
          <Link to="/appointments" className={button + " mt-6"}>
            Back to Appointments
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={page}>
      <Link to="/appointments" className={backLink}>
        <ArrowLeft size={18} />
        Back to Appointments
      </Link>

      {actionError && <div className={errorBanner + " mt-6"}>{actionError}</div>}

      <section className={card + " mt-6"}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">Appointment details</p>
            <h1 className={pageTitle + " mt-3"}>{appointment.type}</h1>
          </div>
          {getStatusBadge(appointment.status)}
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2">
          <div className={detailRow}>
            <User size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Customer</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.customerName}</p>
            </div>
          </div>

          <div className={detailRow}>
            <Mail size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Email</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.email}</p>
            </div>
          </div>

          <div className={detailRow}>
            <MapPin size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Branch</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.branch}</p>
            </div>
          </div>

          <div className={detailRow}>
            <Calendar size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Date</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.date}</p>
            </div>
          </div>

          <div className={detailRow}>
            <Clock3 size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Time</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">{appointment.time}</p>
            </div>
          </div>

          <div className={detailRow}>
            <NotebookPen size={18} className="mt-1 text-[var(--brand)]" />
            <div>
              <p className="text-sm font-semibold text-[var(--ink-strong)]">Additional notes</p>
              <p className="mt-1 text-sm leading-7 text-[var(--ink-soft)]">
                {appointment.notes ?? 'No additional notes were provided.'}
              </p>
            </div>
          </div>
        </div>

        {appointment.status !== 'cancelled' && (
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              onClick={handleCancel}
              className={buttonSecondary + " disabled:cursor-not-allowed disabled:opacity-70"}
              disabled={cancelling}
            >
              {cancelling ? 'Cancelling...' : 'Cancel Appointment'}
            </button>
            <button onClick={() => navigate('/appointments/create')} className={button}>
              Book Another Appointment
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

export default AppointmentDetail;
