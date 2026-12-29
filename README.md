# 拾光画廊 · Lumière Gallery

**Windows x64 · 0.1.0 Beta 1**　[下载便携包](https://github.com/littlewangzai-orz/codex-lumiere-gallery/releases/tag/v0.1.0-beta.1) · [English](#english) · [全部画作与授权](docs/ARTWORKS.md) · [联动与还原](docs/ENGINE.md)

让梵高、莫奈、穆夏的 16 幅作品随本地时间轮换。选一幅画，打开「界面预览」，调节两侧的画面浓度与中间的阅读底色。光影、水纹和花瓣在本地绘制。试试左右方向键换画，按 F 放大欣赏。

![Windows Beta 画廊窗口，使用内置示例对话](https://raw.githubusercontent.com/littlewangzai-orz/codex-lumiere-gallery/main/docs/gallery.png)

## 从这里开始

1. 使用 Windows 10 22H2 或 Windows 11 x64，需 .NET Framework 4.8 和 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。仅联动功能需要额外安装主题引擎。
2. 在 Releases 下载 **LumiereGallery-0.1.0-beta.1-windows-x64.zip**。首次公开测试包未做代码签名。核对发布页 SHA-256 后解压到独立文件夹，保留所有子目录，双击 **LumiereGallery.exe**。无需管理员权限。请遵循本机安全策略。
3. 在「分区调节」里选专注阅读、均衡或沉浸赏画。预览内的明暗切换只影响示例画面，联动时实际窗口布局与明暗模式由 Codex 决定。
4. 「轮换设置」可以选择画家、每日或昼夜轮换、动效和可选登录启动。关闭窗口后画廊留在托盘。退出画廊会停止轮换，保留上次应用的主题。

随包提供 16 幅静态图及动效代码。浏览本地图集无需账户或网络。仓库源码也可直接打开 `web/index.html`，按提示选择同目录的 `catalog.json` 试用网页版预览。

## 在 Codex 中显示

这是独立开发的第三方 Windows 伴侣应用。当前通过 GitHub 分发，未上架 OpenAI 插件市场。未捆绑 Codex 客户端、第三方主题管理器或启动器。

> **联动有额外风险。** 引擎通过本地调试能力改变客户端显示。开源许可只覆盖相应代码。请先核对适用的服务条款与组织政策，包括 [OpenAI 使用条款](https://openai.com/policies/terms-of-use/)中对修改服务的限制。无法确认时请仅使用离线画廊。

1. 先了解 [Codex Dynamic Skin 1.13.0](https://github.com/CCDawn/Codex-Dynamic-Skin/releases/tag/v1.13.0) 使用的本机调试连接及风险。若愿意使用，请在兼容的干净环境独立安装该版本，按上游说明启用壁纸，选用普通本地图片主题并确认其正常显示。保持引擎工作。
2. 画廊识别到支持的原版文件后，点击「应用到 Codex」并确认。首次联动会备份引擎中的原主题、偏好和渲染文件，然后写入画廊适配。生效取决于引擎加载。此后自动轮换和保存分区设置都可能更新已联动的主题。
3. 已有旧版拾光画廊、引擎版本不匹配或文件被外部改动时会限制联动。请保留原配置，使用本地预览。脚本被系统策略阻止时请遵循组织规定。不要为了测试关闭安全防护。
4. 还原、切换其他主题、升级管理器或卸载前，请先点「还原 Codex」。如出现冲突，保留备份并按[恢复说明](docs/ENGINE.md)核对。需恢复官方默认外观时，再使用上游管理器的对应功能。

**已知范围**　联动在隔离的 1.13.0 引擎副本中测试。预览使用示例对话，实际效果受窗口尺寸和客户端版本影响。此版未包含 Dot / Skydive 启动兼容补丁，也未验证所有客户端组合。欢迎提供去除聊天内容和个人路径后的反馈。

## 隐私与移除

- 画廊没有遥测和上传功能。点击图源时由系统浏览器打开外部网站。WebView2 和可选引擎有各自的运行机制。
- 配置、WebView2 数据和联动备份在 `%LOCALAPPDATA%\LumiereGalleryBeta`。备份可能包含原有私人壁纸，请勿分享整个目录。联动涉及的四个引擎文件见[文件清单](docs/ENGINE.md)。
- 移除时，先还原联动、取消登录启动，在「轮换设置」或托盘退出画廊，然后删除便携文件夹。确认还原成功且无需备份后，才可自行清理上述 Beta 数据。

## 从源码构建

在 Windows x64 用 PowerShell 从仓库根目录运行。脚本使用系统 .NET Framework 编译器，下载并校验固定版本的 Microsoft WebView2 SDK。构建会测试目录、解码、图源和轮换计划，并在 `dist` 生成 ZIP 和 SHA-256 文件。

```powershell
.\build.ps1
# Offline build with the same NuGet archive
.\build.ps1 -SdkArchive .\microsoft.web.webview2.1.0.4443.33.nupkg
```

程序参数 `--test` 用于离线自检。`--smoke` 使用独立临时 WebView2 数据，在应用目录输出示例窗口 `smoke.png` 后退出。仅在可写测试目录使用。引擎回归见[开发者离线测试](docs/ENGINE.md)。

项目原创代码使用 [MIT](LICENSE)。请保留[第三方声明](THIRD_PARTY_NOTICES.md)。画作及其数字复制品有独立[来源与权利说明](docs/ARTWORKS.md)。本项目与 OpenAI、上游引擎及所列博物馆无隶属或背书关系。

## English

Lumière Gallery is an independent Windows companion for Codex. Enjoy 16 paintings by Van Gogh, Monet and Mucha, local animations, day/night rotation and separate controls for the sidebars, reading area and composer. The gallery has an English switch. Artwork notes and some native Windows prompts are in Chinese.

- **Preview** · Download the unsigned Windows x64 ZIP from [Releases](https://github.com/littlewangzai-orz/codex-lumiere-gallery/releases/tag/v0.1.0-beta.1), verify the SHA-256, extract it and run `LumiereGallery.exe`. Requires .NET Framework 4.8 and WebView2 Runtime. The preview uses sample text. Closing the window keeps rotation running in the tray.
- **Optional integration** · Requires a separate, working, stock [Codex Dynamic Skin 1.13.0](https://github.com/CCDawn/Codex-Dynamic-Skin) installation with a plain local wallpaper theme. Review its local debugging requirements first. “Apply to Codex” asks before backing up and changing that engine’s renderer and theme. Existing legacy installs and unexpected files are protected. Only isolated engine tests were performed. Dot and Skydive launch fixes are outside this beta.
- **Removal** · Restore the previous theme before changing managers, upgrading or removing the app. Turn off login startup, quit via the tray, then remove the portable folder. Keep `%LOCALAPPDATA%\LumiereGalleryBeta` until recovery is complete. Never share private backups.
- **Build** · Run `.\build.ps1` on Windows x64. See [MIT](LICENSE), [third-party notices](THIRD_PARTY_NOTICES.md) and [image credits](docs/ARTWORKS.md) for redistribution.

This project is distributed through GitHub and has no official marketplace listing.
The optional engine changes the client display via local debugging. Review the applicable service terms and organization policies before enabling it. If unsure, use offline preview only.
