# 字体与手势资源

## 随项目分发的字体

项目代码的 MIT 许可不涵盖字体。下列 WOFF2 子集已重命名，均保留 SIL Open Font License 1.1 与版权声明。

| 文件 | 来源 | 声明 |
| --- | --- | --- |
| `assets/tree-type/display.woff2` | [霞鹜文楷](https://github.com/lxgw/LxgwWenKai) | [OFL](assets/tree-type/OFL-WenKai.txt) |
| `assets/tree-type/ui.woff2` | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) | [OFL](assets/tree-type/OFL-NotoSansSC.txt) |
| `assets/star-type/guide.woff2` | [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) | [OFL](assets/star-type/OFL-guide.txt) |
| `assets/star-type/detail.woff2` | [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) | [OFL](assets/star-type/OFL-detail.txt) |

具体版本见[标题与界面](assets/tree-type/SOURCES.txt)和[引导与细节](assets/star-type/SOURCES.txt)。制作页单文件内嵌四份声明，礼物网页只内嵌用到的 Noto Serif SC 及声明。

## 可选手势识别

用户主动打开并允许摄像头后，浏览器会向 jsDelivr 请求 [MediaPipe Tasks Vision 0.10.32](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.32) 的 JavaScript 与 WebAssembly，向 Google Storage 请求 [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js) 的模型。资源服务会接收下载请求。项目在浏览器内处理视频帧。

仓库未打包外部运行库、模型或摄像头画面。MediaPipe 项目有其[上游许可](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE)。如要另行托管，请分别核对运行库和模型的使用与分发条件。

## 声音

网页、礼物和视频使用[项目的 Web Audio 合成器](night-v5/music.js)。源码包和示例动图均未附带外部歌曲录音。自行替换素材时，请确认有相应的使用和分发权。
