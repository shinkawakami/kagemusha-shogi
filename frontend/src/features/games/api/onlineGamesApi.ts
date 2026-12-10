import { parseResponse } from '@/lib/apiClient'
import { getUserToken } from '@/lib/userToken'
import { subscribeToGameTopic } from '@/features/games/api/gameEvents'
import type { GamesApi } from '@/features/games/api/types'
import type { GameResponse } from '@/types/game'

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

/** オンライン対局APIのベースパス */
const ONLINE_GAMES = `${BASE_URL}/api/online/games`

/** プレイヤーを識別するヘッダー名（backend の OnlineGameController と一致させる） */
const USER_TOKEN_HEADER = 'X-User-Token'

/**
 * リクエストヘッダーを作る。
 * 全リクエストに User_Token を付け、ボディがある場合は Content-Type も付ける。
 */
function headers(withJsonBody: boolean): HeadersInit {
  const result: Record<string, string> = { [USER_TOKEN_HEADER]: getUserToken() }
  if (withJsonBody) {
    result['Content-Type'] = 'application/json'
  }
  return result
}

/**
 * オンライン対局APIの実装。
 *
 * プレイヤーは X-User-Token ヘッダーで識別する（作成者=先手、参加者=後手）。
 * 先手/後手の判定はバックエンドが token から行うため、
 * selectShadow / resignGame の playerType は送信しない。
 * 失敗時（非2xx）は parseResponse が ApiError を投げる。
 */
export const onlineGamesApi: GamesApi = {
  /** 対局作成: POST /api/online/games（作成者は先手、status は WAITING） */
  async createGame() {
    const res = await fetch(ONLINE_GAMES, {
      method: 'POST',
      headers: headers(false),
    })

    return parseResponse<GameResponse>(res)
  },

  /** 対局参加: POST /api/online/games/{gameId}/join（参加者は後手） */
  async joinGame(gameId) {
    const res = await fetch(`${ONLINE_GAMES}/${gameId}/join`, {
      method: 'POST',
      headers: headers(false),
    })

    return parseResponse<GameResponse>(res)
  },

  /** 対局取得: GET /api/online/games/{gameId}（自分の影武者位置だけが返る） */
  async getBoard(gameId) {
    const res = await fetch(`${ONLINE_GAMES}/${gameId}`, {
      method: 'GET',
      headers: headers(false),
    })

    return parseResponse<GameResponse>(res)
  },

  /** 影武者選択: POST /api/online/games/{gameId}/shadow（playerType は token から判定される） */
  async selectShadow(gameId, _playerType, position, options) {
    const res = await fetch(`${ONLINE_GAMES}/${gameId}/shadow`, {
      method: 'POST',
      body: JSON.stringify({ position }),
      headers: headers(true),
      signal: options?.signal,
    })

    return parseResponse<GameResponse>(res)
  },

  /** 指し手: POST /api/online/games/{gameId}/moves（自分の手番でなければ 400、同時着手は 409） */
  async movePiece(gameId, move) {
    const res = await fetch(`${ONLINE_GAMES}/${gameId}/moves`, {
      method: 'POST',
      body: JSON.stringify({ move }),
      headers: headers(true),
    })

    return parseResponse<GameResponse>(res)
  },

  /** 投了: POST /api/online/games/{gameId}/resign（投了者は token から判定される） */
  async resignGame(gameId) {
    const res = await fetch(`${ONLINE_GAMES}/${gameId}/resign`, {
      method: 'POST',
      headers: headers(false),
    })

    return parseResponse<GameResponse>(res)
  },

  /** イベント購読: STOMP で /topic/games/{gameId} を購読する */
  subscribeGameEvents(gameId, handlers) {
    return subscribeToGameTopic(BASE_URL ?? '', gameId, handlers)
  },
}
