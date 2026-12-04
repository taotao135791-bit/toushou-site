# 投手官网

[taotao135791-bit/toushou](https://github.com/taotao135791-bit/toushou) 的官方网站。纯静态页面，没有构建步骤，直接部署在 GitHub Pages。

## 本地预览

```bash
python3 -m http.server 8765
```

打开 <http://127.0.0.1:8765/>。

## 下载链接怎么工作

页面不写死版本号。`assets/js/releases.js` 识别访客系统后，按顺序尝试三个来源，读取项目 `release-channels` 分支的 `stable.json`（macOS 和 Windows 是两条独立渠道，版本号可以不同）：

1. jsDelivr 镜像
2. raw.githubusercontent.com
3. GitHub API 的发布列表，按发布时间取第一个带对应安装包的正式版

三个来源都取不到时，回退到脚本里 `FALLBACK` 写死的版本号。页面上的默认链接也是这组版本号，所以即使脚本没跑，按钮也能下载。

GitHub 的 `/releases/latest` 目前指向的不是最新版本，所以没有用它。

## 目录

| 路径 | 内容 |
| --- | --- |
| `index.html` | 页面结构 |
| `assets/css/base.css` | 设计令牌、导航、首屏、页脚、下载条 |
| `assets/css/sections.css` | 读数来源、产品窗口、功能、工作方式、安全、下载 |
| `assets/js/releases.js` | 平台识别、版本解析、下载链接 |
| `assets/js/pitch.js` | 首屏柱子动画的路径计算 |
| `assets/js/motion.js` | 滚动进入、悬浮下载条 |
| `assets/fonts/` | 自托管字体和许可文本 |
| `assets/logos/` | 平台图标，取自产品仓库 |
| `assets/screenshot.png` | macOS 客户端首页截图，使用测试项目和测试会话 |
| `tools/subset-fonts.py` | 重新生成中文字体子集 |

## 改文案后重新生成字体子集

宋体和黑体按站内用字做了子集化。改了页面文案后跑：

```bash
pip install fonttools brotli
python3 tools/subset-fonts.py
```

## 部署

推送到 `main` 后，GitHub Pages 从仓库根目录发布。绑定自定义域名时加一个 `CNAME` 文件。

## 素材来源与许可

- 字体：Geist、Noto Serif SC、Noto Sans SC，均为 SIL Open Font License 1.1，许可文本在 `assets/fonts/`。
- 平台图标取自产品仓库，仅用于识别已接入的服务。商标及图形权利归各品牌所有。
- 产品截图截取自 macOS 客户端，用于展示产品界面。
