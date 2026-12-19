# 九龙湖来信 · Letters from Jiulonghu

**[v1.3 好友同行 · 本地预览](docs/v1.3.md)**　这份源码可以构建新版。下面的公开试玩和发行下载仍对应 v1.1。

[![九龙湖来信 v1.1 · 李文正图书馆南广场喷泉夜景 · 点击下载 31 秒实机漫游](docs/jiulonghu.jpg)][film]

**[在线试玩][play]　·　[极速飞览][quick]　·　[标准版 HTML][standard]　·　[高清版 ZIP][hd]　·　[31 秒实机漫游][film]　·　[版本迭代](#版本迭代)**

《九龙湖来信》是我以**东南大学九龙湖校区**为背景制作的开放世界游戏。你可以从北门入学，去桃园北食堂吃饭，在图书馆借一本书，或者骑车绕湖一圈。

个人非官方作品。游戏里的空间、人物、课程和故事经过艺术化处理。

**参与开发**　[协作指南和六个开发方向](CONTRIBUTING.md) · [新建任务](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues/new/choose) · [待认领任务](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee) · [待审 PR](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/pulls?q=is%3Apr+is%3Aopen+draft%3Afalse)

## 版本迭代

### [v1.3 · 好友同行](docs/v1.3.md) · 本地预览

**同一款游戏，两种材质。** 按 **Esc** 切换标准与高清，也可以在标题页「设置 → 画面与声音」里预先选择。角色、位置和剧情进度保持不变。高清材质按距离加载，切回标准会释放额外纹理。

**联机漫游。** 从主菜单进入最多 6 人的好友房，选择临时昵称和服装。和同学在北门会合，一起骑车去图书馆、在九曲桥边游泳。按 **Enter** 打开聊天、挥手或去朋友身边。联机只开放室外校园，单机模式保留大学四年剧情。Mac 应用内置局域网建房，异地联机需要可访问的 WSS 房间服务。[查看邀请、建房和玩法范围](docs/v1.3.md)

| 联机 · 北门会合 | 画面与声音 |
| --- | --- |
| ![两位玩家从北门出发](docs/v13-pair.jpg) | ![在主菜单选择高清材质](docs/v13-settings.jpg) |

### [v1.2 · 湖畔漫游](docs/v1.2.md)

按 **5** 去南广场看喷泉，穿过月牙湾西侧的林荫路，到九曲桥边下水。按 **X** 搜索「湖畔石坪」，走到看台的石阶旁按 **E** 坐下看湖。图书馆门廊、石滩、桥灯和至善亭增加了近看可见的细节。标准版、高清版和触屏试玩共用修订后的湖岸，新增 Mac 同一 Wi-Fi 扫码试玩工具。

### [v1.1][release] · 2026 年 12 月 18 日

这次从北门报到开始。第一次班会在哪里开、课间去哪里逛，交给你决定。

| 变化 | 在游戏里试试 |
| --- | --- |
| **北门报到与多档案** | 新游戏从北门出发。标准离线版新增标题页，可为不同学生起名、选择院系，分别保存进度和相册。 |
| **校园手机与班长事务** | 按 **N** 打开手机，查借教室、发班级通知、收回执、主持班会。八项班务贯穿大学四年，决定会写进纪要。 |
| **新增 9 处可进入的场景** | 走进李文正图书馆、游泳馆、秉文书院、桃园北食堂、九龙湖体育馆、焦廷标馆、纪忠楼、湖滨餐厅和橘园超市。 |
| **校园外景** | 根据航拍调整月牙湾、中央大草坪、南门圆庭和行政楼庭院。桃园北食堂红字朝向田径场，外楼梯通往二楼。保留南广场喷泉，标准版和网页版也能看到。 |
| **[泡泡糖连跳](#泡泡糖连跳)** | 轻按 **R** 点射，按住蓄力。准星会显示距离和遮挡提示，泡泡从掌心直线飞出。蓄力越足，泡泡越大，踩上去弹得越高。 |
| **出行与落地** | 按 **F** 开走路边的汽车或骑走单车，停车位置随进度保存。从高处落地时，角色会做出缓冲动作。 |
| **操作与显示** | 加入按场景查询的键盘说明和四种界面字体，改善小屏幕上的水柱显示。切换界面字体不会改变建筑题字。 |

[查看 v1.1 发行说明][release]　·　[对比两版源码](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/compare/v1.0.0...v1.1)

### [v1.0](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/tag/v1.0.0) · 2026 年 12 月 16 日

首版开放校园自由探索、双主角、大学四年剧情、课堂和健雄书院活动，提供标准版与高清版。随后开放手机和电脑在线试玩，加入极速飞览，修复部分内置浏览器卡在「布置校园」的问题。

## 怎么玩

**本地 v1.3**　Mac 上打开 `九龙湖来信.app`，电脑浏览器可打开 `九龙湖来信.html`。两者共用同一份游戏程序，分别在应用目录和浏览器内保存数据。将 `packs` 放在游戏旁即可开启高清材质。手机扫码工具继续提供轻量单机试玩。

### 公开试玩与下载 · v1.1

<a href="https://zhuyilun0409.github.io/SEU-Jiulonghu-Campus/"><img src="docs/play-qr.png" width="152" height="152" alt="扫码在线试玩九龙湖来信"></a>

**[扫码或点这里进入校园][play]**，点击「进入校园」。手机默认使用省内存模式，支持横竖屏。左手推摇杆移动，右手拖动转向，双指开合调整视角。

| 入口 | 打开方式 |
| --- | --- |
| [网页试玩 · 游戏资源约 12 MB][play] | 首次进入请保持联网。浏览器保留完整缓存时可离线重开。 |
| [极速飞览 · 约 3.7 MB][quick] | 点地名切换机位，只看校园，不读写游戏存档。 |
| [标准版 · 约 64 MB][standard] | 将单个 HTML 文件保存到电脑，用支持 WebGL 2 的桌面浏览器打开，可离线游玩。 |
| [高清版 · 约 1.16 GB][hd] | 完整解压后打开 `Jiulonghu-HD/Letters-from-Jiulonghu.html`。请保留同级的 `packs` 目录。高清材质对内存和图形性能要求更高。 |

微信或小红书里加载慢时，可以试试[省内存入口][lite]，或复制链接到 Safari、Chrome。下载文件可用 [SHA-256 校验值][sums] 核对。[查看所有发行版本](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases)

### 旧版存档 · v1.0 至 v1.2

进度保存在本机，无需账号。网页版、标准版和高清版各自存档。更换设备、浏览器或文件路径，可能无法读到之前的记录。

- **标准版**　先备份旧 HTML，再把新版放到相同路径，沿用原文件名和浏览器。在「读取存档」里选「旧版存档」，首次打开会复制为独立的学生档案，保留原记录。
- **在线试玩与高清版**　沿用单档入口。在线试玩请用原浏览器访问原网址，高清版请保留原来的目录和文件名。继续游戏会回到上次保存的位置。想从北门重新报到，可以在标准版另建档案。

### 第一站

- **去报到**　从北门向前走，在红色迎新棚前按 **E** 和小程交谈。按 **J** 打开校园日志，在「旅程」查看下一步。
- **找个地方逛逛**　按 **M** 开地图，按 **X** 搜索地标或室内地点。靠近入口按 **E**，触屏则点画面上的互动提示。
- **去桃园北食堂**　搜索「桃园北食堂外楼梯」。从田径场一侧面对红字，楼梯从右向左上，走到二楼平台按 **E** 进门。一楼入口在左侧。
- **看喷泉**　按数字键 **5** 直达李文正图书馆南广场。也可以打开暂停菜单，选择「夜景巡游」看第一镜。
- **开第一次班会**　按 **N** 或点手机图标，在「班长事务」里选教室和时段。[校园手机与班长玩法](docs/handset.md)里有完整流程。消息、预约、购物和校园卡都在游戏里模拟。

### 泡泡糖连跳

**不按跳跃键，怎么翻过「I ♥ SEU」？** 两颗泡泡糖就够了。

![先往 10 米和 6 米处各发射一颗泡泡糖，再步行踩上两颗泡泡，连跳越过 I ♥ SEU 标牌](docs/bubblegum.webp)

1. 按 **X** 或点「瞬移」，搜索「中央大草坪」，选择「落地」后瞬移。站在原地，面朝标牌。
2. 按住 **R** 瞄准地面，手机上按住右侧的粉色泡泡键拖动。看准星下方的距离，等粉色圆环蓄满（约 1 秒）再松开发射。
3. 沿同一条直线，**先放远的，再放近的**。放完就往前走，踩破近处的泡泡后继续向前，落下来刚好踩中远处那颗。

- **默认跑步（上图）**　先瞄准约 **10 米** 处，再瞄准约 **6 米** 处。只按 **W**，或把摇杆向前推约八成。
- **冲刺**　把近处那颗改放在约 **2 米** 处。按住 **Shift + W**，或把摇杆向前推到底。

地上的泡泡能留约 7.5 秒，每颗只能踩一次。往同一处补发会替换原来的泡泡，弹力不会叠加。

换个目标试试。泡泡黏在车身上会跟车走，打到路过的同学会让对方吓一跳，落在湖面上则会短暂漂浮。

演示用 v1.1 标准版实机录制，后半段切到侧面，方便看清两次落点。

## 校园实机画面

| 北门报到 | 李文正图书馆大厅 | 游泳馆 |
| :---: | :---: | :---: |
| ![从北门进入校园](docs/north-gate.jpg) | ![图书馆服务台和借阅区](docs/library-hall.jpg) | ![游泳馆池畔与拱顶](docs/swimming-pool.jpg) |
| **桃园北食堂二楼** | **秉文书院** | **九龙湖体育馆** |
| ![桃园北食堂二楼风味餐厅](docs/taobei-upstairs.jpg) | ![秉文书院的月洞窗](docs/bingwen.jpg) | ![体育馆看台上的 SEU 拼字](docs/arena.jpg) |

<details>
<summary>更多实机画面与场景玩法</summary>

| 南门 · 校名石 | 李文正图书馆 | 桃园北食堂 |
| :---: | :---: | :---: |
| ![南门校名与英文铜字](docs/south-gate.jpg) | ![李文正图书馆门楣](docs/library.jpg) | ![桃园北食堂题牌](docs/north-dining.jpg) |

想近看题字，打开暂停菜单选择「题字特写」，或用键盘按 **I**。

| 健雄书院 | 报告厅 · 大学十问 | 教一 · 算法设计与分析 |
| :---: | :---: | :---: |
| ![健雄书院门口](docs/academy.jpg) | ![人文讲座](docs/lecture.jpg) | ![课堂](docs/class.jpg) |
| **九曲桥** | **湖畔秋色** | **飞行视角** |
| ![九曲桥全景](docs/bridge.jpg) | ![金黄的树与倒影](docs/autumn.jpg) | ![校园上空的角色](docs/sky.jpg) |

- **健雄书院**　有自习、开会和喝咖啡的互动，还能参加 2 场人文讲座、6 门特色课程和 4 场导师交流。
- **李文正图书馆**　在地图搜索「图书馆南门」，到台阶上方的金圈按 **E** 或点「进入李文正图书馆」。二楼可借还校园小辑，正前方的电梯通往三楼 B303。西窗可以坐下阅读，追光剧场可以放映《桥上四时》。
- **游泳馆**　在地图搜索「游泳馆正门」，进馆后走到池里即可游泳，朝池边游可上岸。水中存档会保留上一次站稳的池畔位置。两馆均可从门口或暂停菜单离开，也可在 **X → 室内** 直接前往。
- **秉文书院**　从桃七八中庭进入，沿长廊向西可到茶室，沿途有月洞窗卡座、学习区和多功能厅。
- **桃园北食堂**　从「桃园北食堂正门」进入一楼，靠近窗口选餐，在空位入座，餐后到南侧回收处还盘。楼梯口通往二楼风味餐厅。菜品是游戏示例。
- **九龙湖体育馆**　从「体育馆主馆南门」进入主赛场。南侧场边有可坐的蓝椅，朝北能看到看台上的 SEU 拼字。
- **焦廷标馆和纪忠楼**　从剧场入口沿中间过道可抵达舞台，台前开合幕布，右侧控制台调灯。纪忠楼南门通往阶梯教室，可在过道旁自习或到讲台切换投影。
- **湖滨餐厅和橘园超市**　餐厅开放自选餐、风味窗口和临湖咖啡座。超市可以选购、放回商品并模拟结账，不涉及真实支付。收银台保留最近一次小票。
- **大学四年**　包含军训、英语分级考试、学期和假期。大一至大三每学期选取一个代表周，共 57 门课、76 场课堂互动。大四没有固定课表。
- **自由探索**　可以切换两位角色，骑车、玩滑板、坐接驳车、飞行、拍照，调整时段、季节和天气。

</details>

[31 秒实机漫游][film]使用游戏内独立机位逐帧录制，配有校园环境声。影片的播放帧率与设备实时帧率可能不同。[回看 v1.0 实机预告](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Jiulonghu-Trailer.mp4)

## 操作速查

在好友房按 **Enter** 打开成员和聊天面板。下表的校园手机、剧情、主角切换和室内活动仅适用于单机模式。

标题页点「设置」，进入校园后按 **/** 或 **F1**，也可以从暂停菜单打开「键盘概览与设置」。点击键帽或在键盘上按一下，就能查看这个键在当前场景的用法。查看时游戏暂停，按 **Esc** 回到原来的画面。小屏幕自动切换为可滚动的列表。

「界面字体」默认使用霞鹜文楷，可随时切换到圆体、宋体或原版。字体仅影响操作界面、地图文字和对话，不改变校园题字。画质、帧率和音效也可在进入校园前调整。修改过的选项在本机共用，未更改的选项仍会读取原档案里的偏好。

| 按键 | 动作 | 按键 | 动作 |
| --- | --- | --- | --- |
| WASD / 方向键 | 移动，默认跑步 | 左键拖动 / 滚轮 | 转动视角 / 调整距离 |
| 左 Ctrl | 切换走路和跑步 | Shift / 鼠标右键 | 移动时轻按短冲，按住冲刺 |
| E | 与附近的人或物品互动、上下接驳车 | J | 校园日志、课表、书院 |
| M / X | 地图 / 瞬移 | B / K | 骑车 / 滑板 |
| G | 开始或结束飞行 | 空格 / Q | 飞行上升 / 下降 |
| C / L | 切换主角 / 与同伴交谈 | P | 拍照 |
| N | 校园手机 | H | 骑车响铃，开车鸣笛 |
| U | 主角造型室，改名、捏脸、染发、换装 | 拖动 / 滚轮 | 造型室中旋转 / 缩放 |
| R / T | 入座后的主要操作 / 备选操作 | V | 光影巡游 |
| 数字键 1 到 8 | 直达地标，5 到南广场喷泉 | F3 | 显示或隐藏帧率 |
| I | 校园题字运镜 | Esc | 取消瞄准、菜单或返回 |
| F | 使用路边车辆、抢车或下车 | W / S · A / D | 前进、倒车和转向 |
| 空格 / H | 开车时刹车 / 鸣笛 | R | 轻按发射[泡泡糖](#泡泡糖连跳)，按住蓄力瞄准，松开发射 |

默认跑步为 3.05 米/秒。单按左 Ctrl 切换到自然行走（1.6 米/秒），再按一次恢复跑步。请先松开 Ctrl 再按 W，避免触发浏览器关闭标签页的快捷键。移动时按住 Shift 或鼠标右键冲刺（6.6 米/秒），松开后恢复原来的走跑模式。泡泡糖保留 R 键操作，也可以按住鼠标中键瞄准、左键发射。

触屏轻推摇杆行走，推过半程跑步，推到底冲刺。脚步声跟随落脚动作和路面变化，冬季室外使用踩雪声。

在 **设置 → 画面与声音** 或 **暂停 → 调节音量** 中，可以分别调整主音量、背景音、脚步声、动作音效和提示音。脚步声默认为 65%，其余为 100%。音量保存在本机，关闭「游戏声音」会保留各项设置。

### 主角造型室

单机进入校园后，按 **U**，或从暂停菜单、校园手机「我」打开造型室。点男主或女主即可编辑，无需切换正在操作的角色。两人各自保留姓名、造型和三套收藏，收藏不包含姓名。

可以微调脸部轮廓和五官，单独给头发和发梢上色，搭配眼镜、项链、头饰、耳饰和发夹。可选校园卫衣、西装、棒球外套和田径队服，四套都是长袖长裤。旧档和收藏里已下架的款式会换成田径队服，原有配色和配饰保留。拖动人物旋转，滚轮或双指缩放。点脚印试跑，按住对比查看修改前的样子。

在「套装」里选「初始造型」可单独恢复一位角色的原貌，姓名和收藏都会保留。替换或清空收藏后，可以点左下方的箭头撤销。

选「保存造型」会把两人的改动写回当前档案。按 Esc 或取消会放弃本次编辑。旧存档可直接使用，角色名字变化不影响学业进度和相册。联机房间仍使用进房时填写的昵称，不读取个人档案。

## 从源码构建

使用 Node.js 22.12 或更新版本。首次安装依赖需要网络。下载版可直接打开 HTML。

```sh
npm ci
npm run build
npm test
```

- `npm run build` 生成 `output/九龙湖来信.html`。内置标准材质。高清材质包放在 `output/packs/pbr` 下，原有高清包可直接沿用。
- 网页试玩版另需在项目根目录运行 `npm ci --prefix web` 和 `npm run build:web`。将 `output/web/` 的内容部署到 HTTPS 静态站点即可。运行 `npm run test:web` 可在本机 Chrome 测试多点触控、地图、飞行和离线读档。用 `npm run test:webviews` 复测内置浏览器的缓存超时、贴图卡住、触控及飞览降级。
- `npm run build:rooms` 输出 `output/联机服务/room.cjs`，可单独运行在安装了 Node.js 的服务器上。`npm run room` 在本机启动回环测试服务。详见[联机说明](docs/v1.3.md)。
- macOS 14 及以上，安装 Xcode 命令行工具和包含许可证的独立 Node.js 后，运行 `npm run build:mac` 生成应用。应用使用本地临时签名，内置建房组件。玩家无需单独安装 Node.js。运行 `npm run build:trial` 可生成手机扫码试玩工具。
- `npm run test:settings` 在已构建的桌面版中检查键位、暂停状态、字体渲染、存档隔离和场景切换。界面字库已随项目提供，只有增补字形时才需要运行 `tools/subset-ui-fonts.py`，上游字体见 [NOTICE.md](NOTICE.md)。
- `npm run test:quality` 复测高清、兼容贴图、缺包回退和存档隔离。`npm run test:rooms` 在本机检查房间服务和双客户端。`npm run test:peer` 在 Mac 上验证应用建房和 HTML 加入。
- `npm test` 检查课表、学期、活动、存档数据和设置。先构建桌面版，再用 `npm run test:game`、`npm run test:story` 做实机回归。`npm run test:inscriptions` 检查迎新与讲座的题字在横竖屏下是否被遮挡。这些脚本使用本机 Chrome、Playwright 和 WebGL，默认图形参数针对 macOS 配置。
- `npm run test:arrival` 检查北门报到、桃园北食堂朝向和上下楼路线。`npm run test:court` 检查喷泉、广场通行与游泳。`node tests/venues.mjs` 验证九处新场景，在命令末尾加 `--web` 可测试已构建的手机网页。
- `npm run test:title` 验证桌面版的多档案入口。`npm run test:vehicles` 和 `npm run test:gum` 分别检查路边车辆与泡泡糖。

| 想改的内容 | 从这里读起 |
| --- | --- |
| 游戏循环、输入和碰撞 | [src/play.js](src/play.js) · [src/world.js](src/world.js) |
| 课表、课堂和学期 | [src/semester-data.js](src/semester-data.js) · [src/year-courses.js](src/year-courses.js) · [src/year-plan.js](src/year-plan.js) |
| 健雄书院 | [室内场景](src/academy-interior.js) · [活动脚本](src/year-activities.js) |
| 图书馆与游泳馆 | [二楼与 B303](src/library.js) · [泳池与交叉拱](src/natatorium.js) · [进出馆与存档测试](tests/venues.mjs) |
| 书院、餐厅与主赛场 | [秉文书院](src/bingwen.js) · [桃园北食堂两层](src/north-dining.js) · [体育馆主馆](src/arena.js) |
| 校园手机与学生档案 | [班长玩法](docs/handset.md) · [手机应用](src/handset/) · [存档读写](src/title/storage.js) |
| 月牙湾与南广场 | [广场布局](src/library-plan.js) · [喷泉](src/fountain.js) · [行政楼](src/administration.js) |
| 泡泡糖 | [瞄准与弹跳](src/gum.js) · [准星与触控](src/gum-ui.js) · [泡泡与粒子](src/gum-art.js) · [玩法测试](tests/gum.mjs) |
| 地图与瞬移 | [src/map.js](src/map.js) · [src/blink.js](src/blink.js) · [落地特效](src/blink-arrival.js) |
| 桌面材质 | [共享场景](src/world.js) · [材质加载](src/hd-stream.js) · [设置](src/settings/index.js) |
| 好友房 | [连接与角色](src/online/) · [房间服务](server/room.mjs) · [Mac 建房](tools/LocalRoom.h) |
| 网页试玩与触控 | [网页构建](web/build.mjs) · [加载和缓存](web/client/start.mjs) · [触控与画质](web/client/profile.mjs) |
| 极速飞览 | [画面与触控](web/quick/) · [光照烘焙](web/tools/quick.mjs) |
| 离线打包 | [tools/build.mjs](tools/build.mjs) |

## 航拍图片致谢

感谢东南大学信息科学与工程学院的**张智豪**和东南大学吴健雄学院的**许斌玮**提供九龙湖校区航拍图片，供校园场景制作参考。

## 许可

项目原创程序采用 [MIT 许可](LICENSE)。场景、地图、第三方贴图、音频、字体等各有许可，详见 [NOTICE.md](NOTICE.md) 和游戏内的素材说明。游戏不代表东南大学，人物和对话为虚构，课表及场地请以学校实际安排为准。

**English** · An unofficial single-player game set at Southeast University's Jiulonghu campus in Nanjing. [Play in your browser][play] or download the [standalone HTML][standard] and open it in a desktop browser with WebGL 2. The interface and dialogue are in Chinese.

[play]: https://zhuyilun0409.github.io/SEU-Jiulonghu-Campus/
[lite]: https://zhuyilun0409.github.io/SEU-Jiulonghu-Campus/?mode=lite&v=1.1
[quick]: https://zhuyilun0409.github.io/SEU-Jiulonghu-Campus/quick/
[release]: https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/tag/v1.1
[standard]: https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.1/Letters-from-Jiulonghu.html
[hd]: https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.1/Jiulonghu-HD.zip
[film]: https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.1/Jiulonghu-Trailer.mp4
[sums]: https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.1/SHA256SUMS.txt
