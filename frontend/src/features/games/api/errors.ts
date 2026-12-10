/**
 * 現在のゲームモードでは使えない API が呼ばれたことを表す例外。
 * 呼び出し側は message をそのまま表示できる。
 *
 * 例:
 * - オフラインで joinGame を呼んだ: 「オフライン対局には参加できません」
 */
export class UnsupportedGameModeError extends Error {
  constructor(message = 'オンライン対局は未対応です') {
    super(message)
    this.name = 'UnsupportedGameModeError'
  }
}
