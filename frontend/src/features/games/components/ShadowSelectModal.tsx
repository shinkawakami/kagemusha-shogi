import { pieceMap } from '@/features/games/lib/pieceMap'
import { toSfenCoordinate, type Square } from '@/lib/shogiCoordinate'

type Props = {
  /** モーダルの表示/非表示 */
  isOpen: boolean
  /** 影武者候補の位置 */
  candidatePos: Square | null
  /** 影武者候補の駒（SFEN表記。駒名の表示に使う） */
  candidatePiece: string | null
  /** API送信中か */
  isLoading: boolean
  /** エラーメッセージ（なければ null） */
  error: string | null
  /** 確定ボタン */
  onConfirm: () => void
  /** キャンセルボタン・オーバーレイのクリック */
  onCancel: () => void
}

/**
 * 影武者選択の確認モーダル。
 *
 * 見た目とオーバーレイの扱いは PromoteDialog に揃えている。
 * 送信中は確定・キャンセルの両方を無効にし、状態のずれを防ぐ。
 */
export default function ShadowSelectModal({
  isOpen,
  candidatePos,
  candidatePiece,
  isLoading,
  error,
  onConfirm,
  onCancel,
}: Props) {
  if (!isOpen || !candidatePos) {
    return null
  }

  const handleBackgroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // 背景をクリックしたときのみ（ダイアログ本体のクリックでは閉じない）
    if (e.target === e.currentTarget) {
      onCancel()
    }
  }

  const pieceName = candidatePiece ? pieceMap[candidatePiece] ?? candidatePiece : ''

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
      onClick={handleBackgroundClick}
    >
      <div className="bg-zinc-900 rounded-lg p-8 border-2 border-amber-400 shadow-2xl">
        <p className="text-white mb-4 text-center text-xl font-semibold">
          この駒を影武者にしますか？
        </p>
        <p className="text-zinc-400 mb-8 text-center">
          {pieceName}（{toSfenCoordinate(candidatePos)}）
        </p>

        {error && (
          <p className="text-red-400 text-sm text-center mb-4">
            {error}
          </p>
        )}

        <div className="flex gap-4 justify-center">
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-8 py-3 text-white font-bold rounded-lg transition-colors flex items-center gap-2 ${
              isLoading
                ? 'bg-gray-600 cursor-not-allowed opacity-50'
                : 'bg-amber-500 hover:bg-amber-600'
            }`}
          >
            {isLoading && (
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="4" className="opacity-75" />
              </svg>
            )}
            確定
          </button>
          <button
            onClick={onCancel}
            disabled={isLoading}
            className={`px-8 py-3 bg-gray-600 text-white font-bold rounded-lg transition-colors ${
              isLoading ? 'cursor-not-allowed opacity-50' : 'hover:bg-gray-700'
            }`}
          >
            キャンセル
          </button>
        </div>
      </div>
    </div>
  )
}
