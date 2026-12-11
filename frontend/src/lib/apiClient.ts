import type { ApiErrorBody } from '@/types/game'

/**
 * バックエンドのエラーレスポンス（{ message }）を保持する例外。
 * HTTPステータスも保持し、呼び出し側で判別できるようにする。
 */
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * fetch のレスポンスを JSON として返す共通処理。
 *
 * - 2xx の場合: ボディをそのまま T として返す（success フィールドには依存しない）
 * - 2xx 以外の場合: ボディの message を持つ ApiError を投げる。
 *   ボディが JSON でない・message がない場合は `HTTP {status}` を使う。
 */
export async function parseResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    return (await res.json()) as T
  }

  // エラーボディが JSON でない場合に備え、解析失敗は既定メッセージにフォールバックする
  let message = `HTTP ${res.status}`
  try {
    const body = (await res.json()) as Partial<ApiErrorBody>
    if (typeof body.message === 'string' && body.message !== '') {
      message = body.message
    }
  } catch {
    // 既定メッセージを使う
  }

  throw new ApiError(res.status, message)
}
