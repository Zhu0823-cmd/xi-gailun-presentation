# 习概论展示 · 网页项目

《习近平新时代中国特色社会主义思想概论》课程展示的网页版。
**18 页 / 约 15 分钟**。01 雄安开篇 → 02 流水线 → 03 拆解 · 产业链 → 04 3D 沙盘 → 05 城市现代化 → 06 回到国家 → 07 谢幕。

- 在线预览：<https://zhu0823-cmd.github.io/xi-gailun-presentation/>
- 本地放映：安装 Node.js 后，双击仓库根目录的 **`启动展示.cmd`**。它会启动本地服务并打开首页，放映时请保持启动窗口运行，默认地址为 <http://localhost:5173>。

---

## 一、仓库结构

```
习概论展示/
├─ site/                        ← 【成品】Pages 部署的就是这个目录
│  ├─ index.html                ← 18 页主文件（统一版式，深蓝等高线背景）
│  ├─ styles.css / themes.css   ← 主站设计系统（字体、字号、网格、九套配色）
│  ├─ integrated.css            ← 整合层：深蓝配色、数据卡、交互页容器
│  ├─ section-bright.css        ← 05/06 明亮色系（?sec=cyan|amber|mint|violet）
│  ├─ app.js                    ← 翻页 / 进度轨 / 交互页懒加载
│  ├─ bg-contour.js             ← 背景特效（等高线地形，来自「网页背景特效」）
│  ├─ assets/05/                ← 05 的 12 张实景照片（从源文件 base64 抽出）
│  ├─ assets/01/                ← 01/06 的 15 张实景照片（同上）
│  └─ parts/                    ← 5 个整页嵌入模块
│     ├─ 02-pipeline/           ← 流水线 demo（含 11MB 模型）
│     ├─ 03-teardown.html       ← 汽车拆解（单文件，含内嵌模型）
│     ├─ 03-supply.html         ← 产业链协同
│     ├─ 04-sandbox/            ← 3D 智慧交通沙盘（含 three.js 与 assets）
│     └─ 07-curtain/            ← 五人 SU7 谢幕（五个头像 GLB，复用流水线车模）
├─ 源文件/                       ← 【原料】各人的原始文件，原样放，不改别人的目录
├─ docs/文稿/                    ← 讲稿 docx 存档（不上网页）
├─ scripts/serve.mjs            ← 本地预览服务器
├─ 启动展示.cmd                  ← Windows 一键启动并打开首页
├─ .github/workflows/deploy.yml ← 推 main 自动发布到 Pages
└─ README.md
```

规矩：**`源文件/` 只进不出，`site/` 只出不进**。队员只往 `源文件/<编号>/` 加文件；
整合只发生在 `site/`。旧版 19 页完整保存在 `legacy/site-v1` 分支和 git 历史里。

---

## 二、页面与时长

| 页 | 部分 | 内容 | 类型 |
| --- | --- | --- | --- |
| P1–P2 | 01 | 封面、观察点：雄安（车 / 路 / 网） | 文字版式 |
| P3 | 02 | 流水线 demo | 交互嵌入 |
| P4–P5 | 03 | 汽车拆解、产业链协同 | 交互嵌入 |
| P6 | 04 | 雄安 3D 智慧交通沙盘 | 交互嵌入 |
| P7–P14 | 05 | 城市现代化 8 页（设问 / 三层能力 / 效率 / 治理 / 生活 / 京雄 / 国家部署） | 文字版式 |
| P15–P17 | 06 | 三件事、四个特点、从一座城看一个国家 | 文字版式 |
| P18 | 07 | 尾声 · 同行，感谢聆听（预留 25 秒） | 3D 谢幕 |

合计 15:00（含交互页停留余量）。

### 05 / 06 明亮色系（可选）

新增 `section-bright.css`。**默认已经是 `cream`**，只影响 05/06 两段，01–04 和整站主题不变；URL 带 `?sec=` 可切换其他色系：

- `?sec=cyan` 青蓝 · 城市脉搏
- `?sec=amber` 暖橙 · 城市灯火
- `?sec=mint` 薄荷 · 低碳出行
- `?sec=violet` 紫罗兰 · 数字孪生
- `?sec=cream` 奶油 · 日光纸感（默认；05 scrim 90% + 06 赭石橙/青绿双色等高线）

预览板：`previews/05-06/方案A-青蓝.png`、`方案B-暖橙.png`、`方案C-薄荷.png`、`方案D-紫罗兰.png`、`方案E-奶油.png`；总览 `previews/05-06/四选一.png`；奶油四页 `previews/05-06/奶油亮色-四页.png`。


**交互页说明**：P3–P6 和 P18 使用整页 iframe。3D 页保留：
- 页面自己的工位时间线（02）与图层选择（03），操作按钮也都在；
- 外框顶部栏隐藏，但**底部保留一条细进度轨**，可点击直接跳到任意页。

**3D 页怎么翻页**
1. 02 流水线：从开场进入六站，到站自动组装。切到第六站后，按 → 可进入下一页；
2. 03 产业链：切到最后一个图层（04 软件与 AI）后，再按 → 翻页；
3. 03 拆解、04 沙盘和 07 谢幕：←/→ 直接翻页。谢幕按 ← 回到 P17，按 → 停在最后一页，按 F 切换全屏；
4. 任何 3D 页里 **Ctrl + ←/→** 随时翻页；底部细进度轨也可直接点。

