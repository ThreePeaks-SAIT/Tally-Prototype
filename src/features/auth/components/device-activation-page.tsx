'use client'

import { Laptop, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { activateDevice } from '../actions/activate-device'
import { AuthFrame } from './login-page'

export function DeviceActivationPage() {
  const router = useRouter()
  const [activationCode, setActivationCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  return (
    <AuthFrame>
      <div className="mx-auto max-w-sm">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-info-soft text-primary">
          <ShieldCheck aria-hidden="true" size={27} />
        </div>
        <div className="mt-5 text-center">
          <h1 className="text-title-lg font-bold tracking-tight">Authorize this device</h1>
          <p className="mt-2 text-body-sm text-foreground-muted">
            Enter the one-time code provided by the owner before staff can sign in.
          </p>
        </div>

        <form
          className="mt-7 space-y-5"
          onSubmit={(event) => {
            event.preventDefault()
            setError(null)

            startTransition(async () => {
              const result = await activateDevice({ activationCode, displayName })
              if (!result.success) {
                setError(result.error)
                return
              }

              router.replace('/login')
              router.refresh()
            })
          }}
        >
          <div>
            <label className="text-body-sm font-semibold" htmlFor="device-name">Device label</label>
            <div className="relative mt-2">
              <Laptop aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle" size={18} />
              <input
                autoComplete="off"
                className="h-11 w-full rounded-md border border-border bg-surface pl-10 pr-3 text-body outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                disabled={isPending}
                id="device-name"
                maxLength={80}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Kitchen tablet"
                value={displayName}
              />
            </div>
            <p className="mt-2 text-caption text-foreground-muted">Name this shared device, not the person using it.</p>
          </div>

          <div>
            <label className="text-body-sm font-semibold" htmlFor="activation-code">Activation code</label>
            <input
              autoCapitalize="characters"
              autoComplete="one-time-code"
              className="mt-2 h-14 w-full rounded-md border border-border bg-surface px-3 text-center font-mono text-xl uppercase tracking-[0.25em] outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              disabled={isPending}
              id="activation-code"
              maxLength={8}
              onChange={(event) => setActivationCode(event.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase())}
              placeholder="AB12CD34"
              value={activationCode}
            />
          </div>

          {error && <p aria-live="polite" className="text-body-sm text-danger" role="alert">{error}</p>}

          <button
            className="flex h-12 w-full items-center justify-center gap-2 rounded bg-foreground px-5 text-body-sm font-semibold text-primary-foreground hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isPending || activationCode.length !== 8 || displayName.trim().length < 2}
            type="submit"
          >
            {isPending && <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />}
            Authorize device
          </button>
        </form>
      </div>
    </AuthFrame>
  )
}
