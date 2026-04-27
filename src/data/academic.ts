import type { Role, Student, YearLevel } from '@/types'

/**
 * MBBS curriculum phase metadata.
 *
 *   1st Year  → Phase 1              · 13 Months · Anatomy, Physiology, Biochemistry
 *   2nd Year  → Phase 2              · 12 Months · Pathology, Microbiology, Pharmacology
 *   3rd Year  → Phase 3 Part 1       · 12 Months · Community Medicine, Forensic Medicine (FMT),
 *                                                    ENT, Ophthalmology
 *   4th Year  → Phase 3 Part 2       · 13 Months · General Medicine, General Surgery, OBG,
 *                                                    Paediatrics  (FINAL CLINICAL YEAR)
 *   Internship → CRMI                · 12 Months · Compulsory Rotating Medical Internship
 *
 * NOTE on `Final Year`: the YearLevel union still carries the legacy
 * `Final Year` label so older student records keep validating, but it is
 * treated as an alias of `4th Year` here and is no longer surfaced in any
 * dropdown or seed generator.
 */
export interface PhaseInfo {
  /** Short phase tag shown in UI, e.g. "Phase 1". */
  phase: string
  /** Long-form description. */
  description: string
  /** Subjects fixed to this phase / year. */
  subjects: string[]
}

const PHASE_III_PART_2: PhaseInfo = {
  phase: 'Phase 3 Part 2',
  description: 'Clinical (13 Months)',
  subjects: ['General Medicine', 'General Surgery', 'OBG', 'Paediatrics'],
}

export const PHASE_BY_YEAR: Record<YearLevel, PhaseInfo> = {
  '1st Year': {
    phase: 'Phase 1',
    description: 'Pre-Clinical (13 Months)',
    subjects: ['Anatomy', 'Physiology', 'Biochemistry'],
  },
  '2nd Year': {
    phase: 'Phase 2',
    description: 'Para-Clinical (12 Months)',
    subjects: ['Pathology', 'Microbiology', 'Pharmacology'],
  },
  '3rd Year': {
    phase: 'Phase 3 Part 1',
    description: 'Clinical Foundation (12 Months)',
    subjects: ['Community Medicine', 'Forensic Medicine', 'ENT', 'Ophthalmology'],
  },
  '4th Year': PHASE_III_PART_2,
  // Legacy alias — kept identical to 4th Year for back-compat with older data.
  'Final Year': PHASE_III_PART_2,
  Internship: {
    phase: 'Internship',
    description: 'Compulsory Rotating Medical Internship (12 Months)',
    subjects: [
      'General Medicine',
      'General Surgery',
      'OBG',
      'Paediatrics',
      'Community Medicine',
      'ENT',
      'Ophthalmology',
    ],
  },
}

/**
 * Map every department alias used across the codebase to the canonical year
 * the department teaches. Keep all spellings (OBG / OBGY / Paediatrics /
 * Pediatrics / Obstetrics & Gynaecology …) so user data stays compatible.
 */
export const DEPARTMENT_TO_YEAR: Record<string, YearLevel> = {
  Anatomy: '1st Year',
  Physiology: '1st Year',
  Biochemistry: '1st Year',

  Pathology: '2nd Year',
  Microbiology: '2nd Year',
  Pharmacology: '2nd Year',

  'Community Medicine': '3rd Year',
  'Forensic Medicine': '3rd Year',
  FMT: '3rd Year',
  ENT: '3rd Year',
  Ophthalmology: '3rd Year',

  // Phase III Part 2 — clinical subjects (13 Months)
  'General Medicine': '4th Year',
  Medicine: '4th Year',
  'General Surgery': '4th Year',
  Surgery: '4th Year',
  Orthopaedics: '4th Year',
  Paediatrics: '4th Year',
  Pediatrics: '4th Year',
  OBG: '4th Year',
  OBGY: '4th Year',
  'Obstetrics & Gynaecology': '4th Year',
  DVL: '4th Year',
  Psychiatry: '4th Year',
  Radiology: '4th Year',
  Anaesthesiology: '4th Year',
}

/** Departments that participate in compulsory rotating internship. */
export const CLINICAL_DEPARTMENTS = new Set<string>([
  'General Medicine',
  'Medicine',
  'General Surgery',
  'Surgery',
  'Orthopaedics',
  'Paediatrics',
  'Pediatrics',
  'OBG',
  'OBGY',
  'Obstetrics & Gynaecology',
  'Community Medicine',
  'ENT',
  'Ophthalmology',
  'Forensic Medicine',
  'FMT',
  'Anaesthesiology',
  'Radiology',
  'DVL',
  'Psychiatry',
])

