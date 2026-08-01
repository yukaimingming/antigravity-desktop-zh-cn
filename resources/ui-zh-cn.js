/**
 * Antigravity Desktop Agent 界面汉化翻译层（zh-CN）
 *
 * 由 Electron 主进程（app.asar 补丁）在页面加载完成后注入本脚本。
 * 原理：在页面主世界运行，用词典对 DOM 文本节点与常见属性做精确翻译，
 * 并通过 MutationObserver 覆盖 SPA 动态渲染的内容。
 *
 * 安全设计：
 *   - 文本节点只做“整段精确匹配”，不做子串替换，避免误伤聊天/代码内容；
 *   - 跳过输入框、代码块、contenteditable（Lexical 编辑器）等用户内容区；
 *   - 超过 300 字符的文本节点不处理（防止处理整段消息）。
 */
(function () {
  'use strict';
  if (window.__AGY_ZH_CN__) return;
  window.__AGY_ZH_CN__ = true;

  // =====================================================================
  // 词典（精确匹配）
  // =====================================================================
  var DICT = {
    // ---- 主界面 / 侧边栏 ----
    'New Conversation': '新建对话',
    'Open IDE': '打开 IDE',
    'Not in Project': '不在项目中',
    'Conversation History': '对话历史',
    'Scheduled Tasks': '定时任务',
    'Projects': '项目',
    'Conversations': '对话',
    'Settings': '设置',
    'Sidebar': '侧边栏',
    'Toggle Sidebar': '切换侧边栏',
    'Display Options': '显示选项',
    'Message input': '消息输入框',
    'Add context': '添加上下文',
    'Select Agent': '选择 Agent',
    'Send message': '发送消息',
    'Close': '关闭',
    'Project Detected': '检测到项目',
    'Typeahead menu': '联想菜单',
    'Notifications': '通知',
    'Getting started with a Project': '项目入门指南',
    'Now that you\'ve created a project, configure your project\'s agent settings or start a conversation.': '你已经创建了项目，现在可以配置项目的 Agent 设置，或直接开始对话。',
    'Open Settings': '打开设置',
    'Start first conversation': '开始第一个对话',
    'Main Agent': '主 Agent',
    'Ask anything, @ to mention, / for actions': '输入你的问题，@ 提及，/ 唤起操作',
    'New Conversation, @ to mention, / for actions': '开始新对话，@ 提及，/ 唤起操作',

    // ---- 设置：侧栏分类 ----
    'Account': '账户',
    'General': '通用',
    'Appearance': '外观',
    'Models': '模型',
    'Models & Usage': '模型与用量',
    'Customizations': '自定义',
    'Browser': '浏览器',
    'App': '应用',
    'Shortcuts': '快捷键',
    'Provide Feedback': '提供反馈',
    'Advanced Settings': '高级设置',
    'Labs': '实验室',
    'Developer': '开发者',
    'CitC Settings': 'CitC 设置',
    'App Settings': '应用设置',

    // ---- 设置：账户 ----
    'Manage your plan, credentials, and general preferences.': '管理你的套餐、凭据和常规偏好。',
    'Enable Telemetry': '启用遥测',
    'When toggled on, Antigravity collects usage data to help Google enhance performance and features.': '开启后，Antigravity 将收集使用数据，以帮助 Google 改进性能和功能。',
    'Marketing Emails': '营销邮件',
    'Receive product updates, tips, and promotions from Google Antigravity via email.': '通过电子邮件接收来自 Google Antigravity 的产品更新、提示和促销信息。',
    'Your Plan: Google AI Pro': '你的套餐：Google AI Pro',
    'You can upgrade to a Google AI Ultra plan to receive higher rate limits.': '你可以升级到 Google AI Ultra 套餐，以获得更高的速率限制。',
    'Upgrade': '升级',
    'Email': '邮箱',
    'Sign Out': '退出登录',
    'By using this app, you agree to its': '使用此应用即表示你同意其',
    'Terms of Service': '服务条款',
    'Google Drive integration not available': 'Google Drive 集成不可用',

    // ---- 设置：通用 / Agent ----
    'Configure agent execution, queued message delivery, and permissions.': '配置 Agent 执行、排队消息投递和权限。',
    'Execution': '执行',
    'Queued Messages': '排队消息',
    'Configure when follow-up messages are sent.': '配置后续消息的发送时机。',
    'Queue After Turn': '回合结束后排队',
    'Keyboard shortcuts': '键盘快捷键',
    'Agent Settings': 'Agent 设置',
    'Security Preset': '安全预设',
    'Choose a predefined security preset for the agent. This controls terminal auto-execution policy, and file access policy.': '为 Agent 选择预定义的安全预设。这会控制终端自动执行策略和文件访问策略。',
    'Learn more about': '了解更多关于',
    'Full machine': '完全访问',
    'Agent Behavior': 'Agent 行为',
    'Artifact Review Policy': '产物审查策略',
    'Specifies Agent\'s behavior when asking for review on artifacts, which are documents it creates to enable a richer conversation experience.': '指定 Agent 在请求审查产物（其为丰富对话体验而创建的文档）时的行为。',
    'Always Proceed': '始终继续',
    'File Permissions': '文件权限',
    'File Access Rules': '文件访问规则',
    'Configure allowed and denied paths for file reads and writes.': '配置允许和拒绝的文件读写路径。',
    'Network Permissions': '网络权限',
    'Network Access Rules': '网络访问规则',
    'Configure allowed and denied URLs for reading.': '配置允许和拒绝访问的 URL。',
    'Terminal & Tooling Permissions': '终端与工具权限',
    'Terminal Commands': '终端命令',
    'Configure allowed terminal commands.': '配置允许执行的终端命令。',
    'Commands Outside Sandbox': '沙箱外命令',
    'Configure allowed commands outside the sandbox.': '配置允许在沙箱外执行的命令。',
    'MCP Tools': 'MCP 工具',
    'Configure external tools via Model Context Protocol.': '通过模型上下文协议（MCP）配置外部工具。',

    // ---- 设置：外观 ----
    'Configure the agent\'s visual theme and display preferences.': '配置 Agent 的视觉主题和显示偏好。',
    'Chat Settings': '对话设置',
    'Verbose Agent Chat': '详细 Agent 对话',
    'Display and preserve intermediate thinking steps.': '显示并保留中间思考步骤。',
    'Conversation Width': '对话宽度',
    'Configure the maximum width of the conversation panel.': '配置对话面板的最大宽度。',
    'Default': '默认',
    'Select light, dark, or inherit system settings.': '选择浅色、深色或跟随系统设置。',
    'System': '系统',
    'Light Theme': '浅色主题',
    'Preset': '预设',
    'Default Light': '默认浅色',
    'Background': '背景',
    'Foreground': '前景',
    'Accent': '强调色',
    'Dark Theme': '深色主题',
    'Default Dark': '默认深色',

    // ---- 设置：自定义 ----
    'Selection Actions': '选区操作',
    'Show Selection Actions': '显示选区操作',
    'Show "Edit" and "Chat" buttons when selecting text in the editor.': '在编辑器中选择文本时显示“编辑”和“对话”按钮。',
    'To modify editor settings, open Settings within the editor window.': '要修改编辑器设置，请在编辑器窗口中打开“设置”。',
    'Open Editor Settings': '打开编辑器设置',
    'Tab': '标签页',
    'Configure tab completion, suggestions, and navigation behavior.': '配置标签补全、建议和导航行为。',
    'Configure default behaviors, skills, and MCP servers.': '配置默认行为、技能和 MCP 服务器。',
    'Learn more': '了解更多',
    'Token Usage': 'Token 用量',
    'The breakdown below shows token usage from customizations like skills, rules, and MCP. If the budget is exceeded, large customizations will be truncated automatically.': '下面的明细展示技能、规则和 MCP 等自定义项的 Token 用量。如果超出预算，较大的自定义项将被自动截断。',
    'Rules': '规则',
    'Skills': '技能',
    'Mcp Tools': 'MCP 工具',
    'Global': '全局',
    'Installed MCP Servers': '已安装的 MCP 服务器',
    'Add MCP': '添加 MCP',
    'Refresh': '刷新',
    'Build With Google Plugins': '使用 Google 插件构建',
    'Customize': '自定义',

    // ---- 设置：浏览器 ----
    'Browser Settings': '浏览器设置',
    'Configure the browser subagent. It requires': '配置浏览器子 Agent。它需要',
    'Google Chrome': 'Google Chrome',
    'to be installed. The browser subagent can be invoked by typing /browser in the conversation input box.': '已安装。在对话输入框中输入 /browser 即可唤起浏览器子 Agent。',
    'Browser Javascript Execution Policy': '浏览器 JavaScript 执行策略',
    'Controls whether the agent can run custom JavaScript to automate complex browser actions.': '控制 Agent 是否可以运行自定义 JavaScript 来自动化复杂的浏览器操作。',
    'Request Review': '请求审查',
    'Actuation Permissions': '操作权限',
    'Browser Actuation Rules': '浏览器操作规则',
    'Configure allowed and denied URLs for browser actuation.': '配置允许和拒绝的浏览器操作 URL。',

    // ---- 设置：Jetski Chat ----
    'Jetski Chat': 'Jetski 聊天',
    'Configure a chat bot so you can use Jetski directly from Google Chat. For help, visit': '配置一个聊天机器人，以便直接从 Google Chat 使用 Jetski。如需帮助，请访问',
    'Setup': '设置',
    'Bot Name': '机器人名称',
    'Avatar URL': '头像 URL',
    'Setup Jetski Chat': '设置 Jetski 聊天',

    // ---- 设置：应用 ----
    'Manage application settings.': '管理应用设置。',
    'Prevent Sleep': '防止休眠',
    'Prevent the computer from sleeping while the app is running.': '防止应用运行时计算机进入休眠。',
    'Keep In Menu Bar': '保留在菜单栏',
    'The app will be accessible from the menu bar and will keep running in the background when all windows are closed.': '应用可从菜单栏访问，并在所有窗口关闭后在后台继续运行。',
    'Notification Settings': '通知设置',
    'To modify notification settings, open your operating system\'s system preferences.': '要修改通知设置，请打开操作系统的系统偏好设置。',
    'Open System Preferences': '打开系统偏好设置',

    // ---- 设置：反馈 ----
    'Feedback Type': '反馈类型',
    'Bug Report': 'Bug 报告',
    'Feature Request': '功能建议',
    'Auth and Billing': '身份验证与计费',
    'General Feedback': '一般反馈',
    'Description': '描述',
    'Please describe the issue in detail. The more actionable your feedback, the quicker our team can address your request. Some helpful information includes:': '请详细描述问题。你的反馈越具体，我们的团队就能越快处理你的请求。一些有帮助的信息包括：',
    'Steps to reproduce the issue': '复现问题的步骤',
    'Expected behavior': '预期行为',
    'Actual behavior': '实际行为',
    'Any error messages': '任何错误消息',
    'Any relevant information': '任何相关信息',
    'Steps to Reproduce': '复现步骤',
    'Attach a screenshot (optional)': '附加截图（可选）',
    'Attach Antigravity server logs': '附加 Antigravity 服务器日志',
    'Submit': '提交',
    'We recommend attaching logs. Attaching logs will help the Antigravity team act on and prioritize your feedback.': '我们建议附加日志。附加日志将帮助 Antigravity 团队处理你的反馈。',

    // ---- 设置：快捷键 ----
    'Keyboard shortcuts for quick navigation and control.': '用于快速导航和控制的键盘快捷键。',
    'Recommended': '推荐',
    'Open Conversation Picker': '打开对话选择器',
    'Open File Search': '打开文件搜索',
    'Focus Input': '聚焦输入框',
    'Navigation': '导航',
    'File Picker': '文件选择器',
    'Select Previous Conversation': '选择上一个对话',
    'Select Next Conversation': '选择下一个对话',
    'Previous Pane Tab': '上一个面板标签',
    'Next Pane Tab': '下一个面板标签',
    'Conversation': '对话',
    'Toggle Model Selector': '切换模型选择器',
    'Toggle Voice Recording': '切换语音录制',
    'Find in Pane': '在面板中查找',
    'Layout Controls': '布局控制',
    'Toggle Auxiliary Pane': '切换辅助面板',

    // ---- 设置：实验室 / 开发者 / 模型 ----
    'Try out early-stage features before they ship. These may change or be removed at any time.': '试用早期功能。这些功能可能会随时更改或移除。',
    'Manage settings specific to Google CitC workspaces development.': '管理 Google CitC 工作区开发相关设置。',
    'Manage your model quota and credits.': '管理你的模型配额和积分。',
    'Plan': '套餐',
    'Model Credits': '模型积分',
    'Enable AI Credit Overages': '启用 AI 积分透支',
    'When toggled on, Antigravity will use your AI credits to fulfill model requests once you\'re out of model quota. Antigravity will always use your model quota first before using AI credits.': '开启后，当你的模型配额用完时，Antigravity 将使用你的 AI 积分来满足模型请求。Antigravity 总是优先使用模型配额，然后再使用 AI 积分。',
    'Model Quota': '模型配额',
    'Developer-only tools. These settings are stored locally in this browser and do not affect other users.': '仅限开发者的工具。这些设置存储在当前浏览器本地，不会影响其他用户。',
    'Merge Google3 chats': '合并 Google3 对话',
    'We will reorganize your Google3 chats into their workspaces in the sidebar. See': '我们会将你的 Google3 对话重新组织到侧边栏的工作区中。参见',
    'Workspaces': '工作区',
    'This migration is experimental.': '此迁移是实验性的。',
    'Get Started': '开始使用',
    'expand': '展开',
    'copy': '复制',

    // ---- 通用 ----
    'Open': '打开',
    'Edit': '编辑',
    'Delete': '删除',
    'Rename': '重命名',
    'Copy': '复制',
    'Cut': '剪切',
    'Paste': '粘贴',
    'Search': '搜索',
    'Save': '保存',
    'Cancel': '取消',
    'Confirm': '确认',
    'Continue': '继续',
    'Done': '完成',
    'Back': '返回',
    'Next': '下一步',
    'Add': '添加',
    'Remove': '移除',
    'Enable': '启用',
    'Disable': '禁用',
    'Allow': '允许',
    'Deny': '拒绝',
    'Retry': '重试',
    'Stop': '停止',
    'Start': '开始',
    'Loading': '正在加载',
    'Loading...': '正在加载…',
    'No results found': '未找到结果',
    'Something went wrong': '出错了',
    'Error': '错误',
    'Warning': '警告',
    'Info': '信息',
    'Unknown': '未知',
    'Optional': '可选',
    'Required': '必填',
    'Show': '显示',
    'Hide': '隐藏',
    'More': '更多',
    'Less': '更少',
    'Expand': '展开',
    'Collapse': '收起',
    'Select all': '全选',
    'Clear': '清除',
    'Reset': '重置',
    'Submit': '提交',
    'Create': '创建',
    'Created': '已创建',
    'Updated': '已更新',
    'Delete': '删除',
    'View all': '查看全部',
    'New': '新建',
    'Add new': '新建',
    'Close': '关闭',
    'Open in new tab': '在新标签页中打开',
    'Learn more': '了解更多',
    'Read more': '阅读更多',
    'Show more': '显示更多',
    'Show less': '显示更少',
    'Type a message': '输入消息',
    'Write a message': '写一条消息',
    'Send': '发送',
    'History': '历史',
    'New chat': '新对话',
    'Start a conversation': '开始对话',
    'Your conversation history is empty': '你的对话历史为空',
    'No conversations yet': '还没有对话',
    'Rename conversation': '重命名对话',
    'Delete conversation': '删除对话',
    'Pin conversation': '置顶对话',
    'Unpin conversation': '取消置顶',
    'Archive': '归档',
    'Unarchive': '取消归档',
    'Share': '分享',
    'Download': '下载',
    'Upload': '上传',
    'Attachment': '附件',
    'Attach file': '附加文件',
    'Code': '代码',
    'Terminal': '终端',
    'Preview': '预览',
    'Copy code': '复制代码',
    'Insert': '插入',
    'Apply': '应用',
    'Accept': '接受',
    'Reject': '拒绝',
    'Approve': '批准',
    'Deny': '拒绝',
    'Run': '运行',
    'Restart': '重启',
    'Quit': '退出',
    'Pause': '暂停',
    'Resume': '继续',
    'Cancel run': '取消运行',
    'Stop run': '停止运行',
    'Agent': 'Agent',
    'Agents': 'Agent',
    'No agents running': '暂无正在运行的 Agent',
    'Main Agent': '主 Agent',
    'Subagent': '子 Agent',
    'Subagents': '子 Agent',
    'Select model': '选择模型',
    'Model': '模型',
    'Default model': '默认模型',
    'Fast': '快速',
    'Balanced': '均衡',
    'Creative': '创意',
    'Medium': '中等',
    'High': '高',
    'Low': '低',
    'Smart': '智能',
    'On': '开启',
    'Off': '关闭',
    'Yes': '是',
    'No': '否',
    'OK': '确定',
    'Done': '完成',
    'Update': '更新',
    'Check for Updates': '检查更新',
    'Checking for updates': '正在检查更新',
    'No updates available': '暂无可用更新',
    'Update available': '发现新版本',
    'Downloading update': '正在下载更新',
    'Install and restart': '安装并重启',
    'Later': '稍后',
    'Skip': '跳过',
    'Install': '安装',
    'Uninstall': '卸载',
    'Version': '版本',
    'About': '关于',
    'Documentation': '文档',
    'Docs': '文档',
    'Help': '帮助',
    'Feedback': '反馈',
    'Release Notes': '发行说明',
    'Keyboard Shortcuts': '键盘快捷键',
    'Toggle Developer Tools': '切换开发者工具',
    'Reload': '重新加载',
    'Force Reload': '强制重新加载',
    'New Window': '新建窗口',
    'Minimize': '最小化',
    'Maximize': '最大化',
    'Close Window': '关闭窗口',
    'Close All Windows': '关闭所有窗口',
    'Zoom In': '放大',
    'Zoom Out': '缩小',
    'Reset Zoom': '重置缩放',
    'Full Screen': '全屏',
    'Cut': '剪切',
    'Copy': '复制',
    'Paste': '粘贴',
    'Select All': '全选',
    'Undo': '撤销',
    'Redo': '重做',
    'Services': '服务',
    'Hide': '隐藏',
    'Quit Antigravity': '退出 Antigravity',
    'File': '文件',
    'View': '视图',
    'Window': '窗口',
    'Edit': '编辑',
    'Developer': '开发者',
    'Toggle Developer Tools': '切换开发者工具',
    'Front': '置前',
    'Toggle Full Screen': '切换全屏',
    'Close': '关闭',
    'Bring All to Front': '全部置于顶层',
    'About Antigravity': '关于 Antigravity',
    'Check for Updates...': '检查更新…',
    'Preferences': '偏好设置',
    'Settings...': '设置…',
    'Open Settings': '打开设置',
    'Open workspace': '打开工作区',
    'Open workspaces': '打开多个工作区',
  };

  // =====================================================================
  // 模式匹配（用于动态文本，如 "19 tools enabled"）
  // =====================================================================
  var PATT = [
    [/^(\d+)\s+tools? enabled$/, '$1 个工具已启用'],
    [/^(\d+)\s+tools? disabled$/, '$1 个工具已禁用'],
    [/^Show (\d+) breakdown$/, '显示 $1 项明细'],
    [/^Select model, current: /, '选择模型，当前：'],
    [/^(\d+)\s+(agents?|conversations?|projects?|messages?|files?|items?)\s+running$/, '$1 个 $2 正在运行'],
  ];

  // =====================================================================
  // 配置
  // =====================================================================
  var ATTRS = ['placeholder', 'title', 'aria-label', 'aria-placeholder', 'alt', 'data-title', 'data-tooltip', 'data-placeholder'];

  var SKIP_SELECTOR = 'script,style,textarea,input,select,option,pre,code,svg,canvas,noscript,template,iframe';
  var USER_CONTENT_SELECTOR =
    '[contenteditable="true"],[contenteditable=""],' +
    '[data-lexical-editor="true"],' +
    '.cm-content,.CodeMirror,.monaco-editor,' +
    '[data-message-content="true"],[data-role="user"],[data-role="agent"],' +
    '[class*="markdown-body" i],[class*="message-content" i],[class*="chat-message" i]';

  var MAX_TEXT_LEN = 300; // 超长文本节点不处理（避免处理整段消息）

  function isInUserContent(el) {
    var n = el;
    while (n && n.nodeType === 1) {
      if (n.matches && n.matches(USER_CONTENT_SELECTOR)) return true;
      n = n.parentElement;
    }
    return false;
  }

  function lookup(key) {
    if (Object.prototype.hasOwnProperty.call(DICT, key)) return DICT[key];
    return undefined;
  }

  function translateTextNode(node) {
    var raw = node.nodeValue;
    if (!raw || !raw.trim()) return;
    var key = raw.trim();
    if (key.length > MAX_TEXT_LEN) return;
    var hit = lookup(key);
    if (hit !== undefined && hit !== key) {
      // 保留原文的前后空白
      var lead = raw.slice(0, raw.indexOf(key));
      var trail = raw.slice(raw.indexOf(key) + key.length);
      node.nodeValue = lead + hit + trail;
      try { window.__AGY_ZH_CN_CNT__ = (window.__AGY_ZH_CN_CNT__ || 0) + 1; } catch (_) {}
      return true;
    }
    // 模式匹配
    for (var i = 0; i < PATT.length; i++) {
      var re = PATT[i][0];
      if (re.test(key)) {
        var repl = key.replace(re, PATT[i][1]);
        if (repl !== key) {
          var lead2 = raw.slice(0, raw.indexOf(key));
          var trail2 = raw.slice(raw.indexOf(key) + key.length);
          node.nodeValue = lead2 + repl + trail2;
          try { window.__AGY_ZH_CN_CNT__ = (window.__AGY_ZH_CN_CNT__ || 0) + 1; } catch (_) {}
          return true;
        }
      }
    }
    return false;
  }

  function translateAttributes(el) {
    for (var a = 0; a < ATTRS.length; a++) {
      var name = ATTRS[a];
      if (!el.hasAttribute(name)) continue;
      var v = el.getAttribute(name);
      if (!v) continue;
      var hit = lookup(v);
      if (hit !== undefined && hit !== v) {
        el.setAttribute(name, hit);
        continue;
      }
      for (var i = 0; i < PATT.length; i++) {
        if (PATT[i][0].test(v)) {
          var repl = v.replace(PATT[i][0], PATT[i][1]);
          if (repl !== v) { el.setAttribute(name, repl); break; }
        }
      }
    }
  }

  function translateSubtree(root) {
    if (!root || !root.querySelectorAll) return;
    // 属性
    var els = root.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.matches && el.matches(SKIP_SELECTOR)) continue;
      if (isInUserContent(el)) continue;
      translateAttributes(el);
    }
    // 文本节点
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (n.nodeValue.trim().length > MAX_TEXT_LEN) return NodeFilter.FILTER_REJECT;
        var p = n.parentElement;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (p.matches(SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
        if (isInUserContent(p)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (var j = 0; j < nodes.length; j++) translateTextNode(nodes[j]);
  }

  function translateAll() {
    try { translateSubtree(document.documentElement || document.body); }
    catch (e) {
      // 记录错误便于排查（暴露到 window.__AGY_ZH_CN_ERR__）
      try { window.__AGY_ZH_CN_ERR__ = (window.__AGY_ZH_CN_ERR__ || '') + (e && e.stack || e) + '\n'; } catch (_) {}
    }
  }

  // ---- 初始翻译 + 短时重试（SPA 可能延迟渲染）----
  translateAll();
  var tries = 0;
  var timer = setInterval(function () {
    translateAll();
    if (++tries >= 40) clearInterval(timer); // 最长约 20 秒
  }, 500);

  // ---- MutationObserver：覆盖动态渲染 ----
  var mo = new MutationObserver(function (mutations) {
    for (var i = 0; i < mutations.length; i++) {
      var m = mutations[i];
      if (m.type === 'characterData') {
        if (m.target.nodeType === 3 && m.target.nodeValue && m.target.nodeValue.trim()) {
          var p = m.target.parentElement;
          if (p && !p.matches(SKIP_SELECTOR) && !isInUserContent(p)) {
            translateTextNode(m.target);
          }
        }
        continue;
      }
      if (m.addedNodes && m.addedNodes.length) {
        for (var j = 0; j < m.addedNodes.length; j++) {
          var n = m.addedNodes[j];
          if (n.nodeType === 1) {
            translateSubtree(n);
          } else if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim()) {
            translateTextNode(n);
          }
        }
      }
    }
  });
  if (document.documentElement) {
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
})();
