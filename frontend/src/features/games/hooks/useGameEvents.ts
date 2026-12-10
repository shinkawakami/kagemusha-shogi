import { useEffect, useRef, useState } from 'react'
import { subscribeGameEvents } from '@/features/games/api/gamesApi'

/**
 * WebSocket の接続状態。
 * - idle: まだ接続していない（オフラインは購読しないため、常にこの状態）
 * - connected: 接続中
 * - disconnected: 切断された（自動で再接続を試みている）
 */
export type ConnectionState = 'idle' | 'connected' | 'disconnected'

/**
 * 対局イベントを購読し、イベント受信時・接続時（再接続を含む）に onRefresh を呼ぶ。
 *
 * イベントには盤面が含まれないため、中身は使わず「対局を取り直す合図」として扱う。
 * 接続のたびにも取り直し、切断中に配信されたイベントの取りこぼしを補う。
 *
 * onRefresh は ref に保持し、関数が変わっても購読し直さずに最新の関数を呼ぶ。
 * アンマウント時・gameId の変更時に購読を解除する。
 */
export function useGameEvents(gameId: string, onRefresh: () => void) {
  const [connection, setConnection] = useState<ConnectionState>('idle')
  const refreshRef = useRef(onRefresh)

  // レンダー後に最新の onRefresh を ref に反映する（レンダー中に ref を書き換えない）
  useEffect(() => {
    refreshRef.current = onRefresh
  })

  useEffect(() => {
    if (!gameId) {
      return
    }

    // 解除後に届いたコールバックで状態を更新しないためのフラグ
    let active = true

    const unsubscribe = subscribeGameEvents(gameId, {
      onEvent: () => {
        if (active) {
          refreshRef.current()
        }
      },
      onConnect: () => {
        if (!active) {
          return
        }
        setConnection('connected')
        refreshRef.current()
      },
      onDisconnect: () => {
        if (active) {
          setConnection('disconnected')
        }
      },
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [gameId])

  return { connection }
}
