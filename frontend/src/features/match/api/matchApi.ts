import { createGame } from '@/features/games/api/gamesApi'
import type { GameResponse } from '@/types/game'

/**
 * 対局作成
 *
 * 呼び先（オフライン / オンライン）は gamesApi がゲームモードに応じて決める。
 *
 * @returns 作成された対局（gameId を含む）
 * @throws ApiError / UnsupportedGameModeError
 */
export async function createMatch(): Promise<GameResponse> {
  return createGame()
}
