-- ============================================================
-- 추가 기능: 컨디션 체크 / 공지사항 / 경기 관리
-- ============================================================

-- 컨디션 로그 (선수 자가보고)
CREATE TABLE IF NOT EXISTS condition_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id      UUID NOT NULL REFERENCES teams(id),
  player_id    UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  log_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  condition    INT NOT NULL CHECK (condition BETWEEN 1 AND 5),   -- 전반적 컨디션
  fatigue      INT NOT NULL CHECK (fatigue BETWEEN 1 AND 5),     -- 피로도 (1=매우낮음, 5=매우높음)
  rpe          INT CHECK (rpe BETWEEN 1 AND 10),                 -- 운동자각도 (훈련 후 기록)
  pain_area    TEXT,                                             -- 통증 부위
  pain_level   INT CHECK (pain_level BETWEEN 0 AND 5),          -- 통증 강도
  memo         TEXT,                                             -- 선수 메모/느낀점
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (player_id, log_date)
);

-- 공지사항
CREATE TABLE IF NOT EXISTS notices (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id      UUID NOT NULL REFERENCES teams(id),
  title        TEXT NOT NULL,
  content      TEXT NOT NULL,
  is_important BOOLEAN DEFAULT FALSE,
  created_by   UUID REFERENCES auth.users(id),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- 공지 확인 여부
CREATE TABLE IF NOT EXISTS notice_reads (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id UUID NOT NULL REFERENCES notices(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  read_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (notice_id, player_id)
);

-- 경기
CREATE TABLE IF NOT EXISTS matches (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id        UUID NOT NULL REFERENCES teams(id),
  opponent       TEXT NOT NULL,
  match_date     TIMESTAMPTZ NOT NULL,
  location       TEXT,
  is_home        BOOLEAN DEFAULT TRUE,
  goals_for      INT DEFAULT 0,
  goals_against  INT DEFAULT 0,
  result         TEXT CHECK (result IN ('win', 'draw', 'loss', 'upcoming')),
  notes          TEXT,
  created_by     UUID REFERENCES auth.users(id),
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- 경기 선수 기록 (출전, 득점, 도움, 카드)
CREATE TABLE IF NOT EXISTS match_players (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id   UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id  UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  played     BOOLEAN DEFAULT TRUE,
  goals      INT DEFAULT 0,
  assists    INT DEFAULT 0,
  yellow_cards INT DEFAULT 0,
  red_cards    INT DEFAULT 0,
  minutes_played INT,
  rating     INT CHECK (rating BETWEEN 1 AND 10),
  UNIQUE (match_id, player_id)
);

-- RLS 활성화
ALTER TABLE condition_logs  ENABLE ROW LEVEL SECURITY;
ALTER TABLE notices         ENABLE ROW LEVEL SECURITY;
ALTER TABLE notice_reads    ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches         ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_players   ENABLE ROW LEVEL SECURITY;

-- RLS 정책

-- condition_logs
CREATE POLICY "팀 컨디션 조회" ON condition_logs
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "선수 본인 컨디션 입력" ON condition_logs
  FOR INSERT WITH CHECK (player_id = auth.uid());
CREATE POLICY "선수 본인 컨디션 수정" ON condition_logs
  FOR UPDATE USING (player_id = auth.uid());

-- notices
CREATE POLICY "팀 공지 조회" ON notices
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "코치 이상 공지 관리" ON notices
  FOR ALL USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );

-- notice_reads
CREATE POLICY "공지 확인 조회" ON notice_reads
  FOR SELECT USING (
    notice_id IN (
      SELECT id FROM notices
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
    )
  );
CREATE POLICY "공지 확인 등록" ON notice_reads
  FOR INSERT WITH CHECK (player_id = auth.uid());

-- matches
CREATE POLICY "팀 경기 조회" ON matches
  FOR SELECT USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
  );
CREATE POLICY "코치 이상 경기 관리" ON matches
  FOR ALL USING (
    team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
  );

-- match_players
CREATE POLICY "팀 경기 선수 조회" ON match_players
  FOR SELECT USING (
    match_id IN (
      SELECT id FROM matches
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid())
    )
  );
CREATE POLICY "코치 이상 경기 선수 관리" ON match_players
  FOR ALL USING (
    match_id IN (
      SELECT id FROM matches
      WHERE team_id IN (SELECT team_id FROM profiles WHERE id = auth.uid() AND role IN ('director','coach'))
    )
  );
