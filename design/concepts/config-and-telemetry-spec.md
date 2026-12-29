# 《打蚊子 / 守夜工作台》可调参配置清单与全链路数据打点规范（v1.0 定稿）

> **文档目的**：
> 1. **可调参验证**：把三趴文档里所有待试玩验证的机制与数值全部抽离为 `config.js` + 实时调参面板，方便策划随时改参数、立刻重开验证，无需改业务代码。
> 2. **全链路数据跟踪**：梳理用户在复杂操作分支下的完整路径，明确必采事件、字段与核心诊断指标（一期本地采集 + 面板实时看 + 一键导出 JSON/CSV；二期无缝映射抖音小游戏埋点 SDK）。

---

## 第一部分：可调参配置清单（`config.js` 参数字典）

> 所有参数均暴露在 `window.CONFIG` 中，每个参数附默认值、滑杆/勾选范围、步长及“它用来验证什么假设”。调参面板支持「修改即时生效 / 重开本关生效 / 一键恢复默认 / 复制配置 JSON」。

### 1. 棋盘、产料与全局防卡死参数
| 参数键名 | 中文标签 | 默认值 | 可调范围 / 步长 | 待验证假设 |
| :--- | :--- | :---: | :---: | :--- |
| `board.cols` | 棋盘总列数 | `5` | `3 ~ 6` (步长 1) | 5 列是否最适配竖屏单手操作 |
| `board.rows` | 棋盘行数 | `4` | `3 ~ 5` (步长 1) | 4 行空间压力是否“紧而不死” |
| `supply.autoInterval` | 自动产料间隔(秒) | `3.2` | `1.5 ~ 6.0` (0.1) | 新手节奏是否太慢无聊或太快爆格 |
| `supply.burstWeight` | 电拍产出权重 | `0.55` | `0.3 ~ 0.8` (0.05) | 爆发与控场比例是否容易凑对 |
| `guard.deadlockFreeThreshold` | 兜底触发空位数 | `2` | `1 ~ 3` (1) | 空位 ≤ N 且无对子时强制喂可合工具 |
| `guard.deadlockEnabled` | 全局防卡死开关 | `true` | `开 / 关` | 对比开/关兜底时的卡死率差异 |

### 2. 工具战力、攻速与寿命（PvZ 双轨制）
| 参数键名 | 中文标签 | 默认值 | 可调范围 / 步长 | 待验证假设 |
| :--- | :--- | :---: | :---: | :--- |
| `tool.lifeMode` | 工具寿命模式 | `'pvz_dual'` | `'pvz_dual' / 'permanent' / 'finite'` | 随时切 A/B/C 方案真机体感对比 |
| `tool.finiteUses` | 有限模式耐久次数 | `5` | `3 ~ 12` (1) | 仅当切到 `finite` 对比测试时生效 |
| `tool.burst.cd` | 电蚊拍冷却(秒) | `[1.6, 1.45, 1.25, 0.9]` | `0.5 ~ 3.0` (0.05) | T1~T4 自动攻击节拍是否解压 |
| `tool.burst.dmg` | 电蚊拍伤害 | `[10, 16, 22, 28]` | `4 ~ 50` (1) | 各阶打普通/快/厚皮蚊的击杀时间 |
| `tool.burst.t2Chain` | 二阶高压拍链击数 | `3` | `2 ~ 5` (1) | 二阶质变爽感是否足够明显 |
| `tool.control.cd` | 蚊香熏驱冷却(秒) | `[2.0, 1.8, 1.5, 1.2]` | `0.8 ~ 3.5` (0.1) | 减速覆盖率是否顺手 |
| `tool.control.slowMul` | 蚊香减速倍率 | `[0.45, 0.35, 0.30, 0.22]` | `0.15 ~ 0.7` (0.05) | 快蚊减速后是否足够好拦截 |
| `tool.control.vulnMul` | 熏电联动易伤倍率 | `1.35` | `1.0 ~ 2.0` (0.05) | 蚊香+电拍混搭收益是否明显 |

### 3. 合成脉冲与满阶过载大招
| 参数键名 | 中文标签 | 默认值 | 可调范围 / 步长 | 待验证假设 |
| :--- | :--- | :---: | :---: | :--- |
| `merge.pulseEnabled` | 合成瞬间脉冲开关 | `true` | `开 / 关` | 验证“合一次炸一片”对爽感的提升 |
| `merge.pulseDmg` | 合成脉冲伤害(按新阶) | `[0, 8, 14, 24]` | `0 ~ 40` (1) | 脉冲威力是否既爽又不至于无脑秒全屏 |
| `merge.t4OverloadSec` | 满阶过载持续(秒) | `12` | `6 ~ 20` (1) | 满阶狂打多久后清屏退场最爽 |
| `merge.t4FinisherDmg` | 满阶清屏终结伤害 | `60` | `20 ~ 120` (5) | 退场清屏是否带来高潮记忆 |

