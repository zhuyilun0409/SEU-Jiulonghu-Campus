# 《九龙湖来信》协作指南

[新建任务](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new/choose) · [待认领](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee) · [我负责的任务](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues?q=is%3Aissue+is%3Aopen+assignee%3A%40me) · [等我审查](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/pulls?q=is%3Apr+is%3Aopen+review-requested%3A%40me) · [所有待合并的 PR](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/pulls?q=is%3Apr+is%3Aopen+draft%3Afalse)

**功能分支 → [dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/tree/dev) 集成试玩 → [main](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/tree/main) 稳定版**

日常开发用下表的「提到 dev」。GitHub 默认目标仍是 `main`，手动开 PR 时记得把 `base` 改成 `dev`。两个分支都要走 PR，禁止强推和删除。

每人先认领一个能单独试玩的任务。把目标、涉及文件和验收步骤写进 Issue，指定一位负责人。两个人需要同时改 `src/play.js`、`src/world.js`、存档结构或消息协议时，先商量接口和合并顺序。

## 选一个方向

点击方向名新建任务，表单会自动加上对应的方向标签。推送提交后，点击同一行的「提到 dev」。如果这条分支已有同学在用，从最新的 `origin/dev` 另开短分支，例如 `feat/campus-library-seats`，开 PR 时选择自己的分支。

| 方向 | 功能分支 | 提交 PR | 负责范围和代码入口 | 可选专项检查 |
| --- | --- | --- | --- | --- |
| [角色与服装](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=01-character.yml) | `feat/character` | [提到 dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/dev...feat/character?expand=1) | [造型室](src/dressing/)、[步态](src/student-gait.js)、服饰、发型、骨骼与动作 | `npm run test:wardrobe` |
| [九龙湖场景](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=02-campus.yml) | `feat/campus` | [提到 dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/dev...feat/campus?expand=1) | [校园环境](src/world.js)、[书院室内](src/academy-interior.js)、道路和碰撞 | `node tests/venues.mjs` |
| [单机剧情](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=03-story.yml) | `feat/story` | [提到 dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/dev...feat/story?expand=1) | [学年进度](src/year-plan.js)、[书院活动](src/year-activities.js)、[校园手机](src/handset/) | `npm run test:story` |
| [联机玩法](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=04-multiplayer.yml) | `feat/multiplayer` | [提到 dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/dev...feat/multiplayer?expand=1) | [联机客户端与协议](src/online/)、[好友房服务](server/room.mjs)、玩家同步 | `npm run test:rooms` |
| [通用玩法](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=05-gameplay.yml) | `feat/gameplay` | [提到 dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/dev...feat/gameplay?expand=1) | [移动和输入](src/play.js)、[瞬移](src/blink.js)、载具和通用交互 | `npm run test:vehicles` 或 `npm run test:gum` |
| [性能优化](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=06-performance.yml) | `feat/performance` | [提到 dev](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/dev...feat/performance?expand=1) | [渲染时钟](src/render-clock.js)、[高清材质](src/hd-stream.js)、加载和内存 | `npm run bench:shore` |

**跨方向怎么分？** 例如给健雄书院加座位，场景分支放置座椅和碰撞体，通用玩法分支处理坐下与起身，联机分支同步占座状态。先约定座位编号，三个任务各有验收步骤。做性能优化时，在同一设备、画质和路线下比较前后结果。

遇到问题可以用[反馈表单](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new?template=07-bug.yml)。它会加上 `bug` 标签，维护者再补充对应的方向。

## 第一次运行

使用 Node.js 22.12 或更新版本。接受仓库协作邀请后，用自己的 GitHub 账号操作。以下示例以校园场景为例。

```sh
git clone https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus.git
cd SEU-Jiulonghu-Campus
git switch --track origin/feat/campus
git merge --ff-only origin/dev
npm ci
npm ci --prefix web
npm run check:pr
```

打开 `output/九龙湖来信.html` 即可试玩，无需高清包。`check:pr` 会检查基础逻辑、构建桌面和手机版，再验证风筝、看图猜校园、造型数据与好友房通信。实机部分需要安装 Chrome。

## 日常开发 · 功能分支 → dev

1. **同步进度。** 已有本地分支时，在工作区干净的情况下按下列顺序更新。若有未合并的提交导致快进失败，先和同学确认分支进度，保留双方改动。需要时从最新的 `origin/dev` 另开任务分支。

   ```sh
   git fetch origin
   git switch feat/campus
   git merge --ff-only origin/feat/campus
   git merge --ff-only origin/dev
   ```

2. **开发和自测。** 先跑 `npm run check:pr`，再按上表做专项检查。基础检查会先构建本机版和网页版，再用 Chrome 检验。网页改动还需执行 `npm run test:web`。用 `git diff` 确认内容，只提交自己的文件。

   ```sh
   git add src/academy-interior.js
   git diff --cached
   git commit -m "为书院窗边补充自习座位"
   git push -u origin feat/campus
   ```

3. **打开功能 PR。** 用上表的链接，核对 `base: dev` 和 `compare: feat/campus`。正文写 `关联 #编号`、试玩步骤和测试结果。需要修改时，向同一功能分支推送新提交即可。
4. **合入集成分支。** 处理完审查讨论后选 `Create a merge commit`。合入 `dev` 无强制批准人数，涉及存档、联机协议或共享入口时建议先请同学复核。保留六条功能分支，下一次开工前重新同步。

## 共同试玩 · dev → main

在干净的工作区运行以下命令。首次执行 `git switch dev` 会跟踪远端同名分支。

```sh
git fetch origin
git switch dev
git pull --ff-only origin dev
git rev-parse --short HEAD
npm ci
npm ci --prefix web
npm run check:pr
```

1. 两个人核对提交号，打开 `output/九龙湖来信.html` 试玩同一版。按影响范围检查新游戏、旧存档、角色切换、场景或好友房。发现问题就从 `origin/dev` 开修复分支，修完提回 `dev`，再验一次。
2. 确认通过后，[发起 dev → main 的 PR](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/main...dev?expand=1)。写明测试过的提交号、功能清单、试玩结果和已知问题。需要自动关闭的任务各写一行 `Closes #编号`。[GitHub 的关闭关键词](https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/linking-a-pull-request-to-an-issue)在目标为默认分支 `main` 时生效。
3. 合并前核对来源是本仓库的 `dev`，目标是 `main`。若 `dev` 又有新改动，先复测再批准。通常需要另一人批准并解决所有讨论，仓库所有者仅在应急时可通过 PR 放行。优先选 `Create a merge commit`，保留 `dev` 继续下一轮开发。

合并源码不会自动发布安装包或更新线上试玩。更多构建命令见 [README](README.md#从源码构建)。

## 提交前留意

- 同一条分支同一时刻由一人主改。并行使用多个 Codex 对话时，每个任务最好使用不同的工作目录或 Git worktree。
- 仓库公开。不要提交私人存档、个人版源码、密钥、房间口令、未获授权的照片或真实个人资料。新增素材请在 [NOTICE.md](NOTICE.md) 记录来源和许可。
- 构建产物、高清材质包和录屏留在本地。两人同时改同一个模型或贴图时，先约定由谁导出最终文件。
- `main` 是公开首页和稳定源码，`v2.0` 和 `v1.3` 等已发布标签固定指向各自的发行提交。`gh-pages` 用于线上试玩，功能开发无需提交到该分支。
