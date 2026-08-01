#!/usr/bin/env node
/**
 * Antigravity Desktop Agent 汉化补丁核心引擎
 *
 * 用法:
 *   node patch.mjs apply    <resourcesDir> [asarPath]   应用汉化补丁
 *   node patch.mjs restore  <resourcesDir> [asarPath]   还原原始 app.asar
 *   node patch.mjs verify   <resourcesDir> [asarPath]   校验汉化是否已应用
 *
 * <resourcesDir> 为安装目录下的 resources 文件夹，
 * 例如 C:\Users\<user>\AppData\Local\Programs\antigravity\resources
 */
import asar from '@electron/asar';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKUP_NAME = 'app.asar.zhcn-backup';
const MARKER = '// ===== [zh-cn]';
const MARKER2 = '[zh-cn] Antigravity 汉化补丁';

// ---------------------------------------------------------------------------
// 原生界面字符串替换（编译后的 dist/*.js）
// ---------------------------------------------------------------------------
const REPLACEMENTS = [
  // ---- dist/utils.js: 注入翻译层 ----
  {
    file: 'dist/utils.js',
    from: '    void win.loadURL(url);\n    return win;',
    to: `    void win.loadURL(url);
    // ===== [zh-cn] 汉化补丁：加载翻译层（词典文件位于 userData/zh-cn/ui-zh-cn.js） =====
    try {
        var _zhcnFile = path_1.default.join(electron_1.app.getPath('userData'), 'zh-cn', 'ui-zh-cn.js');
        if (fs.existsSync(_zhcnFile)) {
            var _zhcnCode = fs.readFileSync(_zhcnFile, 'utf-8');
            var _zhcnInject = function () {
                win.webContents.executeJavaScript(_zhcnCode, true).catch(function () { });
            };
            win.webContents.on('did-finish-load', _zhcnInject);
            win.webContents.on('did-navigate', _zhcnInject);
        }
    }
    catch (_zhcnErr) { }
    return win;`,
  },
  // ---- dist/loadingOverlay.js: 启动加载画面 ----
  { file: 'dist/loadingOverlay.js', from: 'Loading Antigravity', to: '正在加载 Antigravity' },
  // ---- dist/menu.js: 应用菜单新增项 ----
  { file: 'dist/menu.js', from: "label: 'New Window',", to: "label: '新建窗口'," },
  { file: 'dist/menu.js', from: "label: 'Docs',", to: "label: '文档'," },
  // ---- dist/updater.js: 更新菜单与提示 ----
  { file: 'dist/updater.js', from: 'MenuUpdateStep["CheckForUpdates"] = "Check for Updates";', to: 'MenuUpdateStep["CheckForUpdates"] = "检查更新";' },
  { file: 'dist/updater.js', from: "title: 'Check for Updates',", to: "title: '检查更新'," },
  { file: 'dist/updater.js', from: "message: 'No updates available',", to: "message: '暂无可用更新'," },
  { file: 'dist/updater.js', from: "buttons: ['OK'],", to: "buttons: ['确定']," },
  // ---- dist/tray.js: 托盘 Agent 计数 ----
  {
    file: 'dist/tray.js',
    from: `            countItem.label =
                (count > 0 ? \`\${count}\` : 'No') +
                    ' agent' +
                    (count === 1 ? '' : 's') +
                    ' running';`,
    to: `            countItem.label =
                (count > 0 ? \`\${count}\` : '无') +
                    ' 个 Agent 正在运行';`,
  },
  // ---- dist/main.js: 托盘菜单 ----
  { file: 'dist/main.js', from: "label: 'No agents running',", to: "label: '暂无正在运行的 Agent'," },
  { file: 'dist/main.js', from: 'label: `Open ${electron_1.app.getName()}`,', to: 'label: `打开 ${electron_1.app.getName()}`,', },
  { file: 'dist/main.js', from: "label: 'Quit',", to: "label: '退出'," },
  { file: 'dist/main.js', from: "label: 'New Window',", to: "label: '新建窗口'," },
  // ---- dist/main.js: 退出确认对话框 ----
  {
    file: 'dist/main.js',
    from: `        buttons: ['Cancel', 'Quit'],
        defaultId: 1,
        cancelId: 0,
        title: 'Confirm Quit',
        message: 'Are you sure you want to quit?',
        detail: 'There may be agents or background tasks running.',`,
    to: `        buttons: ['取消', '退出'],
        defaultId: 1,
        cancelId: 0,
        title: '确认退出',
        message: '确定要退出 Antigravity 吗？',
        detail: '可能有 Agent 或后台任务正在运行。',`,
  },
  // ---- dist/main.js: 错误对话框 ----
  { file: 'dist/main.js', from: "electron_1.dialog.showErrorBox('Binary not found', msg);", to: "electron_1.dialog.showErrorBox('未找到二进制文件', msg);" },
  { file: 'dist/main.js', from: "electron_1.dialog.showErrorBox('Startup failed', msg);", to: "electron_1.dialog.showErrorBox('启动失败', msg);" },
  // ---- dist/ipcHandlers.js: 打开工作区对话框 ----
  { file: 'dist/ipcHandlers.js', from: "title: 'Open workspace',", to: "title: '打开工作区'," },
  { file: 'dist/ipcHandlers.js', from: "title: 'Open workspaces',", to: "title: '打开多个工作区'," },
];

