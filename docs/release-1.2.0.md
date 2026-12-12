# LAN-Wake 1.2.0 发布与升级说明

## 版本内容

- 新增独立「定时任务」数据模型（`config schedule`），一台设备可配置多条任务。
- 支持仅执行一次、每天、周一至周五、周末、自定义星期，支持生效日期区间。
- 单条 cron 心跳 `* * * * * /usr/libexec/lan-wake-scheduler tick`，由调度器按 UCI 配置判定到期，避免每次保存整段重写 crontab。
- 支持设备在线跳过、失败重试、唤醒后 ping 验证、补跑窗口（默认 30 分钟）、执行记录（默认保留 50 条）。
- 设备页新增定时任务徽标与「下次唤醒」，设备编辑弹窗改为跳转「定时任务」统一管理。
- 旧版每设备 `schedule_enabled/schedule_time/schedule_repeat/schedule_days` 自动迁移为独立任务，原字段清空。
- 修复构建脚本：`.ipk` 恢复为 OpenWrt opkg 可识别的 gzip tar 包格式（`./debian-binary` + `./data.tar.gz` + `./control.tar.gz`）。
- 许可证元数据统一为 GPL-3.0，与仓库 `LICENSE` 一致。
- r8：定时任务中心界面与高保真原型对齐，修复 LuCI 主题覆盖标题字号与按钮样式的问题，统计卡、工具栏、分组头、任务行和关于区样式统一。
- r9：在线检测增加 ARP/MAC 校验，修复 IP 被其他设备占用时误判在线；定时任务跳过逻辑同步使用该判定，页面首次加载主动刷新状态。
- r10：新增「执行日志」页面，集中展示 cron/调度状态、任务执行摘要与全部日志，支持级别筛选、搜索和刷新，便于排查定时未触发问题。

## 安装包

`dist/luci-app-lan-wake_1.2.0-r10_all.ipk`

校验：

```sh
sha256sum luci-app-lan-wake_1.2.0-r10_all.ipk
```

发布包由 GitHub Actions 使用 OpenWrt SDK 构建，具体哈希以 Release 附件 `SHA256SUMS` 为准。

## 升级步骤（保留配置）

```sh
# 1. 备份配置
cp /etc/config/lan_wake /tmp/lan_wake.bak.$(date +%s)

# 2. 上传 ipk 到路由器 /tmp 后安装（覆盖升级）
opkg install /tmp/luci-app-lan-wake_1.2.0-r10_all.ipk

# 已安装同版本、需要强制重装时
opkg install --force-reinstall /tmp/luci-app-lan-wake_1.2.0-r10_all.ipk

# 3. 重启相关服务并清 LuCI 缓存
/etc/init.d/rpcd restart
/etc/init.d/cron reload || /etc/init.d/cron restart
rm -f /tmp/luci-indexcache

# 4. 验证接口与心跳
ubus call lan-wake list_schedules
crontab -l | grep lan-wake-scheduler
```

浏览器请强制刷新（Ctrl+F5），确保加载新的 `lan-wake.js`。

升级后首次打开「定时任务」页，旧版每设备定时配置会自动迁移；也可以手动执行：

```sh
/etc/uci-defaults/91_lan_wake_schedule_migrate
```

## 回滚

```sh
# 记录当前版本，便于回退
opkg list-installed | grep luci-app-lan-wake

# 方式一：直接安装旧版 ipk（opkg 允许降级时）
opkg install --force-downgrade /tmp/luci-app-lan-wake_1.1.1-1_all.ipk

# 方式二：卸载后安装旧版（conffiles 会保留 /etc/config/lan_wake）
opkg remove luci-app-lan-wake
opkg install /tmp/luci-app-lan-wake_1.1.1-1_all.ipk
```

如迁移后需要恢复旧字段，可从第 1 步的备份恢复：

```sh
cp /tmp/lan_wake.bak.<时间戳> /etc/config/lan_wake
uci commit lan_wake
/etc/init.d/rpcd restart
```

回滚后可删除 1.2.0 新增文件与 cron 段：

```sh
rm -f /usr/libexec/lan-wake-scheduler /etc/uci-defaults/91_lan_wake_schedule_migrate
sed -i '/# lan-wake scheduler begin/,/# lan-wake scheduler end/d' /etc/crontabs/root
/etc/init.d/cron reload
```

## 验证清单

- `ubus call lan-wake list_schedules` 返回 `success: true`。
- `crontab -l` 只有一条 `lan-wake-scheduler tick`。
- 新建一条 2 分钟后执行的任务，「立即执行」后状态变为「唤醒中」，设备上线后变为「上次成功」。
- 「执行记录」能读到 `/tmp/lan-wake/schedule.log` 的对应记录。
- 重启路由器后任务仍存在，错过时间且在补跑窗口内会补执行一次。

## 已知限制

- 调度精度为 1 分钟；路由器时间需正确（NTP 同步）。
- 在线判断与结果验证依赖设备配置的 IP 能被 ping 通；未配置 IP 时只发送唤醒包，无法验证。
- 唤醒成功不等于系统已就绪，验证只代表网络可达。
- 本次无 OpenWrt 真机/QEMU 运行验证，发布前仅完成 shell 语法、JS 语法与 ipk 结构校验。












