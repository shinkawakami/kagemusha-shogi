/**
 * バックエンドのオフライン対局API（/api/offline/games）が返す型定義。
 * backend の controller/response/GameResponse.java に対応する。
 */

/** 先手 / 後手 */
export type PlayerType = 'SENTE' | 'GOTE'

/** 対局ステータス（backend の GameStatus と一致させる） */
export type GameStatus = 'WAITING' | 'SELECTING_SHADOW' | 'PLAYING' | 'FINISHED'

/** 終局理由（backend の FinishReason と一致させる） */
export type FinishReason = 'SHADOW_CAPTURED' | 'RESIGN'

/** 対局状態のレスポンス（フラット形式。{ success, data } のラップはない） */
export type GameResponse = {
  gameId: string
  /** 盤面・手番・持ち駒・手数を含むSFEN文字列 */
  sfen: string
  status: GameStatus
  /** オフラインでは常に null */
  myPlayerType: PlayerType | null
  /** オフラインでは常に null */
  myShadowPosition: string | null
  senteShadowSelected: boolean
  goteShadowSelected: boolean
  /** 未決着なら null */
  winner: PlayerType | null
  /** 未決着なら null */
  finishReason: FinishReason | null
}

/** バックエンドのエラーレスポンス（400/404/409/500 共通） */
export type ApiErrorBody = {
  message: string
}

/** WebSocket で配信される対局イベントの種類（backend の GameEventType と一致させる） */
export type GameEventType =
  | 'PLAYER_JOINED'
  | 'SHADOW_SELECTED'
  | 'GAME_STARTED'
  | 'MOVE'
  | 'GAME_FINISHED'

/**
 * WebSocket（/topic/games/{gameId}）で配信される対局イベント。
 * backend の infrastructure/messaging/GameEvent.java に対応する。
 *
 * 盤面（sfen）と影武者の位置は含まれない。
 * フロントエンドは中身で画面を更新せず、「対局を取り直す合図」としてのみ使う。
 */
export type GameEvent = {
  type: GameEventType
  gameId: string
  status: GameStatus
  currentTurn: PlayerType
  /** SHADOW_SELECTED のみ */
  selectedPlayer: PlayerType | null
  /** MOVE のみ */
  lastMove: string | null
  /** GAME_FINISHED のみ */
  winner: PlayerType | null
  /** GAME_FINISHED のみ */
  finishReason: FinishReason | null
}
