"use client";

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getBoard, resignGame } from '@/features/games/api/gamesApi'
import ShogiBoard from '@/features/games/components/ShogiBoard'
import GameSidebar from '@/features/games/components/ShogiSidebar'
import PromoteDialog from '@/features/games/components/PromoteDialog'
import ShadowSelectModal from '@/features/games/components/ShadowSelectModal'
import ShadowHandoverScreen from '@/features/games/components/ShadowHandoverScreen'
import WaitingScreen from '@/features/games/components/WaitingScreen'
import { ApiError } from '@/lib/apiClient'
import { parseSFEN } from '@/lib/sfen'
import { fromSfenCoordinate, type Square } from '@/lib/shogiCoordinate'
import { getPieceAt } from '@/lib/moveValidator'
import { pieceMap } from '@/features/games/lib/pieceMap'
import { useGameMove } from '@/features/games/hooks/useGameMove'
import { useShadowSelect } from '@/features/games/hooks/useShadowSelect'
import { useGameEvents } from '@/features/games/hooks/useGameEvents'
import type { ShadowSelector } from '@/features/games/lib/shadowSelect'
import { canOperate, isFlipped, toMyColor } from '@/features/games/lib/perspective'
import type { GameResponse, PlayerType } from '@/types/game'

/** バックエンドが参加者以外の取得に返すメッセージ（backend の Game.resolvePlayerType と一致させる） */
const NOT_PARTICIPANT_MESSAGE = 'この対局の参加者ではありません'

/**
 * 結果画面のパスを組み立てる。
 * 勝者は ?winner=、オンラインでは自分の色を ?me= で渡す。
 * me がない場合、結果画面は従来どおり先手を自分として判定する（オフライン）。
 */
const toResultPath = (gameId: string, winner: PlayerType | null, me: PlayerType | null) => {
  const query = new URLSearchParams({ winner: winner ?? '' })
  if (me) {
    query.set('me', me)
  }
  return `/games/${gameId}/result?${query.toString()}`
}

/** 影武者選択フェーズの案内テキスト（フェーズ外は null） */
const shadowPhaseText = (selector: ShadowSelector | null): string | null => {
  switch (selector) {
    case 'SENTE':
      return '先手: 影武者を選択してください'
    case 'GOTE':
      return '後手: 影武者を選択してください'
    case 'WAITING':
      return '相手の選択を待っています'
    default:
      return null
  }
}

