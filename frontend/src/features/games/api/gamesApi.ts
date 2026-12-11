import { GAME_MODE } from '@/lib/gameMode'
import { offlineGamesApi } from '@/features/games/api/offlineGamesApi'
import { onlineGamesApi } from '@/features/games/api/onlineGamesApi'
import type { GamesApi } from '@/features/games/api/types'

/**
 * 対局APIの入口。
 *
 * NEXT_PUBLIC_GAME_MODE（offline / online）に応じた実装をここで1回だけ選ぶ。
 * 画面・フックはこのファイルの関数だけを使い、ゲームモードを意識しない。
 *
 * 既存の関数名（getBoard / movePiece / selectShadow / resignGame）は維持しているため、
 * 呼び出し側の import は変更不要。
 */
const api: GamesApi = GAME_MODE === 'online' ? onlineGamesApi : offlineGamesApi

/** 対局作成 */
export const createGame = api.createGame

/** 盤面（対局状態）取得 */
export const getBoard = api.getBoard

/** 影武者選択（options.signal でタイムアウト中断が可能） */
export const selectShadow = api.selectShadow

/** コマ移動（駒打ち含む） */
export const movePiece = api.movePiece

/** 投了 */
export const resignGame = api.resignGame

/** 対局参加（オンラインのみ） */
export const joinGame = api.joinGame

/** 対局イベントの購読（オンラインのみ。オフラインは何もしない）。戻り値は解除関数 */
export const subscribeGameEvents = api.subscribeGameEvents
