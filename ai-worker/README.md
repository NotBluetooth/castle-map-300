# 城巡りAI（公開前ブランチ）
現時点では GitHub Pages に公開しません。AI_ENABLED は false が初期値です。

## 事前条件
- Cloudflare アカウント、Workers AI、Browser Run、AI Gateway Web Search API（検索は有料クレジットまたは検索提供元キーが必要）。
- 料金上限・自動補充設定を確認し、利用を許可した場合だけ有効化する。利用者のログインは不要。
- 徒歩経路の実線取得は OpenRouteService の API キー（Worker secret ORS_KEY）が必要。公共交通の実経路・時刻表 API は未接続で、未確認区間は破線と外部地図リンク。
- API キーを GitHub や HTML に書かない。

## 開発者の初回手順
Mac のリポジトリで対象ブランチを開き、node --test ai-worker/worker.test.mjs と node ai-worker/verify-release.mjs を実行。
ai-worker ディレクトリで npx wrangler login を一度実行。Cloudflare ダッシュボードで Web Search 利用条件と費用を確認し、Gateway を構成する。
npx wrangler deploy （無効状態でデプロイ）。
必要なら npx wrangler secret put ORS_KEY で経路キーを設定。
費用と利用上限の設定が済んだ場合だけ npx wrangler deploy --var AI_ENABLED:true を実行する。
リポジトリルートで node ai-worker/prepare-release.mjs https://実際のWorker名.workers.dev を実行。実際のAI推論・Web検索・Web本文取得・日程と座標が成功しなければ公開候補ファイルを作らない。
CI、スマホ・Mac・Windowsの回帰テスト、Service Workerの更新とオフライン試験後にのみ main へマージする。

注意: 無料利用は保証できない。公開APIはログインなしのためIP制限・全体20件/日を設けているが、Originチェックは本人認証ではない。費用リスクを確認するまでは公開しない。