'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const CONDITION_LABELS = ['', '매우 나쁨', '나쁨', '보통', '좋음', '매우 좋음']
const FATIGUE_LABELS   = ['', '없음', '약간', '보통', '많음', '매우 많음']

interface Props {
  playerId: string
  teamId: string
  today: string
  existing?: {
    id: string
    condition: number
    fatigue: number
    rpe?: number
    pain_area?: string
    pain_level?: number
    memo?: string
  } | null
}

export default function ConditionForm({ playerId, teamId, today, existing }: Props) {
  const router = useRouter()
  const [form, setForm] = useState({
    condition: existing?.condition ?? 3,
    fatigue: existing?.fatigue ?? 2,
    rpe: existing?.rpe ?? 0,
    pain_area: existing?.pain_area ?? '',
    pain_level: existing?.pain_level ?? 0,
    memo: existing?.memo ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm(prev => ({ ...prev, [k]: v }))
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    const supabase = createClient()
    const payload = {
      team_id: teamId,
      player_id: playerId,
      log_date: today,
      condition: form.condition,
      fatigue: form.fatigue,
      rpe: form.rpe || null,
      pain_area: form.pain_area || null,
      pain_level: form.pain_level || null,
      memo: form.memo || null,
    }
    if (existing?.id) {
      await supabase.from('condition_logs').update(payload).eq('id', existing.id)
    } else {
      await supabase.from('condition_logs').insert(payload)
    }
    setSaving(false)
    setSaved(true)
    router.refresh()
  }

  return (
    <div className="space-y-6">
      {/* 컨디션 */}
      <div>
        <p className="label">오늘 컨디션은?</p>
        <div className="flex gap-2 mt-2">
          {[1,2,3,4,5].map(v => (
            <button
              key={v}
              onClick={() => set('condition', v)}
              className={`flex-1 py-3 rounded-xl border-2 font-semibold text-sm transition-all ${
                form.condition === v
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              <div className="text-xl mb-1">{['😫','😞','😐','😊','😁'][v-1]}</div>
              {CONDITION_LABELS[v]}
            </button>
          ))}
        </div>
      </div>

      {/* 피로도 */}
      <div>
        <p className="label">피로도</p>
        <div className="flex gap-2 mt-2">
          {[1,2,3,4,5].map(v => (
            <button
              key={v}
              onClick={() => set('fatigue', v)}
              className={`flex-1 py-2.5 rounded-xl border-2 font-medium text-sm transition-all ${
                form.fatigue === v
                  ? 'border-orange-400 bg-orange-50 text-orange-700'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              <div className="text-lg mb-1">{'🔋🔋🔋🔋🔋'.slice(0, v * 2)}</div>
              {FATIGUE_LABELS[v]}
            </button>
          ))}
        </div>
      </div>

      {/* RPE */}
      <div>
        <p className="label">운동 자각도 (RPE) <span className="text-gray-400 font-normal">— 훈련 후 입력</span></p>
        <div className="flex items-center gap-3 mt-2">
          <input
            type="range" min={0} max={10} step={1}
            value={form.rpe}
            onChange={e => set('rpe', parseInt(e.target.value))}
            className="flex-1 accent-emerald-600"
          />
          <span className="w-16 text-center font-bold text-lg text-emerald-700">
            {form.rpe === 0 ? '-' : form.rpe}
          </span>
        </div>
        <div className="flex justify-between text-xs text-gray-400 mt-1 px-1">
          <span>아주 쉬움</span><span>매우 힘듦</span>
        </div>
      </div>

      {/* 통증 */}
      <div>
        <p className="label">통증 부위 <span className="text-gray-400 font-normal">(없으면 비워두세요)</span></p>
        <input
          className="input mt-1"
          placeholder="예: 왼쪽 무릎, 오른쪽 발목"
          value={form.pain_area}
          onChange={e => set('pain_area', e.target.value)}
        />
        {form.pain_area && (
          <div className="mt-2">
            <p className="text-xs text-gray-500 mb-1">통증 강도</p>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(v => (
                <button
                  key={v}
                  onClick={() => set('pain_level', v)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-all ${
                    form.pain_level === v
                      ? 'border-red-400 bg-red-50 text-red-700'
                      : 'border-gray-200 text-gray-500'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 메모 */}
      <div>
        <p className="label">오늘 느낀 점 / 메모</p>
        <textarea
          className="input h-24 resize-none mt-1"
          placeholder="훈련 소감, 컨디션 특이사항 등을 자유롭게 적어주세요"
          value={form.memo}
          onChange={e => set('memo', e.target.value)}
        />
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className={`btn-primary w-full justify-center ${saved ? 'bg-emerald-700' : ''}`}
      >
        {saving ? '저장 중...' : saved ? '✓ 저장됨' : '오늘 컨디션 저장'}
      </button>
    </div>
  )
}
