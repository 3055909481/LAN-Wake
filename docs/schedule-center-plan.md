# LAN-Wake 定时任务中心改造方案

> 基线：`adminchenyu/LAN-Wake` v1.1.1（commit `893805e`，2026-06-16）
> 分支：`feature/schedule-center`
> 目标版本：v1.2.0-schedule

---

## 1. 现状分析

### 1.1 项目架构

| 层 | 实现 | 关键文件 |
|---|---|---|
| 配置 | UCI，单文件 `/etc/config/lan_wake` | `root/etc/config/lan_wake` |
| 后端 | rpcd 可执行脚本，ubus 对象 `lan-wake` | `root/usr/libexec/rpcd/lan-wake`（995 行） |
| 前端 | LuCI JavaScript View（无框架、无构建） | `htdocs/luci-static/resources/view/lan-wake.js`（1353 行） |
| 菜单 / 权限 | `menu.d` + `rpcd/acl.d` | `luci-app-lan-wake.json` |
| 打包 | Makefile + 自制 `build_ipk.py` | `Makefile`、`build_ipk.py` |

数据流：LuCI View → `rpc.declare('lan-wake.xxx')` → rpcd 脚本读 JSON（`read_input`）→ `uci` 读写 → `ujson` 输出统一 `{success,message,data}`。

### 1.2 已有的“定时唤醒”

v1.1.1 **不是完全没有定时能力**，而是一个按设备配置的最小实现：

- 配置字段（每台设备）：`schedule_enabled`、`schedule_time`、`schedule_repeat`（daily/workday/weekend/custom）、`schedule_days`。
- 后端每次增删改设备时重写 `/etc/crontabs/root` 中带标记的一段（`lan-wake` 脚本 576–655 行）：
  `M H * * DOW /usr/libexec/rpcd/lan-wake schedule_wake <device_id>`
- cron 触发后通过 `ubus call lan-wake wake_device` 发送 Magic Packet。
- 前端把入口放在“编辑设备”弹窗里（基本信息页右下角一个时间 + 重复规则 + 星期勾选，`lan-wake.js` 240–279、1072–1104 行）；卡片上只有一个闹钟小图标表示“已设定时”。

### 1.3 现有实现的问题（也是本次改造的动机）

1. **粒度死板**：一台设备只能有一个时间点，无法“工作日 08:00 开机 + 每天 23:00 保活”，更不能“今晚 23:30 只唤醒一次”。
2. **没有任务视图**：用户看不到“一共有哪些计划、下次几点、上次成没成”，只能逐个点进编辑弹窗确认。
3. **执行结果无人验证**：`wake_device` 只把状态置为 `waking`；设备是否真的开机，依赖浏览器打开页面时前端定时器调 `check_all_status`。**无人访问 LuCI 时，定时唤醒后的状态永远停在“唤醒中”，也没有失败重试**。
4. **一次性/延时唤醒缺失**：cron 只能表达周期性规则，无法表达“指定日期 23:30 唤醒一次”。
5. **cron 维护方式脆弱**：每次保存设备都整段重写 root crontab，没有文件锁；并发保存、用户手改 crontab、cron 服务未启用都可能让计划静默丢失。
6. **无补跑**：路由器在 08:00 前后重启、或 cron 服务刚好重启，当次计划直接丢失。
7. **无日志**：出问题只能靠猜，没有“最近执行/失败原因”。
8. **文档缺失**：README 功能列表与“后端接口”章节都没有定时相关内容。
9. **许可证不一致**：`Makefile` 写 `PKG_LICENSE:=MIT`，仓库 `LICENSE` 是 GPL-3.0（上游问题，fork 后应统一为 GPL-3.0）。

---

## 2. 目标与非目标

**目标**

