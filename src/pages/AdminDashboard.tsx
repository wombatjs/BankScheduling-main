import { useEffect, useMemo, useState } from 'react';
import { Building2, CalendarRange, Clock3, LogOut, Save, Settings2, Shapes } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Appointment, AppointmentType, Branch, BranchBusinessHours } from '../data/mockData';
import { logoutAdmin } from '../lib/adminAuth';
import { appointmentApi } from '../lib/api';
import { button, buttonGhost, buttonSecondary, card, errorBanner, helperText, infoBanner, input, label, page, pageTitle } from '../styles/shared';

const days = [
  { key: 'MONDAY', label: 'Monday' },
  { key: 'TUESDAY', label: 'Tuesday' },
  { key: 'WEDNESDAY', label: 'Wednesday' },
  { key: 'THURSDAY', label: 'Thursday' },
  { key: 'FRIDAY', label: 'Friday' },
  { key: 'SATURDAY', label: 'Saturday' },
  { key: 'SUNDAY', label: 'Sunday' },
];

const tabButton = 'inline-flex items-center justify-center rounded-full border px-5 py-3 text-sm font-semibold transition';
const activeTabButton = tabButton + ' border-[var(--brand)] bg-[var(--brand)] text-white shadow-[var(--shadow-button)]';
const inactiveTabButton = tabButton + ' border-[var(--line-strong)] bg-white text-[var(--ink-strong)] hover:border-[var(--brand-soft)] hover:text-[var(--brand-strong)]';

type AdminTab = 'appointments' | 'hours' | 'types';

