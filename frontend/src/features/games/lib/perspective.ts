import type { PlayerType } from '@/types/game'

/**
 * 自分の側の視点に関する判定（React に依存しない純粋な関数）。
 *
 * myPlayerType は GameResponse.myPlayerType。
 * オンラインでは SENTE / GOTE、オフラインでは null（1台で両者が操作する）。
 * null のときは、本機能以前の動作（先手が手前、手番の側を操作できる）と同じになるようにする。
 */

/** 自分の色（SFEN の手番表記 b/w）。オフラインは null */
export function toMyColor(myPlayerType: PlayerType | null): 'b' | 'w' | null {
  if (myPlayerType === null) {
    return null
  }
  return myPlayerType === 'SENTE' ? 'b' : 'w'
}

/** 盤を180度反転して表示するか（自分が後手のときだけ） */
export function isFlipped(myPlayerType: PlayerType | null): boolean {
  return myPlayerType === 'GOTE'
}

/**
 * 表示上のマス（行・列のインデックス 0-8）を、元の盤面のインデックスに変換する。
 * 反転時は上下左右が入れ替わる。2回適用すると元に戻る。
 */
export function toBoardIndex(
  displayRow: number,
  displayCol: number,
  flipped: boolean
): { row: number; col: number } {
  if (!flipped) {
    return { row: displayRow, col: displayCol }
  }
  return { row: 8 - displayRow, col: 8 - displayCol }
}

/**
 * 駒を操作できるか。
 * - オフライン（null）: 常に true（手番の側の駒を操作できる。判定は useGameMove が行う）
 * - オンライン: 自分の手番のときだけ true
 */
export function canOperate(myPlayerType: PlayerType | null, turn: 'b' | 'w'): boolean {
  const myColor = toMyColor(myPlayerType)
  return myColor === null || myColor === turn
}