export function isClinicalDepartment(dept?: string | null): boolean {
  return !!dept && CLINICAL_DEPARTMENTS.has(dept)
}

export function getYearForDepartment(dept?: string | null): YearLevel | null {
  if (!dept) return null
  return DEPARTMENT_TO_YEAR[dept] ?? null
}

/**
 * Subjects allowed to appear for a given year.
 * Used to scope Examinations / Assessments / Timetable etc.
 *
 * Clinical Phase III subjects are deliberately *not* allowed in earlier years –
 * matches the constraint:
 *   • Anatomy/Physiology/Biochemistry only show in 1st Year
 *   • Pathology/Microbiology/Pharmacology only show in 2nd Year
 */
export function getAllowedSubjectsForYear(year: YearLevel): string[] {
  return PHASE_BY_YEAR[year]?.subjects ?? []
}

/** Case-insensitive subject match that handles common aliases. */
export function isSubjectAllowedForYear(subject: string, year: YearLevel): boolean {
  if (!subject) return false
  const subj = subject.trim().toLowerCase()
  const allowed = getAllowedSubjectsForYear(year).map((s) => s.toLowerCase())

  // alias normalisation
  const aliases: Record<string, string> = {
    'obstetrics & gynaecology': 'obg',
    obgy: 'obg',
    pediatrics: 'paediatrics',
    medicine: 'general medicine',
    surgery: 'general surgery',
    fmt: 'forensic medicine',
  }
  const norm = aliases[subj] ?? subj
  return allowed.some((a) => (aliases[a] ?? a) === norm || a === subj)
}

/**
 * Returns the year(s) a user is allowed to view / manage.
 *
 *  • admin/principal → every year
 *  • HOD/faculty     → only the year that matches their department.
 *                      Clinical departments additionally include Internship.
 *  • student/parent  → carried from their student record (handled by callers).
 */
/** MBBS cohort years used in forms and imports (internal `YearLevel` values). */
export const MBBS_PROGRESSION_YEARS: YearLevel[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Internship',
]

export function getAllowedYearsForUser(
  role: Role | undefined,
  department?: string | null
): YearLevel[] {
  if (role === 'admin' || role === 'principal') {
    return [...MBBS_PROGRESSION_YEARS]
  }
  if (role === 'hod' || role === 'faculty') {
    const y = getYearForDepartment(department)
    if (!y) return []
    return isClinicalDepartment(department) ? [y, 'Internship'] : [y]
  }
  return []
}

/**
 * True if the role/department combination should see Internship pages at all.
 *
 * Rules:
 *   • admin / principal / student / parent → always
 *   • HOD       → only clinical departments
 *   • faculty   → never (internship oversight is reserved for HODs)
 */
export function canAccessInternship(role: Role | undefined, department?: string | null): boolean {
  if (role === 'admin' || role === 'principal' || role === 'student' || role === 'parent') {
    return true
  }
  if (role === 'hod') return isClinicalDepartment(department)
  return false
}

/** Convenience: human-readable phase line, used in subtitles / UI tooltips. */
export function describePhase(year: YearLevel): string {
  const p = PHASE_BY_YEAR[year]
  if (!p) return year
  return `${p.phase}: ${p.description} — Subjects: ${p.subjects.join(', ')}`
}

/** Table / badge label, e.g. "Phase 1", "Phase 2", "Internship". */
export function phaseLabelForYear(year: YearLevel): string {
  return PHASE_BY_YEAR[year]?.phase ?? year
}

/**
 * Forces `department` (and optional `subjectAlloted`) onto the official phase
 * subject list for each student's year. Repairs cached demo data or bad
 * imports (e.g. 1st Year + ENT).
 */
export function repairStudentsPhaseDepartments(students: Student[]): boolean {
  let changed = false
  for (const s of students) {
    const allowed = getAllowedSubjectsForYear(s.year)
    if (!allowed.length) continue
    if (!allowed.includes(s.department)) {
      const n = parseInt(s.id.replace(/\D+/g, '') || '0', 10)
      s.department = allowed[n % allowed.length]!
      changed = true
    }
    if (s.subjectAlloted && !allowed.includes(s.subjectAlloted)) {
      s.subjectAlloted = undefined
      changed = true
    }
  }
  return changed
}
