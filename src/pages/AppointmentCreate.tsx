import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, CalendarDays, Clock3, Mail, NotebookPen, UserRound } from 'lucide-react';
import { AppointmentType, Branch, BranchBusinessHours } from '../data/mockData';
import { appointmentApi } from '../lib/api';
import { button, buttonSecondary, card, errorBanner, helperText, input, label, page, pageTitle } from '../styles/shared';

const sectionCard = card + ' space-y-6';
const formGroup = 'space-y-2';
const select = input;
const textarea = input + ' min-h-28 resize-none';
const slotGrid = 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4';
const slotBase = 'min-h-14 rounded-[20px] border px-4 py-3 text-sm font-semibold transition';
const slotSelectable = slotBase + ' border-sky-500 bg-white text-sky-700 hover:bg-sky-50';
const slotSelected = slotBase + ' border-transparent bg-[var(--brand)] text-white shadow-[var(--shadow-button)]';
const slotUnavailable = slotBase + ' cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400';

const dayKeys = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function formatTimeLabel(time: string) {
  const [hours, minutes] = time.split(':').map(Number);
  const normalizedHours = hours % 12 || 12;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${String(normalizedHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

function buildDailySlots(date: string, branchHours: BranchBusinessHours[]) {
  if (!date) {
    return [];
  }

  const [year, month, day] = date.split('-').map(Number);
  const selectedDate = new Date(year, month - 1, day);
  const dayKey = dayKeys[selectedDate.getDay()];
  const dayHours = branchHours.find((entry) => entry.dayOfWeek === dayKey);

  if (!dayHours || dayHours.closed || !dayHours.openTime || !dayHours.closeTime) {
    return [];
  }

  const slots: string[] = [];
  let [hour, minute] = dayHours.openTime.split(':').map(Number);
  const [closeHour, closeMinute] = dayHours.closeTime.split(':').map(Number);
  const closeTotalMinutes = closeHour * 60 + closeMinute;

  while ((hour * 60) + minute + 30 <= closeTotalMinutes) {
    const label = formatTimeLabel(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    slots.push(label);

    minute += 30;
    if (minute >= 60) {
      hour += 1;
      minute -= 60;
    }
  }

  return slots;
}

function AppointmentCreate() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    typeId: '',
    branchId: '',
    date: '',
    time: '',
    customerName: '',
    email: '',
    notes: ''
  });
  const [availableTypes, setAvailableTypes] = useState<AppointmentType[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchHours, setBranchHours] = useState<BranchBusinessHours[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingInitialData, setLoadingInitialData] = useState(true);
  const [loadingHours, setLoadingHours] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const [types, branchList] = await Promise.all([
          appointmentApi.getAppointmentTypes(),
          appointmentApi.getBranches(),
        ]);

        if (!isMounted) {
          return;
        }

        setAvailableTypes(types);
        setBranches(branchList);
        setLoadError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setAvailableTypes([]);
        setBranches([]);
        setLoadError(error instanceof Error ? error.message : 'The booking form could not be loaded.');
      } finally {
        if (isMounted) {
          setLoadingInitialData(false);
        }
      }
    };

    void loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!formData.typeId) {
      setFormData((current) => ({
        ...current,
        branchId: '',
        date: '',
        time: ''
      }));
      setBranchHours([]);
      setAvailableSlots([]);
      setAvailabilityError(null);
      return;
    }

    setFormData((current) => {
      if (!current.branchId) {
        return current;
      }

      const currentBranch = branches.find((branch) => branch.id === current.branchId);
      if (currentBranch?.supportedTopicIds.includes(current.typeId)) {
        return current;
      }

      return {
        ...current,
        branchId: '',
        date: '',
        time: ''
      };
    });
    setBranchHours([]);
    setAvailableSlots([]);
    setAvailabilityError(null);
  }, [branches, formData.typeId]);

  useEffect(() => {
    if (!formData.branchId) {
      setBranchHours([]);
      setAvailableSlots([]);
      setAvailabilityError(null);
      return;
    }

    let isMounted = true;

    const loadHours = async () => {
      setLoadingHours(true);

      try {
        const hours = await appointmentApi.getBranchHours(formData.branchId);
        if (!isMounted) {
          return;
        }

        setBranchHours(hours);
        setAvailabilityError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setBranchHours([]);
        setAvailabilityError(error instanceof Error ? error.message : 'Branch schedule could not be loaded.');
      } finally {
        if (isMounted) {
          setLoadingHours(false);
        }
      }
    };

    void loadHours();

    return () => {
      isMounted = false;
    };
  }, [formData.branchId]);

  useEffect(() => {
    if (!formData.branchId || !formData.date) {
      setAvailableSlots([]);
      setAvailabilityError(null);
      setFormData((current) => ({
        ...current,
        time: ''
      }));
      return;
    }

    let isMounted = true;

    const loadSlots = async () => {
      setLoadingSlots(true);

      try {
        const slots = await appointmentApi.getAvailableSlots(formData.branchId, formData.date);
        if (!isMounted) {
          return;
        }

        setAvailableSlots(slots);
        setAvailabilityError(null);
        setFormData((current) =>
          current.time && !slots.includes(current.time)
            ? { ...current, time: '' }
            : current
        );
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setAvailableSlots([]);
        setFormData((current) => ({ ...current, time: '' }));
        setAvailabilityError(error instanceof Error ? error.message : 'Available time slots could not be loaded.');
      } finally {
        if (isMounted) {
          setLoadingSlots(false);
        }
      }
    };

    void loadSlots();

    return () => {
      isMounted = false;
    };
  }, [formData.branchId, formData.date]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      const appointment = await appointmentApi.createAppointment({
        customerName: formData.customerName,
        email: formData.email,
        typeId: formData.typeId,
        branchId: formData.branchId,
        date: formData.date,
        time: formData.time,
        notes: formData.notes
      });

      navigate(`/appointments/${appointment.id}/confirmation`, {
        state: { appointment }
      });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not book the appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value
    }));
  };

  const today = new Date().toISOString().split('T')[0];
  const selectedTopic = availableTypes.find((type) => type.id === formData.typeId);
  const selectedBranch = branches.find((branch) => branch.id === formData.branchId);
  const canSelectBranch = !!formData.typeId && !loadingInitialData;
  const canSelectDate = !!selectedBranch && selectedBranch.supportedTopicIds.includes(formData.typeId);
  const dailySlots = useMemo(() => buildDailySlots(formData.date, branchHours), [branchHours, formData.date]);
  const hasVisibleSlots = dailySlots.length > 0;

  return (
    <div className={page}>
      <section className="rounded-[32px] border border-[var(--line)] bg-[color:var(--surface-elevated)] p-6 shadow-[var(--shadow-card)]">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">Reserve appointment</p>
        <h1 className={pageTitle + ' mt-3'}>Choose a topic, branch, and time that works.</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--ink-soft)]">
          The booking flow follows the branch availability rules in the backend, so only supported
          branches and open 30-minute slots are shown.
        </p>
      </section>

      {loadError && <div className={errorBanner + ' mt-6'}>{loadError}</div>}
      {availabilityError && <div className={errorBanner + ' mt-6'}>{availabilityError}</div>}
      {submitError && <div className={errorBanner + ' mt-6'}>{submitError}</div>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        <section className={sectionCard}>
          <div className="flex items-center gap-3 text-[var(--brand-strong)]">
            <CalendarDays size={20} />
            <h2 className="text-xl font-bold">1. Appointment topic</h2>
          </div>

          <div className={formGroup}>
            <label htmlFor="typeId" className={label}>
              Reason for appointment
            </label>
            <select
              id="typeId"
              name="typeId"
              value={formData.typeId}
              onChange={handleChange}
              className={select}
              disabled={loadingInitialData || submitting}
              required
            >
              <option value="">
                {loadingInitialData ? 'Loading topics...' : 'Select a topic'}
              </option>
              {availableTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            <p className={helperText}>
              {selectedTopic
                ? `${selectedTopic.description} Standard appointment length: ${selectedTopic.duration} minutes.`
                : 'The selected topic controls which branches are eligible for booking.'}
            </p>
          </div>
        </section>

        <section className={sectionCard}>
          <div className="flex items-center gap-3 text-[var(--brand-strong)]">
            <Building2 size={20} />
            <h2 className="text-xl font-bold">2. Branch and date</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className={formGroup}>
              <label htmlFor="branchId" className={label}>
                Branch
              </label>
              <select
                id="branchId"
                name="branchId"
                value={formData.branchId}
                onChange={handleChange}
                className={select}
                disabled={!canSelectBranch || submitting}
                required
              >
                <option value="">
                  {loadingInitialData ? 'Loading branches...' : 'Select a branch'}
                </option>
                {branches.map((branch) => {
                  const supported = formData.typeId ? branch.supportedTopicIds.includes(formData.typeId) : false;

                  return (
                    <option key={branch.id} value={branch.id} disabled={!!formData.typeId && !supported}>
                      {branch.name}{formData.typeId && !supported ? ' (Unavailable for this topic)' : ''}
                    </option>
                  );
                })}
              </select>
              <p className={helperText}>
                {selectedBranch
                  ? `${selectedBranch.address} | ${selectedBranch.phone}`
                  : 'Branches that do not support the selected topic stay visible but unavailable.'}
              </p>
            </div>

            <div className={formGroup}>
              <label htmlFor="date" className={label}>
                Appointment date
              </label>
              <input
                type="date"
                id="date"
                name="date"
                value={formData.date}
                onChange={handleChange}
                min={today}
                className={input}
                disabled={!canSelectDate || submitting}
                required
              />
              <p className={helperText}>
                Pick a date after choosing a supported branch so live slot availability can be calculated.
              </p>
            </div>
          </div>
        </section>

        <section className={sectionCard}>
          <div className="flex items-center gap-3 text-[var(--brand-strong)]">
            <Clock3 size={20} />
            <h2 className="text-xl font-bold">3. Available time slots</h2>
          </div>

          <div className={formGroup}>
            <label className={label}>Available time</label>
            {loadingHours || loadingSlots ? (
              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-5 text-sm text-[var(--ink-soft)]">
                Loading live slot availability...
              </div>
            ) : hasVisibleSlots ? (
              <div className={slotGrid}>
                {dailySlots.map((slot) => {
                  const isAvailable = availableSlots.includes(slot);
                  const isSelected = formData.time === slot;

                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => isAvailable && setFormData((current) => ({ ...current, time: slot }))}
                      disabled={!isAvailable || submitting}
                      className={isSelected ? slotSelected : isAvailable ? slotSelectable : slotUnavailable}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface-muted)] px-4 py-5 text-sm text-[var(--ink-soft)]">
                {formData.branchId && formData.date
                  ? 'This branch is closed or has no appointment window on the selected date.'
                  : 'Select a branch and date to load real-time availability from the backend.'}
              </div>
            )}
            <p className={helperText}>
              {formData.branchId && formData.date
                ? availabilityError
                  ? 'Live slot availability could not be loaded right now. Please make sure the backend is running, then refresh.'
                  : availableSlots.length > 0
                    ? `${availableSlots.length} open time slot${availableSlots.length === 1 ? '' : 's'} available for this branch and date.`
                    : 'Grey slots are unavailable. Select any outlined slot to continue.'
                : 'Selectable slots use a blue outline, selected slots turn green, and unavailable slots are greyed out.'}
            </p>
          </div>
        </section>

        <section className={sectionCard}>
          <div className="flex items-center gap-3 text-[var(--brand-strong)]">
            <UserRound size={20} />
            <h2 className="text-xl font-bold">4. Customer details</h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className={formGroup}>
              <label htmlFor="customerName" className={label}>
                Full name
              </label>
              <input
                type="text"
                id="customerName"
                name="customerName"
                value={formData.customerName}
                onChange={handleChange}
                className={input}
                disabled={submitting}
                required
              />
            </div>

            <div className={formGroup}>
              <label htmlFor="email" className={label}>
                Email address
              </label>
              <div className="relative">
                <Mail size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand)]" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={input + ' pl-11'}
                  disabled={submitting}
                  required
                />
              </div>
            </div>
          </div>

          <div className={formGroup}>
            <label htmlFor="notes" className={label}>
              Additional details (optional)
            </label>
            <div className="relative">
              <NotebookPen size={18} className="pointer-events-none absolute left-4 top-4 text-[var(--brand)]" />
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                className={textarea + ' pl-11'}
                placeholder="Add any context you want the branch representative to see."
                disabled={submitting}
              />
            </div>
          </div>
        </section>

        <section className={card + ' flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'}>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[var(--brand-strong)]">Confirmation</p>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-[var(--ink-soft)]">
              Submitting this form immediately reserves the selected branch/date/time in the database.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              className={button + ' disabled:cursor-not-allowed disabled:opacity-70'}
              disabled={loadingInitialData || loadingHours || loadingSlots || submitting || !formData.time || !!availabilityError}
            >
              {submitting ? 'Booking...' : 'Confirm Appointment'}
              {!submitting && <ArrowRight size={18} />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className={buttonSecondary}
              disabled={submitting}
            >
              Cancel
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}

export default AppointmentCreate;
