import { parseResponse } from '@/lib/apiClient'
import type { GameResponse } from '@/types/game'
import type { GamesApi } from '@/features/games/api/types'
import { UnsupportedGameModeError } from '@/features/games/api/errors'

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

/** オフライン対局APIのベースパス */
const OFFLINE_GAMES = `${BASE_URL}/api/offline/games`

/**
 * オフライン対局APIの実装。
 *
 * 1つのブラウザ上で先手・後手が交互に操作する。
 * userToken は使わず、先手/後手が必要なAPIは URL で指定する。
 * 失敗時（非2xx）は parseResponse が ApiError を投げる。
 */
export const offlineGamesApi: GamesApi = {
  /** 対局作成: POST /api/offline/games */
  async createGame() {
    const res = await fetch(OFFLINE_GAMES, {
      method: 'POST',
    })

    return parseResponse<GameResponse>(res)
  },

  /** 対局取得: GET /api/offline/games/{gameId} */
  async getBoard(gameId) {
    const res = await fetch(`${OFFLINE_GAMES}/${gameId}`, {
      method: 'GET',
    })

    return parseResponse<GameResponse>(res)
  },

  /**
   * 影武者選択: POST /api/offline/games/{gameId}/shadow/{playerType}
   *
   * options.signal を渡すと、タイムアウトなどでリクエストを中断できる。
   * 省略した場合は従来どおり中断なしで動作する。
   */
  async selectShadow(gameId, playerType, position, options) {
    const res = await fetch(`${OFFLINE_GAMES}/${gameId}/shadow/${playerType}`, {
      method: 'POST',
      body: JSON.stringify({ position }),
      headers: { 'Content-Type': 'application/json' },
      signal: options?.signal,
    })

    return parseResponse<GameResponse>(res)
  },

  /**
   * 指し手: POST /api/offline/games/{gameId}/moves
   *
   * オフラインでは現在の手番のプレイヤーが指した扱いになる。
   * move は USI形式（例 "7g7f"、"8h2b+"、駒打ちは "P5e"）。
   */
  async movePiece(gameId, move) {
    const res = await fetch(`${OFFLINE_GAMES}/${gameId}/moves`, {
      method: 'POST',
      body: JSON.stringify({ move }),
      headers: { 'Content-Type': 'application/json' },
    })

    return parseResponse<GameResponse>(res)
  },

  /** 投了: POST /api/offline/games/{gameId}/resign/{playerType}（ボディなし） */
  async resignGame(gameId, playerType) {
    const res = await fetch(`${OFFLINE_GAMES}/${gameId}/resign/${playerType}`, {
      method: 'POST',
    })

    return parseResponse<GameResponse>(res)
  },

  /** 対局参加: オフラインには参加の概念がないため、常に失敗する */
  async joinGame() {
    throw new UnsupportedGameModeError('オフライン対局には参加できません')
  },

  /** イベント購読: オフラインは同じ画面で操作するため不要。何もしない解除関数を返す */
  subscribeGameEvents() {
    return () => {}
  },
}