### 4. 蚊子属性与蚊巢参数
| 参数键名 | 中文标签 | 默认值 | 可调范围 / 步长 | 待验证假设 |
| :--- | :--- | :---: | :---: | :--- |
| `mos.speedScale` | 全局蚊速倍率 | `0.62` | `0.35 ~ 1.2` (0.05) | 整体压迫感与留给思考的窗口 |
| `mos.normal.hp / speed` | 家蚊血量 / 速度 | `10 / 48` | `4~30 / 25~90` | 关 1 轻松击杀线 |
| `mos.fast.hp / speed` | 花蚊血量 / 速度 | `8 / 84` | `4~20 / 55~130` | 关 2 逼出蚊香减速的阈值 |
| `mos.tank.hp / speed` | 厚皮大蚊血量 / 速度 | `36 / 30` | `18~80 / 15~55` | 关 5 逼出高阶电拍的阈值 |
| `nest.hp` | 基础蚊巢血量 | `15` | `5 ~ 35` (1) | 需要手拍几下最解压（默认 3 下） |
| `nest.handDmg` | 手拍单次伤害 | `5` | `2 ~ 10` (1) | 拍 3 下碎 vs 拍 5 下碎的手感对比 |
| `nest.breedTime` | 蚊巢繁衍倒计时(秒) | `12` | `6 ~ 25` (1) | 给玩家留多少反应时间 |
| `nest.breedLimit` | 单巢最大繁衍代数 | `1` | `0 ~ 2` (1) | 0=不繁衍（关 3），1=生一代（关 14+） |

### 5. 前 5 关逐关参数（支持直接改关表验证波浪心流）
| 关卡 | 可调字段 | 默认基线 |
| :--- | :--- | :--- |
| **关 1–5** | `activeCols`（开放列索引）、`quota`（蚊子总数）、`life`（防线血量）、`spawnInterval`（起止刷怪间隔）、`surgeAt`（狂潮触发进度）、`nestChance`（筑巢蚊比例）、`startTools`（开局预置工具） | 关 1：`[1,2,3]` / 12 只 / 10 血<br>关 2：`[0..4]` / 18 只 / 10 血<br>关 3：`[0..4]` / 22 只 / 10 血 + 筑巢<br>关 4：`[0..4]` / 26 只 / 12 血（缓冲）<br>关 5：`[0..4]` / 32 只 / 12 血 + 厚皮 + 70% 狂潮 |

### 6. 视听、调试与 10×3 进阶策略参数（已全部建入 `config.js`）
| 所属维度 | 已全量补齐的参数键 | 用途说明 |
| :--- | :--- | :--- |
| **策略组合预设（Preset）** | `default_mvp / fast_juicy / high_pressure_2cell / finite_durability / sandbox_advanced` | 顶部下拉一键切换策略流派做 A/B 对照，每套自动生成 `config_hash` |
| **要素 1 · 产料与体力** | `supply.mode` (`auto_only/auto_and_manual/manual_only`), `tier2DirectChance`, `staminaMax/Regen/cost*`, `waveFluctuationEnabled/richSpeedMul/leanSpeedMul` | 随时测试纯自动 vs 手动催产、充沛/紧张波动 |
| **要素 2 · 占位与脉冲** | `merge.maxTier` (`3/4`), `twoCellFromTier` (`99/3/2`), `pulseRangeMode` (`same_lane/three_lanes/full_screen`), `pulseSlowSec` | 随时测试 1 格 vs 2 格空间压迫、3 阶 vs 4 阶上限 |
| **要素 3/4 · 索敌/花露水/协同** | `tool.targetRule` (`nearest_line/lowest_hp/highest_hp`), `burst.t3SplashRatio`, `control.slowSec/lureEnabled`, `protect.*`, `synergy.dragSwapAllowed/moveResetCdRatio/smokeZapEnabled/neighborHaste*` | 随时测试索敌规则、换列冷却惩罚、花露水与邻格共鸣 |
| **要素 6/7 · 特殊蚊/狂潮/Boss** | `mos.zigzag.*`, `mos.split.*`, `mos.toxic.*`, `wave.surgeDurationSec/surgeSpawnSpeedMul`, `boss.*`, `bonusStage.*` | 覆盖全部特殊行为蚊、狂潮倍率与蚊后破绽 |
| **要素 8/9/10 · 封印/巢/天气** | `seal.unlockRule` (`kill_count/adjacent_merge`), `dust/web/iceThreshold`, `nest.biteOnFullDmg/dragSmash*/hardHp/spawnerIntervalSec`, `env.windMode/weather/humid*` | 覆盖统一封印 A/B 切换、硬壳/孵化巢、异形桌面与夜风/雷雨 |
| **视听手感与调试** | `feel.hitstopMs` (`40`), `feel.buzzNearRatio` (`0.70`), `feel.shakeScale` (`1.0`), `debug.unlockAllLevels` | 微调定帧、嗡嗡声触发距离与震屏强度 |

---

## 第二部分：全链路用户路径打点与核心指标体系（Telemetry Spec）

### 2.1 用户全路径分支地图与关键观测节点