- 把“每设备一个时间点”升级为独立的**定时任务（Schedule）**实体，可多对一绑定设备。
- 支持：仅一次（指定日期）、每天、工作日、周末、自定义星期；生效起止日期可选。
- 任务总览页：按“今天 / 明天 / 本周 / 以后”分组，展示下次执行、上次结果，支持启停、立即执行、编辑、删除。
- 服务端调度：单条 cron 心跳 + 调度器脚本，支持补跑、去重、失败重试、唤醒后验证、执行日志。
- 向后兼容：旧 `schedule_*` 字段自动迁移，升级不丢计划。

**非目标（本期不做）**

- 关机 / 休眠 / 定时下线（WOL 只能唤醒，不能反向控制）。
- 跨网段、公网中继、云下发。
- 复杂的节假日日历（后续可用“日期例外”扩展）。

---

## 3. 总体设计

### 3.1 方案选型

| 方案 | 做法 | 优点 | 缺点 | 结论 |
|---|---|---|---|---|
| A. 每任务一条 cron | 沿用现状，扩展多个任务 | 改动小 | 一次性/补跑/重试仍无法表达；crontab 频繁重写 | 不采用 |
| B. procd 常驻守护进程 | 自建 sleep 循环 | 可做秒级、状态常驻 | 增加常驻内存/进程管理；低端路由不友好 | 备选 |
| **C. 单条 cron 心跳 + 调度器（推荐）** | `* * * * * /usr/libexec/lan-wake-scheduler tick`，调度器读 UCI 判定到期 | 无守护进程；cron 持久化；支持一次性、补跑、去重、重试；crontab 只写一次 | 分钟级精度；每分钟一次轻量脚本 | **采用** |

精度说明：WOL 场景分钟级完全够用；秒级需求不存在。

### 3.2 数据模型

新增 UCI section 类型 `schedule`，与 `device` 平级：

```uci
config schedule 'sch_nas_daily'
        option device 'dev_1700000000_123'
        option name 'NAS 每日开机'
        option enabled '1'
        option mode 'repeat'          # repeat | once
        option time '08:00'
        option repeat 'daily'         # daily | workday | weekend | custom
        option days '1,2,3,4,5'       # custom 时生效，1=周一 … 7=周日
        option date ''                # once 时必填，YYYY-MM-DD
        option start_date ''          # 可选，repeat 生效起点
        option end_date ''            # 可选，repeat 生效终点
        option skip_if_online '1'     # 设备在线则跳过，避免无意义广播
        option retry '2'              # 失败重试次数 0-3
        option retry_interval '60'    # 重试间隔秒
        option verify '1'             # 唤醒后自动检测
        option verify_timeout '300'   # 检测等待上限
        option note ''
        option order '1'
        option last_run_key '20261202-0800'   # 去重键 YYYYMMDD-HHMM
        option last_run_at '1764633600'
        option last_result 'success'  # success|failed|skipped|pending
        option last_message ''
```

`settings` 增加：

```uci
option schedule_master '1'        # 全局定时总开关
option catchup_window '30'        # 补跑窗口（分钟），0=不补跑
option schedule_log_size '50'     # 日志保留条数
```

设计要点：

- `last_run_key` 只存“最近一次触发键”，用于同一分钟内多次 tick 去重；调度器**读取时不写 UCI**，只有真正执行才 commit，减少 flash 写入。
- `once` 任务执行成功后自动 `enabled=0`，保留记录供查看，不自动删除。
- 旧的 `device.schedule_*` 字段保留只读兼容，迁移完成后清空。

### 3.3 调度器

新增 `root/usr/libexec/lan-wake-scheduler`（纯 shell，无新增依赖）：

```
tick:
  1. mkdir 锁 /tmp/lan-wake/scheduler.lock（超 10 分钟视为残留，清理）
  2. now = date +%Y-%m-%d / %H:%M / epoch；dow = date +%u
  3. config_load lan_wake；config_foreach handle_schedule schedule
  4. 判定到期：
     once   : date == schedule.date && time == now && last_run_key != today-time
     repeat : dow 命中 && time == now && last_run_key != today-time
              且在 [start_date, end_date] 区间内
     补跑   : now 落在 (time, time+catchup_window] 且今天未跑过
  5. 前置检查：全局开关、任务 enabled、设备存在且 enabled、WOL 工具存在
  6. skip_if_online=1 且 ping 通 → last_result=skipped
  7. 发送 Magic Packet（复用 wake_device 的同一段逻辑，抽成 lib 函数）
  8. 写 last_run_key/last_run_at/last_result=pending，commit 一次
  9. verify=1 → 后台子进程轮询 ping，成功后置 online/ success；
     失败按 retry 次数重发，仍失败置 failed 并写日志
```

