import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import DataTable, { type Column } from '@/components/DataTable'
import { Users, Plus, Download, Filter, UploadCloud, ChevronDown, Lock } from 'lucide-react'
import type { Student, YearLevel } from '@/types'
import { setData } from '@/data/store'
import Modal from '@/components/Modal'
import BulkUploadModal from '@/components/BulkUploadModal'
import {
  getAllowedYearsForUser,
  DEPARTMENT_TO_YEAR,
  getAllowedSubjectsForYear,
  phaseLabelForYear,
} from '@/data/academic'

export default function StudentsPage() {
  const { user } = useAuth()
  const students = useData((d) => d.students)
  const depts = useData((d) => d.departments)
  const allYears = useData((d) => d.years)
  const navigate = useNavigate()

  // HOD scope: only the year the department teaches (Anatomy → 1st Year etc.).
  const allowedYears = useMemo<YearLevel[]>(() => {
    const a = getAllowedYearsForUser(user?.role, user?.department)
    return a.length ? a : allYears
  }, [user?.role, user?.department, allYears])

  // Show the year filter as locked when the user can only see one year.
  const isYearLocked = user?.role === 'hod' && allowedYears.length < allYears.length
  const years = isYearLocked ? allowedYears : allYears

  const [year, setYear] = useState<string>(
    () => (allowedYears.length === 1 ? allowedYears[0]! : 'All')
  )
  const [dept, setDept] = useState<string>('All')
  const [status, setStatus] = useState<string>('All')
  const [showAdd, setShowAdd] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [addMenu, setAddMenu] = useState(false)
  const [exportMenu, setExportMenu] = useState(false)

  // When a specific year is selected, the Department dropdown only lists the
  // departments that teach that year (e.g. 1st Year → Anatomy / Physiology /
  // Biochemistry only). This keeps subject/department-coupled filters honest.
  const deptOptions = useMemo(() => {
    if (year === 'All') return depts
    const yearTyped = year as YearLevel
    return depts.filter((d) => DEPARTMENT_TO_YEAR[d] === yearTyped)
  }, [depts, year])

  // If the previously chosen department isn't valid for the new year, reset it.
  const effectiveDept =
    dept !== 'All' && !deptOptions.includes(dept) ? 'All' : dept

  const filtered = useMemo(() => {
    return students.filter(
      (s) =>
        allowedYears.includes(s.year) &&
        (year === 'All' || s.year === year) &&
        (effectiveDept === 'All' || s.department === effectiveDept) &&
        (status === 'All' || s.status === status)
    )
  }, [students, year, effectiveDept, status, allowedYears])

  function saveBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  function exportData(format: 'csv' | 'xlsx') {
    if (filtered.length === 0) {
      alert('No students to export with current filter.')
      return
    }
    const rows = filtered.map((s) => ({
      'Roll No': s.rollNo,
      'Name': s.name,
      'Email': s.email,
      'Phone': s.phone,
      'Phase': phaseLabelForYear(s.year),
      'Department': s.department,
      'Status': s.status,
      'Admission Date': s.admissionDate,
      'Date of Birth': s.dob,
      'Gender': s.gender,
      'Blood Group': s.bloodGroup,
      'CGPA': s.cgpa,
      'Fees Paid': s.feesPaid,
      'Fees Due': s.feesDue,
      'Mentor': s.mentor || '',
      'Address': s.address,
      'City': s.city || '',
      'State': s.state || '',
      'Pin Code': s.pinCode || '',
      'Permanent Address': s.permanentAddress || '',
      'Aadhar': s.aadharNumber || '',
      'PAN': s.panCardNo || '',
      'Application No': s.applicationNo || '',
      'Batch': s.batch || '',
      'Seat Alloted': s.seatAlloted || '',
      'Subject Alloted': s.subjectAlloted || '',
      'Mother Tongue': s.motherTongue || '',
      'Religion': s.religion || '',
      'Father Name': s.fatherName || s.parentName,
      'Father Mobile': s.fatherMobile || s.parentPhone,
      'Father Email': s.fatherEmail || '',
      'Mother Name': s.motherName || '',
      'Mother Mobile': s.motherMobile || '',
      'Mother Email': s.motherEmail || '',
      'Documents Verified': s.documentsVerified ? 'Yes' : 'No',
    }))

    const headers = Object.keys(rows[0])
    const stamp = new Date().toISOString().slice(0, 10)

    if (format === 'csv') {
      const csv = [
        headers.join(','),
        ...rows.map((r) =>
          headers
            .map((h) => `"${String((r as Record<string, unknown>)[h] ?? '').replace(/"/g, '""')}"`)
            .join(',')
        ),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `jjmmc-students-${stamp}.csv`)
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = headers.map((h) => ({ wch: Math.min(28, Math.max(h.length + 2, 14)) }))
      XLSX.utils.book_append_sheet(wb, ws, 'Students')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(
        new Blob([out], { type: 'application/octet-stream' }),
        `jjmmc-students-${stamp}.xlsx`
      )
    }
    setExportMenu(false)
  }

  const columns: Column<Student>[] = [
    {
      key: 'name',
      header: 'Student',
      sortable: true,
      accessor: (s) => s.name,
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
      render: (s) => (
        <div className="font-medium text-slate-800 dark:text-slate-100">{phaseLabelForYear(s.year)}</div>
      ),
    },
    { key: 'department', header: 'Subject / Department', sortable: true },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    {
      key: 'feesDue',
      header: 'Fees Due',
      sortable: true,
      accessor: (s) => s.feesDue,
      render: (s) => (
        <span className={s.feesDue > 0 ? 'text-rose-600 font-semibold' : 'text-emerald-600'}>
          ₹{s.feesDue.toLocaleString('en-IN')}
        </span>
      ),
    },
    { key: 'cgpa', header: 'CGPA', sortable: true },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      accessor: (s) => s.status,
      render: (s) => <StatusBadge status={s.status} />,
    },
  ]

  return (
    <div>
      <PageHeader
        title="Students"
        subtitle="Directory of all enrolled students across all years and departments"
        icon={Users}
        actions={
          <>
            <div className="relative">
              <button className="btn-secondary" onClick={() => setExportMenu((o) => !o)}>
                <Download className="w-4 h-4" /> Export
                <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
              </button>
              {exportMenu && (
                <div
                  className="absolute right-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-card py-1 z-20"
                  onMouseLeave={() => setExportMenu(false)}
                >
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => exportData('xlsx')}
                  >
                    <Download className="w-4 h-4" /> Excel (.xlsx)
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => exportData('csv')}
                  >
                    <Download className="w-4 h-4" /> CSV (.csv)
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <div className="px-3 py-1 text-[10px] text-slate-400 uppercase tracking-wide">
                    {filtered.length} record{filtered.length !== 1 ? 's' : ''} (current filter)
                  </div>
                </div>
              )}
            </div>
            <button className="btn-secondary" onClick={() => setShowBulk(true)}>
              <UploadCloud className="w-4 h-4" /> Bulk Upload
            </button>
            <div className="relative">
              <div className="flex">
                <button
                  className="btn-primary !rounded-r-none"
                  onClick={() => setShowAdd(true)}
                >
                  <Plus className="w-4 h-4" /> New Student
                </button>
                <button
                  type="button"
                  className="btn-primary !rounded-l-none border-l border-brand-900/30 !px-2"
                  onClick={() => setAddMenu((o) => !o)}
                  aria-label="More add options"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
              {addMenu && (
                <div
                  className="absolute right-0 mt-1 w-56 bg-white border border-slate-200 rounded-xl shadow-card py-1 z-20"
                  onMouseLeave={() => setAddMenu(false)}
                >
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => { setAddMenu(false); setShowAdd(true) }}
                  >
                    <Plus className="w-4 h-4" /> Add Single Student
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => { setAddMenu(false); setShowBulk(true) }}
                  >
                    <UploadCloud className="w-4 h-4" /> Upload CSV / Excel
                  </button>
                </div>
              )}
            </div>
          </>
        }
      />

      <div className="card p-4 mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-slate-600 text-sm">
          <Filter className="w-4 h-4" /> Filters:
        </div>
        <select
          className="input !w-auto"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          disabled={isYearLocked && years.length === 1}
        >
          {!(isYearLocked && years.length === 1) && <option value="All">All phases</option>}
          {years.map((y) => (
            <option key={y} value={y}>
              {phaseLabelForYear(y)}
            </option>
          ))}
        </select>
        {isYearLocked && (
          <span className="text-[11px] inline-flex items-center gap-1 text-slate-500 bg-slate-50 border border-slate-200 px-2 py-1 rounded">
            <Lock className="w-3 h-3" /> Locked to {allowedYears.map((y) => phaseLabelForYear(y)).join(', ')}
          </span>
        )}
        <select
          className="input !w-auto"
          value={effectiveDept}
          onChange={(e) => setDept(e.target.value)}
        >
          <option value="All">
            {year === 'All'
              ? 'All Departments'
              : `All ${phaseLabelForYear(year as YearLevel)} departments`}
          </option>
          {deptOptions.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="All">All Status</option>
          <option>Active</option>
          <option>On Leave</option>
          <option>Dropped</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        pageSize={12}
        onRowClick={(s) => navigate(`/students/${s.id}`)}
      />

      <AddStudentModal open={showAdd} onClose={() => setShowAdd(false)} />
      <BulkUploadModal open={showBulk} onClose={() => setShowBulk(false)} />
    </div>
  )
}

function AddStudentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const years = useData((d) => d.years)
  const depts = useData((d) => d.departments)
  const [section, setSection] = useState<'basic' | 'contact' | 'parent' | 'admin'>('basic')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    gender: 'Male' as Student['gender'],
    year: '1st Year' as YearLevel,
    department: 'Anatomy',
    courseType: 'MBBS',
    batch: '2025-26',
    seatAlloted: '',
    subjectAlloted: '',
    dob: '',
    bloodGroup: '',
    pucRegNo: '',
    motherTongue: '',
    religion: '',
    address: '',
    city: '',
    pinCode: '',
    aadharNumber: '',
    panCardNo: '',
    permanentAddress: '',
    permanentCity: '',
    state: '',
    permanentPincode: '',
    permanentState: '',
    fatherName: '',
    fatherMobile: '',
    fatherAadhar: '',
    fatherPanCard: '',
    fatherEmail: '',
    motherName: '',
    motherMobile: '',
    motherEmail: '',
    studentWhatsapp: '',
    fatherWhatsapp: '',
    motherWhatsapp: '',
    applicationNo: '',
    feesReceiptNo: '',
  })

  function upd<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm({ ...form, [k]: v })
  }

  function submit() {
    if (!form.name || !form.email) {
      alert('Name and Email are required')
      setSection('basic')
      return
    }
    const phaseSubjects = getAllowedSubjectsForYear(form.year)
    const effectiveDept = (form.subjectAlloted || form.department).trim()
    if (!effectiveDept || !phaseSubjects.includes(effectiveDept)) {
      alert(`For ${form.year}, pick a department from this phase: ${phaseSubjects.join(', ')}.`)
      setSection('basic')
      return
    }
    setData((d) => {
      const id = `STU${String(d.students.length + 1).padStart(4, '0')}`
      d.students.unshift({
        id,
        rollNo: `MBBS${form.year.charAt(0)}${String(d.students.length + 1).padStart(3, '0')}`,
        name: form.name,
        email: form.email,
        phone: form.phone,
        year: form.year,
        department: effectiveDept,
        admissionDate: new Date().toISOString().slice(0, 10),
        dob: form.dob || '2005-01-01',
        gender: form.gender,
        bloodGroup: form.bloodGroup || 'O+',
        address: form.address || '—',
        parentName: form.fatherName || '',
        parentPhone: form.fatherMobile || '',
        status: 'Active',
        feesDue: 0,
        feesPaid: 0,
        cgpa: 0,
        documentsVerified: false,
        courseType: form.courseType,
        batch: form.batch,
        seatAlloted: form.seatAlloted,
        subjectAlloted: form.subjectAlloted.trim() || undefined,
        pucRegNo: form.pucRegNo,
        motherTongue: form.motherTongue,
        religion: form.religion,
        city: form.city,
        pinCode: form.pinCode,
        aadharNumber: form.aadharNumber,
        panCardNo: form.panCardNo,
        permanentAddress: form.permanentAddress,
        permanentCity: form.permanentCity,
        state: form.state,
        permanentPincode: form.permanentPincode,
        permanentState: form.permanentState,
        fatherName: form.fatherName,
        fatherMobile: form.fatherMobile,
        fatherAadhar: form.fatherAadhar,
        fatherPanCard: form.fatherPanCard,
        fatherEmail: form.fatherEmail,
        motherName: form.motherName,
        motherMobile: form.motherMobile,
        motherEmail: form.motherEmail,
        studentWhatsapp: form.studentWhatsapp,
        fatherWhatsapp: form.fatherWhatsapp,
        motherWhatsapp: form.motherWhatsapp,
        applicationNo: form.applicationNo,
        feesReceiptNo: form.feesReceiptNo,
      })
      return d
    })
    onClose()
  }

  const sections: { id: typeof section; label: string }[] = [
    { id: 'basic', label: 'Student Basics' },
    { id: 'contact', label: 'Contact & ID' },
    { id: 'parent', label: 'Parents' },
    { id: 'admin', label: 'Admission' },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add New Student"
      size="lg"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={submit}>Create Student</button>
        </>
      }
    >
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-4 w-fit flex-wrap">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className={`px-3 py-1.5 text-sm rounded-lg transition ${
              section === s.id ? 'bg-white shadow-soft text-slate-800 font-semibold' : 'text-slate-600'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {section === 'basic' && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="label">Student Name *</label>
            <input className="input" value={form.name} onChange={(e) => upd('name', e.target.value)} />
          </div>
          <div>
            <label className="label">Email Address *</label>
            <input className="input" type="email" value={form.email} onChange={(e) => upd('email', e.target.value)} />
          </div>
          <div>
            <label className="label">Sex</label>
            <select className="input" value={form.gender} onChange={(e) => upd('gender', e.target.value as any)}>
              <option>Male</option>
              <option>Female</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label className="label">Course Type</label>
            <input className="input" value={form.courseType} onChange={(e) => upd('courseType', e.target.value)} placeholder="MBBS / MD / MS" />
          </div>
          <div>
            <label className="label">Batch</label>
            <input className="input" value={form.batch} onChange={(e) => upd('batch', e.target.value)} placeholder="2025-26" />
          </div>
          <div>
            <label className="label">Phase</label>
            <select
              className="input"
              value={form.year}
              onChange={(e) => {
                const newYear = e.target.value as YearLevel
                const choices = getAllowedSubjectsForYear(newYear).filter((s) => depts.includes(s))
                const first = choices[0] || ''
                setForm((prev) => ({
                  ...prev,
                  year: newYear,
                  department: choices.includes(prev.department) ? prev.department : first,
                  subjectAlloted: '',
                }))
              }}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {phaseLabelForYear(y)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Department (phase subject)</label>
            <select className="input" value={form.department} onChange={(e) => upd('department', e.target.value)}>
              {getAllowedSubjectsForYear(form.year)
                .filter((s) => depts.includes(s))
                .map((d) => (
                  <option key={d}>{d}</option>
                ))}
            </select>
          </div>
          <div>
            <label className="label">Seat Alloted</label>
            <input className="input" value={form.seatAlloted} onChange={(e) => upd('seatAlloted', e.target.value)} />
          </div>
          <div>
            <label className="label">Subject allotted (optional)</label>
            <select className="input" value={form.subjectAlloted} onChange={(e) => upd('subjectAlloted', e.target.value)}>
              <option value="">— Same as department —</option>
              {getAllowedSubjectsForYear(form.year)
                .filter((s) => depts.includes(s))
                .map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="label">Date of Birth</label>
            <input className="input" type="date" value={form.dob} onChange={(e) => upd('dob', e.target.value)} />
          </div>
          <div>
            <label className="label">Blood Group</label>
            <input className="input" value={form.bloodGroup} onChange={(e) => upd('bloodGroup', e.target.value)} />
          </div>
          <div>
            <label className="label">PUC Reg No</label>
            <input className="input" value={form.pucRegNo} onChange={(e) => upd('pucRegNo', e.target.value)} />
          </div>
          <div>
            <label className="label">Mother Tongue</label>
            <input className="input" value={form.motherTongue} onChange={(e) => upd('motherTongue', e.target.value)} />
          </div>
          <div>
            <label className="label">Religion</label>
            <input className="input" value={form.religion} onChange={(e) => upd('religion', e.target.value)} />
          </div>
        </div>
      )}

      {section === 'contact' && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label">Student Mobile No</label>
            <input className="input" value={form.phone} onChange={(e) => upd('phone', e.target.value)} />
          </div>
          <div>
            <label className="label">Student Whatsapp No</label>
            <input className="input" value={form.studentWhatsapp} onChange={(e) => upd('studentWhatsapp', e.target.value)} />
          </div>
          <div>
            <label className="label">Aadhar Number</label>
            <input className="input" value={form.aadharNumber} onChange={(e) => upd('aadharNumber', e.target.value)} />
          </div>
          <div>
            <label className="label">Student PAN Card No</label>
            <input className="input" value={form.panCardNo} onChange={(e) => upd('panCardNo', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Present Address</label>
            <textarea className="input" rows={2} value={form.address} onChange={(e) => upd('address', e.target.value)} />
          </div>
          <div>
            <label className="label">City</label>
            <input className="input" value={form.city} onChange={(e) => upd('city', e.target.value)} />
          </div>
          <div>
            <label className="label">Pin Code</label>
            <input className="input" value={form.pinCode} onChange={(e) => upd('pinCode', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Permanent Address</label>
            <textarea className="input" rows={2} value={form.permanentAddress} onChange={(e) => upd('permanentAddress', e.target.value)} />
          </div>
          <div>
            <label className="label">City (Permanent)</label>
            <input className="input" value={form.permanentCity} onChange={(e) => upd('permanentCity', e.target.value)} />
          </div>
          <div>
            <label className="label">State</label>
            <input className="input" value={form.state} onChange={(e) => upd('state', e.target.value)} />
          </div>
          <div>
            <label className="label">Pincode (Permanent)</label>
            <input className="input" value={form.permanentPincode} onChange={(e) => upd('permanentPincode', e.target.value)} />
          </div>
          <div>
            <label className="label">State (Permanent)</label>
            <input className="input" value={form.permanentState} onChange={(e) => upd('permanentState', e.target.value)} />
          </div>
        </div>
      )}

      {section === 'parent' && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 text-xs font-semibold uppercase text-slate-500 mt-1">Father</div>
          <div>
            <label className="label">Father Name</label>
            <input className="input" value={form.fatherName} onChange={(e) => upd('fatherName', e.target.value)} />
          </div>
          <div>
            <label className="label">Father Mobile No</label>
            <input className="input" value={form.fatherMobile} onChange={(e) => upd('fatherMobile', e.target.value)} />
          </div>
          <div>
            <label className="label">Father Whatsapp No</label>
            <input className="input" value={form.fatherWhatsapp} onChange={(e) => upd('fatherWhatsapp', e.target.value)} />
          </div>
          <div>
            <label className="label">Father Email</label>
            <input className="input" type="email" value={form.fatherEmail} onChange={(e) => upd('fatherEmail', e.target.value)} />
          </div>
          <div>
            <label className="label">Father Aadhar No</label>
            <input className="input" value={form.fatherAadhar} onChange={(e) => upd('fatherAadhar', e.target.value)} />
          </div>
          <div>
            <label className="label">Father PAN Card No</label>
            <input className="input" value={form.fatherPanCard} onChange={(e) => upd('fatherPanCard', e.target.value)} />
          </div>

          <div className="sm:col-span-2 text-xs font-semibold uppercase text-slate-500 mt-3">Mother</div>
          <div>
            <label className="label">Mother Name</label>
            <input className="input" value={form.motherName} onChange={(e) => upd('motherName', e.target.value)} />
          </div>
          <div>
            <label className="label">Mother Mobile No</label>
            <input className="input" value={form.motherMobile} onChange={(e) => upd('motherMobile', e.target.value)} />
          </div>
          <div>
            <label className="label">Mother Whatsapp No</label>
            <input className="input" value={form.motherWhatsapp} onChange={(e) => upd('motherWhatsapp', e.target.value)} />
          </div>
          <div>
            <label className="label">Mother Email</label>
            <input className="input" type="email" value={form.motherEmail} onChange={(e) => upd('motherEmail', e.target.value)} />
          </div>
        </div>
      )}

      {section === 'admin' && (
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="label">JJMMC Application No</label>
            <input className="input" value={form.applicationNo} onChange={(e) => upd('applicationNo', e.target.value)} />
          </div>
          <div>
            <label className="label">JJMMC Fees Paid Receipt No</label>
            <input className="input" value={form.feesReceiptNo} onChange={(e) => upd('feesReceiptNo', e.target.value)} />
          </div>
        </div>
      )}
    </Modal>
  )
}
