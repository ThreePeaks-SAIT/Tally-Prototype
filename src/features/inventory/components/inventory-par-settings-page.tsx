'use client'

import { AlertCircle, CheckCircle2, LoaderCircle, Search, SlidersHorizontal } from 'lucide-react'
import { useMemo, useState, useTransition } from 'react'

import { SettingsNav } from '@/components/layout/settings-nav'

import { saveParLevels } from '../actions/save-par-levels'
import type { InventoryParSettingsData } from '../types'

type ParValues = Record<string, string>

function createParValues(data: InventoryParSettingsData): ParValues {
  return Object.fromEntries(data.items.map((item) => [item.id, item.parLevel?.toString() ?? '']))
}

function normalize(value: string) {
  return value.trim().toLocaleLowerCase()
}

function formatCountDate(value: string | null) {
  if (!value) return null
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium' }).format(new Date(value))
}

export function InventoryParSettingsPage({ data }: { data: InventoryParSettingsData }) {
  const [values, setValues] = useState<ParValues>(() => createParValues(data))
  const [savedValues, setSavedValues] = useState<ParValues>(() => createParValues(data))
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('all')
  const [status, setStatus] = useState('all')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const changedItemIds = useMemo(
    () => data.items.filter((item) => values[item.id] !== savedValues[item.id]).map((item) => item.id),
    [data.items, savedValues, values],
  )

  const visibleItems = useMemo(() => {
    const normalizedQuery = normalize(query)

    return data.items.filter((item) => {
      const matchesQuery = !normalizedQuery
        || normalize(`${item.description} ${item.vendorName} ${item.unitSize}`).includes(normalizedQuery)
      const matchesLocation = location === 'all'
        || (location === 'unassigned' ? item.storageLocationName === null : item.storageLocationName === location)
      const hasPar = values[item.id].trim() !== ''
      const matchesStatus = status === 'all' || (status === 'missing' ? !hasPar : hasPar)

      return matchesQuery && matchesLocation && matchesStatus
    })
  }, [data.items, location, query, status, values])

  const missingParCount = data.items.filter((item) => values[item.id].trim() === '').length

  const handleSave = () => {
    setMessage(null)
    const updates = changedItemIds.map((itemId) => {
      const rawValue = values[itemId].trim()
      return { itemId, parLevel: rawValue === '' ? null : Number(rawValue) }
    })

    if (updates.some((update) => update.parLevel !== null && (!Number.isFinite(update.parLevel) || update.parLevel < 0))) {
      setMessage({ type: 'error', text: 'PAR levels must be zero or a positive number.' })
      return
    }

    startTransition(async () => {
      const result = await saveParLevels(updates)
      if (!result.success) {
        setMessage({ type: 'error', text: result.error })
        return
      }

      const confirmedValues = { ...values }
      result.savedParLevels.forEach((item) => {
        confirmedValues[item.itemId] = item.parLevel?.toString() ?? ''
      })
      setValues(confirmedValues)
      setSavedValues(confirmedValues)
      setMessage({
        type: 'success',
        text: `${result.updatedCount} PAR ${result.updatedCount === 1 ? 'level' : 'levels'} saved. Inventory and order quantities are now updated.`,
      })
    })
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-border pb-5">
          <p className="font-mono text-micro font-bold uppercase tracking-[0.16em] text-primary">Owner settings</p>
          <div className="mt-1 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-page-title font-bold tracking-tight text-foreground">Inventory setup</h1>
              <p className="mt-2 max-w-2xl text-body text-foreground-muted">
                Set the target stock level for each item. Tally uses PAR minus the current count to calculate what needs ordering.
              </p>
              <p className="mt-1 text-caption text-foreground-subtle">Enter whole units, or type a fraction such as 0.25 when needed.</p>
            </div>
            <div className="shrink-0 rounded-md border border-border bg-surface px-4 py-3 text-right">
              <p className="text-title-sm font-bold text-foreground">{missingParCount}</p>
              <p className="text-caption text-foreground-muted">items missing PAR</p>
            </div>
          </div>
        </header>

        <SettingsNav active="inventory" />

        <section className="mt-6 overflow-hidden rounded-lg border border-border bg-surface">
          <div className="border-b border-border p-4 sm:p-5">
            <div className="grid gap-3 lg:grid-cols-[minmax(260px,1fr)_220px_180px_auto]">
              <label className="relative block">
                <span className="sr-only">Search inventory items</span>
                <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" size={18} />
                <input
                  className="h-11 w-full rounded border border-border bg-surface pl-10 pr-3 text-body-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search items..."
                  type="search"
                  value={query}
                />
              </label>

              <label>
                <span className="sr-only">Filter by storage location</span>
                <select
                  className="h-11 w-full rounded border border-border bg-surface px-3 text-body-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  onChange={(event) => setLocation(event.target.value)}
                  value={location}
                >
                  <option value="all">All locations</option>
                  {data.storageLocations.map((name) => <option key={name} value={name}>{name}</option>)}
                  <option value="unassigned">Unassigned</option>
                </select>
              </label>

              <label>
                <span className="sr-only">Filter by PAR status</span>
                <select
                  className="h-11 w-full rounded border border-border bg-surface px-3 text-body-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  onChange={(event) => setStatus(event.target.value)}
                  value={status}
                >
                  <option value="all">All PAR levels</option>
                  <option value="missing">PAR missing</option>
                  <option value="set">PAR configured</option>
                </select>
              </label>

              <div className="flex h-11 items-center gap-2 whitespace-nowrap px-1 text-caption font-semibold text-foreground-muted">
                <SlidersHorizontal aria-hidden="true" size={16} />
                {visibleItems.length} of {data.items.length} items
              </div>
            </div>
          </div>

          {message && (
            <div
              aria-live="polite"
              className={`m-4 flex items-start gap-2 rounded-md border px-4 py-3 text-body-sm sm:m-5 ${message.type === 'success' ? 'border-success/30 bg-success-soft text-success' : 'border-danger/30 bg-danger-soft text-danger'}`}
              role={message.type === 'error' ? 'alert' : 'status'}
            >
              {message.type === 'success' ? <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0" size={17} /> : <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={17} />}
              {message.text}
            </div>
          )}

          <div className="divide-y divide-border-soft">
            {visibleItems.map((item) => {
              const changed = values[item.id] !== savedValues[item.id]
              return (
                <div className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_140px_140px] sm:items-center sm:px-5" key={item.id}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground">{item.description}</p>
                      {changed && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-micro font-bold uppercase text-warning">Unsaved</span>}
                    </div>
                    <p className="mt-1 text-caption text-foreground-muted">
                      {item.vendorName} · {item.packSize} × {item.unitSize} · {item.storageLocationName ?? 'Unassigned'}
                    </p>
                  </div>

                  <div>
                    <p className="text-micro font-bold uppercase tracking-wide text-foreground-subtle">Last count</p>
                    <p className="mt-1 text-body-sm font-semibold text-foreground">{item.currentQuantity ?? 'Not counted'}</p>
                    {item.lastCountedAt && <p className="text-caption text-foreground-subtle">{formatCountDate(item.lastCountedAt)}</p>}
                  </div>

                  <label>
                    <span className="text-micro font-bold uppercase tracking-wide text-foreground-subtle">PAR level</span>
                    <input
                      aria-label={`PAR level for ${item.description}`}
                      className={`mt-1 h-10 w-full rounded border bg-surface px-3 text-right font-mono text-body outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${changed ? 'border-warning' : 'border-border'}`}
                      inputMode="decimal"
                      min="0"
                      onChange={(event) => {
                        setValues((current) => ({ ...current, [item.id]: event.target.value }))
                        setMessage(null)
                      }}
                      placeholder="Not set"
                      step="1"
                      type="number"
                      value={values[item.id]}
                    />
                  </label>
                </div>
              )
            })}

            {visibleItems.length === 0 && (
              <div className="px-5 py-14 text-center">
                <p className="text-body-sm font-semibold text-foreground">No items match these filters</p>
                <p className="mt-1 text-caption text-foreground-muted">Change the search or filter selection.</p>
              </div>
            )}
          </div>

          <footer className="sticky bottom-0 flex flex-col gap-3 border-t border-border bg-surface/95 p-4 backdrop-blur sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-body-sm text-foreground-muted">
              {changedItemIds.length === 0 ? 'All changes are saved.' : `${changedItemIds.length} unsaved ${changedItemIds.length === 1 ? 'change' : 'changes'}`}
            </p>
            <button
              className="inline-flex h-11 items-center justify-center gap-2 rounded bg-primary px-5 text-body-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isPending || changedItemIds.length === 0}
              onClick={handleSave}
              type="button"
            >
              {isPending && <LoaderCircle aria-hidden="true" className="animate-spin" size={17} />}
              {isPending
                ? 'Saving...'
                : changedItemIds.length > 0
                  ? `Save ${changedItemIds.length} ${changedItemIds.length === 1 ? 'change' : 'changes'}`
                  : 'Save changes'}
            </button>
          </footer>
        </section>
      </div>
    </main>
  )
}
