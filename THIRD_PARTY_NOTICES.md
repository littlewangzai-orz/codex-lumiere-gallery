# Third-party notices

## Included Codex Dynamic Skin components

This distribution includes modified portions of [Codex Dynamic Skin v1.13.0](https://github.com/CCDawn/Codex-Dynamic-Skin/tree/c6c99b3ed3b391a2e29e294e516bf91a03a5fe3d). Upstream files and local adaptations are listed here.

- [Windows renderer](https://github.com/CCDawn/Codex-Dynamic-Skin/blob/v1.13.0/windows/assets/renderer-inject.js) → `web/dynamic-skin.js`. Local image analysis, focus and safe-region estimates, palette generation and transitions. The code operates only on bundled images and the gallery’s own DOM. The Win32 transparent canvas, animated scenery and layout masks live in this project.
- [Windows launcher](https://github.com/CCDawn/Codex-Dynamic-Skin/blob/v1.13.0/windows/scripts/common-windows.ps1) → `src/Target.cs`. Adapted COM activation declarations and launcher with two fixed package entries and empty arguments.

No upstream manager, external watcher, debug client, store, SceneViewer, theme pack, wallpaper media or Node.js runtime is distributed. The [upstream license](https://github.com/CCDawn/Codex-Dynamic-Skin/blob/v1.13.0/LICENSE) follows.

MIT License

Copyright (c) 2026 Codex Dream Skin Studio contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## Microsoft WebView2

The Windows binary package includes the x64 loader, Core and WinForms libraries from Microsoft.Web.WebView2 1.0.4443.33. See WebView2-LICENSE.txt and WebView2-NOTICE.txt in that package. The [NuGet package](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4443.33) supplies both files at build time. The WebView2 Runtime is installed separately.

## Art and names

Original project code is MIT licensed. The paintings and their digital reproductions have separate rights information in [ARTWORKS](docs/ARTWORKS.md). That information also applies to images visible inside screenshots. This project is independent. Product and museum names identify the software or sources involved. No affiliation or endorsement is implied.
