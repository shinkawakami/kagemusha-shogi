'use client'

import { useState } from 'react'

type Props = {
  /** 招待URL（/games/{gameId}/join） */
  inviteUrl: string
}

/** コピー操作の結果 */
type CopyResult = 'idle' | 'copied' | 'failed'

/**
 * オンライン対局で、作成者が相手の参加を待つ間の画面。
 * 招待URLを表示し、クリップボードにコピーできるようにする。
 * 招待URLには gameId だけを含め、User_Token は含めない。
 */
export default function WaitingScreen({ inviteUrl }: Props) {
  const [copyResult, setCopyResult] = useState<CopyResult>('idle')

  const handleCopy = async () => {
    try {
      // HTTPS 以外（localhost は除く）や権限がない場合は失敗する
      await navigator.clipboard.writeText(inviteUrl)
      setCopyResult('copied')
    } catch (error) {
      console.error('招待URLのコピーに失敗しました:', error)
      setCopyResult('failed')
    }
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-xl">
        <p className="text-amber-400 text-2xl font-bold text-center mb-2">
          相手の参加を待っています
        </p>
        <p className="text-zinc-400 text-center mb-6">
          下のURLを相手に送ってください
        </p>

        <div className="flex gap-3">
          <input
            readOnly
            value={inviteUrl}
            // フォーカス時に全選択し、手動でもコピーしやすくする
            onFocus={(e) => e.currentTarget.select()}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-3 font-mono text-sm w-full text-white"
            aria-label="招待URL"
          />
          <button
            onClick={handleCopy}
            className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg transition-colors whitespace-nowrap"
          >
            コピー
          </button>
        </div>

        {copyResult === 'copied' && (
          <p className="text-green-400 text-sm mt-3">コピーしました</p>
        )}
        {copyResult === 'failed' && (
          <p className="text-red-400 text-sm mt-3">
            コピーできませんでした。URLを選択してコピーしてください
          </p>
        )}
      </div>
    </div>
  )
}