> P1 或 P2 首次激活时会后台读取 P3 的流水线和车模。工位切换要等模型就绪，加载期间可用底部细条或 Ctrl+←/→ 先翻走。

首次进入 P15–P17 中任意一页后，后台会预加载谢幕并准备首帧。翻到 P18 时开始播放。直接用 `/#p18` 打开时，模型读取完成后播放。

**全屏适配**：每一页都铺满整块屏幕，看不到 16:9 的矩形边界——
- 照片页（P1、P7–P14）：照片作为整屏背景（cover），文字留在 16:9 安全区内；
- 3D 页（P3–P6、P18）：整屏填成该页自己的底色，交互页使用无边框布局；
- 文字页（P2、P15–P17）：等高线背景本来就铺满，无边界。
- 顶栏与底部进度轨在舞台之外，**贴屏幕边缘**并随画面缩放。

有整屏背景时等高线会自动隐去，避免线条压在照片上。

**数字动画**：所有 `.ig-stat` 数据卡在进入页面时，数字从 0 用 1.1 秒 ease-out 涨到目标值
（区间值如 `5–10%` 不做动画，避免只涨一半）。

**版式说明**：01/05/06 的页面按各自源文件的版面 1:1 复刻，只把字体、配色、背景换成主站设计。
05 的 12 张实景照片已还原；01/06 的 15 张图源文件里没有，先留了虚线图位（标注原文件名），
补图后直接替换即可。

---

## 三、从零创建 GitHub 仓库并推送（队长做一次）

1. 打开 <https://github.com/new>，名字 `xi-gailun-presentation`，**Public**，不要勾 README。
2. 本地执行：

```bash
cd "D:/Users/Desktop/学校课程/习概论/习概论展示"
git remote add origin https://github.com/Zhu0823-cmd/xi-gailun-presentation.git
git push -u origin main
```

第一次会弹浏览器授权，登录一次即可。**不要把 token 写进任何文件。**

3. 仓库 → Settings → Pages → Source 选 **GitHub Actions**（不要选 branch）。
   之后每次推 `site/` 下的改动，Actions 会自动部署，1 分钟上线。

---

## 四、队员怎么交自己的部分

```bash
git clone https://github.com/Zhu0823-cmd/xi-gailun-presentation.git
cd xi-gailun-presentation

git switch -c part-02            # 自己的编号分支，只建一次
# 把文件拖进 源文件/02/
git add 源文件/02
git commit -m "feat(02): 流水线 demo 与讲稿"
git push -u origin part-02       # 页面上点 Compare & pull request
```

队长合并后，队员下次先 `git switch main && git pull` 再回自己分支。

---

## 五、整合流程（这次就是这么做的）

```bash
git switch main && git pull
git switch -c part-01            # 01 的 2 页 + 公共框架 + 02/03/04/05
# …改 site/…
git commit -m "feat(01): 新框架与雄安开篇"
git switch -c part-06            # 在 01 基础上加 06 的 3 页
git commit -m "feat(06): 三件事 / 四个特点 / 从一座城看一个国家"
git switch main
git merge --no-ff part-01
git merge --no-ff part-06        # 顺序合并，不会冲突
git push
```

合并前双击 `启动展示.cmd`，逐页翻一遍，确认没有白屏、没有溢出。

> 请用启动脚本打开本地 HTTP 预览。浏览器会限制 `file://` 页面读取交互页的 GLB 模型。

---

## 六、提交信息

| 前缀 | 用途 | 例子 |
| --- | --- | --- |
| `feat(编号)` | 新增页面/功能 | `feat(05): 城市现代化 8 页` |
| `fix(编号)` | 修 bug | `fix(03): 拆解页模型加载失败` |
| `docs` | 文档、讲稿 | `docs: 补充第 4 页口播稿` |
| `merge(编号)` | 合并整合 | `merge(06): 06 三页并入 main` |
| `chore` | 仓库配置 | `chore: 加部署工作流` |

---

## 七、大文件红线

- 单文件 **>100MB 直接拒收**；仓库整体建议 <1GB。
- 视频一律不进仓库（`.gitignore` 已挡 `*.mp4`），要用就放外链。
- 3D 模型按页加载。谢幕复用流水线的 SU7 GLB 文件。

### 模型资料来源

- 谢幕和流水线使用 s1657270997 的 [SU7 模型](https://sketchfab.com/3d-models/su7-7296a91633d74c6eb113010e2ed75eda)，按 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权。展示版对模型做了灯组分离、车轮拆分、车门铰链、材质及谢幕车窗处理。流水线的「汇报菜单 → 资料来源」也保留了署名和授权链接。

---

## 八、常见问题

**Q：交互页里键盘翻不动页？**
正常，焦点在 iframe 里。点页面空白处或点底部进度轨。

**Q：Actions 报 “site/index.html 不存在”？**
检查文件是否放错到 `源文件/`，以及大小写。

**Q：Pages 404？**
Settings → Pages 的 Source 必须是 **GitHub Actions**，并等那次部署变绿。

**Q：01 和 06 的插图是虚线框？**
已经补上了。源文件给的是单文件版（15 张图 base64 内嵌），已全部抽到 `site/assets/01/` 并替换占位。

**Q：想换回旧版 19 页？**
`git switch legacy/site-v1`，或在历史里找 `chore: 初始化仓库` 那次提交。
