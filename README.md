# 点亮属于你的圣诞树 · Starlight Tree

**[做一棵送给朋友](https://872450316-del.github.io/starlight-tree/)**　·　[看朋友收到的动画](https://872450316-del.github.io/starlight-tree/gift/)　·　[下载完整源码 ZIP](https://github.com/872450316-del/starlight-tree/archive/refs/heads/main.zip)　·　[看操作图解](docs/play.md)

如果用四种颜色画一棵圣诞树，你会选哪四种？我选了雾蓝、烟粉、月银和浅琥珀。你可以试试把同一种颜色点好几次，或者把它拖到最喜欢的那根树枝上。

[![四次选色后的礼物回放，星屑染上树身，烟花在夜空绽开，星河聚成一颗心，最后回到圣诞树](docs/tree.webp)](https://872450316-del.github.io/starlight-tree/gift/)

*上图是无声预览。点开后能重播，浏览器没有自动播放音乐时，轻点画面即可。*

## 第一次玩

1. **选颜色。** 点一下树两侧的彩色星屑，或把它拖到树上。喜欢哪种颜色就多点几次。
2. **选顶星。** 点「选好颜色」，再挑一颗星。等树亮起来，拖动它可以旋转，点两侧的夜空可以放烟花，点树可以展开星河。
3. **写祝福。** 点「送给朋友」，填上名字、祝福和署名。先预览，再选一种方式发出去。

朋友打开礼物，会看到你挑选的颜色依次落到树上，镜头穿过星光和烟花，星河展开，最后停在你的树和祝福上。整段动画约 22 秒。

| 想让朋友怎么收 | 你要点什么 |
| --- | --- |
| 点开网址直接看 | 在[在线制作页](https://872450316-del.github.io/starlight-tree/)点「复制分享链接」，完整保留 `#t=` 后的内容 |
| 在聊天里直接看视频 | 点「保存视频」，把页面留在前台，完成后点「下载视频」发出 MP4 |
| 带上照片或离线看 | 点「保存网页」，把 HTML 文件发给朋友，用浏览器打开 |

链接里包含名字、祝福和选色，拿到链接的人都能读到。照片只随保存的网页发送。视频导出需要浏览器支持 MP4 录制。没有录制按钮时可以保存网页。

## 想要完整源码

[下载项目 ZIP](https://github.com/872450316-del/starlight-tree/archive/refs/heads/main.zip)，**全部解压后双击「先看这里.html」**。用电脑上的浏览器就能玩，无需安装编程软件。在 GitHub 文件列表里直接点 HTML 看到的是代码。

| 解压后打开 | 用途 |
| --- | --- |
| `index.html` | 自己选色，制作一棵新树 |
| `gift/index.html` | 看一份做好的动态礼物 |
| `config.js` | 修改默认祝福、示例配色和顶星 |

只想存一份离线制作页，可以到[版本下载](https://github.com/872450316-del/starlight-tree/releases)取 `starlight-tree.html`。本机打开可以保存作品，发给朋友的网址需要从公开网站生成。

## 只改一句话，做出自己的版本

用纯文本编辑器打开 [config.js](config.js)，把 `wish` 那一行改成下面这样，保存并刷新 `gift/index.html`。

```js
  wish: "愿我们每年都能一起等初雪。",
```

也可以在 Codex 打开整个项目文件夹，粘贴这段话。

> 请只修改 config.js。把示例配色依次换成月银、雾蓝、鸢尾紫和烟粉，顶星改成月光银。保留现在的运镜和页面布局，打开 gift/index.html 让我看效果。

[查找动画源码和部署步骤](docs/guide.md)　·　[第一次操作的图解](docs/play.md)　·　[字体与手势资源](THIRD_PARTY_NOTICES.md)

项目用原生 JavaScript、Canvas 和 WebGL 绘制，配乐由 Web Audio 在浏览器里合成。鼠标和触屏可以直接玩。可选手势识别需要 HTTPS 或本机开发服务器、摄像头许可和联网加载模型。

由 [XiaoPiStudio](https://github.com/872450316-del) 分享。项目代码采用 [MIT 许可](LICENSE)，字体保留各自的 OFL 声明。
