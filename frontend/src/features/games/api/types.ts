import type { GameEvent, GameResponse, PlayerType } from '@/types/game'

/** selectShadow の追加オプション */
export type SelectShadowOptions = {
  /** リクエストを中断するためのシグナル（タイムアウト用） */
  signal?: AbortSignal
}

/** イベント購読のコールバック */
export type GameEventHandlers = {
  /** イベントを受信した */
  onEvent: (event: GameEvent) => void
  /** 接続した（再接続を含む）。切断中のイベントを取りこぼさないよう、取り直しに使う */
  onConnect?: () => void
  /** 接続が切れた */
  onDisconnect?: () => void
}

/**
 * 対局APIの共通インターフェース。
 *
 * オフライン版（offlineGamesApi）とオンライン版（onlineGamesApi）がこれを実装し、
 * gamesApi.ts がゲームモードに応じてどちらかに委譲する。
 *
 * オンラインではプレイヤーを userToken で識別するため、
 * selectShadow / resignGame の playerType は使わない想定。
 * 呼び出し側をモードに依存させないよう、引数の形は揃えている。
 */
export type GamesApi = {
  /** 対局を作成する */
  createGame(): Promise<GameResponse>
  /** 対局状態を取得する */
  getBoard(gameId: string): Promise<GameResponse>
  /** 影武者を選択する（position は SFEN座標。例 "5i"） */
  selectShadow(
    gameId: string,
    playerType: PlayerType,
    position: string,
    options?: SelectShadowOptions
  ): Promise<GameResponse>
  /** 指し手を実行する（駒打ち含む） */
  movePiece(gameId: string, move: string): Promise<GameResponse>
  /** 投了する */
  resignGame(gameId: string, playerType: PlayerType): Promise<GameResponse>
  /** 対局に参加する（オンラインのみ。参加者は後手になる） */
  joinGame(gameId: string): Promise<GameResponse>
  /**
   * 対局のイベントを購読する（オンラインのみ。オフラインは何もしない）。
   * 戻り値は購読を解除する関数。
   */
  subscribeGameEvents(gameId: string, handlers: GameEventHandlers): () => void
}
