type Props = {
  /** 交代画面の表示/非表示 */
  isOpen: boolean
  /** 「後手の選択を始める」ボタン */
  onStart: () => void
}

/**
 * オフラインの交代画面。
 *
 * 先手の影武者選択が終わった後、後手に端末を渡すまで盤面を隠す。
 * 不透明な背景で画面全体を覆い、盤面が透けないようにする。
 * 誤操作で閉じないよう、背景のクリックでは閉じない（ボタンのみ）。
 */
export default function ShadowHandoverScreen({ isOpen, onStart }: Props) {
  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 bg-zinc-950 flex flex-col items-center justify-center z-[9999]">
      <p className="text-amber-400 text-2xl font-bold mb-2">
        先手の影武者を選択しました
      </p>
      <p className="text-zinc-300 text-lg mb-8">
        後手に交代してください
      </p>
      <button
        onClick={onStart}
        className="px-8 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg transition-colors"
      >
        後手の選択を始める
      </button>
    </div>
  )
}
