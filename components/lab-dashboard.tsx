'use client'

import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  Activity, AlertCircle, ArrowUpRight, CalendarDays, Check, ChevronDown, CircleHelp,
  ClipboardList, FlaskConical, LayoutDashboard, LogOut, Menu, Moon, Plus, Search,
  Shield, Sun, Trash2, Wrench, X,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import {
  addEquipment, cancelBooking, changeEquipmentStatus, changeMemberRole, createBooking,
  getLabData, removeEquipment, reportFault, scheduleMaintenance, updateEquipment, updateFaultStatus,
  updateMaintenanceStatus, type EquipmentStatus, type LabRole,
} from '@/lib/lab-actions'

type LabData = Awaited<ReturnType<typeof getLabData>>
type View = 'overview' | 'equipment' | 'bookings' | 'faults' | 'maintenance' | 'reports' | 'team'

const roleLabel: Record<LabRole, string> = {
  laboratory_administrator: 'Lab administrator',
  technician: 'Technician',
  academic_staff: 'Academic staff',
}
const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'equipment', label: 'Equipment', icon: FlaskConical },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays },
  { id: 'faults', label: 'Fault reports', icon: AlertCircle },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'reports', label: 'Reports', icon: Activity },
]
const statusNames: Record<string, string> = {
  available: 'Available', booked: 'Booked', under_maintenance: 'In maintenance', out_of_service: 'Out of service',
  laboratory_administrator: 'Lab administrator', technician: 'Technician', academic_staff: 'Academic staff',
  approved: 'Approved', pending: 'Pending', rejected: 'Declined', cancelled: 'Cancelled', completed: 'Completed',
  open: 'Open', in_progress: 'In progress', resolved: 'Resolved', scheduled: 'Scheduled',
}
const dateLabel = (value: string, options?: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', options ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))
const dateTimeLabel = (value: string) => dateLabel(value, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export function LabDashboard({ initialData }: { initialData: LabData }) {
  const [data, setData] = useState(initialData)
  const [view, setView] = useState<View>('overview')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [dark, setDark] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const router = useRouter()
  const isAdmin = data.user.role === 'laboratory_administrator'
  const isOperator = data.user.role === 'laboratory_administrator' || data.user.role === 'technician'

  const refresh = async () => setData(await getLabData())
  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true)
    setNotice(null)
    try {
      await action()
      await refresh()
      setNotice({ kind: 'success', text: success })
      setFormOpen(false)
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }
  const signOut = async () => {
    await authClient.signOut()
    router.push('/sign-in')
    router.refresh()
  }
  const changeView = (next: View) => { setView(next); setFormOpen(false); setSearch(''); setMobileNav(false) }
  const filteredEquipment = useMemo(() => data.equipment.filter((item) => `${item.identifier} ${item.description} ${item.category} ${item.location}`.toLowerCase().includes(search.toLowerCase())), [data.equipment, search])
  const openFaults = data.faults.filter((fault) => fault.status !== 'resolved')
  const overdue = data.maintenance.filter((item) => item.status !== 'completed' && item.status !== 'cancelled' && new Date(item.scheduledAt) < new Date())
  const availableCount = data.equipment.filter((item) => item.status === 'available').length

  return (
    <div className={dark ? 'app-shell dark-theme' : 'app-shell'}>
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`} aria-label="Main navigation">
        <a className="brand" href="#overview" onClick={(event) => { event.preventDefault(); changeView('overview') }}>
          <span className="brand-mark"><FlaskConical aria-hidden="true" /></span>
          <span><strong>lab<span className="brand-accent">wise</span></strong><small>LAB OPERATIONS</small></span>
        </a>
        <div className="workspace-switch"><span className="workspace-avatar">N</span><span className="workspace-name"><strong>Northbridge University</strong><small>Science faculty</small></span><ChevronDown size={15} aria-hidden="true" /></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav className="nav-list">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${view === id ? 'nav-active' : ''}`} onClick={() => changeView(id)} aria-current={view === id ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" /><span>{label}</span>
              {id === 'faults' && openFaults.length > 0 && <span className="nav-count">{openFaults.length}</span>}
            </button>
          ))}
          {isAdmin && <button className={`nav-item ${view === 'team' ? 'nav-active' : ''}`} onClick={() => changeView('team')} aria-current={view === 'team' ? 'page' : undefined}><Shield size={18} aria-hidden="true" /><span>Team & access</span></button>}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-icon"><CircleHelp size={17} /></span><div><strong>Need a hand?</strong><small>Visit the user guide</small></div><ArrowUpRight size={15} /></div>
          <div className="sidebar-user"><div className="user-avatar">{data.user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div className="user-copy"><strong>{data.user.name}</strong><small>{roleLabel[data.user.role]}</small></div><button className="icon-button sidebar-menu" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={17} /></button></div>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{navItems.find((item) => item.id === view)?.label ?? 'Team & access'}</strong></div>
          <div className="topbar-actions">
            <label className="top-search"><Search size={16} aria-hidden="true" /><input aria-label="Search equipment" placeholder="Search equipment..." value={search} onChange={(event) => { setSearch(event.target.value); if (view !== 'equipment') setView('equipment') }} /><kbd>⌘ K</kbd></label>
            <button className="icon-button theme-toggle" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="icon-button settings-button" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={17} /></button>
          </div>
        </header>

        <div className="content-area">
          {notice && <div className={`notice notice-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}><span>{notice.kind === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}</span><p>{notice.text}</p><button className="notice-close" aria-label="Dismiss message" onClick={() => setNotice(null)}><X size={16} /></button></div>}
          {view === 'overview' && <Overview data={data} available={availableCount} openFaults={openFaults} overdue={overdue} isOperator={isOperator} onView={changeView} onBook={() => { setView('bookings'); setFormOpen(true) }} />}
          {view === 'equipment' && <EquipmentView data={data} items={filteredEquipment} search={search} setSearch={setSearch} isAdmin={isAdmin} isOperator={isOperator} busy={busy} formOpen={formOpen} setFormOpen={setFormOpen} run={run} />}
          {view === 'bookings' && <BookingsView data={data} busy={busy} formOpen={formOpen} setFormOpen={setFormOpen} run={run} />}
          {view === 'faults' && <FaultsView data={data} busy={busy} formOpen={formOpen} setFormOpen={setFormOpen} isOperator={isOperator} run={run} />}
          {view === 'maintenance' && <MaintenanceView data={data} busy={busy} formOpen={formOpen} setFormOpen={setFormOpen} isOperator={isOperator} run={run} />}
          {view === 'reports' && <ReportsView data={data} available={availableCount} openFaults={openFaults} overdue={overdue} />}
          {view === 'team' && isAdmin && <TeamView data={data} busy={busy} run={run} />}
          <footer className="page-footer"><span>Labwise · Laboratory operations</span><span>Data is private to your account</span></footer>
        </div>
      </main>
    </div>
  )
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p className="page-description">{description}</p></div>{action}</div>
}
function SectionTitle({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return <div className="section-title"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{action}</div>
}
function MetricCard({ label, value, icon: Icon, tone, delta, detail }: { label: string; value: string | number; icon: typeof FlaskConical; tone: string; delta?: string; detail: string }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} aria-hidden="true" /></span></div><div className="metric-value">{value}</div><div className="metric-bottom">{delta && <span className="metric-delta"><ArrowUpRight size={13} />{delta}</span>}<span>{detail}</span></div></article>
}
function Badge({ value, kind = '' }: { value: string; kind?: string }) {
  const key = kind || value
  return <span className={`badge badge-${key.replaceAll('_', '-')}`}>{statusNames[value] ?? value}</span>
}
function EmptyState({ title, detail }: { title: string; detail: string }) {
  return <div className="empty-state"><span className="empty-icon"><ClipboardList size={22} /></span><strong>{title}</strong><p>{detail}</p></div>
}
function FormCard({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <section className="form-card"><div className="form-card-heading"><h2>{title}</h2><button className="icon-button" aria-label="Close form" onClick={onClose}><X size={18} /></button></div>{children}</section>
}
function PrimaryButton({ children, onClick, disabled, type = 'button' }: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: 'button' | 'submit' }) {
  return <button className="primary-button" type={type} onClick={onClick} disabled={disabled}>{children}</button>
}
function AddAction({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <PrimaryButton onClick={onClick}><Plus size={17} aria-hidden="true" />{children}</PrimaryButton>
}
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}

function Overview({ data, available, openFaults, overdue, isOperator, onView, onBook }: { data: LabData; available: number; openFaults: LabData['faults']; overdue: LabData['maintenance']; isOperator: boolean; onView: (view: View) => void; onBook: () => void }) {
  const utilization = data.equipment.length ? Math.round(((data.equipment.length - available) / data.equipment.length) * 100) : 0
  const upcoming = data.bookings.filter((booking) => booking.status === 'approved' && new Date(booking.endsAt) > new Date()).slice(0, 4)
  const recentFaults = openFaults.slice(0, 4)
  return <>
    <PageHeading eyebrow={new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())} title={`Good morning, ${data.user.name.split(' ')[0]}`} description="Here’s the latest from your laboratory workspace." action={<AddAction onClick={onBook}>New booking</AddAction>} />
    <section className="metric-grid" aria-label="Laboratory summary">
      <MetricCard label="Total equipment" value={data.equipment.length} icon={FlaskConical} tone="mint" delta="+2.4%" detail="Across your inventory" />
      <MetricCard label="Available now" value={available} icon={Check} tone="blue" detail={`of ${data.equipment.length} total items`} />
      <MetricCard label="Open faults" value={openFaults.length} icon={AlertCircle} tone="amber" detail={openFaults.length ? 'Needs attention' : 'All clear'} />
      <MetricCard label="Overdue service" value={overdue.length} icon={Wrench} tone="rose" detail={overdue.length ? 'Maintenance tasks' : 'On schedule'} />
    </section>
    <section className="overview-grid">
      <article className="surface-card utilization-card"><SectionTitle title="Equipment utilization" note="Current distribution by status" action={<button className="text-action" onClick={() => onView('reports')}>View report <ArrowUpRight size={14} /></button>} />
        <div className="utilization-layout"><div className="donut-chart" style={{ '--chart-value': `${utilization}%` } as React.CSSProperties}><div><strong>{utilization}%</strong><span>in use</span></div></div><div className="chart-legend"><Legend label="Available" value={available} color="green" total={data.equipment.length} /><Legend label="Booked" value={data.equipment.filter((item) => item.status === 'booked').length} color="blue" total={data.equipment.length} /><Legend label="Maintenance" value={data.equipment.filter((item) => item.status === 'under_maintenance').length} color="orange" total={data.equipment.length} /><Legend label="Out of service" value={data.equipment.filter((item) => item.status === 'out_of_service').length} color="red" total={data.equipment.length} /></div></div>
      </article>
      <article className="surface-card quick-card"><SectionTitle title="Quick actions" note="Common tasks, one click away" />
        <div className="quick-actions"><button onClick={onBook}><span className="quick-icon quick-mint"><CalendarDays size={19} /></span><span><strong>Book equipment</strong><small>Reserve a lab asset</small></span><ArrowUpRight size={16} /></button><button onClick={() => onView('faults')}><span className="quick-icon quick-amber"><AlertCircle size={19} /></span><span><strong>Report a fault</strong><small>Flag an equipment issue</small></span><ArrowUpRight size={16} /></button>{isOperator && <button onClick={() => onView('maintenance')}><span className="quick-icon quick-blue"><Wrench size={19} /></span><span><strong>Schedule service</strong><small>Plan equipment maintenance</small></span><ArrowUpRight size={16} /></button>}</div>
      </article>
    </section>
    <section className="overview-grid overview-bottom">
      <article className="surface-card"><SectionTitle title="Upcoming bookings" note="Your next reservations" action={<button className="text-action" onClick={() => onView('bookings')}>All bookings <ArrowUpRight size={14} /></button>} />
        {upcoming.length ? <div className="list-rows">{upcoming.map((booking) => <div className="booking-row" key={booking.id}><span className="row-date"><strong>{dateLabel(booking.startsAt, { day: '2-digit' })}</strong><small>{dateLabel(booking.startsAt, { month: 'short' })}</small></span><div className="row-main"><strong>{booking.equipmentLabel}</strong><small>{booking.purpose}</small></div><span className="row-time">{dateLabel(booking.startsAt, { hour: '2-digit', minute: '2-digit' })}</span><Badge value={booking.status} /></div>)}</div> : <EmptyState title="No upcoming bookings" detail="Your approved reservations will appear here." />}
      </article>
      <article className="surface-card"><SectionTitle title="Faults needing attention" note="Open reports in your lab" action={<button className="text-action" onClick={() => onView('faults')}>View all <ArrowUpRight size={14} /></button>} />
        {recentFaults.length ? <div className="list-rows">{recentFaults.map((fault) => <div className="fault-row" key={fault.id}><span className={`severity-mark severity-${fault.severity}`} aria-hidden="true" /><div className="row-main"><strong>{fault.equipmentLabel}</strong><small>{fault.description}</small></div><Badge value={fault.severity} /></div>)}</div> : <EmptyState title="No open faults" detail="All reported equipment is in good shape." />}
      </article>
    </section>
  </>
}
function Legend({ label, value, color, total }: { label: string; value: number; color: string; total: number }) {
  return <div className="legend-row"><span className={`legend-dot dot-${color}`} /><span>{label}</span><strong>{value}</strong><small>{total ? `${Math.round(value / total * 100)}%` : '0%'}</small></div>
}

function EquipmentView({ data, items, search, setSearch, isAdmin, isOperator, busy, formOpen, setFormOpen, run }: { data: LabData; items: LabData['equipment']; search: string; setSearch: (value: string) => void; isAdmin: boolean; isOperator: boolean; busy: boolean; formOpen: boolean; setFormOpen: (value: boolean) => void; run: (action: () => Promise<unknown>, success: string) => Promise<void> }) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const editing = items.find((item) => item.id === editingId)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(() => addEquipment({ identifier: String(form.get('identifier')), description: String(form.get('description')), category: String(form.get('category')), location: String(form.get('location')) }), 'Equipment added to your inventory.')
  }
  const submitEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editing) return
    const form = new FormData(event.currentTarget)
    void run(() => updateEquipment({ id: editing.id, identifier: String(form.get('identifier')), description: String(form.get('description')), category: String(form.get('category')), location: String(form.get('location')) }), 'Equipment details updated.')
  }
  return <>
    <PageHeading eyebrow="ASSET REGISTER" title="Equipment" description="Keep track of lab assets, their availability and service status." action={isAdmin ? <AddAction onClick={() => setFormOpen(!formOpen)}>{formOpen ? 'Close form' : 'Add equipment'}</AddAction> : undefined} />
    {formOpen && isAdmin && <FormCard title="Add equipment" onClose={() => setFormOpen(false)}><form className="form-grid" onSubmit={submit}><Field label="Equipment ID"><input name="identifier" placeholder="e.g. MIC-042" maxLength={40} required /></Field><Field label="Description"><input name="description" placeholder="e.g. Digital microscope" maxLength={240} required /></Field><Field label="Category"><input name="category" placeholder="e.g. Microscopy" maxLength={80} required /></Field><Field label="Location"><input name="location" placeholder="e.g. Science Building · Lab 2.14" maxLength={120} required /></Field><div className="form-actions"><PrimaryButton type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save equipment'}</PrimaryButton></div></form></FormCard>}
    {editing && <FormCard title={`Edit ${editing.identifier}`} onClose={() => setEditingId(null)}><form className="form-grid" onSubmit={submitEdit}><Field label="Equipment ID"><input name="identifier" defaultValue={editing.identifier} maxLength={40} required /></Field><Field label="Description"><input name="description" defaultValue={editing.description} maxLength={240} required /></Field><Field label="Category"><input name="category" defaultValue={editing.category} maxLength={80} required /></Field><Field label="Location"><input name="location" defaultValue={editing.location} maxLength={120} required /></Field><div className="form-actions"><PrimaryButton type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</PrimaryButton></div></form></FormCard>}
    <section className="surface-card table-card"><div className="table-toolbar"><div><h2>Equipment inventory <span className="table-count">{items.length}</span></h2><p>All laboratory equipment in your workspace</p></div><label className="inline-search"><Search size={16} /><input aria-label="Filter equipment" placeholder="Filter equipment" value={search} onChange={(event) => setSearch(event.target.value)} /></label></div>
      {items.length ? <div className="table-scroll"><table><thead><tr><th>Equipment</th><th>Category</th><th>Location</th><th>Status</th><th>Last serviced</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><div className="equipment-cell"><span className="equipment-icon"><FlaskConical size={17} /></span><span><strong>{item.description}</strong><small>{item.identifier}</small></span></div></td><td>{item.category}</td><td>{item.location}</td><td>{isOperator ? <select className="status-select" aria-label={`Status for ${item.identifier}`} value={item.status} onChange={(event) => void run(() => changeEquipmentStatus({ id: item.id, status: event.target.value as EquipmentStatus }), 'Equipment status updated.')}><option value="available">Available</option><option value="booked">Booked</option><option value="under_maintenance">In maintenance</option><option value="out_of_service">Out of service</option></select> : <Badge value={item.status} />}</td><td>{item.lastServicedAt ? dateLabel(item.lastServicedAt) : <span className="muted">Not recorded</span>}</td><td>{isAdmin && <div className="row-actions"><button className="small-action" onClick={() => { setFormOpen(false); setEditingId(item.id) }}>Edit</button><button className="icon-button row-delete" aria-label={`Remove ${item.identifier}`} title="Remove equipment" onClick={() => { if (window.confirm(`Remove ${item.identifier}?`)) void run(() => removeEquipment(item.id), 'Equipment removed.') }}><Trash2 size={16} /></button></div>}</td></tr>)}</tbody></table></div> : <EmptyState title={search ? 'No equipment found' : 'Your inventory is empty'} detail={search ? 'Try a different search term.' : 'Add your first piece of equipment to get started.'} />}
    </section>
  </>
}

function BookingsView({ data, busy, formOpen, setFormOpen, run }: { data: LabData; busy: boolean; formOpen: boolean; setFormOpen: (value: boolean) => void; run: (action: () => Promise<unknown>, success: string) => Promise<void> }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(() => createBooking({ equipmentId: String(form.get('equipmentId')), purpose: String(form.get('purpose')), startsAt: String(form.get('startsAt')), endsAt: String(form.get('endsAt')) }), 'Equipment reserved successfully.')
  }
  return <>
    <PageHeading eyebrow="RESERVATIONS" title="Bookings" description="Reserve shared equipment for upcoming teaching and research." action={<AddAction onClick={() => setFormOpen(!formOpen)}>{formOpen ? 'Close form' : 'New booking'}</AddAction>} />
    {formOpen && <FormCard title="Reserve equipment" onClose={() => setFormOpen(false)}>{data.equipment.filter((item) => !['under_maintenance', 'out_of_service'].includes(item.status)).length ? <form className="form-grid" onSubmit={submit}><Field label="Equipment"><select name="equipmentId" required defaultValue=""><option value="" disabled>Select equipment</option>{data.equipment.filter((item) => !['under_maintenance', 'out_of_service'].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.identifier} · {item.description}</option>)}</select></Field><Field label="Purpose"><input name="purpose" maxLength={500} placeholder="What will this equipment be used for?" required /></Field><Field label="Start time"><input name="startsAt" type="datetime-local" min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} required /></Field><Field label="End time"><input name="endsAt" type="datetime-local" required /></Field><p className="form-hint">Reservations are confirmed instantly. Overlapping time slots are blocked.</p><div className="form-actions"><PrimaryButton type="submit" disabled={busy}>{busy ? 'Reserving…' : 'Confirm booking'}</PrimaryButton></div></form> : <EmptyState title="No bookable equipment" detail="Add equipment or change its service status to enable bookings." />}</FormCard>}
    <section className="surface-card table-card"><div className="table-toolbar"><div><h2>Reservation schedule <span className="table-count">{data.bookings.length}</span></h2><p>Review and manage equipment reservations</p></div></div>{data.bookings.length ? <div className="table-scroll"><table><thead><tr><th>Equipment</th><th>Purpose</th><th>Start</th><th>End</th><th>Booked by</th><th>Status</th><th /></tr></thead><tbody>{data.bookings.map((item) => <tr key={item.id}><td><strong>{item.equipmentLabel}</strong></td><td>{item.purpose}</td><td>{dateTimeLabel(item.startsAt)}</td><td>{dateTimeLabel(item.endsAt)}</td><td>{item.requesterName}</td><td><Badge value={item.status} /></td><td>{item.status === 'approved' && new Date(item.endsAt) > new Date() && <button className="small-action" disabled={busy} onClick={() => void run(() => cancelBooking(item.id), 'Reservation cancelled.')}>Cancel</button>}</td></tr>)}</tbody></table></div> : <EmptyState title="No bookings yet" detail="Reservations you create will appear here." />}</section>
  </>
}

function FaultsView({ data, busy, formOpen, setFormOpen, isOperator, run }: { data: LabData; busy: boolean; formOpen: boolean; setFormOpen: (value: boolean) => void; isOperator: boolean; run: (action: () => Promise<unknown>, success: string) => Promise<void> }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(() => reportFault({ equipmentId: String(form.get('equipmentId')), description: String(form.get('description')), severity: String(form.get('severity')) }), 'Fault report submitted. The lab team has been notified.')
  }
  return <>
    <PageHeading eyebrow="INCIDENTS" title="Fault reports" description="Report issues and follow their progress through resolution." action={<AddAction onClick={() => setFormOpen(!formOpen)}>{formOpen ? 'Close form' : 'Report a fault'}</AddAction>} />
    {formOpen && <FormCard title="Submit fault report" onClose={() => setFormOpen(false)}>{data.equipment.length ? <form className="form-grid" onSubmit={submit}><Field label="Equipment"><select name="equipmentId" required defaultValue=""><option value="" disabled>Select equipment</option>{data.equipment.map((item) => <option key={item.id} value={item.id}>{item.identifier} · {item.description}</option>)}</select></Field><Field label="Severity"><select name="severity" defaultValue="medium"><option value="low">Low · minor issue</option><option value="medium">Medium · impacts use</option><option value="high">High · stop use</option><option value="critical">Critical · safety concern</option></select></Field><Field label="Describe the fault"><textarea name="description" rows={3} maxLength={1000} placeholder="Include what happened and any useful details" required /></Field><p className="form-hint">High and critical reports automatically mark the equipment out of service.</p><div className="form-actions"><PrimaryButton type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit report'}</PrimaryButton></div></form> : <EmptyState title="No equipment to report" detail="Your inventory is empty." />}</FormCard>}
    <section className="surface-card table-card"><div className="table-toolbar"><div><h2>Reported faults <span className="table-count">{data.faults.length}</span></h2><p>Incidents ordered from newest to oldest</p></div></div>{data.faults.length ? <div className="table-scroll"><table><thead><tr><th>Equipment</th><th>Issue</th><th>Severity</th><th>Reported by</th><th>Reported</th><th>Status</th>{isOperator && <th>Update</th>}</tr></thead><tbody>{data.faults.map((item) => <tr key={item.id}><td><strong>{item.equipmentLabel}</strong></td><td className="cell-wrap">{item.description}</td><td><Badge value={item.severity} /></td><td>{item.reporterName}</td><td>{dateLabel(item.reportedAt)}</td><td><Badge value={item.status} /></td>{isOperator && <td><select className="status-select" aria-label={`Update fault ${item.id}`} value={item.status} onChange={(event) => void run(() => updateFaultStatus({ id: item.id, status: event.target.value as 'open' | 'in_progress' | 'resolved' }), 'Fault status updated.')}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option></select></td>}</tr>)}</tbody></table></div> : <EmptyState title="No faults reported" detail="When an issue arises, submit a report to track it here." />}</section>
  </>
}

function MaintenanceView({ data, busy, formOpen, setFormOpen, isOperator, run }: { data: LabData; busy: boolean; formOpen: boolean; setFormOpen: (value: boolean) => void; isOperator: boolean; run: (action: () => Promise<unknown>, success: string) => Promise<void> }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(() => scheduleMaintenance({ equipmentId: String(form.get('equipmentId')), title: String(form.get('title')), notes: String(form.get('notes')), technicianName: String(form.get('technicianName')), scheduledAt: String(form.get('scheduledAt')) }), 'Maintenance scheduled.')
  }
  const overdueIds = new Set(data.maintenance.filter((item) => item.status !== 'completed' && item.status !== 'cancelled' && new Date(item.scheduledAt) < new Date()).map((item) => item.id))
  return <>
    <PageHeading eyebrow="PREVENTIVE CARE" title="Maintenance" description="Plan service work, assign technicians and stay ahead of overdue tasks." action={isOperator ? <AddAction onClick={() => setFormOpen(!formOpen)}>{formOpen ? 'Close form' : 'Schedule maintenance'}</AddAction> : undefined} />
    <div className="maintenance-summary"><div><span className="summary-number">{data.maintenance.filter((item) => item.status !== 'completed' && item.status !== 'cancelled').length}</span><span>Scheduled</span></div><div><span className="summary-number overdue-number">{overdueIds.size}</span><span>Overdue</span></div><div><span className="summary-number">{data.maintenance.filter((item) => item.status === 'completed').length}</span><span>Completed</span></div></div>
    {formOpen && isOperator && <FormCard title="Schedule service" onClose={() => setFormOpen(false)}><form className="form-grid" onSubmit={submit}><Field label="Equipment"><select name="equipmentId" required defaultValue=""><option value="" disabled>Select equipment</option>{data.equipment.map((item) => <option key={item.id} value={item.id}>{item.identifier} · {item.description}</option>)}</select></Field><Field label="Maintenance task"><input name="title" maxLength={180} placeholder="e.g. Annual calibration" required /></Field><Field label="Technician"><input name="technicianName" maxLength={120} placeholder="Assigned technician" required /></Field><Field label="Scheduled for"><input name="scheduledAt" type="datetime-local" required /></Field><Field label="Notes"><textarea name="notes" rows={3} maxLength={1000} placeholder="Parts, safety checks or other details" /></Field><div className="form-actions"><PrimaryButton type="submit" disabled={busy}>{busy ? 'Scheduling…' : 'Schedule maintenance'}</PrimaryButton></div></form></FormCard>}
    <section className="surface-card table-card"><div className="table-toolbar"><div><h2>Maintenance schedule <span className="table-count">{data.maintenance.length}</span></h2><p>Preventive and corrective work for your equipment</p></div></div>{data.maintenance.length ? <div className="table-scroll"><table><thead><tr><th>Service task</th><th>Equipment</th><th>Technician</th><th>Scheduled</th><th>Status</th>{isOperator && <th>Update</th>}</tr></thead><tbody>{data.maintenance.map((item) => <tr key={item.id}><td><strong>{item.title}</strong>{item.notes && <small className="table-subline">{item.notes}</small>}{overdueIds.has(item.id) && <span className="overdue-label">Overdue</span>}</td><td>{item.equipmentLabel}</td><td>{item.technicianName}</td><td>{dateLabel(item.scheduledAt, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td><Badge value={item.status} /></td>{isOperator && <td><select className="status-select" aria-label={`Update task ${item.title}`} value={item.status} onChange={(event) => void run(() => updateMaintenanceStatus({ id: item.id, status: event.target.value as 'scheduled' | 'in_progress' | 'completed' | 'cancelled' }), 'Maintenance task updated.')}><option value="scheduled">Scheduled</option><option value="in_progress">In progress</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></td>}</tr>)}</tbody></table></div> : <EmptyState title="No maintenance scheduled" detail={isOperator ? 'Schedule preventive or corrective service here.' : 'Your lab team has not scheduled maintenance yet.'} />}</section>
  </>
}

function ReportsView({ data, available, openFaults, overdue }: { data: LabData; available: number; openFaults: LabData['faults']; overdue: LabData['maintenance'] }) {
  const total = Math.max(data.equipment.length, 1)
  const groups = [
    { label: 'Available', count: available, color: 'green' },
    { label: 'Booked', count: data.equipment.filter((item) => item.status === 'booked').length, color: 'blue' },
    { label: 'Under maintenance', count: data.equipment.filter((item) => item.status === 'under_maintenance').length, color: 'orange' },
    { label: 'Out of service', count: data.equipment.filter((item) => item.status === 'out_of_service').length, color: 'red' },
  ]
  const monthKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`
  const months = Array.from({ length: 6 }, (_, index) => { const date = new Date(); date.setMonth(date.getMonth() - 5 + index, 1); return date })
  const bookingBars = months.map((date) => ({ label: date.toLocaleDateString('en-GB', { month: 'short' }), value: data.bookings.filter((item) => monthKey(new Date(item.startsAt)) === monthKey(date)).length }))
  const maxBookings = Math.max(1, ...bookingBars.map((item) => item.value))
  return <>
    <PageHeading eyebrow="INSIGHTS" title="Reports" description="A concise view of availability, service and laboratory activity." />
    <section className="report-grid"><article className="surface-card report-card"><SectionTitle title="Availability summary" note={`${data.equipment.length} tracked assets`} />{groups.map((item) => <div className="report-bar-row" key={item.label}><div className="report-bar-label"><span>{item.label}</span><strong>{item.count}</strong></div><div className="report-track"><span className={`report-fill fill-${item.color}`} style={{ width: `${item.count / total * 100}%` }} /></div></div>)}</article>
      <article className="surface-card report-card"><SectionTitle title="Booking activity" note="Reservations over the last six months" /><div className="bar-chart" role="img" aria-label={bookingBars.map((bar) => `${bar.label}: ${bar.value} bookings`).join(', ')}>{bookingBars.map((bar) => <div className="bar-column" key={bar.label}><strong>{bar.value || ''}</strong><span style={{ height: `${Math.max(5, bar.value / maxBookings * 100)}%` }} /><small>{bar.label}</small></div>)}</div></article>
      <article className="surface-card report-stat"><span className="report-stat-icon orange-soft"><AlertCircle size={19} /></span><span className="report-stat-value">{openFaults.length}</span><strong>Outstanding faults</strong><small>Across all severity levels</small></article>
      <article className="surface-card report-stat"><span className="report-stat-icon blue-soft"><Wrench size={19} /></span><span className="report-stat-value">{overdue.length}</span><strong>Overdue maintenance</strong><small>Past scheduled service dates</small></article>
      <article className="surface-card report-stat"><span className="report-stat-icon green-soft"><Check size={19} /></span><span className="report-stat-value">{data.maintenance.filter((item) => item.status === 'completed').length}</span><strong>Service completed</strong><small>Completed maintenance records</small></article>
    </section>
  </>
}

function TeamView({ data, busy, run }: { data: LabData; busy: boolean; run: (action: () => Promise<unknown>, success: string) => Promise<void> }) {
  return <>
    <PageHeading eyebrow="ACCESS CONTROL" title="Team & access" description="Manage workspace roles. New sign-ups start with academic staff access." />
    <section className="surface-card table-card"><div className="table-toolbar"><div><h2>Workspace members <span className="table-count">{data.members.length}</span></h2><p>Assign only the access each person needs</p></div></div><div className="table-scroll"><table><thead><tr><th>Member</th><th>Email</th><th>Role</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{data.members.map((member) => <tr key={member.id}><td><div className="equipment-cell"><span className="user-avatar small-avatar">{member.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><strong>{member.name}</strong></div></td><td>{member.email}</td><td><Badge value={member.role} kind={member.role === 'laboratory_administrator' ? 'booked' : member.role === 'technician' ? 'under_maintenance' : 'available'} /></td><td><select className="status-select" aria-label={`Role for ${member.name}`} value={member.role} disabled={busy || member.id === data.user.id} onChange={(event) => void run(() => changeMemberRole({ userId: member.id, role: event.target.value as LabRole }), 'Member role updated.')}><option value="academic_staff">Academic staff</option><option value="technician">Technician</option><option value="laboratory_administrator">Lab administrator</option></select></td></tr>)}</tbody></table></div></section>
    <p className="security-note"><Shield size={16} /> Role changes are enforced on the server for every operation.</p>
  </>
}
