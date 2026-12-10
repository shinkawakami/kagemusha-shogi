"use client";

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getBoard, joinGame } from '@/features/games/api/gamesApi'

/** 例外から表示用のメッセージを取り出す */
const toMessage = (error: unknown): string =>
  error instanceof Error && error.message !== '' ? error.message : '対局に参加できませんでした'

/**
 * 対局の参加画面（招待URL: /games/{gameId}/join）。
 *
 * 開いただけでは参加せず、「参加する」ボタンで参加する（誤操作やリンクのプレビューで参加しないため）。
 * 参加に失敗しても、すでに参加者（作成者本人・参加済みの後手）なら対局画面へ進める。
 */
export default function JoinScreen() {
  const params = useParams()
  const router = useRouter()
  const gameId = params.gameId as string

  const [isJoining, setIsJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleJoin = async () => {
    setIsJoining(true)
    setError(null)

    try {
      await joinGame(gameId)
      router.replace(`/games/${gameId}`)
      return
    } catch (joinError) {
      console.error('対局参加エラー:', joinError)

      try {
        // 作成者本人（400）や参加済み（409）の場合は、取得できれば対局画面へ進む
        await getBoard(gameId)
        router.replace(`/games/${gameId}`)
        return
      } catch {
        // 参加者でもない場合は、参加のエラーメッセージを表示する
        setError(toMessage(joinError))
      }
    } finally {
      setIsJoining(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-900 to-black text-white flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-zinc-900/80 border border-zinc-800 rounded-[2rem] p-8 shadow-2xl backdrop-blur-xl text-center">
        <h1 className="text-3xl font-black mb-4">対局に参加しますか？</h1>
        <p className="text-zinc-400 mb-8">
          対局ID: <span className="font-mono text-amber-400">{gameId}</span>
        </p>

        <button
          onClick={handleJoin}
          disabled={isJoining}
          className={`px-8 py-4 rounded-2xl font-bold text-lg transition-all shadow-2xl bg-amber-400 text-black ${
            isJoining ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
          }`}
        >
          {isJoining ? '参加しています…' : '参加する'}
        </button>

        {error && (
          <p className="text-red-400 text-sm mt-6">{error}</p>
        )}
      </div>
    </div>
  )
}