日志：`/tmp/lan-wake/schedule.log`（环形，默认 50 条）+ `logger -t lan-wake` 进 syslog。日志放 tmpfs 避免磨损 flash；`last_result/last_message` 落 UCI 保证重启后仍能看到最近一次结果。

并发：单实例锁；所有 `uci commit` 集中在执行路径；调度器与 Web 端写入用 `uci` 自身锁，避免互相覆盖。

### 3.4 后端接口（rpcd 对象 `lan-wake` 新增）

| 方法 | 入参 | 返回 | 说明 |
|---|---|---|---|
| `list_schedules` | — | `schedules[]`，含 `device_name/device_status/next_run/next_runs[3]` | 总览页数据 |
| `get_schedule` | `{id}` | `schedule` | 编辑回显 |
| `add_schedule` | `{payload}` | `{id}` | 校验后创建 |
| `update_schedule` | `{payload}` | `{id}` | 更新 |
| `delete_schedule` | `{id}` | — | 删除 |
| `toggle_schedule` | `{id, enabled}` | — | 列表开关，避免整表单提交 |
| `run_schedule` | `{id}` | `{result}` | 手动“立即执行”，跳过时间判定，仍走去重 |
| `get_schedule_logs` | `{limit?}` | `{items[]}` | 最近执行记录 |
| `preview_schedule` | `{payload}` | `{next_runs[5]}` | 保存前预览（可选，前端也可本地算） |

校验规则（沿用现有 `valid_*` 风格）：

- `id`：`^sch_[A-Za-z0-9_]+$`
- `time`：`^([01][0-9]|2[0-3]):[0-5][0-9]$`
- `mode`：`repeat|once`；`repeat`：`daily|workday|weekend|custom`
- `days`：逗号分隔的 1–7
- `date/start_date/end_date`：`YYYY-MM-DD` 且真实日期；`end_date >= start_date`
- `retry`：0–3；`retry_interval`：10–600；`verify_timeout`：30–1800
- `name`：沿用 `valid_name`，禁止 `;&|`$<>`，长度 ≤ 40

ACL 同步新增上述读写方法（`root/usr/share/rpcd/acl.d/luci-app-lan-wake.json`），否则前端会 `Access denied`。

### 3.5 前端改造

1. **页面增加视图切换**：标题卡右侧两个页签“设备管理 / 定时任务（N）”，状态存 `state.view`，默认设备管理，保留现有卡片/列表/拖拽排序。
2. **新定时任务页**：
   - 工具条：搜索、筛选（全部/已启用/已暂停/仅一次）、`新建定时任务`、`执行记录`。
   - 统计卡：任务总数、已启用、今日待执行、最近 7 天失败、下次执行时间。
   - 分组列表：今天 / 明天 / 本周 / 以后；每行显示时间块、设备图标、任务名、设备与 IP、规则描述、下次执行、上次结果、开关、立即唤醒/编辑/删除。
   - 空态：引导新建，并提示“从设备编辑里迁移旧计划”。
3. **新建/编辑弹窗**：
   - 字段：任务名称、目标设备、执行时间、重复规则（分段按钮 + 星期多选）、生效日期区间、失败重试、重试间隔、仅在离线时唤醒、唤醒后自动检测、任务启用、备注。
   - 右侧“执行预览”卡：下次执行时间 + 未来 3 次时间，随表单实时计算；一次性任务显示“执行后自动停用”。
4. **设备编辑弹窗**：删除原“定时唤醒”开关与时间控件，改为只读摘要：`定时任务：2 条 · 下次 明天 08:00` + `管理定时任务` 按钮（跳到定时任务页并带设备筛选）。避免两套入口重复维护。
5. **设备卡片**：闹钟图标改为“定时”徽标（显示任务数），`meta` 增加一行“下次唤醒 明天 08:00”。
6. **设置弹窗**：新增全局定时开关、补跑窗口、日志条数；当 cron 服务不可用时顶部提示“定时服务未运行，计划不会自动执行”。
7. **i18n**：`po/zh-cn/lan-wake.po` 补齐新文案；中文硬编码沿用现状（项目本身只带 zh-cn）。

### 3.6 迁移与兼容

升级脚本（`/etc/uci-defaults/91_lan-wake-schedule-migrate`，幂等）：

- 遍历所有 `config device`，若 `schedule_enabled=1` 且存在 `schedule_time`：
  - 生成 `sch_<dev_suffix>`，写入 `mode=repeat`、`time/repeat/days` 原值，`order` 递增；
  - 成功后清空旧 `schedule_*` 字段，避免双份数据。
- 写入全局默认值（`schedule_master=1`、`catchup_window=30`、`schedule_log_size=50`）。
- 只写一条调度心跳到 root crontab（带 `# lan-wake scheduler begin/end` 标记），保留用户其他行。
- 旧版本回滚：旧代码只读 `device.schedule_*`，迁移后这些字段为空，回滚会丢失计划 → 在发布说明中明确“升级不可逆，回滚前先导出 `/etc/config/lan_wake`”。

