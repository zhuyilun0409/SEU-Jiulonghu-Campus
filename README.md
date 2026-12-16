# 九龙湖来信 · Letters from Jiulonghu

[![九龙湖来信 · 东南大学九龙湖校区 · 点击下载 45 秒横屏实机预告](docs/jiulonghu.jpg)](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Jiulonghu-Trailer.mp4)

**[下载标准版](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Letters-from-Jiulonghu.html)　·　[高清版](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Jiulonghu-HD.zip)　·　[横屏实机预告](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Jiulonghu-Trailer.mp4)　·　[全部版本](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases)**

一款以**东南大学九龙湖校区**为背景的单机开放世界游戏。骑车过九曲桥，进教一上课，在健雄书院听讲座、约导师午谈。赶时间就直接选个落点瞬移，也可以飞到图书馆上空看校园全景。

个人非官方项目。校园建筑、室内布局和活动流程都做过游戏化改编。

## 怎么玩

| 版本 | 下载后怎么打开 |
| --- | --- |
| [标准版 · 约 59 MB](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Letters-from-Jiulonghu.html) | 保存 HTML 文件，用支持 WebGL 2 的桌面浏览器打开。建议第一次玩选这个版本。 |
| [高清版 · 约 1.16 GB](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Jiulonghu-HD.zip) | 先完整解压，再打开文件夹里的 HTML。请把 `packs` 留在 HTML 旁边。材质细节更多，对内存和图形性能要求也更高。 |

两个版本玩法相同，均可离线运行，无需账号或服务器。请使用同一浏览器、同一文件路径继续游玩。浏览器的本地存储策略、无痕模式和清理网站数据都可能影响存档。标准版与高清版分开记录进度。

**想逛校园**，按 **M** 看地图，按 **X** 选择地标、教学楼或地图上的落点。部分室内地点需要先在游戏里解锁。

**想上课或参加书院活动**，按 **J** 打开校园日志。“旅程”显示下一步，“课表”可以选课，“书院”可以预约活动。到达指定位置后按 **E** 互动。课程和活动随学期开放。

## 校园实机画面

| 健雄书院 | 报告厅 · 大学十问 | 教一 · 算法设计与分析 |
| :---: | :---: | :---: |
| ![健雄书院门口](docs/academy.jpg) | ![人文讲座](docs/lecture.jpg) | ![课堂](docs/class.jpg) |
| **九曲桥** | **湖畔秋色** | **飞行视角** |
| ![九曲桥全景](docs/bridge.jpg) | ![金黄的树与倒影](docs/autumn.jpg) | ![校园上空的角色](docs/sky.jpg) |

- **健雄书院**有自习、开会和喝咖啡的互动，还能参加 2 场人文讲座、6 门特色课程和 4 场导师交流。
- **大学四年**包含军训、英语分级考试、学期和假期。大一至大三每学期选取一个代表周，共 57 门课、76 场课堂互动。大四没有固定课表。
- **自由探索**可以切换两位角色，骑车、玩滑板、坐接驳车、飞行、拍照，调整时段、季节和天气。

宣传片使用高清版实机画面，录制时隐藏了游戏界面，部分镜头使用了单独设置的摄影机。画面表现随设备和画质设置变化。

## 操作速查

| 按键 | 动作 | 按键 | 动作 |
| --- | --- | --- | --- |
| WASD / Shift | 移动 / 加速 | 鼠标拖动 / 滚轮 | 转动视角 / 调整距离 |
| E | 与附近的人或物品互动、上下车 | J | 校园日志、课表、书院 |
| M / X | 地图 / 瞬移 | B / K | 骑车 / 滑板 |
| G | 开始或结束飞行 | 空格 / Q | 飞行上升 / 下降 |
| C | 切换主角 | P | 拍照 |
| I | 校园题字运镜 | Esc | 菜单或返回 |

## 从源码构建

使用 Node.js 22.12 或更新版本。首次安装依赖需要网络。运行游戏无需启动本地服务。

```sh
npm ci
npm run build
npm test
```

- `npm run build` 生成 `output/九龙湖来信.html`。标准版所需运行资源已纳入仓库。
- `npm run build:hd` 生成 `output/九龙湖来信高清版/九龙湖来信.html`。从同一版本的高清包中解压 `packs`，放在这个 HTML 旁。可选高清贴图分块单独随 Release 分发。
- macOS 14 及以上、已安装 Xcode 命令行工具时，可用 `npm run build:mac` 或 `npm run build:mac:hd` 在本地生成应用。高清应用需要和 HTML、`packs` 保持同级。本地构建使用临时签名，应用把存档放在旁边的“九龙湖来信存档”目录。
- `npm test` 检查课表、学期、活动和存档数据。先构建标准版，再用 `npm run test:game`、`npm run test:story` 做实机回归。这些脚本使用本机 Chrome、Playwright 和 WebGL，默认图形参数针对 macOS 配置。

| 想改的内容 | 从这里读起 |
| --- | --- |
| 游戏循环、输入和碰撞 | [src/play.js](src/play.js) · [src/world.js](src/world.js) |
| 课表、课堂和学期 | [src/semester-data.js](src/semester-data.js) · [src/year-courses.js](src/year-courses.js) · [src/year-plan.js](src/year-plan.js) |
| 健雄书院 | [室内场景](src/academy-interior.js) · [活动脚本](src/year-activities.js) |
| 地图与瞬移 | [src/map.js](src/map.js) · [src/blink.js](src/blink.js) · [落地特效](src/blink-arrival.js) |
| 高清版 | [hd/src/game.js](hd/src/game.js) · [材质加载](hd/src/hd-stream.js) |
| 离线打包 | [tools/build.mjs](tools/build.mjs) |

## 航拍图片致谢

校园场景参考的航拍图片由东南大学信息科学与工程学院的张智豪和东南大学吴健雄学院的许斌玮提供。

## 来源与许可

校园场景改编自 dongbaiwei 的[《东南大学九龙湖校区数字重建》](https://github.com/dongbaiwei/SEU-Jiulonghu)，地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。感谢提供场景、摄影、字体、录音和开源工具的作者。

项目原创程序采用 [MIT 许可](LICENSE)。场景、地图、第三方贴图、音频、字体等各有许可，详见 [NOTICE.md](NOTICE.md) 和游戏内的素材说明。游戏不代表东南大学，人物和对话为虚构，课表及场地请以学校实际安排为准。

**English** · An unofficial, offline, single-player campus game set at Southeast University's Jiulonghu campus in Nanjing. Download the [standalone HTML](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/releases/download/v1.0.0/Letters-from-Jiulonghu.html) and open it in a desktop browser with WebGL 2. The interface and dialogue are in Chinese.
