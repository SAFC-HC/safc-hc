-- ============================================================
-- 축구클럽 매니저 초기 스키마
-- Supabase SQL Editor에서 실행하세요
-- ============================================================

-- 팀
CREATE TABLE IF NOT EXISTS teams (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 프로필 (auth.users 확장)
CREATE TABLE IF NOT EXISTS profiles (
  id             UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  team_id        UUID REFERENCES teams(id),
  full_name      TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('director', 'coach', 'player')),
  position       TEXT,
  jersey_number  INT,
  birth_date     DATE,
  avatar_url     TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 훈련 세션
CREATE TABLE IF NOT EXISTS training_sessions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id          UUID NOT NULL REFERENCES teams(id),
  title            TEXT NOT NULL,
  session_date     DATE NOT NULL,
  location         TEXT,
  duration_minutes INT,
  weather          TEXT,
  program          TEXT,
  summary          TEXT,
  created_by       UUID REFERENCES auth.users(id),
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- 참석
CREATE TABLE IF NOT EXISTS attendance (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
  player_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status     TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')) DEFAULT 'absent',
  note       TEXT,
  UNIQUE (session_id, player_id)
);

-- 선수별 피드백
CREATE TABLE IF NOT EXISTS player_feedback (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES training_sessions(id) ON DELETE CASCADE,
  player_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  coach_id   UUID NOT NULL REFERENCES profiles(id),
  content    TEXT NOT NULL,
  rating     INT CHECK (rating BETWEEN 1 AND 5),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 부상
CREATE TABLE IF NOT EXISTS injuries (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id      UUID NOT NULL REFERENCES teams(id),
  player_id    UUID NOT NULL REFERENCES profiles(id),
  reported_by  UUID REFERENCES auth.users(id),
  body_part    TEXT NOT NULL,
  severity     TEXT NOT NULL CHECK (severity IN ('mild', 'moderate', 'severe')),
  description  TEXT,
  injured_at   DATE NOT NULL,
  recovered_at DATE,
  is_recovered BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 개인 과제
CREATE TABLE IF NOT EXISTS individual_tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id     UUID NOT NULL REFERENCES teams(id),
  player_id   UUID NOT NULL REFERENCES profiles(id),
  assigned_by UUID REFERENCES auth.users(id),
  title       TEXT NOT NULL,
  description TEXT,
  due_date    DATE,
  status      TEXT NOT NULL CHECK (status IN ('pending', 'completed')) DEFAULT 'pending',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 지도진 미팅
CREATE TABLE IF NOT EXISTS staff_meetings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id      UUID NOT NULL REFERENCES teams(id),
  title        TEXT NOT NULL,
  meeting_date DATE NOT NULL,
  content      TEXT,
  action_items TEXT,
  created_by   UUID REFERENCES auth.users(id),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RLS 활성화
-- ============================================================
ALTER TABLE teams             ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance        ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_feedback   ENABLE ROW LEVEL SECURITY;
ALTER TABLE injuries          ENABLE ROW LEVEL SECURITY;
ALTER TABLE individual_tasks  ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_meetings    ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- RLS 정책 (팀 단위 격리)
-- ============================================================

-- profiles: 같은 팀원은 모두 조회 가능, 본인만 수정
CREATE POLICY "팀원 프로필 조회" ON profiles
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "본인 프로필 수정" ON profiles
  FOR UPDATE USING (id = auth.uid());
CREATE POLICY "프로필 삽입" ON profiles
  FOR INSERT WITH CHECK (TRUE);

-- training_sessions
CREATE POLICY "팀 훈련세션 조회" ON training_sessions
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "코치 이상 세션 생성" ON training_sessions
  FOR INSERT WITH CHECK (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );
CREATE POLICY "코치 이상 세션 수정" ON training_sessions
  FOR UPDATE USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );

-- attendance
CREATE POLICY "팀 참석 조회" ON attendance
  FOR SELECT USING (
    session_id IN (
      SELECT id FROM training_sessions
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
    )
  );
CREATE POLICY "코치 이상 참석 관리" ON attendance
  FOR ALL USING (
    session_id IN (
      SELECT id FROM training_sessions
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
    )
  );

-- player_feedback
CREATE POLICY "팀 피드백 조회" ON player_feedback
  FOR SELECT USING (
    session_id IN (
      SELECT id FROM training_sessions
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
    )
  );
CREATE POLICY "코치 이상 피드백 작성" ON player_feedback
  FOR ALL USING (
    session_id IN (
      SELECT id FROM training_sessions
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
    )
  );

-- injuries
CREATE POLICY "팀 부상 조회" ON injuries
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "코치 이상 부상 관리" ON injuries
  FOR ALL USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );

-- individual_tasks
CREATE POLICY "팀 과제 조회" ON individual_tasks
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "코치 이상 과제 관리" ON individual_tasks
  FOR INSERT WITH CHECK (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );
CREATE POLICY "과제 수정" ON individual_tasks
  FOR UPDATE USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );

-- staff_meetings
CREATE POLICY "지도진 미팅 조회" ON staff_meetings
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );
CREATE POLICY "지도진 미팅 관리" ON staff_meetings
  FOR ALL USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );

-- ============================================================
-- 신규 유저 자동 프로필 생성 함수
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_team_id UUID;
  v_role TEXT;
  v_full_name TEXT;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email);
  v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'player');

  -- 감독이면 새 팀 생성
  IF v_role = 'director' THEN
    INSERT INTO teams (name) VALUES (v_full_name || '의 팀')
    RETURNING id INTO v_team_id;
  ELSE
    -- 팀 코드(팀 ID)로 팀 찾기
    v_team_id := (NEW.raw_user_meta_data->>'team_code')::UUID;
  END IF;

  INSERT INTO profiles (id, team_id, full_name, role)
  VALUES (NEW.id, v_team_id, v_full_name, v_role);

  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
