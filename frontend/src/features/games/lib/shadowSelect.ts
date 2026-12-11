import { GAME_MODE, type GameMode } from '@/lib/gameMode'
import type { GameResponse, PlayerType } from '@/types/game'

/**
 * 影武者選択の判定ロジック（React に依存しない純粋な関数）。
 *
 * 「次に誰が選ぶか」はフロント側に状態を持たず、常に最新の GameResponse から計算する。
 * 途中で再読み込みしても、未選択のプレイヤーから正しく再開できるようにするため。
 */

/** 影武者を選ぶ番のプレイヤー。WAITING はオンラインで相手の選択待ち */
export type ShadowSelector = PlayerType | 'WAITING'

/**
 * マスの駒が player の駒かを判定する。
 *
 * SFEN では先手の駒が大文字、後手の駒が小文字。
 * 成駒は先頭に '+' が付くため、それを除いた文字で判定する（例: "+P" は先手の と金）。
 * 駒がないマス（null・空文字）は常に false。
 */
export function isOwnPiece(piece: string | null, player: PlayerType): boolean {
  if (!piece) {
    return false
  }

  const base = piece.startsWith('+') ? piece.slice(1) : piece

  // 英字でなければ駒ではない（大文字・小文字が同じになる文字を除外する）
  if (base === '' || base.toUpperCase() === base.toLowerCase()) {
    return false
  }

  const isSente = base === base.toUpperCase()

  return player === 'SENTE' ? isSente : !isSente
}

/**
 * GameResponse から、影武者を選ぶ番のプレイヤーを決める。
 *
 * - status が SELECTING_SHADOW 以外: null（影武者選択フェーズではない）
 * - offline: 先手が未選択なら SENTE、先手が選択済みで後手が未選択なら GOTE
 *   （バックエンドは順序を強制しないが、画面上は先手→後手の順に選ばせる）
 * - online: 自分（myPlayerType）が未選択なら自分、選択済みなら WAITING
 *   myPlayerType が null の場合は判定できないため null
 */
export function resolveShadowSelector(
  game: GameResponse,
  mode: GameMode
): ShadowSelector | null {
  if (game.status !== 'SELECTING_SHADOW') {
    return null
  }

  if (mode === 'offline') {
    if (!game.senteShadowSelected) {
      return 'SENTE'
    }
    if (!game.goteShadowSelected) {
      return 'GOTE'
    }
    // 両者選択済みならバックエンドは PLAYING を返すため、通常ここには来ない
    return null
  }

  const me = game.myPlayerType
  if (me === null) {
    return null
  }

  const mySelected = me === 'SENTE' ? game.senteShadowSelected : game.goteShadowSelected

  return mySelected ? 'WAITING' : me
}

/**
 * オフラインの交代画面が必要かを判定する。
 *
 * 先手の選択が終わって後手の番になったとき（再読み込みした場合も含む）、
 * 後手が「選択を始める」を押すまでは盤面を隠す。オンラインでは不要。
 */
export function needsHandover(
  selector: ShadowSelector | null,
  mode: GameMode,
  handoverAcknowledged: boolean
): boolean {
  return mode === 'offline' && selector === 'GOTE' && !handoverAcknowledged
}

/**
 * 現在のゲームモード（NEXT_PUBLIC_GAME_MODE）で Shadow_Selector を決める。
 * フック・画面がゲームモードを直接参照しないよう、ここでモードを当てはめる。
 */
export function currentShadowSelector(game: GameResponse | null): ShadowSelector | null {
  return game ? resolveShadowSelector(game, GAME_MODE) : null
}

/** 現在のゲームモードで、交代画面が必要かを判定する */
export function currentNeedsHandover(
  selector: ShadowSelector | null,
  handoverAcknowledged: boolean
): boolean {
  return needsHandover(selector, GAME_MODE, handoverAcknowledged)
}
