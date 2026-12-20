// カメラやマイクを「1 回開いたら使い回す」ための小さな道具（#37）。担当：B
// React やブラウザの機能に依存しないので、Node でも動作を確かめられる。

/**
 * カメラやマイクを「開いたら使い回す」ための入れ物の操作（#37）。
 * ref.current には、開く処理の Promise を入れておく。
 *
 * まだ開いていない・前に開くのに失敗した・途中で使えなくなった（抜かれたなど）ときは開き直す。
 * 開いているものがまだ使えれば、それを返す。
 *
 * @template {{ isLive: () => boolean, close: () => void }} T
 * @param {{ current: Promise<T> | null }} ref
 * @param {() => Promise<T>} open openCamera や openMicrophone
 * @returns {Promise<T>}
 */
export async function acquireDevice(ref, open) {
  const opening = ref.current
  if (opening) {
    try {
      const device = await opening
      if (device.isLive()) return device
      // 使えなくなっていたら止める。同時に呼ばれたときに 2 回止めないよう、最初に気づいた 1 回だけ
      if (ref.current === opening) device.close()
    } catch {
      // 前に開くのに失敗していた。下で開き直す
    }
    // 待っている間に、ほかの呼び出しがもう開き直していたら、そちらを使う
    if (ref.current !== opening) return acquireDevice(ref, open)
  }
  const reopening = open()
  ref.current = reopening
  try {
    return await reopening
  } catch (error) {
    if (ref.current === reopening) ref.current = null
    throw error
  }
}

/** acquireDevice で開いたものを止める。開いている途中なら、開き終わってから止める */
export function releaseDevice(ref) {
  const opening = ref.current
  ref.current = null
  opening?.then(
    (device) => device.close(),
    () => {}, // 開くのに失敗していたら、止めるものはない
  )
}
