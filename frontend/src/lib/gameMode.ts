/**
 * ゲームモード（オフライン / オンライン）の解決。
 *
 * 環境変数 NEXT_PUBLIC_GAME_MODE で切り替える。
 * NEXT_PUBLIC_ 変数はビルド時に JS へ埋め込まれるため、
 * 値を変えた場合は開発サーバーの再起動（またはビルドのやり直し）が必要。
 */

export type GameMode = 'offline' | 'online'

/**
 * 環境変数の値からゲームモードを決める。
 *
 * - "online"            → online
 * - 未設定 / "offline"   → offline
 * - それ以外の値          → offline（設定ミスに気づけるよう警告を出す）
 */
export function resolveGameMode(value: string | undefined): GameMode {
  if (value === 'online') {
    return 'online'
  }

  if (value !== undefined && value !== 'offline') {
    console.warn(
      `NEXT_PUBLIC_GAME_MODE の値が不正です: "${value}"。offline として動作します（指定できる値: offline / online）`
    )
  }

  return 'offline'
}

/**
 * 現在のゲームモード。
 *
 * process.env.NEXT_PUBLIC_GAME_MODE はリテラルで参照する。
 * `const env = process.env; env.NEXT_PUBLIC_GAME_MODE` のような変数経由の参照は
 * Next.js のビルド時埋め込みの対象にならず、ブラウザでは undefined になるため。
 */
export const GAME_MODE: GameMode = resolveGameMode(process.env.NEXT_PUBLIC_GAME_MODE)
