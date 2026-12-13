# Medal fanfares / 記念章の獲得音
The five original synthesised cues are always included and work without downloads. The optional import tool embeds the actual official MP3 assets after verifying and encoding all five. It also updates version.json and the service worker hash together. No runtime third-party requests are made.

| Tier | Source (planned/imported only when MEDAL_AUDIO contains data) |
| --- | --- |
| Bronze | [場面展開01-1（上昇）](https://otologic.jp/free/se/scene_change01.html) |
| Silver | [場面展開02-1（上昇）](https://otologic.jp/free/se/scene_change01.html) |
| Gold | [NES 和風 A06-1（クリア1）](https://otologic.jp/free/bgm/game-jp-nes01.html) |
| Crystal | [NES 和風 A06-2（クリア2）](https://otologic.jp/free/bgm/game-jp-nes01.html) |
| Legend | [GB RPG B14-4（勝利ショート）](https://otologic.jp/free/bgm/game-rpg-gb03.html) |

Original source audio by OtoLogic, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). [OtoLogic FAQ](https://otologic.jp/free/faq) permits redistribution with attribution. Any imported versions are shortened when necessary, faded out, volume-normalized, downmixed and re-encoded to mono MP3. The application displays the attribution for each actually embedded clip.

Import: `python3 scripts/import-medal-audio.py` (requires ffmpeg, ffprobe). Offline local import: download the official ZIP files and run with `--zip-dir /path/to/zip/files`. Inspect all clips and run the regression suite before merging or publishing. The branch-only GitHub Actions workflow attempts import and commits only after all tests pass. No force push and no production deployment.
