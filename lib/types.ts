export type Role = 'director' | 'coach' | 'player'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused'
export type InjurySeverity = 'mild' | 'moderate' | 'severe'
export type TaskStatus = 'pending' | 'completed'

export interface Team {
  id: string
  name: string
  created_at: string
}

export interface Profile {
  id: string
  team_id: string
  full_name: string
  role: Role
  position?: string
  jersey_number?: number
  birth_date?: string
  avatar_url?: string
  created_at: string
}

export interface TrainingSession {
  id: string
  team_id: string
  title: string
  session_date: string
  location?: string
  duration_minutes?: number
  weather?: string
  program?: string
  summary?: string
  created_by: string
  created_at: string
}

export interface Attendance {
  id: string
  session_id: string
  player_id: string
  status: AttendanceStatus
  note?: string
}

export interface PlayerFeedback {
  id: string
  session_id: string
  player_id: string
  coach_id: string
  content: string
  rating?: number
  created_at: string
}

export interface Injury {
  id: string
  team_id: string
  player_id: string
  reported_by: string
  body_part: string
  severity: InjurySeverity
  description?: string
  injured_at: string
  recovered_at?: string
  is_recovered: boolean
  created_at: string
}

export interface IndividualTask {
  id: string
  team_id: string
  player_id: string
  assigned_by: string
  title: string
  description?: string
  due_date?: string
  status: TaskStatus
  created_at: string
}

export interface StaffMeeting {
  id: string
  team_id: string
  title: string
  meeting_date: string
  content?: string
  action_items?: string
  created_by: string
  created_at: string
}

export interface ConditionLog {
  id: string
  team_id: string
  player_id: string
  log_date: string
  condition: number
  fatigue: number
  rpe?: number
  pain_area?: string
  pain_level?: number
  memo?: string
  created_at: string
}

export interface Notice {
  id: string
  team_id: string
  title: string
  content: string
  is_important: boolean
  created_by: string
  created_at: string
}

export interface NoticeRead {
  id: string
  notice_id: string
  player_id: string
  read_at: string
}

export type MatchResult = 'win' | 'draw' | 'loss' | 'upcoming'

export interface Match {
  id: string
  team_id: string
  opponent: string
  match_date: string
  location?: string
  is_home: boolean
  goals_for: number
  goals_against: number
  result: MatchResult
  notes?: string
  created_by: string
  created_at: string
}

export interface MatchPlayer {
  id: string
  match_id: string
  player_id: string
  played: boolean
  goals: number
  assists: number
  yellow_cards: number
  red_cards: number
  minutes_played?: number
  rating?: number
}
