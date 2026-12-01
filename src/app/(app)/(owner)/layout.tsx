import { requireRole } from '@/features/auth/server'

export default async function OwnerLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireRole('owner')

  return children
}
