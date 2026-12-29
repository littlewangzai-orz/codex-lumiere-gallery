# Windows Beta 联动说明

只想看画或试配色时，使用画廊预览即可。联动需要本机已安装 **[Codex Dynamic Skin](https://github.com/CCDawn/Codex-Dynamic-Skin) 1.13.0**，并已在管理器中选择一个普通的本地壁纸主题。画廊不安装、不启动该引擎，也不会自动结束或重启 Codex。退出画廊只会停止画廊的轮换，已应用的主题会保留。

## 联动前

- 请先阅读上游项目关于使用本地调试功能的说明，自行决定是否使用。联动脚本只操作磁盘文件，不连接调试端口，不修改 Codex 应用包，也不接管 Dot 或 Skydive 的启动。
- 当前仅支持默认用户目录中原版 1.13.0 的一组固定文件。若检测到私人旧版、多个运行时、未知文件版本、自定义 `theme.css`、场景或外部媒体，联动会停止。保留原配置，继续使用画廊预览即可。
- 开启联动时，先结束管理器中的编辑操作。点击画廊的应用按钮并确认。只有成功接管后，计划轮换才能更新当前画作。画廊不注册计划任务。登录启动默认关闭，可在设置中主动开启。

## 预检与手动操作

从包含 `engine` 和 `web` 的目录打开 Windows PowerShell 5.1 或 PowerShell 7。预检会读取安装版本，检查图片和适配位置，并在内存中生成候选渲染器。它不会写入文件。去掉 `-DryRun` 就表示明确同意修改当前主题。

```powershell
.\engine\Apply.ps1 -Id starry-night -DryRun
.\engine\Apply.ps1 -Id starry-night -Intensity 82 -LeftPanel 18 -RightPanel 16 -Reading 12 -InputPanel 10 -Effects 68 -Blur 5
```

画作 ID 见 `web/catalog.json`。所有作品均使用本地 JPEG。《星月夜》的星光与旋涡由共享的场景脚本和样式绘制，无需视频解码。

| 参数 | 作用 |
| --- | --- |
| `-Palette adaptive` | 在本机根据上游原版渲染文件生成适配版本，使用画作配色、分区阅读和场景动效 |
| `-Palette native` | 使用原版渲染文件和静态壁纸，保留引擎原生界面 |
| `-Mode motion` 或 `-Mode still` | 在自适应模式开启或暂停动效。减少动态效果的系统偏好仍然有效 |
| `-Intensity`、`-Transparency` | 画作强度和引擎界面透明度，范围均为 0–100 |
| `-LeftPanel`、`-RightPanel`、`-Reading`、`-InputPanel` | 左栏、右栏、阅读区、输入区的透明度，范围均为 0–100 |
| `-Effects`、`-Blur` | 动效强度 0–100，阅读区柔焦 0–14 像素 |

命令成功后会输出一行 JSON，表示文件已校验。界面更新依赖上游引擎加载这些文件。若管理器重置了渲染器，画廊会暂停写入。再次打开管理器、升级引擎或卸载前，建议先还原。

## 备份与还原

首次联动先在 `%LOCALAPPDATA%\LumiereGalleryBeta\engine\backups\<编号>` 备份原渲染文件、主题、偏好和壁纸。原主题的图片或视频仍留在原位，请预留相应磁盘空间。图片、主题、偏好和渲染文件的摘要记录在本地。备份可能包含私人壁纸，请勿上传。

联动涉及 `%LOCALAPPDATA%\CodexDreamSkin` 下的四个文件。

| 相对路径 | 联动时的变化 |
| --- | --- |
| `manager-runtime\1.13.0\payload\assets\renderer-inject.js` | 自适应模式加入画廊的布局和样式，原生模式使用原文件 |
| `theme-preferences.json` | 设置 `codex-lumiere-beta` 的透明度 |
| `active-theme\lumiere-beta.jpg` | 创建画廊专用壁纸副本 |
| `active-theme\theme.json` | 指向画廊壁纸并记录分区、配色和动效设置 |

在画廊中选择还原，或执行以下命令。还原后，原文件按备份的字节恢复。联动期间新增的画廊壁纸副本和原本不存在的偏好文件会移除。备份目录保留，便于核对。

```powershell
.\engine\Restore.ps1 -DryRun
.\engine\Restore.ps1
```

写入期间使用与引擎一致的互斥锁，并在每次替换文件前检查摘要。四个文件依次提交。若因断电或文件锁定中断，`engine\pending.json` 会保留在画廊的数据目录。先解除占用，然后运行还原预检。预检通过后可还原至首次联动前的主题。

如果管理器已经恢复了原版渲染器，仍可运行还原。脚本会跳过与首次备份完全一致的文件，并恢复其余画廊文件。若某个文件既不匹配备份，也不匹配画廊记录，脚本会拒绝覆盖。此时请保存备份和更改，先核对报错中的文件与备份。不要删除状态标记、编辑摘要或强行部署旧文件。

## 开发者离线测试

测试需要自行准备未修改的上游 1.13.0 `payload` 副本和一个较短的本地临时目录。示例路径需要换成自己的路径。测试会在临时目录中复制必要的引擎文件，所有联动、冲突与恢复检查都带 `-TestStore`，使用隔离的位置和互斥锁。测试后会输出并保留隔离目录，便于检查。请勿将它加入仓库或发布包。

```powershell
.\engine\Test-Store.ps1 -Payload D:\fixtures\1.13.0\payload -Scratch D:\scratch
```

测试覆盖全画集预检、拒绝未授权的首次轮换、切换壁纸与渲染模式、完整还原、管理器提前恢复原版渲染器、写入中断恢复、外部编辑冲突、未知引擎和旧版共存保护。实机外观仍需在支持的客户端上单独确认。
