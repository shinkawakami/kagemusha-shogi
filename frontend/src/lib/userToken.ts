/**
 * オンライン対局でプレイヤーを識別する User_Token の生成と保持。
 *
 * バックエンドは X-User-Token ヘッダーの値で先手・後手を判定する。
 * 再読み込みやブラウザの再起動後も同じプレイヤーとして続けられるよう、localStorage に保存する。
 * 同じブラウザ（同じ localStorage）の別タブは、同じプレイヤーになる。
 *
 * token は秘密情報として扱い、URL・コンソールには出さない。
 */

/** localStorage のキー */
const STORAGE_KEY = 'kagemusha.userToken'

/** localStorage が使えない場合の保持先（ページを開いている間だけ有効） */
let memoryToken: string | null = null

/** localStorage を取得する。使えない環境（SSR、利用制限）では null */
function getStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') {
      return null
    }
    return localStorage
  } catch {
    // プライベートブラウズなどで localStorage へのアクセス自体が例外になる場合がある
    return null
  }
}

/**
 * User_Token を返す。
 *
 * 1. localStorage に保存済みならその値
 * 2. なければ crypto.randomUUID() で生成し、localStorage に保存する
 * 3. localStorage が使えなければ、モジュール内の変数で保持する
 */
export function getUserToken(): string {
  const storage = getStorage()

  if (storage) {
    try {
      const saved = storage.getItem(STORAGE_KEY)
      if (saved) {
        return saved
      }

      const created = crypto.randomUUID()
      storage.setItem(STORAGE_KEY, created)
      return created
    } catch {
      // 容量超過・書き込み禁止などで失敗した場合は、メモリ上の値に切り替える
    }
  }

  if (memoryToken === null) {
    memoryToken = crypto.randomUUID()
  }
  return memoryToken
}