export default function GameScreen() {
  const params = useParams()
  const router = useRouter()
  const gameId = params.gameId as string

  const [board, setBoard] = useState<(string | null)[][]>([])
  const [turn, setTurn] = useState<'b' | 'w'>('b')
  const [capturedPieces, setCapturedPieces] = useState({
    sente: [] as string[],
    gote: [] as string[],
  })
  // 最新の対局状態。影武者選択フェーズ・オンラインの視点の判定（status / myPlayerType など）に使う
  const [game, setGame] = useState<GameResponse | null>(null)
  // 初回の取得に失敗したときのエラー（盤面の代わりに表示する）
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isNotParticipant, setIsNotParticipant] = useState(false)

  // 取り直しの通し番号。古いレスポンスが後から届いて画面を巻き戻さないよう、最新の番号だけを反映する
  const requestSeqRef = useRef(0)
  // 一度でも取得に成功したか（成功後の一時的な取得失敗では、盤面を消さない）
  const hasLoadedRef = useRef(false)

  /**
   * レスポンスの対局状態で画面を更新する（取得・駒移動・影武者選択の共通処理）。
   * 盤面・手番・持ち駒は sfen から作り、対局状態そのものも保持する。
   * 終局していれば結果画面へ遷移する（自分の操作・相手の操作のどちらでも）。
   */
  const applyGame = (next: GameResponse) => {
    const parsed = parseSFEN(next.sfen)
    setBoard(parsed.board)
    setCapturedPieces(parsed.captured)
    setTurn(parsed.turn)
    setGame(next)

    if (next.status === 'FINISHED') {
      router.push(toResultPath(gameId, next.winner, next.myPlayerType))
    }
  }

  /**
   * 自分の操作の結果を反映する。
   * 進行中の取り直し（操作前の状態を返す可能性がある）を無効にしてから反映する。
   */
  const applyActionResult = (next: GameResponse) => {
    requestSeqRef.current++
    applyGame(next)
  }

  /**
   * 対局を取得し直す。
   * 初回表示・イベント受信・WebSocket の接続時・着手競合（409）で呼ぶ。
   */
  const reloadGame = async () => {
    const seq = ++requestSeqRef.current

    try {
      const data = await getBoard(gameId)
      if (seq !== requestSeqRef.current) {
        // より新しい取り直し・操作の結果がある
        return
      }
      hasLoadedRef.current = true
      setLoadError(null)
      setIsNotParticipant(false)
      applyGame(data)
    } catch (error) {
      // ApiError.message にバックエンドの内容が入る
      console.error('盤面取得エラー:', error)
      if (seq !== requestSeqRef.current || hasLoadedRef.current) {
        return
      }
      setLoadError(error instanceof ApiError ? error.message : '対局を取得できませんでした')
      setIsNotParticipant(
        error instanceof ApiError && error.status === 400 && error.message === NOT_PARTICIPANT_MESSAGE
      )
    }
  }

  // 初回取得用に最新の reloadGame を ref に保持する（effect の依存に関数を入れずに済ませる）
  const reloadRef = useRef(reloadGame)
  useEffect(() => {
    reloadRef.current = reloadGame
  })

  useEffect(() => {
    void reloadRef.current()
  }, [gameId])

  // オンライン: イベント受信・接続時に取り直す（オフラインは何もしない）
  const { connection } = useGameEvents(gameId, () => {
    void reloadGame()
  })

  const {
    selectedPos,
    selectedCapturedPiece,
    promoteDialog,
    handleCellClick,
    handleCapturedPieceClick,
    executeMove,
    cancelPromoteDialog,
  } = useGameMove({
    // オンラインで同じ手数に同時に着手した場合（409）は、最新の盤面を取り直す
    onMoveError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        void reloadGame()
      }
    },
  })

  const shadow = useShadowSelect(game, applyActionResult)

  // 自分の側の視点（オフラインは myPlayerType が null で、従来どおりの動作になる）
  const myPlayerType = game?.myPlayerType ?? null
  const flipped = isFlipped(myPlayerType)
  const operable = canOperate(myPlayerType, turn)
  const isOnlinePlaying = game?.status === 'PLAYING' && myPlayerType !== null

  // 自分の影武者の表示（オンラインの対局中のみ。相手の影武者はバックエンドも返さない）
  const myShadowSquare = game?.myShadowPosition ? fromSfenCoordinate(game.myShadowPosition) : null
  const myShadowPiece = myShadowSquare ? getPieceAt(board, myShadowSquare) : null
  const myShadowText =
    isOnlinePlaying && game?.myShadowPosition
      ? `あなたの影武者: ${myShadowPiece ? pieceMap[myShadowPiece] ?? '' : ''}（${game.myShadowPosition}）`
      : null

  const handleBoardUpdate = (_parsed: ReturnType<typeof parseSFEN>, next: GameResponse) => {
    // 影武者を取った場合など、駒移動で終局したときは applyGame が結果画面へ遷移する
    applyActionResult(next)
  }

  const handlePromoteDialog = (id: string, from: Square, to: Square, promote: boolean) => {
    executeMove(id, from, to, promote, handleBoardUpdate)
  }

  // 投了ハンドラー
  const handleResign = async (playerType: 'b' | 'w') => {
    try {
      // 'b'/'w' を 'SENTE'/'GOTE' に変換してAPI呼び出し
      // （オンラインでは投了者をバックエンドが token から判定するため、この値は送信されない）
      const player: PlayerType = playerType === 'b' ? 'SENTE' : 'GOTE'
      const response = await resignGame(gameId, player)

      // 投了が成功すると status は FINISHED になる。結果画面へ遷移する
      if (response.status === 'FINISHED') {
        router.push(toResultPath(gameId, response.winner, response.myPlayerType))
      }
    } catch (error) {
      console.error('投了エラー:', error)
      // エラー表示（トースト等）は別途実装
    }
  }

  // 盤面の上に表示する案内（該当するものを上から順に並べる）
  const phaseText = shadowPhaseText(shadow.selector)

  /** 盤面エリアの中身（取得エラー / 相手の参加待ち / 盤面） */
  const renderBoardArea = () => {
    if (loadError) {
      return (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <p className="text-white text-xl font-bold mb-2">対局を表示できません</p>
          <p className="text-zinc-400">{loadError}</p>
          {isNotParticipant && (
            <p className="text-zinc-400 mt-2">
              招待URL（/games/{gameId}/join）を開くと参加できます
            </p>
          )}
        </div>
      )
    }

    if (game?.status === 'WAITING') {
      // game は取得後にだけ設定されるため、ここはブラウザでのみ評価される
      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      return <WaitingScreen inviteUrl={`${origin}/games/${gameId}/join`} />
    }

    if (shadow.isActive) {
      // 影武者選択中: クリックは影武者選択へ。候補マスを点滅させ、合法手ヒントは出さない
      return (
        <ShogiBoard
          board={board}
          onCellClick={(row, col) => shadow.handleCellClick(row, col, board)}
          selectedPos={shadow.candidatePos}
          selectedCapturedPiece={null}
          disableMoveHints
          flipped={flipped}
        />
      )
    }

    return (
      <ShogiBoard
        board={board}
        onCellClick={(row, col) => {
          // オンラインで相手の手番のときは操作させない
          if (!operable) {
            return
          }
          handleCellClick(row, col, gameId, board, turn, handleBoardUpdate)
        }}
        selectedPos={selectedPos}
        selectedCapturedPiece={selectedCapturedPiece}
        flipped={flipped}
      />
    )
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col lg:flex-row">
      {/* Board */}
      <div className="flex-1 flex flex-col">
        <div className="text-center pt-6 space-y-1">
          {connection === 'disconnected' && (
            <p className="text-red-400 text-sm">接続が切れました。再接続しています…</p>
          )}
          {/* 影武者選択フェーズの案内（フェーズ外は表示しない） */}
          {phaseText && (
            <p className="text-amber-400 text-lg font-bold">{phaseText}</p>
          )}
          {isOnlinePlaying && !operable && (
            <p className="text-zinc-400 text-lg font-bold">相手の手番です</p>
          )}
          {myShadowText && (
            <p className="text-amber-300 text-sm">{myShadowText}</p>
          )}
        </div>
        {renderBoardArea()}
      </div>
      {/* Sidebar */}
      <GameSidebar
        capturedPieces={capturedPieces}
        currentTurn={turn}
        selectedCapturedPiece={shadow.isActive ? null : selectedCapturedPiece}
        // 影武者選択中と、オンラインで相手の手番のときは、持ち駒クリック（駒打ち）を無効にする
        onCapturedPieceClick={
          shadow.isActive || !operable ? undefined : (piece) => handleCapturedPieceClick(piece, turn)
        }
        // オンラインは自分の色、オフラインは従来どおり先手を手前（自分）として表示する
        playerColor={toMyColor(myPlayerType) ?? 'b'}
        gameId={gameId}
        onResign={handleResign}
      />
      {/* Promote Dialog */}
      <PromoteDialog
        isOpen={promoteDialog.isOpen}
        from={promoteDialog.from}
        to={promoteDialog.to}
        gameId={gameId}
        onPromote={handlePromoteDialog}
        onCancel={cancelPromoteDialog}
      />
      {/* 影武者選択の確認モーダル */}
      <ShadowSelectModal
        isOpen={shadow.isModalOpen}
        candidatePos={shadow.candidatePos}
        candidatePiece={shadow.candidatePiece}
        isLoading={shadow.isLoading}
        error={shadow.error}
        onConfirm={() => shadow.handleConfirm(gameId)}
        onCancel={shadow.handleCancel}
      />
      {/* オフラインの交代画面（先手の選択後、後手が始めるまで盤面を隠す） */}
      <ShadowHandoverScreen
        isOpen={shadow.showHandover}
        onStart={shadow.acknowledgeHandover}
      />
    </div>
  )
}
