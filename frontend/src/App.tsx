import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'

type PantryItem = {
  id: number
  name: string
  category: string
  quantity: number
  unit: string
  expiry_date: string | null
  created_at: string
  updated_at: string
}

type PantryItemInput = {
  name: string
  category: string
  quantity: number
  unit: string
  expiry_date?: string | null
}

type IconName = 'grid' | 'box' | 'shopping' | 'chart' | 'settings' | 'search' | 'bell' | 'plus' | 'chevron' | 'edit' | 'trash' | 'calendar' | 'alert' | 'close' | 'menu' | 'refresh'

const API_BASE = import.meta.env.VITE_API_URL ?? '/api'
const LOW_STOCK_THRESHOLD = 2
const initialForm: PantryItemInput = { name: '', category: 'Produce', quantity: 1, unit: 'items', expiry_date: '' }

function normalizeItem(item: PantryItem): PantryItem {
  return { ...item, quantity: Number(item.quantity) }
}

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  const paths: Record<IconName, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    box: <><path d="m3 7 9-4 9 4-9 4-9-4Z" /><path d="M3 7v10l9 4 9-4V7M12 11v10" /></>,
    shopping: <><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0M8 12h.01M16 12h.01" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 5-7" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 1.7-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.02 1.56V20h-2.4v-.2a1.7 1.7 0 0 0-1.02-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.7-1.7.06-.06A1.7 1.7 0 0 0 8.5 15a1.7 1.7 0 0 0-1.56-1.02H6v-2.4h.94A1.7 1.7 0 0 0 8.5 10a1.7 1.7 0 0 0-.34-1.88L8.1 8.06l1.7-1.7.06.06a1.7 1.7 0 0 0 1.88.34A1.7 1.7 0 0 0 12.76 5.2V5h2.4v.2a1.7 1.7 0 0 0 1.02 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.7 1.7-.06.06A1.7 1.7 0 0 0 19.4 10c.26.63.88 1.02 1.56 1.02H22v2.4h-1.04c-.68 0-1.3.4-1.56 1.02Z" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z" /></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3" /></>,
    calendar: <><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>,
    alert: <><path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01" /></>,
    close: <><path d="M6 6l12 12M18 6 6 18" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    refresh: <><path d="M20 11a8.1 8.1 0 0 0-14.8-4L3 10" /><path d="M3 4v6h6M4 13a8.1 8.1 0 0 0 14.8 4L21 14" /><path d="M21 20v-6h-6" /></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

function formatDate(value: string | null) {
  if (!value) return 'No expiry date'
  return new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
}

function expiryState(value: string | null) {
  if (!value) return 'none'
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const days = Math.ceil((new Date(`${value}T00:00:00`).getTime() - today.getTime()) / 86400000)
  if (days < 0) return 'expired'
  if (days <= 7) return 'soon'
  return 'fresh'
}