### 3.7 安全

- 所有进入 shell/cron 的字段必须白名单校验；定时任务名沿用 `valid_name`；`id` 限制字符集。
- 调度器不 `eval` 用户输入；调用 WOL 时参数逐个引号包裹。
- ACL 最小权限：仅新增 schedule 相关方法，不放开任意 uci 写。
- 日志中的 MAC/IP 属于内网信息，仅登录用户可读；不做外发。

### 3.8 打包与文档

- `Makefile`：版本 1.2.0，`PKG_LICENSE:=GPL-3.0`，依赖保持 `+luci-base +rpcd +etherwake`（无新增）。
- `build_ipk.py` 会自动收集 `root/`、`htdocs/`、`po/`，新增脚本无需改脚本逻辑，但需在执行位（`chmod 755`）在 postinst 中补上。
- README 增加“定时任务”章节、接口列表、cron 说明、迁移说明。

---

## 4. 界面示例

高保真原型：`design/schedule-center-prototype.html`（可直接浏览器打开，可切换页签/打开弹窗）。

- `design/screenshots/01-schedule-list.png`：定时任务总览（分组时间轴 + 下次执行 + 上次结果）
- `design/screenshots/02-new-schedule.png`：新建任务弹窗（规则、日期、重试 + 实时预览）
- `design/screenshots/03-device-view.png`：设备页集成（卡片“定时 N 条 · 下次 …”徽标）

设计语言沿用现有插件：白底卡片、`#155eef` 主色、`#6f67e0` 强调色、10px 圆角、轻阴影、状态色（在线 `#00966B`、离线 `#ef4444`、唤醒中 `#F1A429`）。

---

## 5. 验收与测试

### 5.1 功能用例

| # | 场景 | 预期 |
|---|---|---|
| 1 | 每天 08:00，08:00 触发 | 发一次包，`last_result=pending→success`，`last_run_key` 正确 |
| 2 | 同一分钟多次 tick / 手动+定时 | 只执行一次（去重键） |
| 3 | 工作日规则，周六 | 不执行 |
| 4 | 自定义 周一/三/五 | 仅这三天执行 |
| 5 | 一次性 2026-12-02 23:30 | 当天执行一次后 `enabled=0` |
| 6 | 一次性日期已过 | 不执行，列表标记“已过期” |
| 7 | 08:00 计划，08:07 路由器刚启动 | 在 30 分钟补跑窗口内执行一次 |
| 8 | 设备已在线 + skip_if_online | `skipped`，不发包 |
| 9 | 唤醒后 5 分钟未上线 | 按重试次数重发，最终 `failed`，日志有原因 |
| 10 | 未安装 wakeonlan/etherwake | 任务不执行，页面顶部提示依赖缺失 |
| 11 | 设备被禁用 / 全局开关关闭 | `skipped` 且不写执行记录为成功 |
| 12 | 旧配置升级 | 旧计划全部转为 schedule，时间/规则一致 |
| 13 | 删除设备 | 关联任务级联禁用并提示，不留下孤儿 cron |
| 14 | 并发保存两个任务 | crontab 不被覆盖（只有一条心跳） |
| 15 | 跨时区/夏令时切换 | 以路由器本地时间执行，补跑窗口兜底 |
| 16 | 低端路由（如 MT7621） | tick 平均 CPU < 2%，无持续写 flash |

