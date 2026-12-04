import type { BadgeTone } from '../../components/ui';
import type { OralRubricGrade } from '../../domain/exam/oralExam';

export const GRADE_LABELS: Readonly<Record<OralRubricGrade, string>> = {
  PROMOCIONADO: 'PROMOCIONADO',
  APROBADO: 'APROBADO',
  A_REFORZAR: 'A REFORZAR',
};

export const GRADE_TONES: Readonly<Record<OralRubricGrade, BadgeTone>> = {
  PROMOCIONADO: 'emerald',
  APROBADO: 'cyan',
  A_REFORZAR: 'rose',
};
