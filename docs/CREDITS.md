# クレジット

このリポジトリに含める外部の素材と、その入手元・ライセンスを記録する。
**素材を追加するときは、必ずここに 1 行追加すること。** public リポジトリなので、再配布してよい素材かを確認してから入れる。

## モデル

| ファイル | 入手元 | ライセンス |
|---|---|---|
| `public/models/face_landmarker.task` | [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker)（float16 / latest） | Apache License 2.0 |
| `public/models/pose_landmarker_lite.task` | [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker)（lite / float16 / latest） | Apache License 2.0 |

## 効果音

| ファイル | 入手元（URL） | 作者 | ライセンス・利用規約 |
|---|---|---|---|
| `public/sounds/shutter-1.mp3` | [効果音ラボ](https://soundeffect-lab.info/sound/machine/) 機械・乗り物 1「カメラのシャッター1」 | 効果音ラボ（Killy） | [利用規約](https://soundeffect-lab.info/agreement/)：商用利用可・クレジット表記は任意 |
| `public/sounds/shutter-2.mp3` | [効果音ラボ](https://soundeffect-lab.info/sound/machine/) 機械・乗り物 1「カメラのシャッター2」 | 効果音ラボ（Killy） | [利用規約](https://soundeffect-lab.info/agreement/)：商用利用可・クレジット表記は任意 |

効果音ラボの効果音について：
- 規約では効果音ファイルの再配布は禁止されている。ただし、アプリに組み込んで GitHub で公開すること（音源ファイルがそのまま見える形でも可）は、[FAQ](https://soundeffect-lab.info/faq/) で「再配布とみなさない」と明記されている。
- 効果音を自由に鳴らせるだけのアプリは再配布と同じ扱いになるので、このアプリでは演出（お辞儀に合わせたシャッター音）としてだけ使う。
- 効果音ファイルへの直リンク（効果音ラボのサーバーの URL を直接読み込むこと）は禁止。必ず `public/sounds/` に置いたファイルを使う。
