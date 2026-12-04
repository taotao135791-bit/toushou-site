#!/usr/bin/env python3
"""按站内实际用字，重新生成思源宋体和思源黑体的子集文件。

改过页面文案后跑一遍，新用到的字才会进子集：
    python3 tools/subset-fonts.py             # 源字体不在本地时自动下载到临时目录
    python3 tools/subset-fonts.py --src DIR   # 指定已下载的源字体目录

依赖：pip install fonttools brotli
源字体是 Google Fonts 仓库里的可变字体（OFL 许可），体积各 20MB 左右，不随仓库提交。
"""
import argparse
import pathlib
import tempfile
import urllib.request

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "fonts"

SOURCES = {
    "NotoSerifSC": "https://github.com/google/fonts/raw/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
    "NotoSansSC": "https://github.com/google/fonts/raw/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf",
}

# 用字来源：页面和脚本里的全部非 ASCII 字符
TEXT_FILES = ["index.html", "assets/js/releases.js", "assets/js/pitch.js", "assets/js/motion.js"]
EXTRA = "，。、；：？！「」『』（）《》〈〉【】·…—→↓↑←“”‘’％"


def collect() -> str:
    chars = set(EXTRA)
    for rel in TEXT_FILES:
        for ch in (ROOT / rel).read_text(encoding="utf-8"):
            if ord(ch) > 0x7F:
                chars.add(ch)
    chars.update(chr(c) for c in range(0x20, 0x7F))
    return "".join(sorted(chars))


def build(src: pathlib.Path, dst: pathlib.Path, text: str) -> None:
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.notdef_outline = True
    font = TTFont(src)
    sub = subset.Subsetter(opts)
    sub.populate(text=text)
    sub.subset(font)
    font.flavor = "woff2"
    font.save(dst)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", type=pathlib.Path, help="源字体所在目录")
    args = parser.parse_args()

    text = collect()
    OUT.mkdir(parents=True, exist_ok=True)
    tmp = args.src or pathlib.Path(tempfile.mkdtemp(prefix="toushou-fonts-"))

    for name, url in SOURCES.items():
        src = tmp / f"{name}.ttf"
        if not src.exists():
            print(f"下载 {url}")
            urllib.request.urlretrieve(url, src)
        dst = OUT / f"{name}-subset.woff2"
        build(src, dst, text)
        print(f"{dst.relative_to(ROOT)}  {dst.stat().st_size / 1024:.0f} KB  ({len(text)} 个字符)")


if __name__ == "__main__":
    main()
