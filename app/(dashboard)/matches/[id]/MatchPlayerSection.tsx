'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/types'

interface MatchPlayerRecord {
  id: string
  player_id: string
  played: boolean
  goals: number
  assists: number
  yellow_cards: number
  red_cards: number
  minutes_played: number | null
  rating: number | null
}

export default function MatchPlayerSection({
  matchId,
  players,
  initialMatchPlayers,
  canEdit,
}: {
  matchId: string
  players: Profile[]
  initialMatchPlayers: MatchPlayerRecord[]
  canEdit: boolean
}) {
  const router = useRouter()
  const [, startTransition] = useTransition()

  type PlayerState = { played: boolean; goals: number; assists: number; yellow_cards: number; red_cards: number; minutes_played: string; rating: number }

  const [records, setRecords] = useState<Record<string, PlayerState>>(
    Object.fromEntries(
      initialMatchPlayers.map(mp => [mp.player_id, {
        played: mp.played,
        goals: mp.goals,
        assists: mp.assists,
        yellow_cards: mp.yellow_cards,
        red_cards: mp.red_cards,
        minutes_played: mp.minutes_played?.toString() ?? '',
        rating: mp.rating ?? 0,
      }])
    )
  )
  const [saving, setSaving] = useState(false)

  function updateRecord(playerId: string, field: keyof PlayerState, value: boolean | number | string) {
    setRecords(prev => ({
      ...prev,
      [playerId]: { ...getRecord(playerId), [field]: value }
    }))
  }

  function getRecord(playerId: string): PlayerState {
    return records[playerId] ?? { played: false, goals: 0, assists: 0, yellow_cards: 0, red_cards: 0, minutes_played: '', rating: 0 }
  }

  async function saveAll() {
    setSaving(true)
    const supabase = createClient()
    const entries = Object.entries(records)
    for (const [playerId, r] of entries) {
      const existing = initialMatchPlayers.find(mp => mp.player_id === playerId)
      const payload = {
        match_id: matchId,
        player_id: playerId,
        played: r.played,
        goals: r.goals,
        assists: r.assists,
        yellow_cards: r.yellow_cards,
        red_cards: r.red_cards,
        minutes_played: r.minutes_played ? parseInt(r.minutes_played) : null,
        rating: r.rating || null,
      }
      if (existing) {
        await supabase.from('match_players').update(payload).eq('id', existing.id)
      } else {
        await supabase.from('match_players').insert(payload)
      }
    }
    setSaving(false)
    startTransition(() => router.refresh())
  }

  const playedPlayers = players.filter(p => getRecord(p.id).played)

  if (!canEdit) {
    return (
      <div>
        <h2 className="font-semibold text-gray-900 mb-4">선수 기록</h2>
        {playedPlayers.length > 0 ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-400 text-xs border-b border-gray-100">
                <th className="text-left py-2">선수</th>
                <th className="text-center py-2">골</th>
                <th className="text-center py-2">도움</th>
                <th className="text-center py-2">평점</th>
              </tr>
            </thead>
            <tbody>
              {playedPlayers.map(p => {
                const r = getRecord(p.id)
                return (
                  <tr key={p.id} className="border-b border-gray-50">
                    <td className="py-2 font-medium">{p.full_name}</td>
                    <td className="text-center py-2">{r.goals > 0 ? <span className="font-bold text-emerald-600">{r.goals}</span> : '-'}</td>
                    <td className="text-center py-2">{r.assists > 0 ? <span className="font-bold text-blue-600">{r.assists}</span> : '-'}</td>
                    <td className="text-center py-2">{r.rating ? `${r.rating}/10` : '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-gray-400">기록된 선수 데이터가 없습니다.</p>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-gray-900">선수 기록 입력</h2>
        <button onClick={saveAll} disabled={saving} className="btn-primary">
          {saving ? '저장 중...' : '전체 저장'}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-400 text-xs border-b border-gray-200">
              <th className="text-left py-2 pr-3">선수</th>
              <th className="text-center py-2 px-2">출전</th>
              <th className="text-center py-2 px-2">골</th>
              <th className="text-center py-2 px-2">도움</th>
              <th className="text-center py-2 px-2">황카</th>
              <th className="text-center py-2 px-2">적카</th>
              <th className="text-center py-2 px-2">출전(분)</th>
              <th className="text-center py-2 px-2">평점</th>
            </tr>
          </thead>
          <tbody>
            {players.map(p => {
              const r = getRecord(p.id)
              return (
                <tr key={p.id} className={`border-b border-gray-50 ${r.played ? '' : 'opacity-40'}`}>
                  <td className="py-2 pr-3 font-medium whitespace-nowrap">
                    <span className="text-gray-400 mr-1 text-xs">#{p.jersey_number}</span>
                    {p.full_name}
                  </td>
                  <td className="text-center py-2 px-2">
                    <input
                      type="checkbox"
                      checked={r.played}
                      onChange={e => updateRecord(p.id, 'played', e.target.checked)}
                      className="w-4 h-4 accent-emerald-600"
                    />
                  </td>
                  {(['goals','assists','yellow_cards','red_cards'] as const).map(field => (
                    <td key={field} className="text-center py-2 px-2">
                      <input
                        type="number" min={0} max={99}
                        value={r[field]}
                        onChange={e => updateRecord(p.id, field, parseInt(e.target.value) || 0)}
                        disabled={!r.played}
                        className="w-12 text-center border border-gray-200 rounded px-1 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-400 disabled:bg-gray-50"
                      />
                    </td>
                  ))}
                  <td className="text-center py-2 px-2">
                    <input
                      type="number" min={0} max={120}
                      value={r.minutes_played}
                      onChange={e => updateRecord(p.id, 'minutes_played', e.target.value)}
                      disabled={!r.played}
                      placeholder="90"
                      className="w-14 text-center border border-gray-200 rounded px-1 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-400 disabled:bg-gray-50"
                    />
                  </td>
                  <td className="text-center py-2 px-2">
                    <input
                      type="number" min={0} max={10} step={0.5}
                      value={r.rating || ''}
                      onChange={e => updateRecord(p.id, 'rating', parseFloat(e.target.value) || 0)}
                      disabled={!r.played}
                      placeholder="-"
                      className="w-14 text-center border border-gray-200 rounded px-1 py-0.5 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-400 disabled:bg-gray-50"
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
