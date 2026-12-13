#!/usr/bin/env python3
"""Import five CC BY 4.0 OtoLogic jingles from the official ZIP archives.
Works on a checkout with python3, ffmpeg and ffprobe. No external runtime fetch.
Usage: python3 scripts/import-medal-audio.py [--zip-dir DIRECTORY]
"""
import argparse
import base64
import hashlib
import io
import json
import pathlib
import re
import subprocess
import tempfile
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
SE = "https://otologic.jp/free/se/scene_change01.html"
NES = "https://otologic.jp/free/bgm/game-jp-nes01.html"
GB = "https://otologic.jp/free/bgm/game-rpg-gb03.html"
SOURCES = {
    "bronze": ("se/mp3-zip/Scene_Change01-mp3.zip", "Scene_Change01-1", "場面展開01-1（上昇）", SE, 2.0),
    "silver": ("se/mp3-zip/Scene_Change02-mp3.zip", "Scene_Change02-1", "場面展開02-1（上昇）", SE, 3.0),
    "gold": ("bgm/mp3-zip/NES-JP-A06-mp3.zip", "NES-JP-A06-1", "NES 和風 A06-1（クリア1）", NES, 4.0),
    "crystal": ("bgm/mp3-zip/NES-JP-A06-mp3.zip", "NES-JP-A06-2", "NES 和風 A06-2（クリア2）", NES, 5.0),
    "legend": ("bgm/mp3-zip/GB-RPG-B14-mp3.zip", "GB-RPG-B14-4", "GB RPG B14-4（勝利ショート）", GB, 7.0),
}
MAX_ZIP = 24 * 1024 * 1024
MAX_SOURCE = 12 * 1024 * 1024
def sha(data):
    return hashlib.sha256(data).hexdigest()

def get_zip(path, local):
    url = "https://otologic.jp/sounds/" + path
    if local is not None:
        f = local / pathlib.PurePosixPath(path).name
        if f.stat().st_size > MAX_ZIP:
            raise ValueError(f"ZIP too large: {f.name}")
        data = f.read_bytes()
    else:
        req = urllib.request.Request(url, headers={"User-Agent": "CastleMap-MedalAudio/1.0"})
        with urllib.request.urlopen(req, timeout=40) as r:
            if not r.geturl().startswith("https://otologic.jp/"):
                raise ValueError("Unexpected download host")
            data = r.read(MAX_ZIP + 1)
    if not 0 < len(data) <= MAX_ZIP:
        raise ValueError("ZIP download size invalid")
    return data, url

def extract(zip_bytes, stem):
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as z:
        matches = [i for i in z.infolist()
                   if not i.is_dir() and pathlib.PurePosixPath(i.filename.replace("\\", "/")).name.casefold().startswith(stem.casefold())
                   and i.filename.casefold().endswith(".mp3")]
        if len(matches) != 1 or not 0 < matches[0].file_size <= MAX_SOURCE:
            raise ValueError("Missing/ambiguous source MP3: " + stem)
        return z.read(matches[0]), matches[0].filename

def duration(file):
    raw = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                  "-of", "default=noprint_wrappers=1:nokey=1", str(file)], timeout=20)
    value = float(raw.decode().strip())
    if not 0 < value < 180:
        raise ValueError("Invalid source duration")
    return value

def transcode(data, limit, directory):
    src, dst = directory / "in.mp3", directory / "out.mp3"
    src.write_bytes(data)
    seconds = min(duration(src), limit)
    if seconds < .2:
        raise ValueError("Source too short")
    fade = min(.25, seconds * .25)
    filt = f"loudnorm=I=-20:TP=-2:LRA=11,afade=t=out:st={seconds-fade:.3f}:d={fade:.3f}"
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src),
                    "-t", f"{seconds:.3f}", "-af", filt, "-map_metadata", "-1",
                    "-ac", "1", "-ar", "32000", "-c:a", "libmp3lame", "-b:a", "80k", str(dst)],
                   check=True, timeout=60)
    raw = dst.read_bytes()
    if not 0 < len(raw) <= 100_000 or duration(dst) > limit + .2:
        raise ValueError("Encoded output not within bounds")
    return raw, round(duration(dst), 3)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--zip-dir", type=pathlib.Path)
    opts = parser.parse_args()
    bgm, manifest, worker = [ROOT / n for n in ("castle-bgm.js", "version.json", "sw.js")]
    old = bgm.read_bytes()
    old_manifest = manifest.read_bytes()
    old_sw = worker.read_text(encoding="utf-8")
    release = json.loads(old_manifest)
    asset = release["assets"]["castle-bgm.js"]
    if asset != {"bytes": len(old), "sha256": sha(old)} or ("MANIFEST_SHA='" + sha(old_manifest) + "'") not in old_sw:
        raise ValueError("Release integrity mismatch before import; refusing partial update")
    archives, tracks = {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        for tier, (path, stem, title, page, limit) in SOURCES.items():
            if path not in archives:
                archives[path] = get_zip(path, opts.zip_dir)
            archive, url = archives[path]
            source, member = extract(archive, stem)
            raw, seconds = transcode(source, limit, pathlib.Path(tmp))
            tracks[tier] = {"data": base64.b64encode(raw).decode("ascii"),
                            "title": title, "page": page, "source": url, "member": member,
                            "author": "OtoLogic", "license": "CC BY 4.0",
                            "duration": seconds, "sha256": sha(raw),
                            "changes": "Trim if needed, fade out, loudness normalize, mono MP3 re-encode"}
            print(f"{tier}: {title}, {seconds}s, {len(raw)} bytes")
    new_bgm, n = re.subn(r"^const MEDAL_AUDIO=Object\.freeze\(.*\); // MEDAL_AUDIO_GENERATED$",
                         lambda _: "const MEDAL_AUDIO=Object.freeze(" +
                         json.dumps(tracks, ensure_ascii=False, separators=(",", ":")) +
                         "); // MEDAL_AUDIO_GENERATED",
                         old.decode("utf-8"), flags=re.MULTILINE)
    if n != 1:
        raise ValueError("Missing or duplicated generated marker")
    new_bytes = new_bgm.encode("utf-8")
    release["assets"]["castle-bgm.js"] = {"bytes": len(new_bytes), "sha256": sha(new_bytes)}
    new_manifest = (json.dumps(release, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    new_sw = old_sw.replace("MANIFEST_SHA='" + sha(old_manifest) + "'", "MANIFEST_SHA='" + sha(new_manifest) + "'")
    # Only change the three release files after all five source files have decoded successfully.
    for path, content in ((bgm, new_bytes), (manifest, new_manifest), (worker, new_sw.encode("utf-8"))):
        temp = path.with_suffix(path.suffix + ".tmp")
        temp.write_bytes(content)
        temp.replace(path)
    print("PASS: five licensed offline audio clips and release hashes updated")
if __name__ == "__main__":
    main()
