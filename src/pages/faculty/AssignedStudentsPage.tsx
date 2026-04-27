import { useMemo } from 'react'
import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { Users } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import type { Student } from '@/types'
import { getYearForDepartment, phaseLabelForYear } from '@/data/academic'

export default function AssignedStudentsPage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.faculty.find((f) => f.id === user?.linkedId)

  // A faculty's "assigned students" are strictly those in:
  //   • the year(s) they teach (Faculty.assignedYears), AND
  //   • the year that matches their department (Anatomy → 1st Year etc.)
  // We deliberately do not fall back to "all department students" so a faculty
  // can never see students outside their teaching scope.
  const rows = useMemo<Student[]>(() => {
    if (!me) return []
    const yearsTaught = new Set(me.assignedYears)
    const deptYear = getYearForDepartment(me.department)
    if (deptYear) yearsTaught.add(deptYear)
    if (yearsTaught.size === 0) return []
    return data.students.filter((s) => yearsTaught.has(s.year))
  }, [data.students, me])

  const columns: Column<Student>[] = [
    {
      key: 'name',
      header: 'Student',
      render: (s) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-semibold text-sm">
            {s.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <div className="font-medium">{s.name}</div>
            <div className="text-xs text-slate-500">{s.rollNo}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'year',
      header: 'Phase',
      sortable: true,
      accessor: (s) => s.year,
      render: (s) => phaseLabelForYear(s.year),
    },
    { key: 'department', header: 'Department', sortable: true },
    { key: 'cgpa', header: 'CGPA', sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Assigned Students"
        subtitle={`Students in ${me?.department || 'your department'}`}
        icon={Users}
      />
      <DataTable columns={columns} rows={rows} pageSize={12} />
    </div>
  )
}
