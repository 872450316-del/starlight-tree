# 修改源码，发布自己的网址

[回项目首页](../README.md) · [先改祝福和配色](../config.js)

## 先改一行

用纯文本编辑器打开 `config.js`，把 `colors` 一行换成下面这样，保留英文引号、方括号和逗号。

```js
  colors: ["翡翠绿", "月银", "浅琥珀", "火龙果红"],
```

保存后打开 `gift/index.html` 看回放。再试着把 `star` 改成 `"玫瑰粉"`。根目录的 `index.html` 始终让玩家亲自选色。送给某一位朋友的祝福请在制作页填，公开配置里不要放私人信息。

## 用 Codex 帮你改

在 Codex 里打开整个解压后的文件夹，试着发这句话。

> 请只改 config.js。把默认祝福改成「愿我们每年都能一起等初雪」，示例的四次选色依次用月银、雾蓝、鸢尾紫、烟粉，顶星用月光银。保留交互、运镜、字体和布局。用浏览器打开 gift/index.html 确认效果，告诉我改了哪几行。

## 从一个动作找到源码

| 想了解什么 | 先看这里 |
| --- | --- |
| 星屑有哪些颜色 | [art.js](../night-v5/art.js) 的 `palette` |
| 拾取、上色、安放顶星 | [experience.js](../night-v5/experience.js) |
| 树的粒子、天空和烟花 | [photons.js](../night-v5/photons.js) · [scene.js](../night-v5/scene.js) · [skyfire.js](../night-v5/skyfire.js) |
| 让星河展开，爱心聚散 | [galaxy.js](../night-v5/galaxy.js) · [hearts.js](../src/hearts.js) |
| 把每次选色变成动画 | [greetings.js](../night-v5/greetings.js) 记录位置和顺序，[scenario.js](../src/scenario.js) 分配出场时间，[pickup.js](../src/pickup.js) 画进入树身的轨迹 |
| 改镜头和节奏 | [timing.js](../src/timing.js) 用秒标注时间，[film.js](../src/film.js) 驱动镜头 |
| 网页与视频共用的配乐 | [music.js](../night-v5/music.js) · [score.js](../src/score.js) |
| 分享、保存和视频 | [letter.js](../src/letter.js) · [sharing.js](../src/sharing.js) · [movie.js](../src/movie.js) |

## 重新生成礼物

项目是静态 HTML、CSS 和 JavaScript。只玩或只改 `config.js` 时无需构建。修改收件动画、共享绘图或配乐源码后，使用 Node.js 22 或更新版本，在项目根目录运行以下命令，无需安装第三方包。

```sh
node tools/build.mjs
```

脚本从 [shell.html](../src/shell.html) 和各源文件重新生成 `gift/index.html` 和 `src/generated/template.js`。前者供网址播放，后者供「保存网页」使用。请一并提交这两个生成文件，勿直接手改。

需要单个制作页时，运行 `node tools/portable.mjs`。它先构建礼物，再生成 `release/starlight-tree.html`，可以单独复制到别的电脑上双击。该文件包含当前配置，发布前检查默认文字。

## 让朋友打开自己的网址

1. 在 GitHub 上 Fork 这个项目，或将完整目录内容放进自己的仓库。确保 `index.html`、`config.js` 和 `gift/` 都在仓库根目录。
2. 打开自己仓库的 **Settings → Pages**。在 **Build and deployment** 下选 **Deploy from a branch**。
3. 选择 **main** 分支和 **/ (root)**，点 **Save**。若自己的默认分支名称不同，按实际分支选。
4. 发布后从 **Visit site** 打开制作页。选色、选顶星，点 **送给朋友 → 复制分享链接**。在另一台手机上用流量打开完整链接，确认祝福和选色，再转发给朋友。

参考 [GitHub Pages 官方设置说明](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。也可以将整个目录放到能公开访问的 HTTPS 静态网站上，保留相对路径。无需后台、数据库或登录系统。

## 可选的手势识别

用 HTTPS 网站或本机开发服务器打开。默认需要联网加载[手势资源](../THIRD_PARTY_NOTICES.md)。如已取得资源并自行托管，把相应版本的 `vision_bundle.mjs`、`hand_landmarker.task` 和 `wasm/` 放入 `assets/mediapipe/`，把 `localHands` 设为 `true`。该目录默认被 Git 忽略。

## 提交前试一遍

用四种颜色做一棵树，改祝福并检查重播。分别验证线上链接、离线网页和浏览器支持时的视频。再加一张可公开的测试图，确认只能把照片保存在礼物网页里。请勿提交真实照片、私密祝福或含有它们的链接。