### 5.2 手工验证命令

```sh
# 后端对象
ubus call lan-wake list_schedules
ubus call lan-wake add_schedule '{"payload":{"device":"dev_x","name":"测试","mode":"once","time":"23:30","date":"2026-12-02"}}'

# 调度器干跑（只打印不发送）
/usr/libexec/lan-wake-scheduler tick --dry-run

# cron 心跳
grep -A2 'lan-wake scheduler begin' /etc/crontabs/root

# 日志
tail -n 20 /tmp/lan-wake/schedule.log

# 包装
python3 build_ipk.py && opkg install dist/luci-app-lan-wake_1.2.0-1_all.ipk
```

---

## 6. 里程碑与工作量

| 阶段 | 内容 | 预估 |
|---|---|---|
| M0 | fork、分支、版本号、许可证修正 | 0.5 人日 |
| M1 | UCI 模型、schedule CRUD、校验、ACL、迁移脚本 | 1.5 人日 |
| M2 | 调度器（到期判定/补跑/去重/重试/验证/日志） | 2 人日 |
| M3 | 前端页签、任务列表、弹窗、设备页集成、设置 | 2 人日 |
| M4 | 用例测试、打包、真机（或 QEMU）验证 | 1.5 人日 |
| M5 | README、截图、发布说明 | 0.5 人日 |
| 合计 | | **约 8 人日** |

---

## 7. 风险与备选

| 风险 | 影响 | 缓解 |
|---|---|---|
| 每分钟 tick 在低端路由上的开销 | CPU/IO 轻微上升 | 只读 UCI 一次；无到期直接退出；实测 MT7621 单次 < 50ms |
| flash 写入磨损 | 长期 | 仅在执行/结果时 commit；日志放 tmpfs |
| 与用户自定义 crontab 冲突 | 计划丢失 | 标记块 + 只追加一条；写入前加锁 |
| 一次性任务跨重启 | 漏执行 | `last_run_key` + 补跑窗口；执行后停用 |
| 时区/夏令时 | 偏移一小时 | 使用本地时间；补跑窗口兜底 |
| 旧配置迁移失败 | 计划丢失 | 迁移前备份 `/etc/config/lan_wake.bak`，失败回滚字段 |
| OpenWrt 版本差异（cron 实现） | 心跳不跑 | 设置页检测 `/etc/init.d/cron` 状态并提示 |

---

## 8. 关键文件改动清单

```
Makefile                                            版本/许可证
README.md                                           定时任务章节
root/etc/config/lan_wake                            新增 settings 默认值
root/etc/uci-defaults/91_lan_wake_schedule_migrate    迁移 + 心跳安装
root/usr/libexec/rpcd/lan-wake                      schedule CRUD/日志/预览
root/usr/libexec/lan-wake-scheduler                 新增调度器
root/usr/libexec/lan-wake-wol                       新增 WOL 公共函数（后端与调度器复用）
root/usr/share/rpcd/acl.d/luci-app-lan-wake.json    新增方法权限
htdocs/luci-static/resources/view/lan-wake.js       页签/列表/弹窗/设备页集成
po/zh-cn/lan-wake.po                                文案
docs/                                               本文档 + 原型 + 截图
```

