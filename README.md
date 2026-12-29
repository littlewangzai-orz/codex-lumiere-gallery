# 拾光画廊 · Lumière Gallery

**Windows 0.2.0 Beta 1**　[下载 Windows x64 便携包](https://github.com/littlewangzai-orz/codex-lumiere-gallery/releases/download/v0.2.0-beta.1/LumiereGallery-0.2.0-beta.1-windows-x64.zip) · [发布说明与 SHA-256](https://github.com/littlewangzai-orz/codex-lumiere-gallery/releases/tag/v0.2.0-beta.1) · [English](#english)

让《星月夜》的星光、莫奈的水纹和穆夏的金色线条留在窗口两侧。中间的阅读区和输入框可以分别调淡。16 幅画都收在本地，支持中英文导览、按画家筛选和昼夜轮换。

![画廊窗口，左侧为内置的虚构示例对话](docs/gallery.png)

*图中是画廊自己的模拟预览。实际效果会随 Codex 的主题、窗口宽度和侧栏位置变化。*

## 第一次使用

1. 下载上面的 **Windows x64 便携包**，完整解压到新目录。请保留 EXE 旁的 DLL 和 `web` 目录。GitHub 自动提供的 Source code 只包含源码。
2. 运行 `LumiereGallery.exe`。首次启动只看画，选一幅喜欢的作品，点击 **开启 Codex 画层 → 开启画层**。
3. 切回商店版 Codex。也可以点 **桌面画层 → 打开 Codex** 或 **打开 Dot / Skydive**。切到其他应用时画层自动隐藏，鼠标点击仍由原窗口处理。
4. 右上角 **关闭画层** 可立即撤销。关闭画廊窗口后仍会在托盘运行。要完全停止，请点 **设置 → 退出画廊** 或使用托盘菜单。下次运行时需重新开启画层。

推荐 Windows 11 x64、.NET Framework 4.8 或更新版本，以及 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。画廊已内置 Dynamic Skin 的渲染和启动组件。正常使用无需另外安装管理器、Node.js 或开发工具。没有兼容的商店版 Codex 也可以独立看画。Dot 功能取决于当前客户端是否提供 Skydive 入口及账号可用性。

这是独立的 Windows 社区工具，通过 GitHub 发布。OpenAI 和原画收藏机构均未参与发行。Beta 可执行文件尚未进行代码签名，Windows 可能提示未知发布者。请核对下载来源和校验值，保留系统安全防护。

## 调到适合自己的画面

- **分区调节** 可控制两侧画作浓度、阅读区、输入框、左右栏、柔焦和动效。建议先选「均衡」，长时间看代码可以切换到「专注阅读」。把画作浓度调到 0 可清空叠色。
- **设置** 中可选左右侧栏、仅左栏、单栏居中。画廊按窗口尺寸估算位置。Codex 与系统明暗不一致时，在这里明确选择深色或浅色。预览角上的太阳或月亮只切换预览。
- **自动换画** 默认按电脑本地时间在 07:00 和 19:00 切换。手选的画会保留到下个时段。可改成每天一次，或只轮换某位画家的作品。
- **导出配色** 仅生成可选的社区主题代码。是否导入由你决定，请先保存原有主题。导入操作可能影响字体和窗口透明度，关闭画层不会撤销手动导入的主题。

## 隐私、升级与移除

0.2 使用独立的透明窗口，画作叠在实际窗口之上。它不改写 Codex 文件，不连接调试端口，也不读取聊天、网页内容、屏幕像素或账户凭据。开画层时会检查前台窗口的进程身份、位置和大小。画廊没有遥测或自动下载程序。点击作品出处才会交给默认浏览器访问外部资料。系统运行时、浏览器及 Codex 有各自的网络行为。

从旧版升级请解压到新文件夹。若 0.1 已应用主题，请先用原版恢复。其他美化工具可按需暂停，避免画面叠加。0.2 不会自动改动旧管理器、设置或备份。移除时先在设置中取消登录启动、退出托盘程序，再删除本次解压的文件夹。需要清理偏好和 WebView 缓存时可另行删除 `%LOCALAPPDATA%\LumiereGallery020`。

[集成方式、实机验证范围与排错](docs/ENGINE.md) · [画作来源和校验值](docs/ARTWORKS.md) · [第三方声明](THIRD_PARTY_NOTICES.md) · [软件 MIT 许可](LICENSE)

## 从源码构建

在 Windows x64 上使用 PowerShell 和 .NET Framework 4.8 编译器。构建脚本从 NuGet 获取固定版本的 WebView2 SDK 并验证 SHA-256。也可传入相同的离线包。

```powershell
.\build.ps1
# Offline alternative
.\build.ps1 -SdkArchive .\Microsoft.Web.WebView2.1.0.4443.33.nupkg
```

构建输出在 `dist` 内。测试步骤见 [ENGINE](docs/ENGINE.md#tests)。发布问题时请写明 Windows 和客户端版本、显示比例、布局、作品与复现步骤。请勿提交原始对话截图、个人路径或浏览器配置目录。

## English

**[Download Windows x64](https://github.com/littlewangzai-orz/codex-lumiere-gallery/releases/download/v0.2.0-beta.1/LumiereGallery-0.2.0-beta.1-windows-x64.zip)** · [Release and checksum](https://github.com/littlewangzai-orz/codex-lumiere-gallery/releases/tag/v0.2.0-beta.1)

Lumière is an independent Windows companion for Codex. It includes 16 local paintings by Van Gogh, Monet and Mucha, motion effects, day and night rotation, and controls for the reading area, sidebars and composer. Selected Dynamic Skin components are included. No separate skin manager or Node.js installation is required.

1. Verify the unsigned ZIP, extract **all** files to a new directory, run `LumiereGallery.exe` and select **EN**. Recommended environment is Windows 11 x64 with .NET Framework 4.8+ and WebView2 Runtime. Some native status messages are in Chinese.
2. Pick an artwork and choose **Enable Codex canvas → Enable canvas**. Switch to the Microsoft Store version of Codex, or use **Desktop** to request Codex or Dot / Skydive via Windows. Availability depends on the installed package and account.
3. Use **Settings** to match the app layout and appearance. This is an external, click-through overlay with estimated panel positions. The screenshot above shows a simulated conversation. The canvas does not change the app UI, inspect conversations or capture the desktop.
4. Select **Turn off** to remove the layer. Closing the window leaves the gallery in the system tray. Quit via the tray to stop it completely. Enabling the canvas lasts for one session. Disable login startup before removing the portable folder. Settings live in `%LOCALAPPDATA%\LumiereGallery020`.

Distributed on GitHub without an official marketplace listing. [Integration and limitations](docs/ENGINE.md) · [Notices](THIRD_PARTY_NOTICES.md) · [Art credits](docs/ARTWORKS.md).
