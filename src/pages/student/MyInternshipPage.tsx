import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { Briefcase } from 'lucide-react'
import EmptyState from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'

export default function MyInternshipPage() {
  const { user } = useAuth()
  const internships = useData((d) => d.internships.filter((i) => i.studentId === user?.linkedId))

  return (
    <div>
      <PageHeader title="My Internship" subtitle="Compulsory Rotating Medical Internship progress" icon={Briefcase} />

      {internships.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Briefcase}
            title="Internship not yet scheduled"
            description="Internship rotations are assigned after Phase 3 Part 2 is complete. Contact your academic coordinator if you believe this is an error."
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {internships.map((i) => (
            <div key={i.id} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold dark:text-slate-100">{i.department}</h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{i.hospital} · Batch {i.batch}</div>
                </div>
                <StatusBadge status={i.status} />
              </div>
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-slate-500 dark:text-slate-400">Start</dt>
                <dd className="dark:text-slate-200">{i.startDate}</dd>
                <dt className="text-slate-500 dark:text-slate-400">End</dt>
                <dd className="dark:text-slate-200">{i.endDate}</dd>
                <dt className="text-slate-500 dark:text-slate-400">Mentor</dt>
                <dd className="dark:text-slate-200">{i.mentor}</dd>
                {i.rating && (
                  <>
                    <dt className="text-slate-500 dark:text-slate-400">Rating</dt>
                    <dd className="dark:text-slate-200">{i.rating} / 5</dd>
                  </>
                )}
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
