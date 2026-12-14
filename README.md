# 九龙湖漫游 · SEU-Jiulonghu-Campus

以东南大学九龙湖校区为原型的非官方单机校园沙盒。从李文正图书馆出发，沿中央大道骑车，去九曲桥看湖，或坐上七站环线接驳车。

**[下载单文件 Demo](https://github.com/zhuyilun0409/SEU-Jiulonghu-Campus/raw/refs/heads/main/output/九龙湖漫游.html)** · [Demo 文件页](output/九龙湖漫游.html) · [署名与来源](references/credits.txt)

下载后用支持 WebGL 2 的新版 Chrome 或 Edge 打开 HTML。场景、音效和运行库都在文件里，首次启动也无需联网，不用安装 Node.js 或启动服务器。GitHub 的代码预览页本身不会运行游戏。

![图书馆前的第三人称视角](docs/library.jpg)

## 玩法

地图可标记目的地、快速前往 14 个地点。在地标附近拍照即可点亮留影记录。暂停菜单里可以参加中央大道骑行计时赛、乘坐接驳车、调整时间、天气和画质。

| 操作 | 按键 |
| --- | --- |
| 移动、转向 | WASD 或方向键 |
| 跑步 / 跳跃 | Shift / 空格 |
| 骑车、下车 / 制动 / 车铃 | B 或 F / 空格 / H |
| 在接驳车旁上车、下车 | E |
| 转动视角、调节距离 | 鼠标拖动、滚轮 |
| 地图 / 拍照 / 暂停 | M / P / Esc |

网页版在浏览器本地保存进度，移动文件或清除浏览器数据可能导致进度不可见。场景以室外为主，建筑和道路经过简化，接驳路线为游戏设计，不能用于现实导航。

![中央大道接驳车](docs/shuttle.jpg)

## 从源码构建

使用 Node.js 22 和 npm。仓库包含转换完成的校园资产，不需要重新运行 Blender。

```sh
npm ci
npm run build
```

输出为 `output/九龙湖漫游.html`。Apple Silicon Mac 可在安装 Xcode 命令行工具后运行 `npm run build:mac`，在本地构建 macOS 14+ 应用。该版本仅使用本地临时签名，未做 Apple 公证。原生应用把进度和相片保存在应用同级目录。

在装有 Chrome 的 Mac 上，运行 `npm test` 和 `npm run test:mobile` 可离线检查移动、地图、读档、计时赛与接驳车。测试使用临时浏览器环境。

## 资料与许可

- 三维场景改编自 dongbaiwei 的[《东南大学九龙湖校区数字重建》v1.0.0](https://github.com/dongbaiwei/SEU-Jiulonghu/releases/tag/v1.0.0)。作者有权授权的原创内容采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目转换、精简了场景网格，调整树木、光照和材质，并加入角色、物理、交通与交互。
- 地图 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，由 dongbaiwei 整理，采用 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。[下载衍生地图数据](references/map-data.geojson)。
- 建筑可视化参考 [KitaHare / 四牌楼建筑志](https://github.com/KitaHare/seu-sipailou-3d)。运行时使用 Three.js、Rapier 与 Lucide，许可文本随 Demo 提供，见暂停菜单的“作品署名与许可”。
- 本作品与学校没有官方关联。校名、校徽、商标等第三方权利未获另行授权。公开仓库不改变各部分原有许可。
