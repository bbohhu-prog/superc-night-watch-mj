# KayKit Git 仓库（`KayKit-Game-Assets`）及全生态深度技术评估报告

- **调研日期**：2026-12-16
- **工作流模板**：W3 技术评估（"能不能做 + 怎么复用"）
- **验证深度**：🔴 一手源码树 / 几何顶点 / 许可证逐字核验 + 三通道（Exa + Tavily + Doubao Search）交叉验证
- **评估对象**：GitHub 官方账号 [`KayKit-Game-Assets`](https://github.com/KayKit-Game-Assets)（作者荷兰独立游戏美术师 Kay Lousberg）及其在 [itch.io](https://kaylousberg.itch.io/)、[官网](https://kaylousberg.com/game-assets)、[Unity Asset Store](https://assetstore.unity.com/) 与 [Patreon](https://www.patreon.com/kaylousberg) 的完整资产矩阵
- **关联项目**：《灭蚊事务所 · 守夜工作台》（当前一期 2D 竖屏抖音 IAA 小游戏）及交子孵化器后续 3D / AI Coding 游戏原型

---

## 核心术语先行定义

为避免跨平台与跨版本概念混淆，本文严格区分以下核心术语：

1. **Single Gradient Atlas Texture（单张渐变色板图集）**：将整套资产包（几十至上千个 3D 模型）的 UV 岛统一展开并映射到同一张 `1024×1024` PNG 渐变色块贴图上的低多边形着色方案。利用色块内部的垂直/径向明暗渐变直接模拟体积光影，无需法线贴图（Normal Map）、环境光遮蔽（AO）或多材质球。
2. **`.gitattributes` `export-ignore`（Git 归档导出过滤规则）**：Git 内置属性机制。当用户执行 `git archive`、点击 GitHub 网页端 `Download ZIP`，或通过 Godot Asset Library 拉取 commit `.zip` 包时，被标记为 `export-ignore` 的目录/文件会被**自动剔除**；但执行 `git clone` 时仍会完整拉取所有文件。
3. **`Rig_Medium` / `Rig_Large`（KayKit 标准人形骨架规格）**：KayKit 角色动画系统的两套标准人形骨骼层级。`Rig_Medium` 用于常规比例角色（如骑士、游侠、骷髅战士），`Rig_Large` 用于巨型/重装体型角色（如巨型野蛮人、骷髅魔像）。同规格骨架的角色可无缝共享全部动画片段。
4. **CC0 1.0 Universal（知识共享零号公有领域贡献协议）**：作者放弃全球范围内的著作权及邻接权，允许个人与商业项目免费使用、修改、分发，且**不强制要求署名**（尽管作者在道德层面呼吁不要原样转售未修改的资产包）。
5. **IAA（In-App Advertisement，应用内广告变现）**：不设内购充值（IAP）、纯粹依靠激励视频/插屏/Banner 广告回收买量与研发成本的小游戏商业模式，对首包体积、加载耗时与版权合规有严格要求。
6. **Draw Call 合批 / GPU Instancing（多实例渲染）**：当场景中大量不同网格（或同网格多实例）共享**同一个材质球与同一张贴图**时，渲染引擎可通过静态合批（Static Batching）、动态合批或硬件多实例（如 Three.js `InstancedMesh`、Godot `MultiMeshInstance3D`）在极少数 Draw Call 内完成整场渲染。

---

## 0. 存在性核证（GitHub 全网排查）

通过 GitHub REST API（`https://api.github.com/users/KayKit-Game-Assets/repos` 与 `https://api.github.com/search/repositories?q=KayKit`）及 Exa / Tavily 交叉检索，得出确定性存在性结论：

1. **唯一官方 GitHub 主体**：[`https://github.com/KayKit-Game-Assets`](https://github.com/KayKit-Game-Assets)（GitHub 账号类型 `User`，Account ID `144896934`，注册时间 `2023-09-13T09:10:58Z`，绑定官网 `https://kaylousberg.com/`，公开仓库精确数量为 **10 个**，Followers 220）。
2. **同名软件库排查结论**：GitHub 全站检索关键词 `KayKit` 共命中 **82 个公开仓库**（剔除官方账号后剩余 **72 个非官方仓库**）。按 Star 数降序核查前 15 名，**全网不存在任何其他高星同名软件框架、UI 组件库或 SDK 名为 `KayKit`**——所有高星与活跃命中均指向 Kay Lousberg 的这套 3D 游戏资产库及其衍生工程。

### 检索词族与全网代表性命中清单

| 检索词族 / 接口 | 命中范围 | 代表性仓库 / 页面 | Star 数 | 属性判定 |
| --- | --- | --- | --- | --- |
| `users/KayKit-Game-Assets/repos` | 官方账号全量 | `KayKit-Game-Assets/*`（全部 10 个仓库，详见第 2.1 节） | 10 ~ 73 ★ | **官方一手 3D 资产仓库** |
| `q=KayKit&sort=stars` | GitHub 全站最高星 | [`KenneyNL/KayKit-Hexagons`](https://github.com/KenneyNL/KayKit-Hexagons)（作者 Kenney Vleugels，2021-08 创建，GDScript） | 130 ★ | 知名 CC0 资产作者 Kenney 用 KayKit 六边形模型写的地形生成示例 |
| `q=KayKit+-user:KayKit-Game-Assets` | 社区工具与着色器 | [`mikest/atlas_recolor`](https://github.com/mikest/atlas_recolor)（8 ★）、[`studiosaltwick/kaykit-palette-adjust`](https://github.com/studiosaltwick/kaykit-palette-adjust)（3 ★） | 3 ~ 8 ★ | Godot 针对 KayKit 色板图集的运行时/编辑器换色插件 |
| `"KayKit" Three.js / Godot` | 社区引擎集成 Demo | [`sketchpunklabs/kaykit_halloween`](https://github.com/sketchpunklabs/kaykit_halloween)（8 ★）、[`sketchpunklabs/kaykit_char`](https://github.com/sketchpunklabs/kaykit_char)（5 ★）、[`doctor-g/KayKitAnimationInGodot`](https://github.com/doctor-g/KayKitAnimationInGodot) | 5 ~ 8 ★ | Three.js 网格地图/骨骼动画裁剪与 Godot 动画导入实战工程 |
| `"KayKit" AI / CLI bootstrap` | AI Coding 生态集成 | [`jbcom/declarative-hex-worlds`](https://github.com/jbcom/declarative-hex-worlds)、[`skeletont638-code/oathbrand`](https://github.com/skeletont638-code/oathbrand)、[KILN `kiln3d.dev`](https://kiln3d.dev/docs/reference) | 0 ~ 7 ★ | AI 辅助编码 / 声明式 Three.js 框架将 KayKit 作为内置一键拉取 CC0 套件 |

---

## 1. SCOPE：当前工作区项目约束对齐

基于工作区 [`design/game-brief.md`](../../design/game-brief.md)、[`prototypes/merge-qpr/`](../../prototypes/merge-qpr/) 目录结构及 [`prototypes/merge-qpr/assets/provenance.yaml`](../../prototypes/merge-qpr/assets/provenance.yaml) 核查，当前团队研发约束如下：

| 维度 | 当前主项目《灭蚊事务所 · 守夜工作台》实况 | 交子孵化器后续扩展场景 |
| --- | --- | --- |
| **核心玩法与视角** | **2D 竖屏固定上下双区俯视**（上 5 轨道自动索敌防守 + 下 5×4 工作台二合摆位 + 手拍蚊巢） | 俯视角 / 等距视角（2.5D/3D）策略塔防、合成建造、地牢肉鸽、轻动作解压小游戏 |
| **美术表现红线** | 一期 MVP 强制要求**干净扁平矢量剪影 + 高对比专属色**（木色产料箱、明黄电蚊拍、薄荷绿蚊香、暗红蚊巢），严禁复杂线框与难辨认小图标 | 低多边形风格化卡通 3D（Low-Poly Stylized），需跨道具/角色/地形画风高度统一 |
| **技术栈与打包目标** | 基线为原生 HTML5 **Canvas 2D**（`game.js` 114KB + `config.js` + `tune.js` + `telemetry.js`）+ Web Audio 程序化音效；Step 4 计划通过 **LayaBox (LayaAir)** 打包上线抖音小游戏 | Three.js（Web / H5 / 微信抖音 WebGL 适配）、LayaAir 3.0 3D、Godot 4.x 或 Unity URP |
| **商业化与周期** | 抖音小游戏**纯 IAA 闭环（永久禁内购）**，2~3 周极速验证窗口期，首包与加载速度敏感 | 孵化器周级/双周级极速原型（Vibe Coding / AI Coding 驱动）与小游戏买量测试 |
| **资产合规审计** | 已建立 `assets/provenance.yaml` 逐文件登记 SHA-256 与版权来源（`cc0 / ai / you / licensed`） | 必须零版权纠纷、可商用、无未经授权的 AI 生成版权污染风险 |

> **前置判断**：KayKit 作为纯 3D 低多边形奇幻/城市/室内/桌面套件，**与《守夜工作台》一期 2D 扁平矢量剪影灭蚊题材直接重合度极低（不宜强行塞入一期 MVP）**；但其单色板工程架构、版权溯源机制，以及对孵化器后续 **AI Coding 3D 小游戏 / LayaAir 3D / Three.js 原型**具有极高的战略复用价值。

---

## 2. ORIENT & DEEP DIVE：全方位深度拆解 KayKit Git 仓库与生态

### 2.1 GitHub 组织全量盘点（全部 10 个公开仓库精确清单）

通过 `https://api.github.com/users/KayKit-Game-Assets/repos?per_page=100` 逐库核实，`KayKit-Game-Assets` 名下共 **10 个公开仓库**（按 Star 数降序排列，统计截至 2026-12-16）：

| # | 仓库名称（均带 `-1.0` 后缀） | 主题分类 | GitHub 版宣称资产规模 | Stars / Forks | Git 仓库体积 | 创建日期 (`created_at`) | 最后推送 (`pushed_at`) | 对应 itch.io 主页 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | [`KayKit-Character-Pack-Adventures-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) | 奇幻角色与武器 | 4 角色（含兜帽游侠共 5 个 `.glb`）+ 25+ 武器配饰 + 75 动画 | 73 ★ / 5 | 24,168 KB | 2023-09-13 | 2023-09-16 | [`kaykit-adventurers`](https://kaylousberg.itch.io/kaykit-adventurers) |
| 2 | [`KayKit-City-Builder-Bits-1.0`](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | 现代城市建造 | 32+ 城市建筑、道路、车辆、公园低模 | 49 ★ / 8 | 4,788 KB | 2023-09-13 | 2023-09-16 | [`city-builder-bits`](https://kaylousberg.itch.io/city-builder-bits) |
| 3 | [`KayKit-Medieval-Hexagon-Pack-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0) | 中世纪六边形战棋/RTS | 200+ 六边形地块（路/河/海/岸）、4 色阵营建筑与自然景观 | 36 ★ / 3 | 29,249 KB | 2024-04-26 | **2024-04-26** | [`kaykit-medieval-hexagon`](https://kaylousberg.itch.io/kaykit-medieval-hexagon) |
| 4 | [`KayKit-Dungeon-Remastered-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0) | 模块化地牢场景与道具 | 200+ 地牢墙体、地板、楼梯、门、宝箱、陷阱、旗帜等 | 33 ★ / 6 | 26,453 KB | 2023-09-13 | 2023-09-29 | [`kaykit-dungeon-remastered`](https://kaylousberg.itch.io/kaykit-dungeon-remastered) |
| 5 | [`KayKit-Prototype-Bits-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0) | 通用灰盒白模原型组件 | 64+ 几何体块、标靶、平台、门、锥桶、箱桶等原型件 | 32 ★ / 2 | 5,504 KB | 2023-09-15 | 2023-09-16 | [`prototype-bits`](https://kaylousberg.itch.io/prototype-bits) |
| 6 | [`KayKit-Character-Pack-Skeletons-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0) | 亡灵骷髅敌人角色 | 4 骷髅角色（战士/法师/游侠/杂兵）+ 10+ 武器 + 90+ 动画 | 30 ★ / 4 | 19,907 KB | 2024-02-02 | 2024-02-02 | [`kaykit-skeletons`](https://kaylousberg.itch.io/kaykit-skeletons) |
| 7 | [`KayKit-Restaurant-Bits-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) | 餐厅厨房与分状态食材 | 140+ 厨具、桌椅及多状态食材（生/熟/切块，《胡闹厨房》风） | 21 ★ / 2 | 9,766 KB | 2023-09-29 | 2023-09-29 | [`restaurant-bits`](https://kaylousberg.itch.io/restaurant-bits) |
| 8 | [`KayKit-Halloween-Bits-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Halloween-Bits-1.0) | 万圣节墓地恐怖氛围 | 60+ 墓碑、南瓜、枯树、铁门、推车、蜡烛等道具 | 17 ★ / 1 | 5,374 KB | 2023-10-06 | 2023-10-06 | [`halloween-bits`](https://kaylousberg.itch.io/halloween-bits) |
| 9 | [`KayKit-Furniture-Bits-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0) | 现代室内家居装修 | 50+ 沙发、床、书桌、电脑、台灯、柜子等室内家具 | 13 ★ / 1 | 3,458 KB | 2023-09-13 | 2023-09-16 | [`furniture-bits`](https://kaylousberg.itch.io/furniture-bits) |
| 10 | [`KayKit-Space-Base-Bits-1.0`](https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0) | 科幻太空基地建造 | 48+ 模块化太空舱、太阳能板、矿车、着陆台等科幻组件 | 10 ★ / 1 | 5,158 KB | 2023-09-13 | 2023-09-16 | [`space-base-bits`](https://kaylousberg.itch.io/space-base-bits) |

**盘点洞察**：
- **集中上传背景**：10 个仓库中有 8 个集中创建于 **2023 年 9 月 13 日至 10 月 6 日**，其余 2 个创建于 **2024 年 2 月与 4 月**；全部仓库在 Godot 官方插件库（[Godot Asset Library](https://godotengine.org/asset-library/asset/2129)）中注册为 `Godot 4.1` 分类下的 `3D Tools` 社区资产包。
- **永久停更冻结**：自 **`2024-04-26T09:52:05Z`** 推送 `KayKit-Medieval-Hexagon-Pack-1.0` 之后，**该 GitHub 组织至今已超两年半未再新建仓库，也未向既有 10 个仓库同步后续版本补丁**（注意：GitHub API 中的 `updated_at` 显示 2026 年 11~12 月仅代表近期有用户点了 Star，真实代码提交时间看 `pushed_at`）。

---

### 2.2 仓库内部目录树与文件格式真相核查（三大工程细节揭示）

通过递归调取 `KayKit-Dungeon-Remastered-1.0`、`KayKit-Character-Pack-Adventures-1.0`、`KayKit-Medieval-Hexagon-Pack-1.0` 与 `KayKit-Prototype-Bits-1.0` 的 Git Tree API（`/git/trees/main?recursive=1` 与 `/contents/`）及原始配置文件，我们核查出**只读 README 绝对发现不了的三个底层真相**：

#### 真相一：为什么所有仓库都套了一层 `addons/kaykit_xxx/`？且不含 `.import` 或 `plugin.cfg`
以 `KayKit-Character-Pack-Adventures-1.0` 和 `KayKit-Dungeon-Remastered-1.0` 为例，真实目录树结构如下：

```text
KayKit-Character-Pack-Adventures-1.0/
├── .gitattributes                         # 关键！控制 Godot AssetLib / GitHub ZIP 导出过滤
├── .gitignore                             # 仅两行：忽略 Godot 4 的 .godot/ 缓存目录
├── LICENSE.txt                            # CC0 1.0 许可声明
├── README.md
├── icon.png                               # Godot Asset Library 列表缩略图
└── addons/
    └── kaykit_character_pack_adventures/
        ├── LICENSE.txt
        ├── More KayKit Assets.url
        ├── Patreon.url
        ├── contents.png                   # 资产全家福预览图 (726 KB)
        ├── Samples/                       # 6 张角色渲染预览图（含 Extra 版的 druid.png / engineer.png！）
        ├── Textures/                      # 4 张角色 1024×1024 PNG 贴图（每张仅 14~16 KB）
        ├── Assets/                        # 25+ 武器与手持道具
        │   ├── fbx/                       # *.fbx + *_texture.png
        │   └── gltf/                      # *.gltf + *.bin 分离格式 + *_texture.png
        └── Characters/                    # 角色本体（含蒙皮骨骼与 75 个内置动画）
            ├── fbx/                       # *.fbx
            └── gltf/                      # Barbarian.glb / Knight.glb / Mage.glb / Rogue.glb / Rogue_Hooded.glb (各约 3.6 MB)
```

- **原因解析**：这是为了严格遵循 **Godot 4 Asset Library（AssetLib）官方打包规范**。Godot 编辑器从 AssetLib 下载资产包时会直接解压覆盖到用户项目的 `res://` 根目录；将资产全部收拢在 `addons/kaykit_<pack_name>/` 下，可防止多个资产包的 `Assets/`、`LICENSE.txt` 或 `README.md` 在用户项目根目录发生命名冲突。
- **否定结论与存在性核验**：经遍历 `KayKit-Dungeon-Remastered-1.0` 与 `KayKit-Character-Pack-Adventures-1.0` 的递归 Git Tree API（[`trees/main?recursive=1`](https://api.github.com/repos/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/git/trees/main?recursive=1)），**GitHub 仓库内完全不包含 `.import` 文件、`plugin.cfg` 脚本或 `.blend` 源文件**（`.gitignore` 原文仅 `# Godot 4+ specific ignores` 与 `.godot/`）。Godot 4 用户安装后首次打开工程时，由本地编辑器自动生成 `.import` 缓存。

#### 真相二：`git clone` vs `Download ZIP / Godot AssetLib` 的「双面目录」机制（`.gitattributes` 陷阱）
很多第三方索引站（如 NeonRoof 校验 commit 归档包 `KayKit-Character-Pack-Adventures-1.0-672074b.zip` 体积仅 `5.86 MiB`）声称 GitHub 版“只有 glTF/GLB，没有 FBX”，而仓库 README 却写着 `"Included files are .FBX, .GLTF"`。
直接读取 [`KayKit-Character-Pack-Adventures-1.0/.gitattributes`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/main/.gitattributes) 原文即可揭开谜底：

```gitattributes
# Only include the addons folder when downloading from the Asset Library.
/** export-ignore
/addons !export-ignore
/addons/** !export-ignore
/addons/kaykit_character_pack_adventures/** export-ignore
/addons/kaykit_character_pack_adventures/LICENSE.txt !export-ignore
/addons/kaykit_character_pack_adventures/Assets !export-ignore
/addons/kaykit_character_pack_adventures/Assets/** !export-ignore
/addons/kaykit_character_pack_adventures/Assets/fbx export-ignore
/addons/kaykit_character_pack_adventures/Characters !export-ignore
/addons/kaykit_character_pack_adventures/Characters/** !export-ignore
/addons/kaykit_character_pack_adventures/Characters/fbx export-ignore
/addons/kaykit_character_pack_adventures/Textures !export-ignore
/addons/kaykit_character_pack_adventures/Textures/** !export-ignore
```

同理，[`KayKit-Medieval-Hexagon-Pack-1.0/.gitattributes`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0/main/.gitattributes) 也将 `/Assets/fbx` 和 `/Assets/fbx(unity)` 标记为 `export-ignore`。这导致**同源仓库在不同下载方式下实际拿到的文件格式截然不同**：

| 获取途径 | 实际获得的文件格式（以 `Adventurers` / `Dungeon Remastered` / `Medieval Hexagon` 为例） | 体积对比（`Adventurers`） | 适用人群与坑点 |
| --- | --- | --- | --- |
| **`git clone` 克隆仓库** | **全格式完整包含**：`.fbx` +（仅 Hexagon 含 `.fbx(unity)`）+ `.gltf`/`.bin`/`.glb` +（场景包均含 `.obj`/`.mtl`，角色包无 `.obj`）+ `Samples/*.png` 渲染样图 | `~24.2 MB` | Unity / Unreal 开发者必须用 `git clone`（或去 itch.io 下载），否则拿不到 `.fbx` |
| **GitHub `Download ZIP` / Godot AssetLib 下载** | **触发 `export-ignore` 裁剪**：自动剔除所有 `fbx/`、`fbx(unity)/`、`Samples/`、`contents.png` 与根目录文档，**仅保留 `gltf/`（及场景包的 `obj/`）+ `Textures/` + `LICENSE.txt`** | `5.86 MiB` | 专为 Godot 4 瘦身设计；若 Unity 开发者在 GitHub 网页随手点 `Download ZIP`，解压后会发现整个 `fbx` 文件夹凭空消失！ |
| **itch.io 官方 `FREE` 下载包** | **最新维护版全格式**：`.fbx` + **新增 `.fbx(unity)`** + 修复命名后的 `.gltf/.bin` + 修复路径的 `.obj/.mtl` | `12 MB` (v2.0) | **最推荐生产环境使用**（已修复 GitHub v1.0 遗留的格式 Bug） |

#### 真相三：GitHub v1.0 仓库冻结导致的 3 个真实工程遗留 Bug（已在 itch.io v1.1/v2.0 修复）
对比我们直接抓取的 GitHub 仓库底层文件与 itch.io 更新日志（[`Dungeon Pack 1.1 Changelog`](https://kaylousberg.itch.io/kaykit-dungeon-remastered)、[`Complete KayKit v3 Changelog`](https://kaylousberg.itch.io/kaykit-complete/devlog/1139586/the-complete-kaykit-v3)），GitHub 上的 `1.0` 版本停留在早期导出状态，存在以下实锤坑点：
1. **双重后缀名 `.gltf.glb` 问题**：在 [`KayKit-Dungeon-Remastered-1.0/addons/kaykit_dungeon_remastered/Assets/gltf/`](https://api.github.com/repos/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/contents/addons/kaykit_dungeon_remastered/Assets/gltf) 目录树中，所有文件实际被命名为 `banner_blue.gltf.glb`、`banner_brown.gltf.glb` 等双重扩展名二进制文件；部分Web加载器或构建脚本按扩展名匹配时会异常。itch.io `1.1` 版已修复此问题并拆分为标准 `.gltf + .bin`（官方 Changelog 原文：`"- Fixed .gltf.glb naming" / "- Split .glb into .gltf/.bin files for efficiency."`）。
2. **`.obj/.mtl` 贴图相对路径错位与 Windows 长路径问题**：核查 GitHub `Dungeon-Remastered-1.0` 中的 [`Assets/obj/banner_blue.mtl`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/addons/kaykit_dungeon_remastered/Assets/obj/banner_blue.mtl)，其第 12 行写的是当前目录相对引用 `map_Kd dungeon_texture.png`，但真实贴图却存放在同级另一个文件夹 [`Assets/texture/dungeon_texture.png`](https://api.github.com/repos/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/contents/addons/kaykit_dungeon_remastered/Assets/texture)，直接导入 OBJ 会丢失贴图变白模；此外 `Medieval-Hexagon-Pack-1.0` 在 itch.io `1.0.1` 补丁中专门缩短了 `.obj/.mtl` 文件名以防触发 Windows 11 的 260 字符路径长度上限。
3. **缺少 Unity 专用坐标系 `.fbx(unity)`（前 9 个仓库）与角色包代际落后**：2023 年上传的前 8 个仓库及 2024 年 2 月的 `Skeletons-1.0` 均只有 Blender 原生导出的 `fbx/`（在 Unity 中易出现 `Scale Factor = 100` 或 `-90°` X 轴旋转偏移），直到 `Medieval-Hexagon-Pack-1.0` 与 itch.io 后续 `1.1+` 更新才全面补充了 `"scale and orientation specific for Unity"` 的 `.fbx(unity)` 目录。同时，GitHub 上的 `Adventures-1.0` 仍为 **4 职业旧版（动画写死在每个 3.6MB `.glb` 内）**，而 itch.io 已升级为 **Free 2.0（5 职业）+ 独立 161 动作库**。

#### `LICENSE.txt` 许可证条款逐字核查与平台作用域边界
直接读取 [`KayKit-Dungeon-Remastered-1.0/main/LICENSE.txt`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/LICENSE.txt) 官方原文：

> `"License: (Creative Commons Zero, CC0)"`  
> `"http://creativecommons.org/publicdomain/zero/1.0/"`  
> `"This content is free to use in personal, educational and commercial projects."`  
> `"Support me by crediting Kay Lousberg, www.kaylousberg.com (this is not mandatory)"`

同时在 itch.io 所有资产包主页均附带两项关键声明：
1. **反原样倒卖道德声明**：`"These assets are CC0 so you can use them freely. But please don’t resell unmodified copies or claim them as your own."`
2. **零生成式 AI 声明**：itch.io 元数据栏明确标注 `Content: No generative AI was used`（纯手工 Blender 建模绑定，规避了 Steam / 主机 / 大厂发行商对 AIGC 资产权属不清的合规审查风险）。
3. **⚠️ 跨平台许可证作用域警告**：以上 CC0 1.0 授权适用于 **GitHub 仓库**与 **itch.io（含 FREE / EXTRA / SOURCE / Complete Collection）**；但 Kay Lousberg 自 2024 年下半年起同步上架 **Unity Asset Store** 的 `KayKit - xxx (for Unity)` 预制体包（含免费 Sample Pack 与 $7.49~$24.99 付费包），其商店页面明确受 **《标准的 Unity 资源商店 EULA》（Single Entity / Multi Entity 按席位授权）** 约束，**不可将 Unity Asset Store 专有包（含预配置 `.prefab` / `.mat`）直接按 CC0 二次开源分发**！

---

### 2.3 技术与美术工程亮点拆解（为什么在独立游戏与 AI 圈极度好用）

#### 1. 单张渐变色板图集（Single Gradient Atlas Texture）：渲染性能与包体的极致双赢
直接检查我们抓取的官方 glTF 文件 [`Cube_Prototype_Large_A.gltf`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0/main/addons/kaykit_prototype_bits/Assets/gltf/Cube_Prototype_Large_A.gltf) 与贴图 Blob 元数据，其材质工程具有惊人的一致性：
- **单材质零冗余 PBR 配置**：glTF `materials` 节点仅定义 **1 个材质球**，固定 `metallicFactor: 0`、`roughnessFactor: 0.4`，仅挂载一张 `baseColorTexture`（无 Normal / ORM / Emissive 贴图）。
- **UV 渐变着色原理**：`1024×1024` 贴图内部由数十个纯色与平滑线性渐变色块组成。建模时将模型不同朝向或结构的面片 UV 缩放到对应色块区间（顶部亮部对齐渐变上沿、底部暗部对齐渐变下沿），使纯低模在仅有基础平行光 + 环境光的极简渲染管线下，天然呈现通透柔和的伪烘焙体积感（接近《动物森友会》/ Nintendo 卡通渲染质感）。
- **包体与显存量化收益（对 WebGL / 微信抖音 3D 小游戏具有决定性意义）**：
  - **磁盘传输体积**：实测 `KayKit-Dungeon-Remastered-1.0` 整套 200+ 地牢模型的唯一贴图 `dungeon_texture.png`（1024×1024）由于色块纯净、PNG DEFLATE 压缩率极高，**物理文件大小仅为 `15,794 Bytes`（`15.42 KB`）**！`Adventurers` 四个角色的贴图也仅为 **`14.17 KB ~ 16.67 KB / 张`**。
  - **GPU 显存与 64 倍降采样**：官方明确指出 `"Textured using a single gradient atlas texture (1024x1024) that can be downsampled to 128x128 for further optimization"`。一张 `1024×1024` RGBA8 贴图在 GPU 未压缩状态下占 `4 MB` 显存；按官方建议降采样至 `128×128` 后，视觉几乎无损（因本身只是平滑色块），但 **GPU 显存直降至 `64 KB`（缩减 64 倍）**，PNG 文件降至 `2~3 KB`！
  - **Draw Call 合批与一键换肤**：同一资产包内数百个物件共用 1 张贴图 + 1 个材质球，在 Three.js / Godot / Unity / LayaAir 中可轻松实现全场景静态合批或 GPU Instancing，在千元安卓机小游戏 WebGL 环境下稳定跑满 60 FPS；同时只需替换一张 15KB 的替用色板 PNG（或挂载 `kaykit-palette-adjust` 着色器），即可一键切换春夏秋冬/暗黑地牢群系色调，跨包混搭也毫无美术割裂感。

#### 2. 模块化网格体系（Modular Grid System）与角色比例实测
我们直接下载并解析了官方仓库 [`wall.obj`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/addons/kaykit_dungeon_remastered/Assets/obj/wall.obj)、[`floor_tile_large.obj`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/addons/kaykit_dungeon_remastered/Assets/obj/floor_tile_large.obj) 与 [`Cube_Prototype_Large_A.gltf`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0/main/addons/kaykit_prototype_bits/Assets/gltf/Cube_Prototype_Large_A.gltf) 的全部顶点坐标（`v x y z` / `accessors.min/max`），获得一手精确几何规格：

| 官方代表性网格文件 | 实测顶点数 / 面数 | X 轴跨度 (m) | Y 轴跨度 (m) | Z 轴跨度 (m) | 总体包围盒 (`W × H × D`) | 轴心点（Pivot / Origin `[0,0,0]`）规范 |
| --- | --- | --- | --- | --- | --- | --- |
| `Dungeon/wall.obj` | 368 顶点 / 296 面 | `[-2.00, 2.00]` | `[0.00, 4.00]` | `[-0.50, 0.50]` | **`4.00m × 4.00m × 1.00m`** | **严格底部正中心（Base Center）** |
| `Dungeon/floor_tile_large.obj` | 97 顶点 / 100 面 | `[-2.00, 2.00]` | `[-0.10, 0.05]` | `[-2.00, 2.00]` | **`4.00m × 0.15m × 4.00m`** | **水平正中心，踩踏顶面贴近 `Y ≈ 0.05m`** |
| `Prototype/Cube_Prototype_Large_A.gltf` | 61 顶点 / 44 三角面 | `[-2.00, 2.00]` | `[0.00, 4.00]` | `[-2.00, 2.00]` | **`4.00m × 4.00m × 4.00m`** | **严格底部正中心（Base Center）** |
| `Skeletons/Skeleton_Warrior.glb` *(注)* | 蒙皮网格 + 95 动画 | 宽 `~1.94m` | `[0.00, 2.59]` | 深 `~1.46m` | **`~1.94m × 2.59m × 1.46m`** | **双脚落地正中心（Feet at Origin）** |

*(注：前 3 行由官方 GitHub 原始模型文件一手解析实测；第 4 行角色包围盒引自开源工程 [`skeletont638-code/oathbrand`](https://github.com/skeletont638-code/oathbrand/commit/dc74a6f52d03ac0284954ad8f6c04701307f84d9) 对官方 GitHub `Skeletons-1.0` 运行 `verify-gltf.mjs` 的校验清单，`Skeleton_Rogue` 实测高 `2.31m`、含角盔 `Skeleton_Warrior` 高 `2.59m`。)*

- **4 米大模数与 Chunky 角色比例的视觉巧思**：不同于写实资产常用的 `1m/2m` 逼仄网格，KayKit 建筑体系采用 **`4.0m` 主模数**（子块按 `2.0m` / `1.0m` 二分对齐），搭配身高约 **`2.3m ~ 2.6m` 的敦实二头身/三头身（Chunky Stylized）角色**。在俯视角、等距视角（Isometric）或第三人称跟拍相机下，`4m` 宽走廊与 `4m` 高门洞绝不会出现镜头穿墙与视觉幽闭感。若接入以 `2m` 为单格的引擎网格系统（如部分 GridMap），只需将建筑件统一按 `0.5` 等比缩放（或每块占 `2×2` 格），而箱桶、火把、角色保持 `1.0` 原比例即可完美咬合。

#### 3. 角色骨骼、模块化换装与跨引擎动画管线
结合官方教程（[`Using KayKit Characters In Godot`](https://www.youtube.com/watch?v=4p7QaOd8SHE)）、[`KayKit Character Animations`](https://kaylousberg.itch.io/kaykit-character-animations) 文档与社区实战库核查：
- **身体部件模块化拆解 + 空手插槽武器分离**：每个角色内部并非死板的一体网格，而是按 `Head / Body / Arms / Legs` 拆分为独立子网格并绑定在同一套骨架上——开发者可直接把骑士的胸甲/头盔子节点复制粘贴到野蛮人骨架下实现零建模 DIY 换装！同时角色双手默认为空，所有 25+ 武器均为独立静态模型，运行时挂载至手部骨骼插槽（Hand Slot Bone）即可动态切换装备。
- **161 动作分类与「单次过渡 vs 循环 `-ing`」工程设计**：独立免费包 `KayKit Character Animations 1.1` 提供 **161 个人形动画**，分 `Rig_Medium` 与 `Rig_Large` 两套体型，按 7 大目录（`General / Movement / Melee Combat / Ranged / Simulation / Special / Tool`）拆分，按需导入不占多余包体。尤其在 1.1 新增的 28 个工具动画中，作者贴心区分了完整起止动作（如 `Dig / Hammer / Saw`，从站立待机→执行 2~3 次→回到待机，极易做状态机淡入淡出）与纯循环片段（如 `Digging / Hammering / Sawing`，供引擎自由控制持续时长）。
- **四大引擎导入实操要点与避坑指南**：
  1. **Godot 4.x**：优先加载 `.glb` 而非早期部分会静默失败的 `.gltf`；双击角色模型创建 **Inherited Scene（继承场景）**；针对步行滑步问题，在 `AnimationTree` 状态机开启 `Timeline Length / Stretch Time Scale` 对齐移速；若想免费获得无职业特征的纯白模假人（Mannequin），直接复制一份动画包源文件并在高级导入设置中取消勾选 `Import Animation` 即可提取内置预览假人。*(历史注记：Godot 3.3 的旧 FBX 导入器曾有动画错位问题，现 Godot 4.x 原生 glTF/GLB 管线已完全畅通。)*
  2. **Unity (2022.3+)**：官方 `for Unity` 商店说明确认**原生兼容 Built-in 与 URP（通用渲染管线），默认不兼容 HDRP**。若从 itch.io 免费导入，务必选用 `.fbx(unity)` 目录下的文件以规避坐标系缩放/旋转问题，并在 Rig 页签设为 `Humanoid` 即可用 Mecanim 跨角色重定向。
  3. **Three.js / Web**：使用 `GLTFLoader` 加载角色与外部动画 GLB，多实例克隆蒙皮角色需用 `SkeletonUtils.clone()`；参考 [`sketchpunklabs/kaykit_char`](https://github.com/sketchpunklabs/kaykit_char) 最佳实践，可在前端清洗 `AnimationClip`——剔除除 `root` 和 `hips` 以外冗余骨骼的位移轨道（Position Tracks）及未使用的 `handslot` 轨道，既消除控制台缺失关节警告又大幅压缩内存。
  4. **LayaAir 3.0（微信/抖音 3D 小游戏引擎）**：LayaAir 3.0 原生支持 `.fbx` 与 `.gltf/.glb` 骨骼蒙皮动画，拖入 `Scene3D` 自动挂载 `Animator` 组件（需确认设为 `AlwaysAnimate` 模式），配合单张 `128×128` 图集非常适合小游戏分包加载。

#### 4. 为什么 KayKit 成为 AI Coding / Vibe Coding 生成 3D 游戏的首选标准件？
在本次检索中，我们发现了大量 2025~2026 年由 AI Agent（Claude Code、GPT、OpenGame、KILN MCP）辅助或全自动生成的 3D 游戏项目不约而同选用了 KayKit（如 Claude 联合提交的 [`oathbrand`](https://github.com/skeletont638-code/oathbrand/commit/dc74a6f52d03ac0284954ad8f6c04701307f84d9)、内置 `bootstrap` 命令自动拉取 KayKit 的 [`declarative-hex-worlds`](https://github.com/jbcom/declarative-hex-worlds)、内置 `kiln pack add kaykit-adventurers` 的 3D 建模协议 [`KILN`](https://kiln3d.dev/docs/reference)、以及中文独立开发者用 AI + Three.js + KayKit 交付的六关卡通 3D 剧情试玩版[《潮生渡·两岸》](https://mbd.pub/o/bread/YZaWkptuaQ==)）。其底层原因有四点：
1. **高可读语义化命名**：文件名如 `wall_doorway.glb`、`floor_tile_large.glb`、`banner_patternA_red.glb`、`1H_Melee_Attack_Slice_Diagonal`，LLM 无需多模态看图，仅凭文件名列表就能准确理解资产语义并编写关卡生成代码。
2. **数学坐标高度可预测（零编辑器盲拼）**：AI 写代码最怕模型轴心乱飘、尺寸不规整导致穿模悬空。KayKit 严格的 `4.0m × 4.0m` 整数模数 + `Base Center / Feet at [0,0,0]` 轴心规范，让 LLM 仅凭一张 Markdown 尺寸清单（如 `KIT.md`）就能通过纯代码循环拼出严丝合缝的地牢、六边形大陆或城市。
3. **免 PBR 材质连线与强容错光照**：AI 生成 Three.js / Godot 代码时极易在多通道贴图路径、法线空间、金属度反射球（EnvMap）上翻车导致画面全黑或塑料感；KayKit 单张漫反射渐变图集只要给一盏平行光 + 环境光就能立刻出彩。
4. **单文件 `.glb` + GitHub Raw 直链 + 纯净 CC0**：无需复杂的资产解包构建步骤，Agent 可直接写脚本从固定 Commit 拉取并写入版权清单，彻底免除商业合规后顾之忧。

---

### 2.4 GitHub 仓库 vs 官方全集（itch.io / 官网）的巨大代差与商业分层

#### 1. 全量资产包对比：哪些新包与核心包**不在 GitHub 上**？
核查 [`The Complete KayKit Collection v8`](https://kaylousberg.itch.io/kaykit-complete)（2026-11-03 更新至 v8，总包体 `623 MB`）及 [`kaylousberg.itch.io`](https://kaylousberg.itch.io/) 全目录，KayKit 目前共有 **23 个现役主力资产包 + 2 个组合包 + 1 个全集包 + 6 个免费怀旧包（Legacy Content）**。
**GitHub 上的 10 个仓库仅占现役生态不到一半，且缺失了最核心的通用动画库与 2024 年 5 月之后的全部 13 个新包**：

| 生态存在状态 | 资产包清单（截至 2026 年 12 月） | 关键差异与缺失影响 |
| --- | --- | --- |
| **GitHub 已有（共 10 个，均停留在 v1.0）** | `Adventurers (1.0)`, `Skeletons (1.0)`, `Dungeon Remastered (1.0)`, `Medieval Hexagon (1.0)`, `City Builder Bits (1.0)`, `Space Base Bits (1.0)`, `Furniture Bits (1.0)`, `Prototype Bits (1.0)`, `Restaurant Bits (1.0)`, `Halloween Bits (1.0)` | GitHub 版**未同步** itch.io 后续的 `Adventurers 2.0`（第 5 名免费角色）、`Dungeon Pack 1.1`（更名并新增 8 个免费件 + `.fbx(unity)` + 修复 `.gltf.glb`）、`Skeletons 1.1`、`Medieval Hexagon 1.0.1`（修复 Windows 长路径） |
| **❌ GitHub 完全没有的免费核心/大包（10 个）** | 1. **[`KayKit - Character Animations (1.1)`](https://kaylousberg.itch.io/kaykit-character-animations)**（**161 个人形通用动画，全免费！极关键缺失**）<br>2. **[`Forest Nature Pack`](https://kaylousberg.itch.io/kaykit-forest)**（2025-04 发布，免费版 100+ 树木草石 / 完整版 1588 模型）<br>3. **[`Platformer Pack`](https://kaylousberg.itch.io/kaykit-platformer)**（370 个糖豆人/马里奥风平台跳跃机关、道具、陷阱）<br>4. **[`Resource Bits`](https://kaylousberg.itch.io/resource-bits)**（免费 75+ 木材/矿石/金银锭合成资源模型）<br>5. **[`Block Bits`](https://kaylousberg.itch.io/block-bits)**（免费 32+ 方块地形建造模型）<br>6. **[`Holiday Bits`](https://kaylousberg.itch.io/kaykit-complete/devlog/1137245/the-complete-kaykit-v2)**（2025-12 发布，85+ 节日礼物/玩具火车/姜饼屋）<br>7. **[`RPG Tools Bits`](https://kaylousberg.itch.io/rpg-tools-bits)**（2025-12 发布，免费 45+ / 完整 65+ 镐/锤/铁砧/钓竿/开锁器）<br>8. **[`Fantasy Weapons Bits`](https://kaylousberg.itch.io/fantasy-weapons-bits)**（2026-02 发布，免费 25+ / 完整 45+ 奇幻与元素武器）<br>9. **[`Board Game Bits`](https://kaylousberg.itch.io/board-game-bits)**（2026-04 发布，免费 75+ / 完整 243 个桌游棋子、骰子、卡牌及 100+ 2D 扑克贴图）<br>10. **`Mixed Bag 1` & `Mixed Bag 2`**（2026-09 / 2026-11 发布，直播杂项模型合集） | **若团队只盯着 GitHub 组织，会直接错失 161 动作库、森林自然包、3D 平台跳跃包、资源合成包、桌游包与武器工具包等高价值 CC0 免费资产！** |
| **❌ GitHub 没有的纯付费角色合集（3+3 套）** | **`Character Pack : Mystery Monthly Series 4 / 5 / 6`**（itch.io 每套正价 `$19.99`，各含 14~15 个带 `.blend` 源文件的全绑定角色，如机甲、吸血鬼、女巫、超人、冰霜魔像等）；更早的 **`Series 1 / 2 / 3`** 位于 Patreon Shop | 无免费档，专为扩充大量差异化英雄/NPC 皮肤设计，骨架与免费版 `Adventurers` 100% 兼容 |
| **❌ GitHub 没有的免费旧版归档（6 个 Legacy）** | [`KayKit - Legacy Content`](https://itch.io/c/6539942/kaykit-legacy-content)：`(Legacy) Spooktober Seasonal Pack`, `Mini Game Variety Pack`, `Medieval Builder Pack`, `Dungeon Pack`, `Skeletons`, `Character Animations` | 早期无腿棋子风旧版，作者已用新版重制，免费开放下载但**不包含**在 `$150` 全集包内 |
| **路线图预告中（尚未公开发布）** | `KayKit UI/HUD Elements`（九宫格 9-slice 交互 UI 渲染件）、`KayKit Pixel Art`（像素风冒险者/地牢衍生实验）、`Medieval Village Exterior/Interior/Villagers` | 来源：[Patreon 2025-11 & 2025-12 官方月报](https://www.patreon.com/kaylousberg/posts/kaykit-updates-145966441) |

#### 2. 商业化分级策略全拆解（小团队怎么买/用最划算）

Kay Lousberg 采用极其良心的 **「公有领域免费引流 + 增量资产/源文件/引擎预制件变现」** 模式。注意所有数值均需看清**常规正价 vs 促销折后价**（促销期常有 33%~50% 折扣）：

| 层级（Tier / 渠道） | 常规正价区间（USD） | 核心包含权益 | 许可证作用域 | 性价比与适用阶段评估 |
| --- | --- | --- | --- | --- |
| **1. FREE 版**（itch.io `$0` 下载） | **$0（完全免费）** | 每个主力包 **50%~75% 的核心可用模型**（`.fbx` + `.fbx(unity)` + `.gltf` + `.obj` + 默认 `1024` 贴图）及**全部 161 个通用人形动画** | **CC0 1.0**（可商用、免署名） | **⭐⭐⭐⭐⭐ 原型验证与绝大多数轻中度商业小游戏完全够用！** |
| **2. EXTRA 版**（itch.io 进阶档） | Bits 小包 **$3.95 ~ $4.99**<br>角色/地牢包 **$7.95**<br>六边形/森林大包 **$9.99** | 在 FREE 基础上增加 **35%~100% 进阶资产**（如 Boss 骷髅魔像、死灵法师、工程师炮台、平台陷阱、元素武器、桌游象棋扑克）+ **3~8 套异色/季节替用贴图** | **CC0 1.0** | **⭐⭐⭐⭐ 单项目定型上线后按需补齐**（几美元即可拿到多群系换色贴图与 Boss/陷阱） |
| **3. SOURCE 版**（itch.io 源文件档） | Bits 小包 **$5.95 ~ $7.49**<br>角色/地牢包 **$11.95**<br>六边形/森林/动画包 **$14.99** | 包含 EXTRA 全部内容 + **整理规范的 `.blend`（Blender 源文件，动画包附带基础 Control Rig 控制器）** | **CC0 1.0** | **⭐⭐⭐⭐ 需要改模型拓扑、拆部件或自制新骨骼动画时必买** |
| **4. 组合包与买断全集**（itch.io Bundles） | `Bits Bundle 1 / 2`：各 **$19.95**（含 Source 为 **$29.95**）<br>**`The Complete KayKit`：$150.00** | `Bits Bundle` 各打包 6 套 Bits（省约 25%~33%）；**`Complete KayKit` 一次性包含当前全部资产包 SOURCE 最高档（单买总价 `$254`）+ 未来 itch.io 所有新包终身免费更新** | **CC0 1.0** | 若工作室高频开发多款 3D 小游戏，`$150` 终身全集极具性价比；偶发单项目则无需买全集 |
| **5. Unity Asset Store 专版**（`for Unity`） | Sample 包 **$0**<br>单项 **$7.49 ~ $24.99** | 模型内容与 itch.io 相同，但**预先配好 Unity Prefab、Built-in/URP 材质球与切分好的 `AnimationClips`**（曾获第 17 届 Unity Awards 最佳新锐发行商奖） | **⚠️ Unity Asset Store 标准 EULA**（按席位，非 CC0） | 仅适合重度 Unity 团队花几美元买“免配置省时间”；跨引擎或开源项目请走 itch.io |
| **6. Patreon 订阅** | 月度订阅制（含普通支持、月度神秘角色档与 Super Supporter 档）*(注)* | 提前抢先体验（Early Access）、下期主题投票权、**每月获赠 1 个当季 Mystery Character（含 `.blend`）**；Super Supporter 名字写入官方 `LICENSE.txt` 致谢名单 | 角色包等同 itch 规范 | 适合长期追更角色库的铁杆支持者；过往年度角色已在 itch.io 打包为 `Series 4/5/6` ($19.99) |

*(注：Patreon 具体各档实时美元标价因页面前端动态风控未从最新一手页直接抓出，仅从作者 2020 年官方 Patreon 贴文核实到 `€5+ members` 获赠月度神秘角色与奖励包，已按纪律列入末尾「不确定项」。)*

---

## 3. REUSE ANALYSIS & ADR DRAFT（团队复用矩阵与技术决策记录）

### 3.1 分场景复用决策矩阵（`🟢 直接用 / 🟡 借鉴 / 🔵 参考思路 / ⚪ 自己写`）

#### 场景 A：当前主项目《灭蚊事务所 · 守夜工作台》（2D 竖屏抖音 IAA 小游戏）

| 评估模块 | 决策等级 | 具体结论与执行落地建议 |
| --- | --- | --- |
| **局内核心物件美术**（电蚊拍 / 蚊香 / 花露水 / 产料箱 / 蚊子 / 蚊巢） | **⚪ 自己写 / 自绘** | **严禁强塞 KayKit 3D 模型或 3D 离线渲染图**。① `game-brief.md` 已拍板一期采用「干净扁平 2D 矢量剪影 + 高对比专属色」，3D 低模斜侧渲染图会破坏 2D 轨道对齐与一眼辨识度；② KayKit 全生态无任何蚊虫、电蚊拍、盘香模型。一期继续用 Canvas 2D 矢量绘制 / SVG 极简图形自产。 |
| **二期多场景换皮与彩蛋玩法周边视觉** | **🔵 参考思路** | 二期规划的「田地看瓜 / 海边 / 草原音乐节」仍应保持 2D 扁平统一画风；但若未来衍生独立桌面合成/骰子卡牌副玩法，`Board Game Bits` 中附带的 `100+ 2D 扑克卡牌贴图` 与筹码设计可作参考。另外可持续关注官方即将发布的 `KayKit UI/HUD Elements`（九宫格 UI 件）。 |
| **美术分级辨识度与极简色彩纪律** | **🟡 借鉴** | 借鉴 KayKit「有限高饱和纯净色板 + 去高频噪点纹理 + 靠几何外轮廓区分功能」的美术工程纪律，在《守夜工作台》1~4 阶电蚊拍/蚊香升级表现上，坚持靠**外轮廓体积、闪电/青烟数量与明确色阶**区分，绝不堆砌杂乱线框。 |
| **资产版权溯源（`provenance.yaml`）** | **🟡 借鉴** | 当前 `prototypes/merge-qpr/assets/provenance.yaml` 中现有贴图均为 `origin: unknown`。后续凡引入外部 CC0 音效/字体/图形或 KayKit 资源，统一按「记录精确下载 URL / Commit SHA + SHA-256 + 保留 `LICENSE.txt` + 核验非侵权来源」标准补齐 `provenance.yaml`，保障抖音小游戏提审合规。 |

#### 场景 B：交子孵化器后续 3D / 2.5D 游戏原型与 AI Coding 3D 小游戏（Three.js / LayaAir 3.0 / Godot 4 / Unity）

| 评估模块 | 决策等级 | 具体结论与执行落地建议 |
| --- | --- | --- |
| **3D 玩法原型资产供给（角色 / 地牢 / 六边形战棋 / 城市 / 森林 / 平台闯关 / 餐厅合成）** | **🟢 直接用** | **列为孵化器 3D 原型首选基线 CC0 资产库**。但**弃用停更在 v1.0 的 GitHub 仓库作为主下载源**，统一从 **`kaylousberg.itch.io` 免费下载最新 `FREE` 版（v1.1 / v2.0）+ `KayKit Character Animations 1.1`（161 动作库）**，直接避开 `.gltf.glb` 命名、`.mtl` 丢贴图与缺 `.fbx(unity)` 三大旧坑。 |
| **微信/抖音 3D 小游戏单图集超轻渲染管线** | **🟢 直接用** | 针对微信/抖音小游戏首包 `4MB` / 主分包 `20MB` 严苛限制，直接复用 KayKit 单色板机制：构建阶段统一将 `1024×1024` 图集降采样至 **`128×128`（单张仅 ~3KB 磁盘 / 64KB 显存）**，引擎侧开启同材质静态合批或 `InstancedMesh` / `MultiMeshInstance3D`，以超低包体与个位数 Draw Call 跑满移动端 60 帧。 |
| **AI Coding / Vibe Coding 3D 关卡自动搭建工作流** | **🟡 借鉴** | 借鉴 [`skeletont638-code/oathbrand`](https://github.com/skeletont638-code/oathbrand/commit/dc74a6f52d03ac0284954ad8f6c04701307f84d9) 的做法：建立团队内部标准化 `assets/kit/KIT.md` 资产契约表（预先标明每个精选 `.glb` 的 `bbox (x·y·z m)`、`Origin (base center / feet)`、动画 Clip 名称列表与 `4m` 网格缩放系数），将其喂给 Claude / Antigravity，让 AI 无需打开图形编辑器即可一次性生成零穿模、严丝合缝的 3D 场景与角色控制代码。 |
| **商业付费档位采购策略** | **🟢 直接用（分级决策）** | 严格执行三步走：① **立项灰盒期（$0）**：只用 itch.io `FREE` 版验证核心循环；② **单品调优上线期（$5~$15）**：仅当需要季节换色贴图、Boss 角色或进 Blender 改模时，按单包购买 `EXTRA` 或 `SOURCE` 版；③ **工作室量产期（$150）**：仅当孵化器确认至少立项 ≥ 3 款低多边形 3D 游戏时，再一次性采购 `$150 Complete KayKit` 终身全集（享未来新包免费更新），切勿走 Unity Asset Store 购买以免受席位 EULA 捆绑。 |

---

### 3.2 技术决策记录草案（ADR Draft）

```markdown
# ADR-001: KayKit 3D 资产库引入边界与孵化器 AI Coding 3D 管线规范

- **状态**：提议（Proposed）
- **日期**：2026-12-16
- **适用范围**：《灭蚊事务所·守夜工作台》项目组及交子孵化器后续 2D/3D 小游戏原型

## 1. 背景（Context）
团队正在推进抖音纯 IAA 竖屏合成防守小游戏《灭蚊事务所·守夜工作台》（一期 1~5 关 Canvas 2D MVP），同时孵化器高频面临基于 AI Coding（Three.js / LayaAir 3.0 / Godot 4 / Unity）快速验证新游戏原型的需求。我们需要明确高口碑 CC0 3D 资产库 KayKit（`KayKit-Game-Assets`）在本项目及后续项目中的取用边界、下载源规范与性能优化基线。

## 2. 核心发现与约束（Drivers）
1. 《守夜工作台》一期已锁定「2D 竖屏固定俯视 + 极简扁平矢量剪影 + 高对比专属色」，且题材为现代夏夜卧室灭蚊，与 KayKit 3D 低多边形奇幻/城市资产不匹配。
2. GitHub 官方账号 `KayKit-Game-Assets` 仅包含 10 个停留在 2023.09~2024.04 的 `v1.0` 仓库（专为 Godot 4.1 AssetLib 设立），不仅通过 `.gitattributes` `export-ignore` 在 ZIP 下载时剔除了 `.fbx`，且遗留了 `.gltf.glb` 双后缀、`.mtl` 贴图路径错位等问题，更缺失了官网/itch.io 后续发布的 `Character Animations 1.1`（161 动作）、`Forest Nature`、`Platformer`、`Board Game Bits` 等 13+ 个核心包。
3. KayKit 的「单张渐变色板图集（1024px 仅 ~15KB，可无损降采样至 128px 64KB 显存）+ 4m 整数模数底部中心轴心 + 跨角色共享人形骨架 + CC0 零 AI 生成污染」天然契合小游戏超小包体约束与 AI Coding 纯代码拼关。

## 3. 决策（Decision）
1. **《守夜工作台》一期隔离原则**：一期（关 1~5）及 P1（关 6~20）**不引入任何 KayKit 3D 模型**，坚持原生 Canvas 2D 扁平矢量剪影自绘，仅对齐其高对比纯色分级理念与 `provenance.yaml` 版权登记规范。
2. **3D 原型资产主源唯一化**：孵化器后续一切 3D / 2.5D 原型（Three.js / LayaAir 3.0 / Godot 4 / Unity）将 KayKit 列为首选标准基线库，但**禁止以 GitHub ZIP 作为生产源**；必须统一从 `https://kaylousberg.itch.io/` 拉取最新 `FREE` 版（及 `Character Animations 1.1`），并将下载包版本、SHA-256 与 `LICENSE.txt` 登记入项目 `provenance.yaml`。
3. **小游戏包体与合批强制基线**：凡面向微信/抖音 WebGL 的 3D 小游戏原型，导入 KayKit 贴图时默认执行 `1024×1024 → 128×128` 降采样，角色动画按需裁剪冗余位移轨道，场景静态块启用合批或 `InstancedMesh`。
4. **AI Coding 资产清单化（`KIT.md`）**：3D 项目初始化时，先由脚本校验并生成含 `bbox (4.0m 模数)`、`Origin` 与 `AnimationClip` 名称的 `KIT.md` 注入 Agent 上下文，确保 AI 生成关卡坐标一次对齐。
5. **按需阶梯采购**：原型期坚持 `$0 FREE` 版；单项目商业化需改模或换色时按单包采购 itch.io `EXTRA / SOURCE`（$4.99~$14.99，保持 CC0 授权）；不采购受席位 EULA 限制的 Unity Asset Store 重复包。

## 4. 后果与影响（Consequences）
- **正面收益**：彻底守护《守夜工作台》一期极简 2D 剪影视觉心流不被 3D 素材干扰；同时为孵化器后续 3D 小游戏储备了一套零版权风险、AI 编码极度友好、首包可压至数 MB 内的工业级模块化标准件，规避了 GitHub 旧版仓库的所有历史格式踩坑。
- **代价与约束**：写实风、现代日常生活特定物件（如灭蚊工具）仍需自建或另寻专门资产；在 2m 网格引擎中混用 KayKit 4m 建筑件时，必须显式执行 `0.5×` 建筑缩放规范。
```

---

## 4. 关键数字与作用域速查表

严格遵守「看清条款作用域」纪律，同一指标在不同分发渠道下的精确数值如下：

| 指标项 | 精确数值 | 严格生效作用域（Scope） | 官方核验来源 |
| --- | --- | --- | --- |
| 官方 GitHub 公开仓库数 | **10 个** | `github.com/KayKit-Game-Assets`（2023-09-13 至 2024-04-26 上传，此后停更） | [GitHub Users Repos API](https://api.github.com/users/KayKit-Game-Assets/repos?per_page=100) |
| 官方全生态现役主力包数 | **23 个主力包**（另含 6 个 Legacy 旧包） | `kaylousberg.itch.io` / `The Complete KayKit v8`（截至 2026-11/12） | [The Complete KayKit (itch.io)](https://kaylousberg.itch.io/kaykit-complete) |
| `Adventurers` 角色与动画数 | **4 职业（5 `.glb`）+ 75 内置动画** | **仅限 GitHub `v1.0` 仓库**（2023-09-16 冻结版） | [GitHub `Adventures-1.0` README & Tree](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) |
| `Adventurers` 角色与动画数 | **免费 5 职业（EXTRA +3 共 8 个）+ 独立 161 动画库** | **itch.io `Free 2.0 / Extra 2.0` + `Character Animations 1.1`** | [itch.io `kaykit-adventurers`](https://kaylousberg.itch.io/kaykit-adventurers) & [`character-animations`](https://kaylousberg.itch.io/kaykit-character-animations) |
| `Adventurers` 下载包体积 | `git clone` **~24.17 MB** vs GitHub ZIP **5.86 MiB** vs itch Free 2.0 **12 MB** | 同一包在 Git 全量克隆、`.gitattributes` `export-ignore` 裁剪归档、itch v2.0 下的差异 | [GitHub API](https://api.github.com/users/KayKit-Game-Assets/repos) / [`.gitattributes`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/main/.gitattributes) / [itch.io](https://kaylousberg.itch.io/kaykit-adventurers) |
| 单张渐变色板图集规格 | 原图 **`1024×1024`**（磁盘 PNG 仅 **`14~16 KB`**）→ 可降采样至 **`128×128`**（显存 **`64 KB`**） | 几乎全部 KayKit 3D 资产包（例外：`Board Game Bits` 的扑克牌与骰子使用独立贴图以便定制） | [`dungeon_texture.png` Blob API](https://api.github.com/repos/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/contents/addons/kaykit_dungeon_remastered/Assets/texture) & [Board Game Bits](https://kaylousberg.itch.io/board-game-bits) |
| 模块化建筑基准网格 | 墙体 **`4.00×4.00×1.00 m`**、大地板 **`4.00×0.15×4.00 m`**，轴心 **`[0,0,0]` 底部正中心** | `KayKit-Dungeon-Remastered` / `Prototype-Bits` 标准建筑块（Blender 米制导出） | 官方 [`wall.obj`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/addons/kaykit_dungeon_remastered/Assets/obj/wall.obj) & [`Cube_Prototype_Large_A.gltf`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0/main/addons/kaykit_prototype_bits/Assets/gltf/Cube_Prototype_Large_A.gltf) |
| 单包付费档位正价 | EXTRA **$3.95 ~ $9.99** / SOURCE **$5.95 ~ $14.99** | itch.io 常规非打折正价（冬季/黑五大促期间常见 33%~50% Off 折后价如 `$2.49 / $3.74`） | [itch.io 各包主页 Versions 声明](https://kaylousberg.itch.io/) |
| 终身买断全集价格 | **$150.00 USD**（含当前全部 SOURCE 档单买总值 **$254** + 未来新包免费更新，v8 包体 `623 MB`） | itch.io `The Complete KayKit Collection`（注：官网静态页曾残留旧总值 `$192` 文案，以 itch 实时页 `$254` 为准；不含 Legacy 包） | [itch.io `kaykit-complete`](https://kaylousberg.itch.io/kaykit-complete) |
| 授权许可证差异 | **CC0 1.0 Universal** vs **Standard Unity Asset Store EULA** | GitHub & itch.io 全系均为 **CC0**；**Unity Asset Store 上架的 `(for Unity)` 专版受 Unity 标准席位 EULA 约束** | [`LICENSE.txt`](https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/LICENSE.txt) vs [Unity Asset Store 页面](https://assetstore.unity.com/packages/3d/environments/kaykit-free-sample-pack-for-unity-290681) |

---

## 5. 不确定项与降级标注清单

依据官方文档引用纪律第 4 条，以下两项信息未从官方最新一手明文完全锁定，特此降级标注：

1. **Patreon 当前实时订阅档位美元价格（未获官方最新一手确认）**：Patreon 创作者主页（`https://www.patreon.com/cw/kaylousberg`）的订阅价格卡片由受保护前端动态渲染，抓取正文未返回 2026 年最新各档月费数字；仅从作者 2020-11-29 发布的官方 Patreon 历史文章（[`What's next?`](https://www.patreon.com/kaylousberg/posts/whats-next-44408885)）及 2023-08-09 改版公告（[`Patreon changes`](https://www.patreon.com/kaylousberg/posts/updates-what-im-87377024)）确认存在 `€5+` 月度神秘角色档（Monthly Mystery Character）及更高阶的 `Super Supporter` 署名档。采购前如需订阅 Patreon 需在浏览器实机打开核对实时月费。
2. **角色二进制 `.glb` 精确身高与内置 Clip 计数的一手拆包（二手实测辅助）**：由于角色文件（如 `Barbarian.glb` / `Skeleton_Warrior.glb`）在 GitHub 仓库内为二进制 `.glb` 而非明文 `.gltf`，无法直接通过文本抓取读取 JSON `min/max`；报告中引用的 `Skeleton_Warrior` 高 `2.59m`、`Skeleton_Rogue` 高 `2.31m` 及内置 `95` 个 Clip 实测值，源自开源仓库 [`skeletont638-code/oathbrand`](https://github.com/skeletont638-code/oathbrand/commit/dc74a6f52d03ac0284954ad8f6c04701307f84d9) 运行 `node scripts/verify-gltf.mjs` 对官方 GitHub 资产生成的校验表（与官方 README `"90+ animations"` 吻合，可信度高，但严格归为二手工具实测）。
3. **GitHub 组织未来是否彻底放弃更新（基于事实的合理推测）**：官方从未发布“永久弃用 GitHub”的文字公告，但结合其最后一次 `pushed_at` 停留在 `2024-04-26`、且此后两年半发布的 13+ 款新包全部只发 itch.io 与 Unity Asset Store 的客观记录，可高置信度推测 GitHub 仅作为当年接入 Godot 4.1 AssetLib 的一次性分发镜像。

---

## 6. 检索通道交叉验证统计

本次调研严格使用 3 类独立 MCP 检索/抓取通道完成多源交叉核证，实际工具调用统计如下：

- **Exa (`exa`)**：共 **10 次**
  - `web_search_exa`：**3 次**（检索 GitHub 组织全貌、Patreon 月报与网格模数、Three.js / AI Coding 集成仓库）
  - `web_fetch_exa`：**7 次**（直连 `api.github.com` 拉取组织全量 10 个仓库元数据、全网 82 个 `KayKit` 仓库搜索排序、递归目录树，以及直连 `raw.githubusercontent.com` 读取 `LICENSE.txt`、`.gitattributes`、`.gitignore`、`banner_blue.mtl`、`wall.obj`、`floor_tile_large.obj`、`Cube_Prototype_Large_A.gltf` 源码，外加抓取 `kaylousberg.com/game-assets` 与 `kaylousberg.itch.io`）
- **Tavily (`tavily`)**：共 **6 次**
  - `tavily_search`：**4 次**（交叉核验 GitHub 仓库列表、非官方仓库、模块化尺寸/Godot 角色骨骼教程、itch.io 新增资产包矩阵）
  - `tavily_extract`：**2 次**（深度提取 `kaykit-adventurers`、`kaykit-dungeon-remastered`、`kaykit-character-animations`、`kaykit-medieval-hexagon`、`kaykit-forest`、`resource-bits`、`kaykit-skeletons`、`bits-bundle-1` 共 8 个 itch.io 官方产品页完整规格与价格表）
- **豆包搜索 (`doubao-search`)**：共 **3 次**
  - `doubao_search`（global 版）：**3 次**（补充核验 Godot Asset Library 提交记录、Unity Asset Store 中文区 SRP 渲染管线兼容性表与席位 EULA、LayaAir 3.0 3D 骨骼蒙皮导入规范、B 站 Godot 中文教程及国内 AI 协作 3D 独立游戏《潮生渡·两岸》等实战案例）
- **内置兜底搜索 (`search_web`)**：**0 次**
- **总计外部检索/抓取调用**：**19 次**

---

## 参考来源

### 一手官方源码、API 与许可证（GitHub `KayKit-Game-Assets`）
1. KayKit Game Assets GitHub 主页与全量仓库 API：`https://github.com/KayKit-Game-Assets` / `https://api.github.com/users/KayKit-Game-Assets/repos?per_page=100`
2. `KayKit-Dungeon-Remastered-1.0` 仓库、`LICENSE.txt`、`.gitattributes` 及真实 OBJ 几何文件：
   - 仓库主页：`https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0`
   - CC0 许可证原文：`https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/LICENSE.txt`
   - 导出过滤规则：`https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/.gitattributes`
   - 墙体与地板原始顶点文件：`https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/main/addons/kaykit_dungeon_remastered/Assets/obj/wall.obj` / `floor_tile_large.obj` / `banner_blue.mtl`
3. `KayKit-Character-Pack-Adventures-1.0` 仓库、递归目录树与 `.gitattributes`：
   - 仓库主页：`https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0`
   - 导出过滤规则：`https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/main/.gitattributes`
4. `KayKit-Prototype-Bits-1.0` 官方 glTF 材质与包围盒定义（`Cube_Prototype_Large_A.gltf`）：`https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Prototype-Bits-1.0/main/addons/kaykit_prototype_bits/Assets/gltf/Cube_Prototype_Large_A.gltf`
5. `KayKit-Medieval-Hexagon-Pack-1.0` 仓库与 `.gitattributes`：`https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0`

### 一手官方产品主页、更新日志与创作者动态（itch.io / 官网 / Unity / Patreon / YouTube）
6. Kay Lousberg 官方网站资产总览：`https://kaylousberg.com/game-assets` 及神秘角色图鉴：`https://kaylousberg.com/patreon-characters/series-5`
7. Kay Lousberg itch.io 官方商店全集页：`https://kaylousberg.itch.io/`
8. `The Complete KayKit Collection (v8)` 买断全集主页与 Devlog（v2~v8）：`https://kaylousberg.itch.io/kaykit-complete` / `https://kaylousberg.itch.io/kaykit-complete/devlog`
9. `KayKit - Character Pack : Adventurers (2.0)` 官方页：`https://kaylousberg.itch.io/kaykit-adventurers`
10. `KayKit - Character Animations (1.1)`（161 人形动画免费包）官方页：`https://kaylousberg.itch.io/kaykit-character-animations`
11. `KayKit - Dungeon Pack (1.1)`（原 Dungeon Remastered）更新日志页：`https://kaylousberg.itch.io/kaykit-dungeon-remastered`
12. 其他官方主力包与合集页：[`Forest Nature Pack`](https://kaylousberg.itch.io/kaykit-forest)、[`Medieval Hexagon Pack`](https://kaylousberg.itch.io/kaykit-medieval-hexagon)、[`Platformer Pack`](https://kaylousberg.itch.io/kaykit-platformer)、[`Board Game Bits`](https://kaylousberg.itch.io/board-game-bits)、[`Resource Bits`](https://kaylousberg.itch.io/resource-bits)、[`RPG Tools Bits`](https://kaylousberg.itch.io/rpg-tools-bits)、[`Fantasy Weapons Bits`](https://kaylousberg.itch.io/fantasy-weapons-bits)、[`Block Bits`](https://kaylousberg.itch.io/block-bits)、[`Bits Bundle 1`](https://kaylousberg.itch.io/bits-bundle-1)、[`Bits Bundle 2`](https://kaylousberg.itch.io/bits-bundle-2)
13. Kay Lousberg 官方 Godot 角色与模块化换装深度教程视频（YouTube）：`https://www.youtube.com/watch?v=4p7QaOd8SHE`
14. Kay Lousberg Patreon 官方近况综述（2025-11 / 2025-12 / 2023-08）：`https://www.patreon.com/kaylousberg/posts/kaykit-updates-145966441` / `https://www.patreon.com/kaylousberg/posts/kaykit-updates-143242755` / `https://www.patreon.com/kaylousberg/posts/updates-what-im-87377024`
15. Godot Asset Library 官方收录条目（例：Adventurers #2129）：`https://godotengine.org/asset-library/asset/2129`
16. Unity Asset Store `KayKit - Free Sample Pack (for Unity)`（SRP 兼容性与 EULA 条款）：`https://assetstore.unity.com/packages/3d/environments/kaykit-free-sample-pack-for-unity-290681`

### 社区工程实证、引擎文档与中文开发者实践（交叉验证源）
17. GitHub 全站 `KayKit` 仓库检索 API：`https://api.github.com/search/repositories?q=KayKit&sort=stars&per_page=15`
18. Kenney 官方 KayKit 六边形地形生成示例：`https://github.com/KenneyNL/KayKit-Hexagons`
19. SketchpunkLabs Three.js KayKit 角色动画轨道清洗与网格场景实战：`https://github.com/sketchpunklabs/kaykit_char` / `https://github.com/sketchpunklabs/kaykit_halloween`
20. AI Coding (Claude) 实测 KayKit GLB 包围盒清单工程（`oathbrand` `KIT.md`）：`https://github.com/skeletont638-code/oathbrand/commit/dc74a6f52d03ac0284954ad8f6c04701307f84d9`
21. 声明式 Three.js 六边形世界框架（内置 KayKit CLI Bootstrap）：`https://github.com/jbcom/declarative-hex-worlds`
22. LayaAir 3.0 官方 3D 模型与骨骼蒙皮动画导入文档：`https://layaair.com/3.0/doc/3D/useModel/readme.html`
23. Cinevva《最佳免费游戏 3D 模型网站与骨骼绑定角色模型指南（2026 中文版）》：`https://app.cinevva.com/zh-CN/guides/free-3d-model-sites` / `https://app.cinevva.com/zh-CN/guides/free-rigged-3d-character-models`
24. 国内 AI 协作 + Three.js + KayKit 3D 动作剧情试玩版《潮生渡·两岸》说明页：`https://mbd.pub/o/bread/YZaWkptuaQ==`
