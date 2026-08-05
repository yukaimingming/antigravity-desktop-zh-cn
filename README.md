# Antigravity Desktop Agent 中文汉化补丁

一个用于 **Antigravity Desktop Agent**（Google 出品的桌面 Agent 应用，非 Antigravity IDE）的中文界面汉化补丁。

Windows 双击 `install.bat` 即可安装中文界面；双击 `uninstall.bat` 一键还原。安装时会自动备份原始 `app.asar`，卸载时从备份恢复。

Antigravity Desktop Agent 的主界面由 `language_server.exe` 在本地端口动态提供，界面文案硬编码为英文且无内置 i18n。本项目通过修改 Electron 外壳（`app.asar`）+ 注入显示层翻译的方式实现汉化，**只改界面文本，不触碰账号、数据、模型路由或请求内容**。

**遇到问题请到 Issues 反馈。**

## 界面截图

![Antigravity Desktop Agent 中文主界面截图](docs/images/antigravity-desktop-zh-cn-home.png) ![Antigravity Desktop Agent 中文设置界面截图](docs/images/antigravity-desktop-zh-cn-settings.png)

## 功能特点

- 一键安装 / 卸载 Antigravity Desktop Agent 中文界面资源，支持 Windows。
- 原生界面汉化：应用菜单（新建窗口 / 文档 / 检查更新）、托盘菜单（Agent 计数 / 打开 / 退出）、退出确认与错误对话框、启动加载画面等。
- Web UI 汉化：注入翻译层，对 DOM 文本节点与常用属性（placeholder / title / aria-label 等）做整段精确匹配翻译，并通过 MutationObserver 覆盖 SPA 动态渲染的内容。
- 只翻译界面文案：输入框、代码块、消息内容区自动跳过，**聊天记录、代码、对话标题等用户内容保持原样**。
- 翻译词典独立存放在 `%APPDATA%\Antigravity\zh-cn\ui-zh-cn.js`，新增词条后重启应用即生效，无需重新打补丁。
- 安装前自动备份原始 `app.asar` 到 `app.asar.zhcn-backup`，卸载时完整还原。
- **可选：升级自动修复**——运行 `enable-autorepair.bat` 一次性注册计划任务（登录时 + 每 3 分钟检测，全程静默无窗口），应用升级后自动重新打补丁，无需重新注册或手动操作。
- 补丁引擎带锚点匹配与 JS 语法校验，版本升级后重新运行安装脚本即可；若新版代码结构变化会明确报错提示。

## 适用环境

- Windows（x64）
- 已安装 Antigravity Desktop Agent（本补丁基于 2.4.3 开发与测试）
- 需要 Node.js 18+（补丁工具依赖，首次运行会自动 `npm install`）

## 使用方式

1. 退出 Antigravity Desktop Agent。
2. 下载或克隆本项目。
3. 双击 `install.bat`，脚本会自动完成：定位安装目录 → 关闭正在运行的 Antigravity → 备份原始 `app.asar` → 打补丁并回打包 → 部署翻译层 → 校验补丁状态。
4. （推荐）双击 `enable-autorepair.bat` 注册升级自动修复：应用升级后会自动重新汉化，无需手动操作。
5. 重新启动 Antigravity Desktop Agent，即可看到中文界面。

如果需要还原英文原版，退出应用后双击 `uninstall.bat` 即可。取消升级自动修复可运行 `disable-autorepair.bat`。

> 说明：补丁仅修改本地 `resources\app.asar` 与用户目录下的翻译层文件，不影响账号、数据与功能。

## 文件说明

