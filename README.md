# 习概论展示 · 网页项目

《习近平新时代中国特色社会主义思想概论》课程展示的网页版。5 人分工，各自交源文件，
由整合者统一并进 `site/`，推送到 main 后自动发布到 GitHub Pages。

- 在线预览：<https://zhu0823-cmd.github.io/习概论展示仓库名/>（换成你真实的仓库名）
- 本地预览：`node scripts/serve.mjs` → 打开 <http://localhost:5173>

---

## 一、仓库结构（先看懂这张表）

```
习概论展示/
├─ site/                     ← 【成品】只有整合好的网页才放这里，Pages 部署的就是它
│  ├─ index.html
│  ├─ app.js
│  ├─ styles.css
│  ├─ themes.css
│  └─ wave-field.js
├─ 源文件/                    ← 【原料】每个人交的未整合文件，原样放，不改别人东西
│  ├─ 01+06/
│  ├─ 02/
│  ├─ 05/
│  └─ …（明天补齐）
├─ scripts/serve.mjs         ← 本地预览用的小服务器（零依赖）
├─ .github/workflows/deploy.yml   ← 自动部署工作流
├─ .gitignore                ← 忽略视频/依赖/临时文件
└─ README.md
```

规矩只有一条：**`源文件/` 只进不出，`site/` 只出不进**。
队员只往 `源文件/<自己的编号>/` 加文件；整合者只把确认过的东西往 `site/` 里并。
这样谁也踩不到谁的脚。

---

## 二、从零创建 GitHub 仓库并推送（队长做一次）

本机已有 Git 2.56、Node 24，全局账号是 `Zhu0823-cmd`。下面两种方式选一种。

### 方式 A：网页创建（不用装新东西）

1. 打开 <https://github.com/new>
   - **Repository name**：建议 `xi-gailun-presentation`（英文，生成的网址好读；中文名也能用，但链接会变成一长串 `%E4%B9%A0…`）
   - **Visibility**：选 **Public**（免费账号的 Pages 只能发布公开仓库）
   - 不要勾 “Add a README”（本地已经有，勾了会冲突）
2. 在 `习概论展示/` 目录里执行：

```bash
cd "D:/Users/Desktop/学校课程/习概论/习概论展示"
git add .
git commit -m "chore: 初始化仓库，加入成品页面与部署工作流"
git remote add origin https://github.com/Zhu0823-cmd/xi-gailun-presentation.git
git push -u origin main
```

第一次 push 会弹出浏览器让你登录 GitHub 授权（Git Credential Manager 自动处理），
登录一次之后就不再问了。**不要把密码或 token 写进任何文件。**

### 方式 B：装 GitHub CLI（以后建仓库、发 PR 更快）

```bash
winget install --id GitHub.cli
gh auth login            # 选 GitHub.com → HTTPS → 浏览器登录
cd "D:/Users/Desktop/学校课程/习概论/习概论展示"
git add . && git commit -m "chore: 初始化仓库"
gh repo create xi-gailun-presentation --public --source . --remote origin --push
```

### 创建后必做：打开 Pages

仓库页 → **Settings → Pages → Source** 选 **GitHub Actions**（不要选 “Deploy from a branch”）。
然后回到 **Actions** 标签，能看到 `部署网页到 GitHub Pages` 跑了一次；
跑完访问 `https://<你的用户名>.github.io/<仓库名>/` 就是线上版。

---

## 三、队员怎么交自己的部分（5 个人通用）

第一次：

```bash
# 1. 克隆（改了目录就换成你自己的路径）
git clone https://github.com/Zhu0823-cmd/xi-gailun-presentation.git
cd xi-gailun-presentation

# 2. 建自己的分支，分支名用编号
git switch -c part-02
```

每次交东西：

```bash
# 3. 把文件拖进 源文件/02/ 下面（子目录自己起名，别改别人的目录）
# 4. 看看改了啥
git status

# 5. 提交（提交信息写清是谁、交了什么）
git add 源文件/02
git commit -m "feat(02): 流水线 demo 与讲稿"

# 6. 推到远端
git push -u origin part-02
```

推完 GitHub 会在页面上给你一个 **Compare & pull request** 按钮，点它 → 写一句说明 → **Create pull request**。
队长看过、合并（Merge）之后，你的东西就进 main 了。
下次再交：`git switch main && git pull` 更新一下，再 `git switch part-02` 继续。

> 为什么不直接往 main 推？5 个人同时推 main 一定会打架。
> 用「自己分支 + PR」的流程，冲突在 PR 页面就能看见，队长合并前能挑。

---

## 四、整合者（队长）怎么把源文件并进成品

```bash
git switch main
git pull

# 把 源文件/0X 里确认能用的东西，手工并进 site/（拷贝或改代码）
# 然后：
git add site
git commit -m "merge(02): 流水线页并入主站"
git push
```

推完不用管，Actions 会自己重新部署，1 分钟左右网页就更新了。

**合并前必须自己打开看一遍**：`node scripts/serve.mjs`，浏览器访问 <http://localhost:5173>，
确认页面能翻、3D 能加载、没有白屏。

> 为什么必须用 `serve.mjs` 而不是双击 html？
> `源文件/02` 里有 `.glb` 模型，浏览器对 `file://` 的加载有安全限制，直接用文件方式打开可能白屏。
> 本地小服务器是 `http://`，就没这个问题。

---

## 五、提交信息怎么写

统一前缀，方便以后查：

| 前缀 | 用途 | 例子 |
| --- | --- | --- |
| `feat(编号)` | 新增页面/功能 | `feat(05): 城市现代化8页幻灯片` |
| `fix(编号)` | 修 bug | `fix(03): 拆解页模型加载失败` |
| `docs` | 文档、讲稿 | `docs: 补充第4页口播稿` |
| `merge(编号)` | 把源文件并进 site | `merge(06): 数据看板并入` |
| `chore` | 仓库配置 | `chore: 加部署工作流` |

---

## 六、大文件红线

- **单文件超过 100MB，GitHub 直接拒收**；仓库整体建议控制在 1GB 以内。
- 本地那两个视频（`新闻联播_20261120_原生720P.mp4` 428MB、`参考视频.mp4` 86MB）**绝对不能提交**，
  `.gitignore` 已经把 `*.mp4` 挡住了，别手动 `git add -f` 硬加。
- 网页里要用视频：传到 B 站/网盘，页面里放 `<video src="在线链接">` 或外链，不要放进仓库。
- 模型 `.glb` 目前 11MB，可以提交，但**不要重复提交同一份**——源文件里一份就够，`site/` 里按需引用。
- 实在需要版本管理大文件，再上 Git LFS（`git lfs install`），现在用不上。

---

## 七、常见问题

**Q：Actions 报错 “site/index.html 不存在”？**
`site/` 里没有成品文件。确认文件不是放到了 `源文件/`，并检查大小写。

**Q：Pages 打开是 404？**
Settings → Pages 里 Source 必须是 **GitHub Actions**；并且等 Actions 里那次部署变绿（约 1 分钟）。

**Q：队员的 PR 显示冲突？**
一般是两人改了同一个文件。让后交的人 `git switch main && git pull`，再切回自己分支
`git merge main` 解冲突；或者干脆让自己分支只动 `源文件/<自己编号>/`，永远不会冲突。

**Q：不想让别人看到源文件目录？**
现在 Pages 只部署 `site/`，`源文件/` 不会出现在网页上；但仓库是公开的，代码本身可见。
课内作业一般没问题。

**Q：Git 提示 `LF will be replaced by CRLF`？**
Windows 正常现象，`.gitattributes` 已经处理了，忽略即可。
