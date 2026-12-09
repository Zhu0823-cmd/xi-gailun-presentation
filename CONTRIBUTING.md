# 协作说明（组员看这份）

## 一、谁改哪几页 / 哪些文件

整场共 18 页。P18 使用 `site/parts/07-curtain/curtain-call.html`，放映预留 25 秒。

| 编号 | 页码 | 改哪里 | 能改的文件 |
| --- | --- | --- | --- |
| 01 | P1–P2 | 封面、观察点 | `site/index.html` 里 P1/P2 两个 `<section>` · `site/assets/01/` |
| 02 | P3 | 流水线 | `site/parts/02-pipeline/` 整个目录 |
| 03 | P4–P5 | 拆解、产业链 | `site/parts/03-teardown.html`、`site/parts/03-supply.html` |
| 04 | P6 | 3D 沙盘 | `site/parts/04-sandbox/` 整个目录 |
| 05 | P7–P14 | 城市现代化 | `site/index.html` 里 P7–P14 的 `<section>` · `site/assets/05/` |
| 06 | P15–P17 | 回到国家 | `site/index.html` 里 P15–P17 的 `<section>` · `site/assets/01/` |
| 07 | P18 | 尾声 · 同行 | `site/index.html` 里的 P18 `<section>` · `site/parts/07-curtain/` |

**共享文件不要单独改**：`styles.css`、`themes.css`、`integrated.css`、`section-bright.css`、`app.js`、
`bg-contour.js`。这些是全站共用的，改错会连带所有页；需要改先找队长。

## 二、每人一条分支，改完开 PR

```bash
# 第一次
git clone https://github.com/Zhu0823-cmd/xi-gailun-presentation.git
cd xi-gailun-presentation
git switch -c part-03          # 改成自己的编号

# 以后每次开工
git switch main && git pull
git switch part-03 && git merge main

# 改完
git status                     # 确认只动了属于自己的文件
git add .
git commit -m "feat(03): 供应链页调整"
git push -u origin part-03     # 推完在 GitHub 点 Compare & pull request
```

队长合并后，线上 1 分钟自动更新（Pages 只认 `main`，推自己分支不会上线）。

## 三、冲突怎么办

只会发生在两个人同时改了 `site/index.html`。按顺序做：

```bash
git switch main && git pull
git switch part-03
git merge main                 # 有冲突会提示
# 打开冲突文件，只保留自己 section 的内容，删掉 <<<<<<< ======= >>>>>>>
git add . && git commit
git push
```

## 四、本地预览

安装 Node.js 后，双击仓库根目录的 **`启动展示.cmd`**。脚本会启动本地 HTTP 服务并打开首页，默认使用 <http://localhost:5173>。放映时请保持启动窗口运行。通过 HTTP 预览时，流水线会自动读取 GLB。

谢幕放在 `site/parts/07-curtain/`，复用 `02-pipeline/assets/models/su7-xiaomini.glb`。首次进入 P15–P17 任意一页时会预加载 P18。检查转场时，从 P17 按 → 进入 P18，再按 ← 返回。

## 五、红线

- 视频（`.mp4` 等）**不进仓库**，`.gitignore` 已挡住，别 `git add -f` 硬加；
- 单文件不要超过 100MB；
- 不要 `git push --force`；
- 只改自己那一栏，别人的 section 和共享文件别碰。