- `install.bat`：Windows 双击运行入口（安装）。
- `uninstall.bat`：Windows 双击运行入口（还原）。
- `enable-autorepair.bat` / `disable-autorepair.bat`：启用 / 停用"升级自动修复"计划任务。
- `scripts/install.ps1`：安装流程脚本（关闭进程 / 备份 / 调补丁引擎 / 部署翻译层 / 校验）。
- `scripts/uninstall.ps1`：还原流程脚本（从备份恢复 / 删除翻译层）。
- `scripts/patch.mjs`：补丁引擎（备份 / 解包 / 字符串替换 / JS 语法校验 / 回打包 / 校验状态），支持 `apply` / `restore` / `verify` 三个子命令。
- `scripts/autorepair.ps1`：自动修复脚本，由计划任务定时调用，检测到 app.asar 未汉化（升级所致）时自动重新打补丁，日志写入 `%APPDATA%\Antigravity\zh-cn\autorepair.log`。
- `scripts/enable_autorepair.ps1`：把修复工具链复制到 ASCII 路径（`%APPDATA%\Antigravity\zh-cn\autorepair\`）并注册计划任务。
- `resources/ui-zh-cn.js`：注入到页面中的翻译层（词典 `DICT` + 正则 `PATT` + MutationObserver）。

## 脚本会做什么

- 查找 Antigravity Desktop Agent 安装目录（默认 `%LOCALAPPDATA%\Programs\antigravity\resources`，也可用 `-ResourcesDir` 参数指定）。
- 修改前备份 `app.asar` 到同目录 `app.asar.zhcn-backup`。
- 解包 `app.asar`，对 `dist/*.js` 做 18 处原生界面文本替换：
  - `utils.js`：注入翻译层加载钩子（页面加载完成后自动读取并执行翻译层）。
  - `loadingOverlay.js`：启动加载画面 "Loading Antigravity" → "正在加载 Antigravity"。
  - `menu.js`：应用菜单 "New Window" / "Docs"。
  - `updater.js`：更新菜单与提示 "Check for Updates" / "No updates available" / "OK"。
  - `tray.js` / `main.js`：托盘 Agent 计数、打开 / 退出、退出确认对话框、错误对话框。
  - `ipcHandlers.js`：打开工作区对话框。
- 对改动后的 JS 做语法校验，通过后回打包为新的 `app.asar`。
- 把翻译层复制到 `%APPDATA%\Antigravity\zh-cn\ui-zh-cn.js`。
- 校验补丁状态并提示重启应用。

## 卸载 / 恢复

退出应用后双击 `uninstall.bat`：从备份还原 `app.asar` 并删除翻译层目录，完整恢复原始英文版本。

## 关于应用升级

Antigravity Desktop Agent 使用 electron-updater（NSIS 安装器）升级，升级时会整体替换安装目录，`app.asar` 补丁会被覆盖，界面恢复英文。解决方案：

1. **推荐：启用升级自动修复**（一次性操作）。运行 `enable-autorepair.bat` 注册计划任务，登录时 + 每 3 分钟检测一次：
   - **全程静默运行**：任务通过 wscript 启动（GUI 子系统进程），配合隐藏窗口参数，**不会弹出任何 cmd 窗口**，不影响游戏等全屏使用；
   - 已汉化 → 字节级快速预检命中即退出，几乎不占资源；
   - 检测到 app.asar 未汉化（升级所致）→ 自动重新打补丁并部署翻译层，若检测到应用正在运行会弹系统托盘通知提示重启；
   - 修复日志见 `%APPDATA%\Antigravity\zh-cn\autorepair.log`。
   - **无需在升级后重新注册**：任务独立于应用本体，升级不会影响它。
2. 未启用自动修复时，升级后手动重新运行 `install.bat` 即可。
3. 若新版代码结构变化导致补丁锚点不匹配，脚本会明确报错，请更新本项目后重试。

## 免责声明

本项目为非官方中文补丁，仅修改本机 Antigravity Desktop Agent 的本地资源文件。Antigravity 为 Google 的商标，本项目与 Google 无关。Antigravity Desktop Agent 更新后资源结构可能变化，若补丁失败，请先更新本项目或重新运行安装脚本。
