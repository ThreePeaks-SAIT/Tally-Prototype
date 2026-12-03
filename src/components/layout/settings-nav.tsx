import Link from 'next/link'

const sections = [
  { href: '/settings/access', label: 'Team & access', value: 'access' },
  { href: '/settings/inventory', label: 'Inventory setup', value: 'inventory' },
] as const

export function SettingsNav({ active }: { active: (typeof sections)[number]['value'] }) {
  return (
    <nav aria-label="Settings sections" className="mt-5 flex gap-2 overflow-x-auto border-b border-border">
      {sections.map((section) => (
        <Link
          aria-current={active === section.value ? 'page' : undefined}
          className={active === section.value
            ? 'whitespace-nowrap border-b-2 border-primary px-3 py-3 text-body-sm font-semibold text-primary'
            : 'whitespace-nowrap px-3 py-3 text-body-sm font-medium text-foreground-muted hover:text-foreground'}
          href={section.href}
          key={section.value}
        >
          {section.label}
        </Link>
      ))}
    </nav>
  )
}
