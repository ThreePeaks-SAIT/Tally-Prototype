'use client'

import { ArrowRight, LoaderCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'

import { signInWithPin } from '../actions/sign-in'

const PIN_LENGTH = 4

export function LoginPage() {
  const router = useRouter()
  const inputRefs = useRef<Array<HTMLInputElement | null>>([])
  const [digits, setDigits] = useState<string[]>(Array(PIN_LENGTH).fill(''))
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const updateDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const nextDigits = [...digits]
    nextDigits[index] = digit
    setDigits(nextDigits)
    setError(null)

    if (digit && index < PIN_LENGTH - 1) inputRefs.current[index + 1]?.focus()
  }

  const submit = () => {
    const pin = digits.join('')
    setError(null)

    startTransition(async () => {
      const result = await signInWithPin(pin)
      if (!result.success) {
        setError(result.error)
        setDigits(Array(PIN_LENGTH).fill(''))
        inputRefs.current[0]?.focus()
        return
      }

      router.replace('/dashboard')
      router.refresh()
    })
  }

  return (
    <AuthFrame>
      <div className="mx-auto max-w-sm text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-xl bg-foreground text-3xl font-bold text-primary-foreground">
          T
        </div>
        <h1 className="mt-5 text-display-sm font-bold tracking-tight">Tally</h1>
        <p className="mt-1 font-mono text-micro uppercase tracking-[0.2em] text-foreground-muted">
          Sierra Cafe · Kitchen Inventory
        </p>

        <form
          className="mt-9"
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <h2 className="text-title-sm font-semibold">Enter your 4-digit code</h2>
          <p className="mt-1 text-body-sm text-foreground-muted">Owners and staff each have their own code.</p>

          <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
            {digits.map((digit, index) => (
              <input
                aria-label={`Code digit ${index + 1}`}
                autoComplete="off"
                className="h-20 min-w-0 rounded-md border border-foreground bg-surface text-center font-mono text-3xl font-semibold outline-none transition-shadow focus:ring-2 focus:ring-primary focus:ring-offset-2"
                disabled={isPending}
                inputMode="numeric"
                key={index}
                maxLength={1}
                onChange={(event) => updateDigit(index, event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Backspace' && !digits[index] && index > 0) {
                    inputRefs.current[index - 1]?.focus()
                  }
                }}
                onPaste={(event) => {
                  const pastedDigits = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, PIN_LENGTH)
                  if (!pastedDigits) return

                  event.preventDefault()
                  setDigits(Array.from({ length: PIN_LENGTH }, (_, position) => pastedDigits[position] ?? ''))
                  inputRefs.current[Math.min(pastedDigits.length, PIN_LENGTH) - 1]?.focus()
                }}
                pattern="[0-9]"
                ref={(element) => {
                  inputRefs.current[index] = element
                }}
                type="password"
                value={digit}
              />
            ))}
          </div>

          {error && (
            <p aria-live="polite" className="mt-4 text-body-sm text-danger" role="alert">
              {error}
            </p>
          )}

          <button
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded bg-foreground px-5 text-body-sm font-semibold text-primary-foreground transition-colors hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isPending || digits.some((digit) => !digit)}
            type="submit"
          >
            {isPending ? <LoaderCircle aria-hidden="true" className="animate-spin" size={18} /> : 'Sign in'}
            {!isPending && <ArrowRight aria-hidden="true" size={17} />}
          </button>
        </form>

        <p className="mt-5 text-caption text-foreground-muted">Forgot your code? Ask Kim.</p>
      </div>
    </AuthFrame>
  )
}

export function AuthFrame({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <section className="w-full max-w-lg rounded-xl border border-border bg-surface px-6 py-10 shadow-elevated sm:px-12">
        {children}
      </section>
    </main>
  )
}
