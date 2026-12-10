export type Square = {
  row: string  // 'a' - 'i'
  col: number  // 1 - 9
}

export function toShogiCoordinate(
  rowIndex: number,  // 配列 [0-8]
  colIndex: number   // 配列 [0-8]
): Square {
  const rows = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
  
  return {
    row: rows[rowIndex],
    col: 9 - colIndex,
  }
}

/**
 * SFEN座標から移動テキストを生成（駒の種類なし）
 * 例: from { col: 2, row: 'g' } + to { col: 2, row: 'f' } = "2g2f"
 */
export function generateMoveText(
  from: Square,
  to: Square
): string {
  return `${from.col}${from.row}${to.col}${to.row}`
}

/**
 * 駒打ちテキストを生成（駒の種類あり）
 * 例: piece = 'P' (先手の歩), to { col: 2, row: 'd' } = "P2d"
 * 例: piece = 'p' (後手の歩), to { col: 2, row: 'd' } = "p2d"
 */
export function generateDropMoveText(
  piece: string,
  to: Square
): string {
  return `${piece}${to.col}${to.row}`
}

/**
 * Square を SFEN座標文字列に変換する（toShogiCoordinate で得た Square を API に送る形にする）
 * 例: { col: 5, row: 'i' } → "5i"
 * バックエンドの SfenPositionConverter.toPosition が受け付ける「筋(1-9) + 段(a-i)」の2文字。
 */
export function toSfenCoordinate(square: Square): string {
  return `${square.col}${square.row}`
}

/**
 * SFEN座標文字列を Square に変換する（toSfenCoordinate の逆）。
 * 例: "5i" → { col: 5, row: 'i' }
 * 形式が不正（筋 1-9 + 段 a-i の2文字でない）な場合は null。
 */
export function fromSfenCoordinate(text: string): Square | null {
  if (!/^[1-9][a-i]$/.test(text)) {
    return null
  }
  return { col: Number(text[0]), row: text[1] }
}
