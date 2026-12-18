# 全地点オフライン調査ツール

城・史跡・資料館・位置未確定の登録地点を単一の ID 台帳に統合する。既存の出典台帳と取得済み結果を再利用する。公式資料の観測結果は、確認済みの歴史・営業時間・安全判定とは別扱い。

## 手元で実行
```sh
node tools/offline-research-inventory.cjs --selftest
python3 tools/offline-research-collect.py --selftest
node tools/offline-research-inventory.cjs research-work/offline-inventory.json
python3 tools/offline-research-collect.py --inventory research-work/offline-inventory.json --output research-work/offline-packs --offline
python3 tools/offline-research-collect.py --inventory research-work/offline-inventory.json --output research-work/offline-packs --limit 180
```

第2引数に信頼済みの history-compiled.json を指定すると、厳密に一致した文化庁の原資料の参考情報を再利用する。Wikipedia 草稿や未検証の叙述は公開済み史実にしない。

GitHub Actions は独立した排他グループで実行する。コード変更・3時間ごとの定期実行・手動実行で、既存データを先に配信してから期限切れ出典を1回最大180 URLずつ追加収集する。未取得優先、次に旧抽出形式、最終試行順で公平に巡回する。ホストごとの同時取得は1件、robots 制約と失敗時の待機を維持。30 URL ごとにチェックポイントを保存。HTTP 403/429/503 や robots による拒否が生じたホストは、その実行中は打ち切る。

32分割の SHA-256 パックを独立ブランチに保存。アプリは一括更新・保存で差分を取得し、全パックが検証できてから新しい一覧を有効にする。各地点の訪問・安全情報からオフラインで参照できる。過去の写真・訪問記録・地図のキャッシュには触れない。

台帳件数、出典付き地点数、取得成功地点数、構造化情報候補、歴史参考資料件数は別集計。未取得や通信不能は安全・公開中・情報完成の証明ではない。出典の利用条件と確認日は保持する。
名称が一致したページから営業時間・休館日・料金・徒歩時間・標高や比高の数値、歴史年号・遺構・展示・御城印・冬季規制の記載語を抽出する。本文を丸写しせず候補値とリンクを保持し、近隣の同名城・異なる地域の混同を抑える。登録出典から発見した同一ホストの案内ページを1地点最大4件追加巡回する。確認済みのデータは上書きしない。出典なし、未取得、規約による取得不可、候補のみは区別する。

## 自動評価
全地点の収録評価・根拠の充足状況を毎回再計算し、名称照合済みの新しい取得候補から、区間ごとの徒歩・登城負担、公開、歴史・展示、料金、御城印、地形、冬季規制・安全の判断材料を生成する。駅から資料館や登城口までの徒歩時間を城までの時間とは扱わない。往復の時刻表が未照合の場合は総合交通評価を確定しない。既存の確認済み判定・訪問記録は維持し、変更された出典を再照合対象として表示する。