function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('appointments');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [appointmentTypes, setAppointmentTypes] = useState<AppointmentType[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [branchHours, setBranchHours] = useState<BranchBusinessHours[]>([]);
  const [branchTopicIds, setBranchTopicIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingHours, setLoadingHours] = useState(false);
  const [savingHours, setSavingHours] = useState(false);
  const [savingTopics, setSavingTopics] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hoursError, setHoursError] = useState<string | null>(null);
  const [hoursNotice, setHoursNotice] = useState<string | null>(null);
  const [topicError, setTopicError] = useState<string | null>(null);
  const [topicNotice, setTopicNotice] = useState<string | null>(null);

  const selectedBranch = useMemo(
    () => branches.find((branch) => branch.id === selectedBranchId) ?? null,
    [branches, selectedBranchId]
  );

  const loadBranchHours = async (branchId: string) => {
    setLoadingHours(true);
    setHoursError(null);

    try {
      const hours = await appointmentApi.getBranchHours(branchId);
      setBranchHours(hours);
      setHoursNotice(null);
    } catch (error) {
      setBranchHours([]);
      setHoursError(error instanceof Error ? error.message : 'Branch hours could not be loaded.');
    } finally {
      setLoadingHours(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        const [appointmentList, branchList, typeList] = await Promise.all([
          appointmentApi.getAppointments(),
          appointmentApi.getBranches(),
          appointmentApi.getAppointmentTypes(),
        ]);

        if (!isMounted) {
          return;
        }

        setAppointments(appointmentList);
        setBranches(branchList);
        setAppointmentTypes(typeList);
        setSelectedBranchId(branchList[0]?.id ?? '');
        setLoadError(null);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        setLoadError(error instanceof Error ? error.message : 'Admin dashboard could not be loaded.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedBranch) {
      setBranchTopicIds([]);
      setBranchHours([]);
      return;
    }

    setBranchTopicIds(selectedBranch.supportedTopicIds);
    void loadBranchHours(selectedBranch.id);
  }, [selectedBranch]);

  const handleHoursChange = (dayOfWeek: string, field: 'closed' | 'openTime' | 'closeTime', value: string | boolean) => {
    setBranchHours((current) =>
      current.map((entry) => {
        if (entry.dayOfWeek !== dayOfWeek) {
          return entry;
        }

        if (field === 'closed') {
          const closed = value === true;

          return {
            ...entry,
            closed,
            openTime: closed ? null : entry.openTime ?? '09:00',
            closeTime: closed ? null : entry.closeTime ?? '17:00',
          };
        }

        return {
          ...entry,
          [field]: String(value),
        };
      })
    );
  };

  const handleTopicToggle = (topicId: string) => {
    setBranchTopicIds((current) =>
      current.includes(topicId)
        ? current.filter((id) => id !== topicId)
        : [...current, topicId]
    );
  };

  const handleSaveHours = async () => {
    if (!selectedBranchId) {
      return;
    }

    setSavingHours(true);
    setHoursError(null);

    try {
      const updatedHours = await appointmentApi.updateBranchHours(selectedBranchId, branchHours);
      setBranchHours(updatedHours);
      setHoursNotice('Branch hours updated successfully.');
    } catch (error) {
      setHoursError(error instanceof Error ? error.message : 'Branch hours could not be saved.');
    } finally {
      setSavingHours(false);
    }
  };

  const handleSaveTopics = async () => {
    if (!selectedBranchId) {
      return;
    }

    setSavingTopics(true);
    setTopicError(null);

    try {
      const updatedBranch = await appointmentApi.updateBranchTopics(selectedBranchId, branchTopicIds);
      setBranches((current) =>
        current.map((branch) => (branch.id === updatedBranch.id ? updatedBranch : branch))
      );
      setBranchTopicIds(updatedBranch.supportedTopicIds);
      setTopicNotice('Appointment type availability updated successfully.');
    } catch (error) {
      setTopicError(error instanceof Error ? error.message : 'Appointment type availability could not be saved.');
    } finally {
      setSavingTopics(false);
    }
  };

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const renderBranchSelector = () => (
    <div className="mt-6 rounded-[24px] border border-[var(--line)] bg-[var(--surface-muted)] p-5">
      <label htmlFor="admin-branch" className={label}>
        Select branch
      </label>
      <div className="relative">
        <Building2 size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand)]" />
        <select
          id="admin-branch"
          value={selectedBranchId}
          onChange={(event) => setSelectedBranchId(event.target.value)}
          className={input + ' pl-11'}
        >
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
      </div>
      {selectedBranch && (
        <p className={helperText + ' mt-3'}>
          {selectedBranch.address} | {selectedBranch.phone}
        </p>
      )}
    </div>
  );

  return (
    <div className={page}>
      <section className="rounded-[32px] border border-[var(--line)] bg-[color:var(--surface-elevated)] p-6 shadow-[var(--shadow-card)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--brand-strong)]">Admin dashboard</p>
            <h1 className={pageTitle + ' mt-3'}>Appointments and branch operating hours</h1>
            <p className="mt-3 max-w-3xl text-base leading-7 text-[var(--ink-soft)]">
              Review all booked appointments and maintain each branch's weekly hours so customer
              availability stays accurate.
            </p>
          </div>

          <button type="button" onClick={handleLogout} className={buttonGhost}>
            <LogOut size={18} />
            Log out
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            className={activeTab === 'appointments' ? activeTabButton : inactiveTabButton}
            onClick={() => setActiveTab('appointments')}
          >
            Appointments
          </button>
          <button
            type="button"
            className={activeTab === 'hours' ? activeTabButton : inactiveTabButton}
            onClick={() => setActiveTab('hours')}
          >
            Branch Hours
          </button>
          <button
            type="button"
            className={activeTab === 'types' ? activeTabButton : inactiveTabButton}
            onClick={() => setActiveTab('types')}
          >
            Appointment Types
          </button>
        </div>
      </section>

      {loadError && <div className={errorBanner + ' mt-6'}>{loadError}</div>}

      {loading ? (
        <div className={card + ' mt-6'}>Loading admin dashboard...</div>
      ) : (
        <>
          {activeTab === 'appointments' && (
            <section className={card + ' mt-6'}>
              <div className="flex items-center gap-3 text-[var(--brand-strong)]">
                <CalendarRange size={20} />
                <h2 className="text-xl font-bold">Registered appointments</h2>
              </div>

              <p className={helperText + ' mt-3'}>
                All confirmed and cancelled appointments currently recorded in the system.
              </p>

              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full border-separate border-spacing-y-3">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                      <th className="px-3">Customer</th>
                      <th className="px-3">Email</th>
                      <th className="px-3">Topic</th>
                      <th className="px-3">Branch</th>
                      <th className="px-3">Date</th>
                      <th className="px-3">Time</th>
                      <th className="px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="rounded-[20px] bg-[var(--surface-muted)] px-4 py-6 text-center text-sm text-[var(--ink-soft)]">
                          No appointments have been registered yet.
                        </td>
                      </tr>
                    ) : (
                      appointments.map((appointment) => (
                        <tr key={appointment.id} className="rounded-[22px] bg-[var(--surface-muted)] text-sm text-[var(--ink-strong)]">
                          <td className="rounded-l-[20px] px-3 py-4">{appointment.customerName}</td>
                          <td className="px-3 py-4">{appointment.email}</td>
                          <td className="px-3 py-4">{appointment.type}</td>
                          <td className="px-3 py-4">{appointment.branch}</td>
                          <td className="px-3 py-4">{appointment.date}</td>
                          <td className="px-3 py-4">{appointment.time}</td>
                          <td className="rounded-r-[20px] px-3 py-4 uppercase">{appointment.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === 'hours' && (
            <section className={card + ' mt-6'}>
              <div className="flex items-center gap-3 text-[var(--brand-strong)]">
                <Settings2 size={20} />
                <h2 className="text-xl font-bold">Branch hours</h2>
              </div>

              <p className={helperText + ' mt-3'}>
                Update each day of the week to control which 30-minute appointment slots can be booked.
              </p>

              {renderBranchSelector()}

              {hoursError && <div className={errorBanner + ' mt-5'}>{hoursError}</div>}
              {hoursNotice && <div className={infoBanner + ' mt-5'}>{hoursNotice}</div>}

              <div className="mt-6 space-y-3">
                {loadingHours ? (
                  <div className="rounded-[20px] bg-[var(--surface-muted)] px-4 py-5 text-sm text-[var(--ink-soft)]">
                    Loading branch hours...
                  </div>
                ) : (
                  branchHours.map((entry) => {
                    const meta = days.find((day) => day.key === entry.dayOfWeek);
                    return (
                      <div key={entry.dayOfWeek} className="rounded-[22px] border border-[var(--line)] bg-[var(--surface-muted)] p-4">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                          <div>
                            <p className="text-sm font-semibold text-[var(--ink-strong)]">{meta?.label ?? entry.dayOfWeek}</p>
                            <p className="mt-1 text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                              {entry.closed ? 'Closed' : 'Open'}
                            </p>
                          </div>

                          <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink-strong)]">
                            <input
                              type="checkbox"
                              checked={entry.closed}
                              onChange={(event) => handleHoursChange(entry.dayOfWeek, 'closed', event.target.checked)}
                              className="h-4 w-4 rounded border-[var(--line-strong)] text-[var(--brand)] focus:ring-[var(--brand)]"
                            />
                            Closed
                          </label>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <label className={label}>Open time</label>
                            <div className="relative">
                              <Clock3 size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand)]" />
                              <input
                                type="time"
                                value={entry.openTime ?? ''}
                                onChange={(event) => handleHoursChange(entry.dayOfWeek, 'openTime', event.target.value)}
                                className={input + ' pl-11'}
                                disabled={entry.closed}
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className={label}>Close time</label>
                            <div className="relative">
                              <Clock3 size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand)]" />
                              <input
                                type="time"
                                value={entry.closeTime ?? ''}
                                onChange={(event) => handleHoursChange(entry.dayOfWeek, 'closeTime', event.target.value)}
                                className={input + ' pl-11'}
                                disabled={entry.closed}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSaveHours}
                  className={button + ' disabled:cursor-not-allowed disabled:opacity-70'}
                  disabled={!selectedBranchId || loadingHours || savingHours}
                >
                  <Save size={18} />
                  {savingHours ? 'Saving...' : 'Save Hours'}
                </button>
                <button
                  type="button"
                  onClick={() => selectedBranchId && void loadBranchHours(selectedBranchId)}
                  className={buttonSecondary}
                  disabled={!selectedBranchId || loadingHours || savingHours}
                >
                  Refresh
                </button>
              </div>
            </section>
          )}

          {activeTab === 'types' && (
            <section className={card + ' mt-6'}>
              <div className="flex items-center gap-3 text-[var(--brand-strong)]">
                <Shapes size={20} />
                <h2 className="text-xl font-bold">Appointment types by branch</h2>
              </div>

              <p className={helperText + ' mt-3'}>
                Control which appointment topics are available at each branch. Disabled topics will appear unavailable to customers when they choose a branch.
              </p>

              {renderBranchSelector()}

              {topicError && <div className={errorBanner + ' mt-5'}>{topicError}</div>}
              {topicNotice && <div className={infoBanner + ' mt-5'}>{topicNotice}</div>}

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {appointmentTypes.map((type) => {
                  const enabled = branchTopicIds.includes(type.id);

                  return (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => handleTopicToggle(type.id)}
                      className={
                        'rounded-[24px] border p-5 text-left transition ' +
                        (enabled
                          ? 'border-[var(--brand)] bg-[rgba(0,102,60,0.08)] shadow-[0_12px_24px_rgba(1,77,51,0.08)]'
                          : 'border-[var(--line)] bg-[var(--surface-muted)] opacity-75')
                      }
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-lg font-bold text-[var(--ink-strong)]">{type.name}</p>
                          <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{type.description}</p>
                        </div>
                        <span
                          className={
                            'rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] ' +
                            (enabled
                              ? 'bg-[var(--brand)] text-white'
                              : 'bg-[rgba(15,23,42,0.08)] text-[var(--ink-soft)]')
                          }
                        >
                          {enabled ? 'Available' : 'Unavailable'}
                        </span>
                      </div>

                      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                        {type.duration} minute appointment
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleSaveTopics}
                  className={button + ' disabled:cursor-not-allowed disabled:opacity-70'}
                  disabled={!selectedBranchId || savingTopics}
                >
                  <Save size={18} />
                  {savingTopics ? 'Saving...' : 'Save Appointment Types'}
                </button>
                <button
                  type="button"
                  onClick={() => setBranchTopicIds(selectedBranch?.supportedTopicIds ?? [])}
                  className={buttonSecondary}
                  disabled={!selectedBranchId || savingTopics}
                >
                  Reset
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

export default AdminDashboard;
