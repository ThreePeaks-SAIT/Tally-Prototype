'use client'

import {
  Check,
  Clipboard,
  KeyRound,
  Laptop,
  LoaderCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  UserRound,
  UserRoundCheck,
  UserRoundX,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import {
  createStaffMember,
  generateDeviceActivationCode,
  resetStaffPin,
  revokeDevice,
  setStaffActive,
} from '../actions/manage-access'
import type { AccessSettingsData } from '../types'

type CredentialNotice = {
  eyebrow: string
  title: string
  value: string
  description: string
  expiresAt?: string
}

function formatDate(value: string | null) {
  if (!value) return 'Never'
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

function CredentialPanel({ notice, onClose }: { notice: CredentialNotice; onClose: () => void }) {
  const [copied, setCopied] = useState(false)

  return (
    <section aria-live="polite" className="rounded-lg border border-success/40 bg-success-soft p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="font-mono text-micro font-bold uppercase tracking-[0.14em] text-success">{notice.eyebrow}</p>
          <h2 className="mt-1 text-title-sm font-bold text-foreground">{notice.title}</h2>
          <p className="mt-1 max-w-2xl text-body-sm text-foreground-muted">{notice.description}</p>
        </div>
        <button className="text-caption font-semibold text-foreground-muted hover:text-foreground" onClick={onClose} type="button">
          Dismiss
        </button>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-md border border-success/30 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <code className="font-mono text-2xl font-bold tracking-[0.2em] text-foreground">{notice.value}</code>
        <button
          className="inline-flex h-10 items-center justify-center gap-2 rounded border border-border px-4 text-body-sm font-semibold hover:bg-surface-muted"
          onClick={async () => {
            await navigator.clipboard.writeText(notice.value)
            setCopied(true)
          }}
          type="button"
        >
          {copied ? <Check aria-hidden="true" size={16} /> : <Clipboard aria-hidden="true" size={16} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      {notice.expiresAt && <p className="mt-3 text-caption text-foreground-muted">Expires {formatDate(notice.expiresAt)}</p>}
    </section>
  )
}

export function AccessSettingsPage({ data }: { data: AccessSettingsData }) {
  const router = useRouter()
  const [staffName, setStaffName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<string | null>(null)
  const [notice, setNotice] = useState<CredentialNotice | null>(null)
  const [isPending, startTransition] = useTransition()

  const runAction = (key: string, action: () => Promise<void>) => {
    setError(null)
    setPendingAction(key)
    startTransition(async () => {
      try {
        await action()
      } finally {
        setPendingAction(null)
      }
    })
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="border-b border-border pb-5">
          <p className="font-mono text-micro font-bold uppercase tracking-[0.16em] text-primary">Owner settings</p>
          <h1 className="mt-1 text-display-sm font-bold tracking-tight text-foreground">Team & access</h1>
          <p className="mt-2 max-w-2xl text-body text-foreground-muted">
            Manage staff PINs and control which kitchen devices can access Tally.
          </p>
        </header>

        <nav aria-label="Settings sections" className="mt-5 flex gap-2 border-b border-border">
          <span aria-current="page" className="border-b-2 border-primary px-3 py-3 text-body-sm font-semibold text-primary">
            Team & access
          </span>
          <span className="px-3 py-3 text-body-sm font-medium text-foreground-subtle" title="Planned next">
            Inventory setup
          </span>
        </nav>

        <div className="mt-6 space-y-6">
          {notice && <CredentialPanel notice={notice} onClose={() => setNotice(null)} />}
          {error && (
            <p aria-live="polite" className="rounded-md border border-danger/30 bg-danger-soft px-4 py-3 text-body-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <section className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="border-b border-border p-5 sm:flex sm:items-start sm:justify-between sm:gap-6">
              <div>
                <div className="flex items-center gap-2">
                  <UserRound aria-hidden="true" className="text-primary" size={20} />
                  <h2 className="text-title-sm font-bold">Team members</h2>
                </div>
                <p className="mt-1 text-body-sm text-foreground-muted">Each person receives a unique four-digit PIN.</p>
              </div>

              <form
                className="mt-4 flex max-w-md gap-2 sm:mt-0 sm:flex-1"
                onSubmit={(event) => {
                  event.preventDefault()
                  runAction('create-staff', async () => {
                    const result = await createStaffMember(staffName)
                    if (!result.success) {
                      setError(result.error)
                      return
                    }

                    setNotice({
                      description: 'Share this PIN privately. It will not be shown again.',
                      eyebrow: 'Staff created',
                      title: `${staffName.trim()}'s initial PIN`,
                      value: result.credential,
                    })
                    setStaffName('')
                    router.refresh()
                  })
                }}
              >
                <label className="sr-only" htmlFor="staff-name">Staff member name</label>
                <input
                  className="h-10 min-w-0 flex-1 rounded border border-border bg-surface px-3 text-body-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  disabled={isPending}
                  id="staff-name"
                  maxLength={80}
                  onChange={(event) => setStaffName(event.target.value)}
                  placeholder="Staff member name"
                  value={staffName}
                />
                <button
                  className="inline-flex h-10 items-center gap-2 rounded bg-primary px-4 text-body-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={isPending || staffName.trim().length < 2}
                  type="submit"
                >
                  {pendingAction === 'create-staff' ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <Plus aria-hidden="true" size={16} />}
                  Add
                </button>
              </form>
            </div>

            <div className="divide-y divide-border-soft">
              {data.staff.map((member) => {
                const locked = member.lockedUntil && new Date(member.lockedUntil).getTime() > Date.now()
                return (
                  <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between" key={member.id}>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-foreground">{member.name}</p>
                        <span className="rounded-full bg-info-soft px-2 py-0.5 text-micro font-bold uppercase text-primary">{member.role}</span>
                        <span className={`rounded-full px-2 py-0.5 text-micro font-bold uppercase ${member.active ? 'bg-success-soft text-success' : 'bg-surface-muted text-foreground-muted'}`}>
                          {member.active ? 'Active' : 'Inactive'}
                        </span>
                        {locked && <span className="rounded-full bg-warning-soft px-2 py-0.5 text-micro font-bold uppercase text-warning">Locked</span>}
                      </div>
                      <p className="mt-1 text-caption text-foreground-muted">Added {formatDate(member.createdAt)}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        className="inline-flex h-9 items-center gap-2 rounded border border-border px-3 text-caption font-semibold hover:bg-surface-muted disabled:opacity-50"
                        disabled={isPending}
                        onClick={() => {
                          if (!window.confirm(`Generate a new PIN for ${member.name}? Their current PIN will stop working.`)) return
                          runAction(`reset-${member.id}`, async () => {
                            const result = await resetStaffPin(member.id)
                            if (!result.success) {
                              setError(result.error)
                              return
                            }
                            setNotice({
                              description: 'Their previous PIN no longer works. Share this new PIN privately.',
                              eyebrow: 'PIN reset',
                              title: `${member.name}'s new PIN`,
                              value: result.credential,
                            })
                          })
                        }}
                        type="button"
                      >
                        {pendingAction === `reset-${member.id}` ? <LoaderCircle aria-hidden="true" className="animate-spin" size={15} /> : <RotateCcw aria-hidden="true" size={15} />}
                        Reset PIN
                      </button>
                      <button
                        className="inline-flex h-9 items-center gap-2 rounded border border-border px-3 text-caption font-semibold hover:bg-surface-muted disabled:opacity-50"
                        disabled={isPending}
                        onClick={() => {
                          const verb = member.active ? 'Deactivate' : 'Activate'
                          if (!window.confirm(`${verb} ${member.name}?`)) return
                          runAction(`active-${member.id}`, async () => {
                            const result = await setStaffActive({ active: !member.active, staffId: member.id })
                            if (!result.success) {
                              setError(result.error)
                              return
                            }
                            router.refresh()
                          })
                        }}
                        type="button"
                      >
                        {pendingAction === `active-${member.id}` ? <LoaderCircle aria-hidden="true" className="animate-spin" size={15} /> : member.active ? <UserRoundX aria-hidden="true" size={15} /> : <UserRoundCheck aria-hidden="true" size={15} />}
                        {member.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-border bg-surface">
            <div className="border-b border-border p-5 sm:flex sm:items-start sm:justify-between sm:gap-6">
              <div>
                <div className="flex items-center gap-2">
                  <Laptop aria-hidden="true" className="text-primary" size={20} />
                  <h2 className="text-title-sm font-bold">Authorized devices</h2>
                </div>
                <p className="mt-1 text-body-sm text-foreground-muted">Only approved devices can show the PIN sign-in screen.</p>
              </div>
              <button
                className="mt-4 inline-flex h-10 items-center gap-2 rounded bg-primary px-4 text-body-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 sm:mt-0"
                disabled={isPending}
                onClick={() => {
                  runAction('activation-code', async () => {
                    const result = await generateDeviceActivationCode()
                    if (!result.success) {
                      setError(result.error)
                      return
                    }
                    setNotice({
                      description: 'Enter this one-time code on the new device. It is valid for 10 minutes.',
                      eyebrow: 'Device authorization',
                      expiresAt: result.expiresAt,
                      title: 'Activation code',
                      value: result.credential,
                    })
                  })
                }}
                type="button"
              >
                {pendingAction === 'activation-code' ? <LoaderCircle aria-hidden="true" className="animate-spin" size={16} /> : <KeyRound aria-hidden="true" size={16} />}
                Generate code
              </button>
            </div>

            <div className="divide-y divide-border-soft">
              {data.devices.length === 0 && (
                <div className="p-8 text-center">
                  <ShieldCheck aria-hidden="true" className="mx-auto text-foreground-subtle" size={28} />
                  <p className="mt-2 text-body-sm font-semibold">No devices authorized yet</p>
                </div>
              )}
              {data.devices.map((device) => (
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between" key={device.id}>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{device.displayName}</p>
                      {device.isCurrent && <span className="rounded-full bg-info-soft px-2 py-0.5 text-micro font-bold uppercase text-primary">This device</span>}
                      <span className={`rounded-full px-2 py-0.5 text-micro font-bold uppercase ${device.status === 'active' ? 'bg-success-soft text-success' : 'bg-surface-muted text-foreground-muted'}`}>
                        {device.status}
                      </span>
                    </div>
                    <p className="mt-1 text-caption text-foreground-muted">
                      Authorized {formatDate(device.authorizedAt)} · Last seen {formatDate(device.lastSeenAt)}
                    </p>
                  </div>
                  {device.status === 'active' && (
                    <button
                      className="h-9 rounded border border-danger/40 px-3 text-caption font-semibold text-danger hover:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={isPending || device.isCurrent}
                      onClick={() => {
                        if (!window.confirm(`Revoke access for ${device.displayName}?`)) return
                        runAction(`revoke-${device.id}`, async () => {
                          const result = await revokeDevice(device.id)
                          if (!result.success) {
                            setError(result.error)
                            return
                          }
                          router.refresh()
                        })
                      }}
                      title={device.isCurrent ? 'The current device cannot be revoked here.' : undefined}
                      type="button"
                    >
                      {pendingAction === `revoke-${device.id}` ? 'Revoking...' : 'Revoke'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}