// ---------------------------------------------------------------------------
// 工具函数
// ---------------------------------------------------------------------------
function log(msg) {
  console.log(`[zh-cn] ${msg}`);
}

function defaultResourcesDir() {
  return path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'antigravity', 'resources');
}

function resolvePaths(argv) {
  let resourcesDir = argv[0];
  let asarPath = argv[1];
  if (!resourcesDir) resourcesDir = defaultResourcesDir();
  resourcesDir = path.resolve(resourcesDir);
  if (!fs.existsSync(resourcesDir)) {
    throw new Error(`未找到 resources 目录: ${resourcesDir}`);
  }
  if (!asarPath) asarPath = path.join(resourcesDir, 'app.asar');
  asarPath = path.resolve(asarPath);
  if (!fs.existsSync(asarPath)) {
    throw new Error(`未找到 app.asar: ${asarPath}`);
  }
  return { resourcesDir, asarPath, backupPath: path.join(resourcesDir, BACKUP_NAME) };
}

function applyReplacements(rootDir) {
  let applied = 0;
  for (const r of REPLACEMENTS) {
    const filePath = path.join(rootDir, r.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`补丁目标文件缺失: ${r.file}（应用版本可能已更新，请检查兼容性）`);
    }
    const code = fs.readFileSync(filePath, 'utf-8');
    if (code.includes(r.to)) {
      log(`跳过（已应用）: ${r.file} :: ${r.from.slice(0, 40)}...`);
      continue;
    }
    if (!code.includes(r.from)) {
      throw new Error(`补丁锚点未匹配: ${r.file} :: ${r.from.slice(0, 80)}...（应用版本可能已更新，请检查兼容性）`);
    }
    fs.writeFileSync(filePath, code.split(r.from).join(r.to), 'utf-8');
    applied++;
    log(`已替换: ${r.file} :: ${r.from.slice(0, 50)}...`);
  }
  // 注入标记校验
  const utilsPath = path.join(rootDir, 'dist/utils.js');
  const utilsCode = fs.readFileSync(utilsPath, 'utf-8');
  if (!utilsCode.includes(MARKER)) {
    throw new Error('翻译层注入失败（utils.js 中未找到注入标记）');
  }
  return applied;
}

