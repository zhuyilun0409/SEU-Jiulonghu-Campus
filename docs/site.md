# 九龙湖来信网页版

电脑从主菜单进入，手机和内置浏览器自动打开 `/mobile/`。轻量版还可以通过 `/mobile/quick/` 直接飞览。电脑端按需加载校园资源，保留建筑模型和标准材质。高清材质包留在本地版。存档保存在玩家当前浏览器，换域名或浏览器后不会自动迁移。

## 构建与校验

在仓库根目录安装依赖后执行以下命令。

```sh
npm ci
npm ci --prefix web
npm run build:site
npm run test:site
node tests/site-wire.mjs
```

实机测试使用已安装的 Chrome 和隔离的浏览器数据。只构建静态版时可用 `npm run build:site -- --single`，对应测试为 `npm run test:site -- single`。

| 目录 | 用途 |
| --- | --- |
| `output/site` | 电脑单机、手机试玩和极速飞览。可直接作为静态站发布。 |
| `output/site-rooms` | 同一份校园加 Node 好友房。运行 `npm start` 监听平台提供的 `PORT`。本机测试从此目录执行 `node server.cjs --loopback`。 |
| `output/web` | 兼容已有的轻量试玩站。 |

只发布指定成品目录。上层输出目录还可能含有本地应用、高清资源和存档。

## 发布检查

按 [Poteto 说明](https://poteto.best/skills/poteto-deploy/SKILL.md) 核对项目和权限。静态版先执行 `poteto build output/site`，预检与发布都选 `--prebuilt`。联机版支持平台构建和预构建镜像。每次上新都对同一项目、环境和区域执行远端预检。已有网址随正式版本切换。

使用预构建镜像时，先运行 `npm run build:site`，再用 apko、Python 3 和 Poteto CLI 构建并验证。将 `PROJECT_ID` 设为已有项目的编号。以下示例会创建新的本地临时目录，只做远端预检。

```sh
mkdir -p .tmp
release=$(mktemp -d .tmp/site.XXXXXX)
apko build tools/site-runtime.yaml seu-jiulonghu:local "$release/runtime.tar" --arch x86_64 --vcs=false --cache-dir "$release/cache"
python3 tools/site-image.py "$release/runtime.tar" "$release/image.tar.gz"
poteto plan output/site-rooms --prebuilt-image "$release/image.tar.gz" --remote --project "$PROJECT_ID" --region ovh --preview --json
```

镜像包含 Alpine、Node、`server.cjs` 和 `public/`。服务用户为 10001，工作目录为 `/app`，监听平台指定的 `PORT`。`/health` 正常应返回 `OK`。预览部署沿用上述预检的目录、镜像、项目、区域和目标。预览测试通过且两端环境变量与数据绑定一致时，可将同一版本提升到正式网址。

设 `CAMPUS_SITE` 为待验证的 HTTPS 首页地址，含末尾的斜杠。静态版使用 `npm run test:site -- single`。联机版先在测试环境运行以下项目，再决定是否切换正式版本。

```sh
node tests/site-wire.mjs
npm run test:site -- rooms
node tests/room-access-ui.mjs web
```

网页版使用同域 `/rooms` 的 WebSocket 连接。若代理把 Host 改成平台默认域名，服务端也接受 `src/online/protocol.js` 中明确配置的正式 HTTPS 来源。发布前用 `CAMPUS_ORIGIN=https://seu-jiulonghu.poteto.best node tests/site-wire.mjs` 在测试地址验证别名。Mac 和本地 HTML 通过 `/rooms/app` 和指定子协议直连正式站。两条连接路径共用相同的房间与准入检查。

正式切换后将 `CAMPUS_SITE` 设为 `https://seu-jiulonghu.poteto.best/` 再测一轮。已构建桌面版时，以下命令还会在正式站创建临时测试房间。

```sh
node tests/room-access-ui.mjs cross
node tests/native-rooms.mjs --locked --public
node tests/site-motion.mjs
```

房间只保存在单个进程的内存中，最后一人离开或服务重启后消失。邀请链接将房间码放在片段中，打开后还需手动确认加入。密码由房主在创建时选择。服务器对每次连接发出新挑战，解密后检查 4 位英文字母或数字，房间里仅保留带随机盐的校验值和近期错误计数。联机日志不得记录用户消息、邀请或密码。
