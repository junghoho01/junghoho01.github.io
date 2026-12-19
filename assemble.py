"""Assemble the five static sites into a new folder for Cloudflare Pages."""
from pathlib import Path
import shutil
import subprocess
import sys

portfolio = Path(__file__).resolve().parent
root = portfolio.parent
output = Path(sys.argv[1]).resolve()
output.mkdir()
sites = {
    "": portfolio,
    "ruang-architecture": root,
    "axial-capital": root / "axial-capital",
    "orea-parfums": root / "orea-parfums",
}
for base, repo in sites.items():
    files = subprocess.check_output(["git", "ls-files", "-z"], cwd=repo)
    for name in files.decode().split("\0"):
        file = repo / name
        if file.suffix not in {".webp", ".jpg", ".html", ".css", ".svg", ".js"}:
            continue
        if file.is_symlink():
            raise ValueError(name)
        dest = output / base / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(file, dest)
    assert (output / base / "index.html").is_file()
