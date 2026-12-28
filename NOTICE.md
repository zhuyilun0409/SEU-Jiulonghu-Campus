# 素材来源与使用范围

[MIT](LICENSE) 覆盖本项目作者编写的原创程序。游戏使用的场景、地图、贴图、模型、录音、图标、字体和依赖项保留各自的使用条件。本项目没有获得学校的官方背书，也不授予商标、校名或其他标识的专有权。

构建脚本把[逐项署名](references/credits.txt)、相关依赖许可和字体许可写入离线 HTML。统一桌面版附带[高清贴图作者与来源](references/hd.txt)。复制游戏、拆分素材或发布改编版时，请一并保留对应的作者、链接、许可和修改说明。

## 游戏资源

| 范围 | 来源和改动 | 条件 |
| --- | --- | --- |
| 校园建筑、场景 | dongbaiwei，[东南大学九龙湖校区数字重建](https://github.com/dongbaiwei/SEU-Jiulonghu) v1.0.0。调整网格分组、远景、植被、水面、灯光和材质，加入可交互的室内场景和游戏逻辑 | 原作可授权的原创部分采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| 地图 | © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，经 dongbaiwei 修改。[数据副本](references/map-data.geojson)用于局部坐标投影和路径采样 | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) |
| 校园摄影和衍生贴图 | Wikimedia Commons，摄影者“来斤小仓鼠吧”。六幅原图及处理方式列在[逐项署名](references/credits.txt) | 相关图片及派生贴图按 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 提供 |
| 通用材质、天空 | [Poly Haven](https://polyhaven.com/license)。调色、合并贴图通道、截取云层、分块加载。详见[标准版](references/credits.txt)与[高清版](references/hd.txt)来源表 | CC0 |
| 角色 | 原创脸型、发型和角色设计。部分骨架、服装、同学面部来自 pixiv VRoid Studio 的 [HairSample_Male](https://github.com/madjin/vrm-samples/blob/master/vroid/beta/HairSample_Male.vrm) 和早期使用的 [HairSample_Female](https://github.com/madjin/vrm-samples/blob/master/vroid/beta/HairSample_Female.vrm) | 两个样例的文件元数据标记为 CC0，见[样例使用说明](https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use) |
| 纪忠楼题字 | 依据[东南大学官网冠名仪式照片](https://oic.seu.edu.cn/2018/0117/c68846a582018/page.htm)描摹三块方牌，校正透视，重新编排横匾与山墙竖题。仓库仅含描摹路径和游戏实机画面 | 题字及参考照片权利归各自权利人，程序许可不覆盖题字 |
| 地标题字 | 校名、校训、两馆楼名、书院门题、吴健雄学院院徽及院训等取自手册路径、学校官网素材或实拍，详见[建筑题字说明](references/credits.txt) | 标识、题字与参考摄影均保留原有权利，不属于程序的 MIT 许可 |
| 界面圆体 | [Resource Han Rounded CN 0.990](https://github.com/CyanoHao/Resource-Han-Rounded/releases/tag/v0.990) Regular。仅使用字体，截取游戏界面字符并改名为 JLH Interface Round | [SIL OFL 1.1](references/ResourceHanRounded-OFL.txt) |
| 界面文楷 | [霞鹜文楷 1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530) Medium。界面字符子集改名为 JLH Interface Kai | [SIL OFL 1.1](references/LXGWWenKai-OFL.txt) |
| 界面宋体 | [Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc) 2.003，取字重 490。界面字符子集改名为 JLH Interface Serif | [SIL OFL 1.1](references/NotoSerifSC-OFL.txt) |
| 通用书写字体与标题 | [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 字体，子集在游戏中使用 Lake Post 名称 | [SIL Open Font License 1.1](references/MaShanZheng-OFL.txt) |
| 环境声 | stephan 和 ezwa 的 PDSounds 餐厅与鸟鸣录音，Vitalie Ciubotaru 的[蝉鸣录音](https://commons.wikimedia.org/wiki/File:Singing_cicada_audio.ogg)。处理过程包含截取、均衡和循环 | 前两项为公有领域。蝉鸣与其处理后的版本采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |

讲座和活动形式参考[吴健雄学院公开资料](https://wjx.seu.edu.cn/)，逐条来源见[游戏内署名文本](references/credits.txt)。游戏中的主讲人、课堂问题、对话与课表安排经过虚构处理。沿途选站与导览功能受到 TomLee0616 [《湖光之上》](https://tomlee0616.github.io/seu-jiulonghu/) 启发，路线和镜头独立编写。

## 软件依赖

- [Three.js](https://github.com/mrdoob/three/blob/r180/LICENSE) 提供三维渲染。
- 极速飞览使用 Three.js 随附的 [fflate](references/fflate-MIT.txt) 解压校园网格和光照数据。
- [Rapier](https://github.com/dimforge/rapier.js) 提供物理计算，采用 [Apache 2.0](references/Apache-2.0.txt)。
- [Lucide](https://github.com/lucide-icons/lucide/blob/main/LICENSE) 提供界面图标。
- [esbuild](https://github.com/evanw/esbuild) 和 [Playwright](https://github.com/microsoft/playwright) 用于构建和测试。具体版本见 [package-lock.json](package-lock.json)。

## 发行素材

仓库中的截图、预告封面和漫游短片来自本项目标准版或高清版的游戏画面，适用上面的场景和素材署名。v2.2 的《百团大战》使用[本项目生成的卡面图集](docs/百团大战卡面.md)。v1.0 和 v2.0 的预告配乐为本项目单独制作，v1.1 的漫游短片使用游戏环境声。转载画面时请附上项目地址及本页来源说明。

## 好友房

手机访客端使用 [Forge](https://github.com/digitalbazaar/forge)（BSD-3-Clause），许可随访客端的 `credits.txt` 一起分发。房间服务使用 ws（MIT），构建时将依赖许可证写入 `ws-LICENSE.txt`。Mac 应用内置用于本机建房的 Node.js 运行程序，随附 `node-LICENSE.txt`。两份文件均位于应用的 `Contents/Resources` 内。