function verifyApplied(asarPath) {
  try {
    const code = asar.extractFile(asarPath, 'dist/utils.js').toString('utf-8');
    return code.includes(MARKER);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 子命令
// ---------------------------------------------------------------------------
async function apply(argv) {
  const { resourcesDir, asarPath, backupPath } = resolvePaths(argv);

  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(asarPath, backupPath);
    log(`已备份原始 app.asar → ${backupPath}`);
  } else {
    log('备份已存在，跳过备份');
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zhcn-patch-'));
  try {
    const workAsar = path.join(workDir, 'app.asar');
    fs.copyFileSync(asarPath, workAsar);

    // 原 asar 可能带 app.asar.unpacked 外部文件（如 chrome-devtools-mcp），
    // extractAll 需要它们位于 asar 旁边才能完整解包。
    const unpackedSrc = path.join(resourcesDir, 'app.asar.unpacked');
    if (fs.existsSync(unpackedSrc)) {
      fs.cpSync(unpackedSrc, path.join(workDir, 'app.asar.unpacked'), { recursive: true });
    }

    log(`解包 app.asar → ${workDir}\\extracted`);
    const extracted = path.join(workDir, 'extracted');
    asar.extractAll(workAsar, extracted);

    const count = applyReplacements(extracted);
    log(`共应用 ${count} 处替换`);

    // 语法校验被改动的 JS 文件
    const jsFiles = ['dist/utils.js', 'dist/loadingOverlay.js', 'dist/menu.js', 'dist/updater.js', 'dist/tray.js', 'dist/main.js', 'dist/ipcHandlers.js'];
    for (const f of jsFiles) {
      const p = path.join(extracted, f);
      if (fs.existsSync(p)) {
        try {
          new Function(fs.readFileSync(p, 'utf-8'));
        } catch (e) {
          throw new Error(`JS 语法校验失败: ${f}: ${e.message}`);
        }
      }
    }
    log('JS 语法校验通过');

    log('重新打包 app.asar …');
    // 回打包会把原先 unpacked 的文件一并收进 asar（均为纯 JS，无碍运行）
    await asar.createPackage(extracted, workAsar);
    fs.copyFileSync(workAsar, asarPath);
    log('打包完成');
  } finally {
    // Windows 上安全软件可能短暂锁定新生成的 app.asar，清理失败仅提示、不中断
    try {
      fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch (cleanupErr) {
      console.warn('[zh-cn] 提示: 临时目录未被完全清理（可能被安全软件占用，可稍后手动删除）: ' + workDir);
    }
  }

  // 打包后校验（Windows 杀软可能瞬时锁定新写入的 asar，加重试）
  let verified = false;
  for (let attempt = 1; attempt <= 5; attempt++) {
    if (verifyApplied(asarPath)) { verified = true; break; }
    await new Promise((r) => setTimeout(r, 600));
  }
  if (!verified) {
    throw new Error('打包后校验失败，请还原备份并检查');
  }
  log('✅ 汉化补丁已应用（app.asar）');
  log('下一步：将 resources/ui-zh-cn.js 复制到 %APPDATA%\\Antigravity\\zh-cn\\ui-zh-cn.js');
}

async function restore(argv) {
  const { asarPath, backupPath } = resolvePaths(argv);
  if (!fs.existsSync(backupPath)) {
    throw new Error(`未找到备份 ${backupPath}，无法还原`);
  }
  fs.copyFileSync(backupPath, asarPath);
  log(`✅ 已从备份还原 app.asar`);
}

async function verify(argv) {
  const { asarPath } = resolvePaths(argv);
  const ok = verifyApplied(asarPath);
  log(ok ? '✅ 汉化补丁已应用' : 'ℹ️ 汉化补丁未应用（原始版本）');
  process.exit(ok ? 0 : 1);
}

// ---------------------------------------------------------------------------
const cmd = process.argv[2];
const params = process.argv.slice(3); // [resourcesDir, asarPath]
if (cmd === 'apply') apply(params).catch(e => { console.error('[zh-cn] ❌ 失败:', e.message); process.exit(1); });
else if (cmd === 'restore') restore(params).catch(e => { console.error('[zh-cn] ❌ 失败:', e.message); process.exit(1); });
else if (cmd === 'verify') verify(params).catch(e => { console.error('[zh-cn] ❌ 失败:', e.message); process.exit(1); });
else {
  console.log('用法: node patch.mjs <apply|restore|verify> [resourcesDir] [asarPath]');
  process.exit(1);
}
