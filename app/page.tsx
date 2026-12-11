import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { LabDashboard } from '@/components/lab-dashboard'
import { auth } from '@/lib/auth'
import { getLabData } from '@/lib/lab-actions'

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')
  const data = await getLabData()
  return <LabDashboard initialData={data} />
}
