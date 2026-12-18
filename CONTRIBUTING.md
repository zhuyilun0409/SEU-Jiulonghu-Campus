# 《九龙湖来信》协作指南

[新建任务](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new/choose) · [待认领](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee) · [我负责的任务](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues?q=is%3Aissue+is%3Aopen+assignee%3A%40me) · [等我审查](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/pulls?q=is%3Apr+is%3Aopen+review-requested%3A%40me) · [所有待合并的 PR](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/pulls?q=is%3Apr+is%3Aopen+draft%3Afalse)

每人先认领一个能单独试玩的任务。把目标、涉及文件和验收步骤写进 Issue，指定一位负责人。两个人需要同时改 `src/play.js`、`src/world.js`、存档结构或消息协议时，先商量接口和合并顺序。

## 选一个方向

点击方向名新建任务，表单会自动加上对应的方向标签。每个方向有一条可直接使用的起始分支。分支有人在用时，从最新的 `main` 另开短分支，例如 `feat/campus-library-seats`。

| 方向 | 起始分支 | 负责范围和代码入口 | 可选专项检查 |
| --- | --- | --- | --- |
| [角色与服装](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=01-character.yml) | `feat/character` | [造型室](src/dressing/)、[步态](src/student-gait.js)、服饰、发型、骨骼与动作 | `npm run test:wardrobe` |
| [九龙湖场景](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=02-campus.yml) | `feat/campus` | [校园环境](src/world.js)、[书院室内](src/academy-interior.js)、道路和碰撞 | `node tests/venues.mjs` |
| [单机剧情](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=03-story.yml) | `feat/story` | [学年进度](src/year-plan.js)、[书院活动](src/year-activities.js)、[校园手机](src/handset/) | `npm run test:story` |
| [联机玩法](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=04-multiplayer.yml) | `feat/multiplayer` | [联机客户端与协议](src/online/)、[好友房服务](server/room.mjs)、玩家同步 | `npm run test:rooms` |
| [通用玩法](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=05-gameplay.yml) | `feat/gameplay` | [移动和输入](src/play.js)、[瞬移](src/blink.js)、载具和通用交互 | `npm run test:vehicles` 或 `npm run test:gum` |
| [性能优化](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=06-performance.yml) | `feat/performance` | [渲染时钟](src/render-clock.js)、[高清材质](src/hd-stream.js)、加载和内存 | `npm run bench:shore` |

**跨方向怎么分？** 例如给健雄书院加座位，场景分支放置座椅和碰撞体，通用玩法分支处理坐下与起身，联机分支同步占座状态。先约定座位编号，三个任务各有验收步骤。做性能优化时，在同一设备、画质和路线下比较前后结果。

遇到问题可以用[反馈表单](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=07-bug.yml)。它会加上 `bug` 标签，维护者再补充对应的方向。

## 第一次运行

使用 Node.js 22.12 或更新版本。接受仓库协作邀请后，用自己的 GitHub 账号操作。以下示例以校园场景为例。

```sh
git clone https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus.git
cd SEU-Jiulonghu-Campus
git switch --track origin/feat/campus
git merge --ff-only origin/main
npm ci
npm run check:pr
```

打开 `output/九龙湖来信.html` 即可试玩，无需高清包。上述命令只在本地运行，依次检查基础逻辑、造型数据、好友房通信和桌面构建。专项实机测试需要先构建游戏并安装 Chrome。

## 开发和合并

1. **更新分支。** 已有本地分支时，先确认 `git status` 中没有待保存的工作，再执行 `git fetch origin`、`git switch feat/campus` 和 `git merge --ff-only origin/feat/campus`。准备开工前，同步最新的 `origin/main`。如果历史分叉，先检查双方提交并协调，保留彼此的修改。
2. **提交自己的部分。** 用 `git diff` 查看改动，用 `git add` 指定文件，提交前检查 `git diff --cached`。例如以下命令只提交书院室内文件。

   ```sh
   git add src/academy-interior.js
   git diff --cached
   git commit -m "为书院窗边补充自习座位"
   git push -u origin feat/campus
   ```
3. **提 PR。** 在 [Pull requests](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/pulls) 选择 `New pull request`。目标分支选 `main`，来源选自己的开发分支。贴上实际测试结果和复现路线，在正文用 `Closes #编号` 关联任务，再从 `Reviewers` 选择另一位同学。还在开发时可先开 Draft。
4. **交叉试玩。** 另一位同学用 PR 分支实际试玩，检查旧档、相关模式和画面。需要修改时，在原分支继续推送，同一个 PR 会更新。处理完讨论后重新审查。合并到 `main` 默认需要一位批准，新改动会使旧批准失效。仓库所有者仅可在 PR 中应急放行。
5. **合并和同步。** 对要复用的起始分支，优先选 `Create a merge commit`。合并后执行 `git fetch origin`、`git switch main`、`git pull --ff-only origin main`。下次复用时先在开发分支上执行 `git merge --ff-only origin/main`。若已分叉，改从最新主线另开任务分支，保留原有工作。

网页改动还需执行 `npm ci --prefix web`、`npm run build:web` 和 `npm run test:web`。更多命令见 [README](README.md#从源码构建)。

## 提交前留意

- 同一条分支同一时刻由一人主改。并行使用多个 Codex 对话时，每个任务最好使用不同的工作目录或 Git worktree。
- 仓库公开。不要提交私人存档、个人版源码、密钥、房间口令、未获授权的照片或真实个人资料。新增素材请在 [NOTICE.md](NOTICE.md) 记录来源和许可。
- 构建产物、高清材质包和录屏留在本地。两人同时改同一个模型或贴图时，先约定由谁导出最终文件。
- `main` 管理共同源码，`v1.3` 是固定的版本标签。`gh-pages` 用于线上试玩，功能开发无需提交到该分支。
