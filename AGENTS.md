# AGENTS.md

重賞の格付け審査会：架空の重賞レースの審査シート（条件・過去3年の平均レーティング・今年の勝ち馬・1着賞金）を見て、G1／G2／G3／リステッド／格付けなしを決める学習ゲーム（動画用。2026-12-01 satou さんの依頼）。答えたら、どの線を越えたかを表で見せる。1日5問と、数字を動かして格の変わる所を見る「審査室」。`index.html` と `data.js`（物差し・問題の種類と計算）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 物差しの表（出典どおり）・問題（15種類×3000問、別に書いた表で数え直す）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・2段目・審査室・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 物差しは Asian Pattern Committee「Revised Ground Rules」（2024-04-23）の表と、JRA「年間レースレーティング」の説明に書いてあることだけ（2026-12-01 に読んだ。引用は共有フォルダ `games/jusho-kakuzuke-research.md`）。3歳以上・牡牝混合 115/110/105/100、3歳限定 113/108/103/98、2歳 110/105/100/95、牝馬限定はそれぞれ4ポンド下。表を変えるときは出典を読み直し、`qa/run.mjs` の `TABLE`・`FACT` も直す。
- 格は決め打ちしない。`data.js` の `gradeOf` が3年平均と物差しから出す（線ちょうどは届いている＝「以上」）。QA は別に書いた表で数え直す。勝ち馬と賞金は格を決めない数（わざと見せる）。
- 問題1「こえどステークス（3歳限定・牡牝混合・平均110・勝ち馬112）→ G2」は依頼のとおりに入れ（`koedo`）、第1回（2026-12-01）の1問目と審査室のはじめの例にしている。数を変えない。
- レース名・数字・賞金は作り話。実在のレース名・競馬場の名前を出さない。お金を賭ける話・馬券の話を入れない（QA が見る）。
- 問題は3つの形。格を決める問題（`shinsa`・`koedo`）は正解したら2段目「使った物差しは？」（6つ）。計算の問題（3年平均・年間レースレーティング）と降格の問題、決まりの問題（`F`）に2段目は無い。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`（3日分の5問と上級）を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目・復習（1→3→7日後）。記録 `jkz-v1`・文字 `jkz-fs`・復習 `jkz-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）・引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）・game-core・kiroku・GameStore は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は くじびき市民会議（kuji-kaigi）から写した。写し元の言葉が残っていないかを QA が見る。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