function App() {
  const [items, setItems] = useState<PantryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All categories')
  const [activeView, setActiveView] = useState('Overview')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<PantryItem | null>(null)
  const [form, setForm] = useState<PantryItemInput>(initialForm)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [notice, setNotice] = useState('')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('smartpantry-theme') === 'dark' || (localStorage.getItem('smartpantry-theme') === null && window.matchMedia('(prefers-color-scheme: dark)').matches))
  const [now, setNow] = useState(() => new Date())

  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 18 ? 'Good afternoon' : 'Good evening'
  const todayLabel = new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)

  const loadItems = async () => {
    setLoading(true); setError('')
    try {
      const response = await fetch(`${API_BASE}/pantry/items?limit=100`)
      if (!response.ok) throw new Error('Unable to load pantry items.')
      const responseItems = await response.json() as PantryItem[]
      setItems(responseItems.map(normalizeItem))
    } catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Unable to load pantry items.') } finally { setLoading(false) }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadItems() }, 0)
    return () => window.clearTimeout(timer)
  }, [])
  useEffect(() => { if (!notice) return; const timeout = window.setTimeout(() => setNotice(''), 3500); return () => window.clearTimeout(timeout) }, [notice])
  useEffect(() => { document.documentElement.classList.toggle('dark', darkMode); localStorage.setItem('smartpantry-theme', darkMode ? 'dark' : 'light') }, [darkMode])
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60000); return () => window.clearInterval(timer) }, [])
  useEffect(() => { const heading = document.querySelector('h1'); if (heading?.firstChild) heading.firstChild.textContent = `${greeting}, Arun ` }, [greeting])

  const categories = useMemo(() => ['All categories', ...Array.from(new Set(items.map((item) => item.category))).sort()], [items])
  const filteredItems = useMemo(() => items.filter((item) => `${item.name} ${item.category} ${item.unit}`.toLowerCase().includes(query.toLowerCase()) && (category === 'All categories' || item.category === category)), [items, query, category])
  const lowStock = items.filter((item) => item.quantity <= LOW_STOCK_THRESHOLD)
  const expiringSoon = items.filter((item) => expiryState(item.expiry_date) === 'soon')
  const expiredItems = items.filter((item) => expiryState(item.expiry_date) === 'expired')
  const expiryAlerts = [...expiredItems, ...expiringSoon]
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0)

  const openCreate = () => { setEditingItem(null); setForm(initialForm); setModalOpen(true) }
  const openEdit = (item: PantryItem) => { setEditingItem(item); setForm({ name: item.name, category: item.category, quantity: item.quantity, unit: item.unit, expiry_date: item.expiry_date ?? '' }); setModalOpen(true) }

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setSaving(true); setError('')
    try {
      const response = await fetch(editingItem ? `${API_BASE}/pantry/items/${editingItem.id}` : `${API_BASE}/pantry/items`, { method: editingItem ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, expiry_date: form.expiry_date || null }) })
      if (!response.ok) { const body = await response.json().catch(() => null) as { detail?: string } | null; throw new Error(body?.detail || 'Unable to save pantry item.') }
      const saved = normalizeItem(await response.json() as PantryItem)
      setItems((current) => editingItem ? current.map((item) => item.id === saved.id ? saved : item) : [...current, saved])
      setModalOpen(false); setNotice(editingItem ? 'Pantry item updated' : 'Pantry item added')
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : 'Unable to save pantry item.') } finally { setSaving(false) }
  }

  const removeItem = async (item: PantryItem) => {
    if (!window.confirm(`Remove ${item.name} from your pantry?`)) return
    setDeletingId(item.id)
    try { const response = await fetch(`${API_BASE}/pantry/items/${item.id}`, { method: 'DELETE' }); if (!response.ok) throw new Error('Unable to remove pantry item.'); setItems((current) => current.filter((entry) => entry.id !== item.id)); setNotice(`${item.name} removed`) } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Unable to remove pantry item.') } finally { setDeletingId(null) }
  }

  const navItems: { label: string; icon: IconName }[] = [{ label: 'Overview', icon: 'grid' }, { label: 'Inventory', icon: 'box' }]
  const health = items.length ? Math.max(0, Math.round(((items.length - lowStock.length) / items.length) * 100)) : 0

  return <div className="min-h-screen bg-[#f7f8f6] text-slate-900"><button onClick={() => setDarkMode((value) => !value)} className="fixed right-5 top-5 z-50 rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm shadow-lg backdrop-blur transition hover:scale-105 dark:border-slate-700 dark:bg-slate-800/90" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>{darkMode ? '☀️' : '🌙'}</button>
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200/80 bg-white px-5 py-6 transition-transform lg:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}><div className="flex items-center gap-3 px-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/20"><Icon name="box" size={21} /></div><div><p className="text-lg font-bold tracking-tight text-slate-950">SmartPantry</p><p className="text-xs font-medium text-slate-400">Home inventory</p></div></div><div className="mt-12 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Workspace</div><nav className="mt-3 space-y-1" aria-label="Main navigation">{navItems.map((item) => <button key={item.label} onClick={() => { setActiveView(item.label); setMobileNavOpen(false) }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${activeView === item.label ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}><Icon name={item.icon} size={19} />{item.label}{item.label === 'Inventory' && <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{items.length}</span>}</button>)}</nav><div className="mt-auto rounded-2xl bg-emerald-50 p-4"><div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"><Icon name="chart" size={18} /></div><p className="text-sm font-bold text-emerald-950">Keep it fresh</p><p className="mt-1 text-xs leading-5 text-emerald-700/70">Stay on top of expiry dates and avoid food waste.</p></div></aside>
    {mobileNavOpen && <button aria-label="Close navigation overlay" onClick={() => setMobileNavOpen(false)} className="fixed inset-0 z-30 bg-slate-950/20 lg:hidden" />}
    {mobileNavOpen && <button aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} className="fixed left-60 top-5 z-50 rounded-lg bg-white p-2 text-slate-500 shadow-lg lg:hidden"><Icon name="close" size={18} /></button>}
    <main className="lg:pl-72"><header className="sticky top-0 z-20 border-b border-slate-200/70 bg-[#f7f8f6]/90 px-5 py-4 backdrop-blur-md sm:px-8 lg:px-12"><div className="flex items-center justify-between gap-4"><button className="rounded-lg p-2 text-slate-500 hover:bg-white lg:hidden" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Icon name="menu" /></button><div className="hidden text-sm text-slate-400 sm:block">{todayLabel}</div><div className="ml-auto flex items-center gap-3"><button className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-white hover:text-slate-900" aria-label="Notifications"><Icon name="bell" size={19} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-emerald-500" /></button><div className="hidden h-8 w-px bg-slate-200 sm:block" /><div className="flex items-center gap-2"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-sm font-bold text-amber-700">AK</div><span className="hidden text-sm font-semibold text-slate-700 sm:block">My pantry</span><Icon name="chevron" size={15} /></div></div></div></header>
      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 lg:py-10"><div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="mb-2 text-sm font-semibold text-emerald-600">Your pantry at a glance</p><h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Good morning, Arun <span aria-hidden>👋</span></h1><p className="mt-2 text-sm text-slate-500">Here’s what’s happening in your pantry today.</p></div><button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"><Icon name="plus" size={18} />Add pantry item</button></div>
      {error && <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button onClick={() => { setError(''); void loadItems() }} className="font-bold underline">Retry</button></div>}{notice && <div className="fixed right-5 top-20 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl">✓ {notice}</div>}
      {activeView !== 'Overview' && activeView !== 'Inventory' && <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6"><p className="text-sm font-semibold text-emerald-600">{activeView}</p><h2 className="mt-1 text-2xl font-bold text-slate-950">This workspace is ready for your next step.</h2><p className="mt-2 text-sm text-slate-500">The inventory tools below are available now. Use Overview for the full pantry dashboard.</p><button onClick={() => setActiveView('Overview')} className="mt-4 text-sm font-bold text-emerald-600">Return to overview →</button></div>}
      {activeView === 'Inventory' && <div className="mb-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-5 sm:px-6"><h2 className="text-lg font-bold text-slate-950">All pantry items</h2><p className="mt-1 text-xs text-slate-400">Search, edit, or remove items from your inventory.</p></div><div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:px-6"><div className="relative flex-1"><div className="pointer-events-none absolute left-3 top-3 text-slate-400"><Icon name="search" size={18} /></div><input aria-label="Search inventory" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your pantry..." className="w-full rounded-xl border-0 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none ring-1 ring-transparent placeholder:text-slate-400 focus:bg-white focus:ring-emerald-500" /></div><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-600 outline-none ring-1 ring-transparent focus:bg-white focus:ring-emerald-500">{categories.map((entry) => <option key={entry}>{entry}</option>)}</select></div><InventoryTable items={filteredItems} loading={loading} onEdit={openEdit} onDelete={removeItem} deletingId={deletingId} onAdd={openCreate} /></div>}
      {activeView === 'Overview' && <><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Total items" value={items.length.toString()} detail={`${totalQuantity.toFixed(0)} units tracked`} icon="box" tone="emerald" /><StatCard label="Low stock" value={lowStock.length.toString()} detail={lowStock.length ? 'Needs your attention' : 'Everything is stocked'} icon="alert" tone="amber" /><StatCard label="Expiring soon" value={expiringSoon.length.toString()} detail={expiredItems.length ? `${expiredItems.length} already expired` : expiringSoon.length ? 'Within the next 7 days' : 'Nothing urgent'} icon="calendar" tone="sky" /><StatCard label="Categories" value={(categories.length - 1).toString()} detail="Across your pantry" icon="chart" tone="violet" /></section><section className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]"><div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><h2 className="text-lg font-bold text-slate-950">Pantry inventory</h2><p className="mt-1 text-xs text-slate-400">Manage everything you have at home</p></div><button onClick={() => setActiveView('Inventory')} className="text-sm font-bold text-emerald-600 hover:text-emerald-700">View all items →</button></div><div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:px-6"><div className="relative flex-1"><div className="pointer-events-none absolute left-3 top-3 text-slate-400"><Icon name="search" size={18} /></div><input aria-label="Search pantry" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your pantry..." className="w-full rounded-xl border-0 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none ring-1 ring-transparent transition placeholder:text-slate-400 focus:bg-white focus:ring-emerald-500" /></div><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border-0 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-600 outline-none ring-1 ring-transparent focus:bg-white focus:ring-emerald-500">{categories.map((entry) => <option key={entry}>{entry}</option>)}</select><button onClick={() => { setQuery(''); setCategory('All categories'); void loadItems() }} aria-label="Refresh inventory" className="flex items-center justify-center rounded-xl bg-slate-50 px-3 text-slate-500 hover:bg-slate-100"><Icon name="refresh" size={17} /></button></div><InventoryTable items={filteredItems} loading={loading} onEdit={openEdit} onDelete={removeItem} deletingId={deletingId} onAdd={openCreate} /></div><div className="space-y-6"><div className="rounded-2xl bg-slate-900 p-6 text-white shadow-xl shadow-slate-900/10"><div className="flex items-center justify-between"><div><p className="text-sm font-semibold text-slate-300">Stock health</p><p className="mt-2 text-3xl font-bold">{health}%</p></div><div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-emerald-400/30 text-emerald-300"><span className="text-xs font-bold">LIVE</span></div></div><p className="mt-7 text-xs leading-5 text-slate-400">Percentage of pantry items above the low-stock threshold.</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${health}%` }} /></div></div><AttentionCard items={lowStock} title="Low stock" icon="alert" empty="Your pantry is well stocked." tone="amber" onEdit={openEdit} /><AttentionCard items={expiryAlerts} title="Expiry alerts" icon="calendar" empty="No items expiring soon." tone="sky" onEdit={openEdit} /></div></section></>}
      </div></main>
    {modalOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"><div className="w-full max-w-lg rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8"><div className="mb-6 flex items-start justify-between"><div><h2 className="text-xl font-bold text-slate-950">{editingItem ? 'Edit pantry item' : 'Add pantry item'}</h2><p className="mt-1 text-sm text-slate-500">Keep your household inventory up to date.</p></div><button onClick={() => setModalOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close form"><Icon name="close" size={19} /></button></div><form onSubmit={saveItem} className="space-y-4"><label className="block text-sm font-semibold text-slate-700">Item name<input required maxLength={100} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Wholegrain bread" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold text-slate-700">Category<select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"><option>Produce</option><option>Dairy</option><option>Meat</option><option>Pantry staples</option><option>Snacks</option><option>Frozen</option><option>Drinks</option><option>Other</option></select></label><label className="block text-sm font-semibold text-slate-700">Quantity<div className="mt-2 flex"><input required min="0" step="0.01" type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} className="w-full rounded-l-xl border border-r-0 border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" /><input required maxLength={20} value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} className="w-28 rounded-r-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" placeholder="unit" /></div></label></div><label className="block text-sm font-semibold text-slate-700">Expiry date <span className="font-normal text-slate-400">(optional)</span><input type="date" value={form.expiry_date ?? ''} onChange={(event) => setForm({ ...form, expiry_date: event.target.value })} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" /></label><div className="flex gap-3 pt-3"><button type="button" onClick={() => setModalOpen(false)} className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50">Cancel</button><button disabled={saving} type="submit" className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60">{saving ? 'Saving...' : editingItem ? 'Save changes' : 'Add item'}</button></div></form></div></div>}
  </div>
}

function StatCard({ label, value, detail, icon, tone }: { label: string; value: string; detail: string; icon: IconName; tone: 'emerald' | 'amber' | 'sky' | 'violet' }) {
  const tones = { emerald: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', sky: 'bg-sky-50 text-sky-600', violet: 'bg-violet-50 text-violet-600' }
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon name={icon} size={19} /></div><span className="text-xs font-semibold text-slate-400">Live</span></div><p className="mt-5 text-3xl font-bold tracking-tight text-slate-950">{value}</p><p className="mt-1 text-sm font-semibold text-slate-600">{label}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></div>
}

function InventoryTable({ items, loading, onEdit, onDelete, deletingId, onAdd }: { items: PantryItem[]; loading: boolean; onEdit: (item: PantryItem) => void; onDelete: (item: PantryItem) => void; deletingId: number | null; onAdd: () => void }) {
  if (loading) return <div className="space-y-3 p-6">{[1, 2, 3, 4].map((row) => <div key={row} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
  if (!items.length) return <div className="px-6 py-16 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"><Icon name="box" size={25} /></div><h3 className="mt-4 font-bold text-slate-900">No pantry items found</h3><p className="mt-1 text-sm text-slate-500">Add an item or adjust your search to get started.</p><button onClick={onAdd} className="mt-4 text-sm font-bold text-emerald-600">Add your first item →</button></div>
  return <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left"><thead className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Item</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Quantity</th><th className="px-4 py-3">Expiry</th><th className="px-6 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-100">{items.slice(0, 8).map((item) => { const state = expiryState(item.expiry_date); return <tr key={item.id} className="group transition hover:bg-slate-50/60"><td className="px-6 py-4"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-emerald-700">{item.name.slice(0, 2).toUpperCase()}</div><span className="text-sm font-bold text-slate-800">{item.name}</span></div></td><td className="px-4 py-4"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">{item.category}</span></td><td className="px-4 py-4 text-sm font-semibold text-slate-700">{item.quantity} <span className="font-normal text-slate-400">{item.unit}</span>{item.quantity <= LOW_STOCK_THRESHOLD && <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-amber-400" title="Low stock" />}</td><td className={`px-4 py-4 text-sm ${state === 'soon' || state === 'expired' ? 'font-semibold text-amber-600' : 'text-slate-500'}`}>{formatDate(item.expiry_date)}</td><td className="px-6 py-4"><div className="flex justify-end gap-1 opacity-100 sm:opacity-0 sm:transition group-hover:opacity-100"><button onClick={() => onEdit(item)} className="rounded-lg p-2 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600" aria-label={`Edit ${item.name}`}><Icon name="edit" size={16} /></button><button disabled={deletingId === item.id} onClick={() => onDelete(item)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50" aria-label={`Delete ${item.name}`}><Icon name="trash" size={16} /></button></div></td></tr> })}</tbody></table>{items.length > 8 && <p className="border-t border-slate-100 px-6 py-3 text-center text-xs text-slate-400">Showing 8 of {items.length} items</p>}</div>
}

function AttentionCard({ items, title, icon, empty, tone, onEdit }: { items: PantryItem[]; title: string; icon: IconName; empty: string; tone: 'amber' | 'sky'; onEdit: (item: PantryItem) => void }) {
  const iconTone = tone === 'amber' ? 'bg-amber-50 text-amber-600' : 'bg-sky-50 text-sky-600'
  return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex items-center gap-3"><div className={`flex h-9 w-9 items-center justify-center rounded-lg ${iconTone}`}><Icon name={icon} size={17} /></div><h2 className="font-bold text-slate-900">{title}</h2><span className="ml-auto rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-500">{items.length}</span></div>{items.length ? <div className="mt-4 space-y-1">{items.slice(0, 3).map((item) => <button onClick={() => onEdit(item)} key={item.id} className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left hover:bg-slate-50"><span className="truncate text-sm font-semibold text-slate-700">{item.name}</span><span className="ml-3 shrink-0 text-xs text-slate-400">{item.quantity} {item.unit}</span></button>)}</div> : <p className="mt-4 text-sm text-slate-500">{empty}</p>}</div>
}

export default App
