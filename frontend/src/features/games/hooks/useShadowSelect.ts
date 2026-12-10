import { useEffect, useRef, useState } from 'react'
import { selectShadow } from '@/features/games/api/gamesApi'
import { UnsupportedGameModeError } from '@/features/games/api/errors'
import {
  currentNeedsHandover,
  currentShadowSelector,
  isOwnPiece,
  type ShadowSelector,
} from '@/features/games/lib/shadowSelect'
import { ApiError } from '@/lib/apiClient'
import { getPieceAt } from '@/lib/moveValidator'
import { toSfenCoordinate, toShogiCoordinate, type Square } from '@/lib/shogiCoordinate'
import type { GameResponse } from '@/types/game'

/** 影武者選択APIのタイムアウト（ミリ秒） */
const SELECT_SHADOW_TIMEOUT_MS = 30_000

/**
 * 影武者選択APIの失敗内容を、モーダルに表示するメッセージに変換する。
 *
 * - タイムアウト（AbortController による中断）: 固定メッセージ
 * - バックエンドのエラー（ApiError）・未対応モード: 例外の message をそのまま表示
 * - それ以外（ネットワークエラーなど）: 固定メッセージ
 */
function toErrorMessage(error: unknown): string {
  if (error instanceof Error && error.name === 'AbortError') {
    return 'タイムアウトしました。再度お試しください'
  }
  if (error instanceof ApiError || error instanceof UnsupportedGameModeError) {
    return error.message
  }
  return '通信エラーが発生しました'
}

/**
 * 影武者選択フェーズの状態管理フック。
 *
 * 「次に誰が選ぶか（selector）」は state に持たず、毎レンダーで最新の game から計算する。
 * このフックが持つのは、候補・モーダル・送信中・エラー・交代確認といった画面上の状態だけ。
 *
 * @param game 現在の対局状態（未取得なら null）
 * @param onGameUpdate 影武者選択APIが成功したときに、レスポンスで対局状態を更新するコールバック
 */
export function useShadowSelect(
  game: GameResponse | null,
  onGameUpdate: (game: GameResponse) => void
) {
  const [candidatePos, setCandidatePos] = useState<Square | null>(null)
  const [candidatePiece, setCandidatePiece] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // 交代画面で「後手の選択を始める」を押したか。再読み込みでリセットし、再び交代画面を出す
  const [handoverAcknowledged, setHandoverAcknowledged] = useState(false)

  // 送信中のリクエスト。アンマウント時に中断するために保持する
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => {
    // 送信中に画面を離れた場合は、リクエストを中断する
    return () => controllerRef.current?.abort()
  }, [])

  const selector: ShadowSelector | null = currentShadowSelector(game)
  const showHandover = currentNeedsHandover(selector, handoverAcknowledged)

  /** 候補・モーダル・エラーをまとめてクリアする */
  const resetCandidate = () => {
    setCandidatePos(null)
    setCandidatePiece(null)
    setIsModalOpen(false)
    setError(null)
  }

  /**
   * 盤面クリック。
   *
   * 自分（selector）の駒のマスだけを候補にし、確認モーダルを開く。
   * 相手の駒・空マスのクリック、相手待ち、モーダル・交代画面の表示中、送信中は無視する。
   */
  const handleCellClick = (
    rowIndex: number,
    colIndex: number,
    board: (string | null)[][]
  ) => {
    if (selector !== 'SENTE' && selector !== 'GOTE') {
      return
    }
    if (isModalOpen || showHandover || isLoading) {
      return
    }

    const pos = toShogiCoordinate(rowIndex, colIndex)
    const piece = getPieceAt(board, pos)

    if (!isOwnPiece(piece, selector)) {
      return
    }

    // 既に候補がある場合も、新しい位置で上書きする
    setCandidatePos(pos)
    setCandidatePiece(piece)
    setError(null)
    setIsModalOpen(true)
  }

  /**
   * 確定。影武者選択APIを呼ぶ。
   *
   * 成功: 候補をクリアし、レスポンスで対局状態を更新する（selector はそこから再計算される）
   * 失敗: 候補とモーダルを残したままエラーを表示し、再試行できるようにする
   */
  const handleConfirm = async (gameId: string) => {
    if (!candidatePos || isLoading) {
      return
    }
    if (selector !== 'SENTE' && selector !== 'GOTE') {
      return
    }

    // 30秒でリクエストを中断する
    const controller = new AbortController()
    controllerRef.current = controller
    const timeoutId = setTimeout(() => controller.abort(), SELECT_SHADOW_TIMEOUT_MS)

    setIsLoading(true)
    setError(null)

    try {
      const response = await selectShadow(
        gameId,
        selector,
        toSfenCoordinate(candidatePos),
        { signal: controller.signal }
      )

      resetCandidate()
      onGameUpdate(response)
    } catch (e) {
      console.error('影武者選択エラー:', e)
      setError(toErrorMessage(e))
    } finally {
      clearTimeout(timeoutId)
      controllerRef.current = null
      setIsLoading(false)
    }
  }

  /** キャンセル（ボタン・オーバーレイ共通）。送信中は受け付けない */
  const handleCancel = () => {
    if (isLoading) {
      return
    }
    resetCandidate()
  }

  /** 交代画面の「後手の選択を始める」 */
  const acknowledgeHandover = () => {
    setHandoverAcknowledged(true)
  }

  return {
    /** 影武者選択フェーズ中か */
    isActive: selector !== null,
    selector,
    showHandover,
    acknowledgeHandover,
    candidatePos,
    candidatePiece,
    isModalOpen,
    isLoading,
    error,
    handleCellClick,
    handleConfirm,
    handleCancel,
  }
}
