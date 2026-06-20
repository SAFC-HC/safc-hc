import { format, formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'

export function formatDate(date: string | Date) {
  return format(new Date(date), 'yyyy년 MM월 dd일', { locale: ko })
}

export function formatDateShort(date: string | Date) {
  return format(new Date(date), 'MM/dd', { locale: ko })
}

export function formatDateTime(date: string | Date) {
  return format(new Date(date), 'yyyy.MM.dd HH:mm', { locale: ko })
}

export function formatRelative(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: ko })
}

export function calcAttendanceRate(present: number, total: number) {
  if (total === 0) return 0
  return Math.round((present / total) * 100)
}

export const POSITION_LABELS: Record<string, string> = {
  GK: '골키퍼',
  DF: '수비수',
  MF: '미드필더',
  FW: '공격수',
}

export const ROLE_LABELS: Record<string, string> = {
  director: '감독',
  coach: '코치',
  player: '선수',
}

export const SEVERITY_LABELS: Record<string, string> = {
  mild: '경미',
  moderate: '중간',
  severe: '심각',
}

export const ATTENDANCE_LABELS: Record<string, string> = {
  present: '출석',
  absent: '결석',
  late: '지각',
  excused: '공결',
}