```mermaid
flowchart LR
    S["进入游戏<br/>app_open"] --> L["开始关卡<br/>level_start"]
    L --> T["新手引导<br/>guide_step"]
    L --> P["局内行为分支"]
    P --> P1["二合升阶<br/>tool_merge"]
    P --> P2["拖拽换列<br/>tool_move"]
    P --> P3["手拍清巢<br/>nest_slap / clear"]
    P --> P4["漏怪扣血<br/>line_bite"]
    P --> P5["兜底触发<br/>guard_trigger"]
    P --> END{"单局终态"}
    END --> W["通关<br/>level_win"] --> NEXT["进下一关 / 重玩 / 退出"]
    END --> F["失败<br/>level_fail"] --> RETRY["重玩 / 回首页 / 退出"]
    END --> AB["中途重玩或退出<br/>level_abort"]
```

### 2.2 公共基础字段（每条埋点自动携带）
- `session_id`（单次打开会话 ID）、`run_id`（单局唯一 ID）、`ts_ms`（时间戳）、`level_id`（当前关卡 1~5）、`elapsed_sec`（本局已进行秒数）、`config_hash`（当前调参配置指纹，**方便对比不同参数版本的数据**）。

### 2.3 必采 14 个核心事件表

| 分类 | 事件名 | 触发时机 | 必带关键属性 | 用来诊断什么问题 |
| :--- | :--- | :--- | :--- | :--- |
| **漏斗** | `app_open` | 页面打开 | `viewport_w/h`, `is_returning` | 统计访问与回访 |
| | `level_start` | 进入某关 | `attempt_no`（本关第几次打）, `active_cols` | 计算每关进入人数与重开率 |
| | `level_win` | 过关结算 | `duration_sec`, `life_left`, `stars`, `effective_actions`, `merge_count`, `swap_count`, `nest_cleared`, `max_tier_reached`, `avg_vacancy_rate` | 校验 5 关波浪心流、单局时长、有效行动步数 |
| | `level_fail` | 生命归零 | `duration_sec`, `progress_pct`（打到第几只死的）, `last_bite_lane`, `last_bite_mos_type`, `nests_alive`, `vacancy_rate`, `effective_actions` | **核心诊断**：玩家是不是在“差 2 只就过”死掉？死于哪列哪种蚊？ |
| | `level_abort` | 中途点重玩/回首页/关页 | `reason` (`restart`/`home`/`unload`), `progress_pct`, `nests_alive`, `mos_alive` | **揪出隐形流失点**：在哪一秒、是不是卡在残巢才放弃？ |
| **引导** | `guide_step` | 引导提示出现/完成 | `guide_id` (`first_merge`/`first_slow`/`first_nest`), `action` (`show`/`done`), `cost_sec` | 校验新手是不是 3 秒看懂、有没有在引导处卡住 |
| **核心操作** | `tool_merge` | 二合成功 | `family`, `new_tier`, `col`, `pulse_kills`, `is_first_merge` | 采集**首次二合时间（目标 ≤15s）**与合成脉冲收益 |
| | `tool_move` | 拖拽换列或互换 | `family`, `tier`, `from_col`, `to_col`, `is_swap` | 看玩家有没有用“自由换列”策略，还是全程不动 |
| | `nest_event` | 筑巢/手拍/清巢 | `sub_type` (`spawn`/`slap`/`clear`), `col`, `slap_count`, `alive_sec` | 看蚊巢存在多久被拍掉、残局是否卡壳 |
| | `tool_overload` | 满阶过载清屏退场 | `family`, `finisher_kills`, `freed_cells` | 验证最高潮清屏的触发率与爽感 |
| **风险监控** | `line_bite` | 防线被叮扣血 | `lane`, `mos_type`, `dmg`, `life_after` | 定位哪条轨道、哪种蚊子最容易漏 |
| | `residual_nest_wait` | 蚊子清零但剩蚊巢时触发 | `nests_left`, `wait_sec`（直到拍完或退出耗时） | 专门监控“打完怪不知道清巢”卡点是否根治 |
| | `guard_trigger` | 全局防卡死兜底生效 | `free_cells`, `board_snapshot` | 监控兜底频率（太频繁说明产料权重需调优） |
| **心跳采样** | `board_sample` | 每 10 秒采样一次 | `free_cells`, `vacancy_rate`, `mos_count`, `nest_count`, `tool_tiers` | 画出整局**空位率曲线**（验证中段 25%~35% 理想区间） |

### 2.4 本地测试期的 6 个核心看板指标（直接汇总在内置调试面板）
1. **首局完成率 & 关 1–5 逐关通过率 / 平均重开次数**（检验 5 关波浪心流是否成立）；
2. **有效行动步数（`effective_actions` = 合成 + 换列 + 拍巢次数）**：直接落实田野老师“有效行动步数采样”，监控关与关之间是否平滑递进、绝不陡增；
3. **首次二合耗时（秒） & 单局平均时长（秒）**（目标：首合 ≤ 15s，单局 45s~150s）；
4. **中段平均空位率**（目标 25%~35%，过高太水、过低太憋屈）；
5. **失败进度分布（`progress_pct`）**：验证第 5 关失败是否集中在 75%~95%（“难受但不绝望”的黄金受挫区间）；
6. **残局拍巢等待时长 & 兜底触发次数**：验证是否彻底消灭假死与硬卡死。
