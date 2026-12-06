# 光迹的三维世界

首页加载同一个三维场景，镜头可以在坐标中连续移动。访客可以自由探索湖岸。解锁后，文集、星图和阅读器可在同一浏览器中使用 15 分钟。点击「锁门」可提前结束。

- `outside.mjs` 构建湖岸、森林和栈桥。它提供岸线、栈桥表面和望远镜的交互数据。
- `cabin.mjs` 构建木屋，并登记墙面碰撞范围和可交互物件。书籍的几何和书脊设计在 `books.mjs`。
- `places.mjs` 保存出生点以及引导行走用的坐标和视线。新地点可以放在同一坐标系中，复用 `world.mjs` 里的相机、行走和拾取。
- 书架从 `../scripts/core-notebooks.json` 读取课程目录。增加笔记会自动出现在该课程的书里。超过书架容量时，最后一册会提供完整课程目录。新增实物可使用同样的 `label`、`href`、`books` 数据并登记到场景的 `clickable` 集合。

通过 HTTPS 或 localhost 打开仓库根目录。浏览器需要支持 Service Worker、Web Crypto 和 IndexedDB。

作品、课程目录和阅读器在发布前逐个加密。`vault/` 只存放密文。`.gitignore` 排除原件，更新内容时请在仓库外重新打包。四位密码保护有限，旧版本已经公开的内容仍能从 Git 历史中查看。

## 模型来源

- [Open Spellbook](https://tevy.dev/models/open-spellbook)，tevy，CC0 1.0。原版模型已存档，窗边使用实时生成的双页星图册。
- [Wooden Lantern 01](https://polyhaven.com/a/wooden_lantern_01)，James Ray Cock / Poly Haven，CC0 1.0。门口灯笼使用 1K glTF，纹理缩小到 512 像素。
- 湖岸与木屋材质来自 Poly Haven 的 [Dark Planks](https://polyhaven.com/a/dark_planks)、[Wood Floor Worn](https://polyhaven.com/a/wood_floor_worn)、[Rock Boulder Dry](https://polyhaven.com/a/rock_boulder_dry)、[Roof Slates 03](https://polyhaven.com/a/roof_slates_03) 和 [Rocks Ground 02](https://polyhaven.com/a/rocks_ground_02)。均为 CC0，色彩和法线贴图缩小到 768 像素。
- Three.js 0.160.1 与所用加载器遵循 [MIT 许可证](vendor/LICENSE)。

湖边的一天持续 12 分钟。每个季节经历完整的晨曦、白昼、暮色和夜色，四季沿同一条昼夜轨迹流转。右下角可以跳到十六种组合之一，时间随后继续流转。岸边落叶树在 `trees.mjs` 建模。窗边工作台在 `desk.mjs`，新增研究可以继续使用桌上物件的链接与预览。阁楼、楼梯和楼层通行范围在 `loft.mjs`。课程书目通过 `read.html` 在木屋内翻阅 PDF，也保留各篇原有的独立阅读地址。


“寻路”沿可行走的路径去往室内外十处地点。键盘按住 Shift 疾跑，空格跳跃。触屏点“跑”切换速度，点“跳”起跳。行走、楼层通行和跳跃高度计算在 `walk.mjs`。

`collection.mjs` 从 `works/catalogue.json` 读取已公开的作品文件，`objects.mjs` 负责场景中的实物、取用范围和动态部件。窗边科研桌与栈桥望远镜也共用这份目录。新增物件时为它选择所在楼层与陈列位置，并在 `places.mjs` 添加需要的引导视点。
