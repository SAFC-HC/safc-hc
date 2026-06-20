'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Journal {
  id: string
  journal_date: string
  content: string | null
  photo_url: string | null
}

export default function JournalSection({
  playerId, teamId, journals: initial
}: {
  playerId: string
  teamId: string
  journals: Journal[]
}) {
  const [journals, setJournals] = useState(initial)
  const [content, setContent] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [preview, setPreview] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!content && !file) { setError('내용이나 사진을 입력해주세요.'); return }
    setLoading(true)
    setError('')
    const supabase = createClient()
    let photo_url: string | null = null

    if (file) {
      const ext = file.name.split('.').pop()
      const path = `journals/${playerId}/${Date.now()}.${ext}`
      const { error: upErr } = await supabase.storage.from('journals').upload(path, file)
      if (upErr) { setError('사진 업로드 실패: ' + upErr.message); setLoading(false); return }
      const { data: urlData } = supabase.storage.from('journals').getPublicUrl(path)
      photo_url = urlData.publicUrl
    }

    const { data, error: insertErr } = await supabase.from('player_journals').insert({
      player_id: playerId,
      team_id: teamId,
      journal_date: date,
      content: content || null,
      photo_url,
    }).select().single()

    if (insertErr) { setError(insertErr.message); setLoading(false); return }

    setJournals([data, ...journals])
    setContent('')
    setPreview(null)
    setFile(null)
    if (fileRef.current) fileRef.current.value = ''
    setLoading(false)
  }

  return (
    <div className="card">
      <h2 className="font-semibold mb-4">📓 내 훈련일지</h2>

      {/* 작성 폼 */}
      <form onSubmit={handleSubmit} className="mb-6 space-y-3 border-b pb-6">
        <div className="flex gap-3">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="input w-40"
          />
        </div>
        <textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          className="input min-h-24"
          placeholder="오늘 훈련 내용, 느낀 점, 개선할 점을 적어보세요..."
        />

        {/* 사진 업로드 */}
        <div>
          {preview && (
            <img src={preview} alt="preview" className="w-full max-h-48 object-cover rounded-lg mb-2" />
          )}
          <div className="flex gap-2 items-center">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-secondary text-sm"
            >
              📷 사진 첨부
            </button>
            {file && <span className="text-xs text-gray-400">{file.name}</span>}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFile}
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? '저장 중...' : '일지 저장'}
        </button>
      </form>

      {/* 일지 목록 */}
      {journals.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4">아직 작성한 훈련일지가 없습니다.</p>
      ) : (
        <div className="space-y-4 max-h-96 overflow-y-auto">
          {journals.map(j => (
            <div key={j.id} className="border border-gray-100 rounded-lg p-3">
              <p className="text-xs text-gray-400 mb-2">{j.journal_date}</p>
              {j.photo_url && (
                <img src={j.photo_url} alt="훈련일지" className="w-full max-h-48 object-cover rounded-lg mb-2" />
              )}
              {j.content && <p className="text-sm text-gray-700">{j.content}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
