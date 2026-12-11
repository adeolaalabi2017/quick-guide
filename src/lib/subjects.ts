export type GradeId = 'year-4' | 'year-5' | 'year-6';
export type SubjectId =
  | 'mathematics'
  | 'basic-science'
  | 'english-studies'
  | 'national-values'
  | 'quantitative-aptitude'
  | 'verbal-aptitude';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  paper: 'paper-1' | 'paper-2';
  paperLabel: string;
  color: string;
  bgLight: string;
  borderLight: string;
  description: string;
}

export const GRADES: { id: GradeId; label: string; short: string; subtitle: string }[] = [
  { id: 'year-4', label: 'Year 4', short: 'Y4', subtitle: 'Foundation & Core Concepts' },
  { id: 'year-5', label: 'Year 5', short: 'Y5', subtitle: 'Intermediate & Bridge' },
  { id: 'year-6', label: 'Year 6', short: 'Y6', subtitle: 'NCEE Exam Mastery' },
];

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'mathematics',
    name: 'Mathematics',
    paper: 'paper-1',
    paperLabel: 'Paper I',
    color: 'text-blue-700',
    bgLight: 'bg-blue-50',
    borderLight: 'border-blue-200',
    description: 'Arithmetic, fractions, geometry, and word problems.',
  },
  {
    id: 'basic-science',
    name: 'Basic Science & Tech',
    paper: 'paper-1',
    paperLabel: 'Paper I',
    color: 'text-emerald-700',
    bgLight: 'bg-emerald-50',
    borderLight: 'border-emerald-200',
    description: 'Human body, matter, energy, Earth, and simple machines.',
  },
  {
    id: 'english-studies',
    name: 'English Studies',
    paper: 'paper-1',
    paperLabel: 'Paper I',
    color: 'text-purple-700',
    bgLight: 'bg-purple-50',
    borderLight: 'border-purple-200',
    description: 'Grammar, concord, comprehension, and vocabulary.',
  },
  {
    id: 'national-values',
    name: 'National Values',
    paper: 'paper-1',
    paperLabel: 'Paper I',
    color: 'text-amber-700',
    bgLight: 'bg-amber-50',
    borderLight: 'border-amber-200',
    description: 'Citizenship, civic duties, governance, and security.',
  },
  {
    id: 'quantitative-aptitude',
    name: 'Quantitative Aptitude',
    paper: 'paper-2',
    paperLabel: 'Paper II',
    color: 'text-rose-700',
    bgLight: 'bg-rose-50',
    borderLight: 'border-rose-200',
    description: 'Number patterns, shapes, grids, and logical puzzles.',
  },
  {
    id: 'verbal-aptitude',
    name: 'Verbal Aptitude',
    paper: 'paper-2',
    paperLabel: 'Paper II',
    color: 'text-indigo-700',
    bgLight: 'bg-indigo-50',
    borderLight: 'border-indigo-200',
    description: 'Analogies, word codes, odd-one-out, and reasoning.',
  },
];

export function getSubjectMeta(id: string): SubjectMeta | undefined {
  return SUBJECTS.find((s) => s.id === id);
}
