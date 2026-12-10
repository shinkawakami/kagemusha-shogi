import { Client, type IMessage } from '@stomp/stompjs'
import type { GameEventHandlers } from '@/features/games/api/types'
import type { GameEvent } from '@/types/game'

/** 切断時の再接続間隔（ミリ秒） */
const RECONNECT_DELAY_MS = 5_000

/** gameId の形式（UUID）。購読先のヘッダーに改行などを含む値を入れないために検証する */
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * REST のベースURLから WebSocket（STOMP）の接続先を作る。
 *
 * バックエンドは STOMP エンドポイントを /ws に置いている（SockJS なし）。
 * - "http://localhost:8080"  → "ws://localhost:8080/ws"
 * - "https://x.example/"     → "wss://x.example/ws"
 * - "http://h:1/api"         → "ws://h:1/api/ws"
 */
export function toWebSocketUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/+$/, '')

  if (trimmed.startsWith('https://')) {
    return `wss://${trimmed.slice('https://'.length)}/ws`
  }
  if (trimmed.startsWith('http://')) {
    return `ws://${trimmed.slice('http://'.length)}/ws`
  }

  throw new Error(`NEXT_PUBLIC_API_BASE_URL は http:// または https:// で始めてください: ${baseUrl}`)
}

/**
 * STOMP で /topic/games/{gameId} を購読する。
 *
 * - 接続（再接続を含む）のたびに購読し直し、handlers.onConnect を呼ぶ
 * - WebSocket が閉じたら handlers.onDisconnect を呼び、5秒間隔で再接続する
 * - メッセージの body を JSON として handlers.onEvent に渡す（解析できないものは捨てる）
 *
 * @returns 購読を解除して接続を閉じる関数（解除後は再接続しない）
 */
export function subscribeToGameTopic(
  baseUrl: string,
  gameId: string,
  handlers: GameEventHandlers
): () => void {
  if (!UUID_PATTERN.test(gameId)) {
    // 不正な gameId では接続しない（購読先ヘッダーへの値の混入を防ぐ）
    console.error('対局IDの形式が不正なため、イベントを購読しません:', gameId)
    return () => {}
  }

  const destination = `/topic/games/${gameId}`

  const client = new Client({
    brokerURL: toWebSocketUrl(baseUrl),
    reconnectDelay: RECONNECT_DELAY_MS,
    // バックエンドの simple broker はハートビート未設定のため、ネゴシエーションで 0 になる。
    // 有効化された場合に備えて、ライブラリの既定値（10秒）のままにしておく
    onConnect: () => {
      // 再接続時は以前の購読が無効になるため、接続のたびに購読し直す
      client.subscribe(destination, (message: IMessage) => {
        let event: GameEvent
        try {
          event = JSON.parse(message.body) as GameEvent
        } catch (error) {
          console.error('対局イベントを解析できませんでした:', error)
          return
        }
        handlers.onEvent(event)
      })
      handlers.onConnect?.()
    },
    onWebSocketClose: () => {
      handlers.onDisconnect?.()
    },
    onStompError: (frame) => {
      // ブローカーが ERROR フレームを返した場合（購読先の拒否など）
      console.error('STOMP エラー:', frame.headers['message'] ?? '', frame.body)
    },
  })

  client.activate()

  return () => {
    // deactivate() 後は再接続しない
    void client.deactivate()
  }
}
