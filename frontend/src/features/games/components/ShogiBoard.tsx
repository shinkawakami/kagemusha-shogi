import { pieceMap } from '@/features/games/lib/pieceMap'
import { type Square } from '@/lib/shogiCoordinate'
import { toShogiCoordinate } from '@/lib/shogiCoordinate'
import { getValidMoves, getPieceAt, getValidDropMoves } from '@/lib/moveValidator'
import { toBoardIndex } from '@/features/games/lib/perspective'
import styles from '@/features/games/styles/ShogiBoard.module.css'
import { useState } from 'react'

type Props = {
  board: (string | null)[][]
  onCellClick?: (row: number, col: number) => void
  selectedPos?: Square | null
  selectedCapturedPiece?: string | null
  /**
   * true のとき、合法手（緑）の計算と表示を行わず、クリックをそのまま onCellClick に渡す。
   * 影武者選択中など、駒を動かさない場面で使う。既定は false（従来どおり）。
   */
  disableMoveHints?: boolean
  /**
   * true のとき盤面を180度反転して表示する（オンラインで自分が後手のとき）。
   * 表示だけを反転し、onCellClick に通知する座標・ハイライト・点滅は元の盤面のインデックスで扱う。
   * 既定は false（従来どおり先手が手前）。
   */
  flipped?: boolean
}

export default function ShogiBoard({
  board,
  onCellClick,
  selectedPos,
  selectedCapturedPiece,
  disableMoveHints = false,
  flipped = false,
}: Props) {
  const [validMoves, setValidMoves] = useState<Square[]>([])

  const handleCellClickWithValidation = (rowIndex: number, colIndex: number) => {
    // 合法手ヒントを出さないモード：表示をクリアしてクリックだけ通知する
    if (disableMoveHints) {
      setValidMoves([])
      onCellClick?.(rowIndex, colIndex)
      return
    }

    const clickedPos = toShogiCoordinate(rowIndex, colIndex)
    
    // 駒打ちモード：持ち駒を選択している場合
    if (selectedCapturedPiece) {
      // 駒打ちモード中は合法手表示をしない（useGameMove で検証）
      setValidMoves([])
      onCellClick?.(rowIndex, colIndex)
      return
    }
    
    // 通常の移動モード
    // 移動元が未選択の場合
    if (!selectedPos) {
      const piece = getPieceAt(board, clickedPos)
      if (piece) {
        const moves = getValidMoves(board, clickedPos, piece)
        setValidMoves(moves)
      } else {
        setValidMoves([])
      }
      onCellClick?.(rowIndex, colIndex)
      return
    }

    // 移動元が既に選択されている場合
    // 合法手表示をクリアしてから次の処理へ
    setValidMoves([])
    onCellClick?.(rowIndex, colIndex)
  }

  // 駒打ち時の合法手を計算
  const dropValidMoves = selectedCapturedPiece && !disableMoveHints
    ? getValidDropMoves(board, selectedCapturedPiece)
    : []
  // 直前の通常モードで計算された合法手が残っていても、ヒント無効中は表示しない
  const visibleValidMoves = disableMoveHints ? [] : validMoves

  return (
    <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
      <div className="bg-amber-100 p-4 rounded-[2rem] shadow-2xl border-4 border-amber-300">
        <div className="grid grid-cols-9 gap-[2px] bg-amber-900">
          {board.map((displayRowCells, displayRow) =>
            displayRowCells.map((_, displayCol) => {
              // 表示上の位置から元の盤面のインデックスを求める（反転なしなら同じ位置）
              const { row: rowIndex, col: colIndex } = toBoardIndex(displayRow, displayCol, flipped)
              const piece = board[rowIndex]?.[colIndex] ?? null
              const currentPos = toShogiCoordinate(rowIndex, colIndex)
              const isSelected = selectedPos && 
                selectedPos.row === currentPos.row && 
                selectedPos.col === currentPos.col
              
              const isValidMove = visibleValidMoves.some(m => 
                m.row === currentPos.row && m.col === currentPos.col
              )

              const isValidDropMove = dropValidMoves.some(m =>
                m.row === currentPos.row && m.col === currentPos.col
              )
              
              const basePiece =
                piece?.startsWith('+')
                  ? piece.slice(1)
                  : piece

              const isGote =
                !!basePiece &&
                basePiece === basePiece.toLowerCase()

              // 相手側の駒を180度回転する。通常は後手の駒、反転表示中は先手の駒が相手側
              const shouldRotate = flipped ? !!basePiece && !isGote : isGote

              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => handleCellClickWithValidation(rowIndex, colIndex)}
                  className={`
                    w-14 h-14
                    md:w-16 md:h-16
                    transition
                    flex items-center justify-center
                    text-2xl md:text-3xl
                    font-bold text-black
                    ${isSelected 
                      ? styles.blinking
                      : isValidMove || isValidDropMove
                      ? 'bg-green-300 hover:bg-green-400'
                      : 'bg-amber-50 hover:bg-amber-200'
                    }
                  `}
                >
                  <span
                    className={`inline-block ${
                      shouldRotate ? 'rotate-180' : ''
                    }`}
                  >
                    {piece ? pieceMap[piece] : ''}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}