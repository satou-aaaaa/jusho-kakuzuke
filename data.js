// 重賞の格付け審査会の問題を作る（ブラウザと node の両方で使う）。
// 重賞の格（G1・G2・G3・リステッド）は、レースの「質」を表す数で目安が決まる。
// 年間レースレーティング＝その年の上位4着の公式レーティングの平均（牡牝混合のレースで入着した牝馬は +4ポンド）。
// パターンレースレーティング＝年間レースレーティングの3年平均。これが年齢・性別ごとの目安（物差し）以上かで格の目安が決まる。
// 出典は Asian Pattern Committee「Revised Ground Rules」（2024-04-23）と JRA「年間レースレーティング」（2026-12-01 に読んだ。
// 引用は共有フォルダ games/jusho-kakuzuke-research.md）。レース名・数字は作り話。賭け・馬券の話は入れない。
// 格は全部ここで計算する（決め打ちしない）。乱数 R は呼ぶ回数が同じ tag なら毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開したあとは変えず、変えるときは qa/run.mjs の PINS を作り直して PR に理由を書く。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];

  // 出典（画面の「なぜ」と「このゲームについて」に出す）
  const SRC = {
    apc: ["Asian Pattern Committee「Revised Ground Rules」（2024年4月）", "https://www.nhra.co.za/media/attachments/2024/05/15/revised-apc-ground-rules.pdf"],
    jra: ["JRA「年間レースレーティング」（2025年）", "https://www.jra.go.jp/datafile/ranking/jyusyo/2025.html"],
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const pick = (R, a) => a[ri(R, 0, a.length - 1)];

  // ---- 物差し（目安）：パターンレースレーティングがこの数以上なら、その格の目安を満たす（APC の表。ポンド）----
  const GRADES = ["G1", "G2", "G3", "リステッド", "格付けなし"];
  const GROUPS = {
    um: { name: "3歳以上・牡牝混合", age: "3歳以上", sex: "牡牝混合", lines: [115, 110, 105, 100] },
    uf: { name: "3歳以上・牝馬限定", age: "3歳以上", sex: "牝馬限定", lines: [111, 106, 101, 96] },
    "3m": { name: "3歳限定・牡牝混合", age: "3歳限定", sex: "牡牝混合", lines: [113, 108, 103, 98] },
    "3f": { name: "3歳限定・牝馬限定", age: "3歳限定", sex: "牝馬限定", lines: [109, 104, 99, 94] },
    "2m": { name: "2歳・牡牝混合", age: "2歳", sex: "牡牝混合", lines: [110, 105, 100, 95] },
    "2f": { name: "2歳・牝馬限定", age: "2歳", sex: "牝馬限定", lines: [106, 101, 96, 91] },
  };
  for (const [k, g] of Object.entries(GROUPS)) {
    g.sub = g.lines.map((v, i) => `${["G1", "G2", "G3", "L"][i]} ${v}`).join("・");
    g.ng = `このレースは「${g.name}」です。物差しは ${g.sub} です。`;
    g.id = k;
  }
  const GK = Object.keys(GROUPS);
  // 平均 avg のレースの格（GRADES の番号）。目安「以上」なら、その格
  const gradeOf = (cat, avg) => { const L = GROUPS[cat].lines; for (let i = 0; i < 4; i++) if (avg >= L[i] - 1e-9) return i; return 4; };
  const f1 = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, "");
  const avg3 = (ys) => Math.round((10 * (ys[0] + ys[1] + ys[2])) / 3) / 10; // 3年平均（小数1けた）
  const avg4 = (xs) => (xs[0] + xs[1] + xs[2] + xs[3]) / 4;

  // 線を越えたかの表（答えたあとに出す）：[格, 目安, 越えた？]
  const lineRows = (cat, avg) => GROUPS[cat].lines.map((v, i) => [GRADES[i], v, avg >= v - 1e-9]);

  // レース名（作り話）。実在のレース名と重ねない
  const NAMES = ["るりかけすステークス", "こはく記念", "わたぐもカップ", "ほしかげ賞", "みずがね記念", "ゆきみちステークス", "そよかぜカップ", "なないろ賞", "こもれび記念", "ぎんがステークス", "つきあかり賞", "あまつぶカップ"];
  const MEDIA = { shinsa: "格付けの審査", keisan: "数字を出す", kihon: "格付けのきほん" };
  // 1着賞金（万円・作り話）。格を決める数ではない
  const prizeOf = (R, g) => 100 * ri(R, [80, 50, 35, 22, 15][g], [200, 90, 60, 40, 25][g]);
  const sheet = (r) => [["レース", r.name], ["条件", GROUPS[r.cat].name], ["過去3年の平均レーティング", f1(r.avg)], ["今年の勝ち馬のレーティング", String(r.win)], ["1着賞金", `${r.prize.toLocaleString("ja-JP")}万円`]];
  const askText = (r) => `${r.name}（${GROUPS[r.cat].name}）。過去3年の平均 ${f1(r.avg)}・今年の勝ち馬 ${r.win}・1着賞金 ${r.prize.toLocaleString("ja-JP")}万円。\nこのレースの格は？`;
  // 選び肢：やさしいは答えのまわりの3つ（上から順）、ほかは5つ全部（上から順）
  // 3つの格の選び肢（やさしい）。R があれば、正解を含む3つの並びから1つをでたらめに選ぶ（正解がいつも真ん中にならない。2027-01-02 から。R が無い・古い日は今までどおり）
  const gradeOpts = (g, lv, R) => {
    if (lv !== 0) return GRADES.slice();
    const lo = Math.max(0, Math.min(2, g - 1)), st = R ? ri(R, Math.max(0, g - 2), Math.min(2, g)) : lo;
    return GRADES.slice(st, st + 3);
  };
  const whyOf = (r) => {
    const g = gradeOf(r.cat, r.avg), L = GROUPS[r.cat].lines;
    const pass = g < 4 ? `${GRADES[g]}の線 ${L[g]} 以上です` : `リステッドの線 ${L[3]} に届きません`;
    const up = g > 0 && g < 4 ? `（${GRADES[g - 1]}の線 ${L[g - 1]} には届かない）` : "";
    return `「${GROUPS[r.cat].name}」の物差しで、平均 ${f1(r.avg)} は${pass}${up}。勝ち馬1頭の数や賞金の額では決まりません。`;
  };

  // レースを作る：cat の物差しで、avg がどの線からも gap 以上はなれるように（exact なら線ちょうど）
  function race(R, cat, mode, fix = {}) {
    const L = GROUPS[cat].lines;
    for (let t = 0; t < 400; t++) {
      const lo = L[3] - 6, hi = L[0] + 5, base = ri(R, lo * 3, hi * 3);
      let ys = [0, 0, 0]; const d1 = ri(R, -4, 4), d2 = ri(R, -4, 4); ys = [Math.round(base / 3) + d1, Math.round(base / 3) + d2, 0]; ys[2] = base - ys[0] - ys[1];
      if (Math.abs(ys[2] - base / 3) > 6) continue;
      const avg = avg3(ys), near = Math.min(...L.map((v) => Math.abs(avg - v)));
      if (mode === "mid" && near < 1.5) continue;
      if (mode === "edge" && !(near <= 0.7)) continue;
      const g = gradeOf(cat, avg);
      if (fix.g != null && g !== fix.g) continue;
      if (fix.minG != null && g < fix.minG) continue;
      let win = Math.round(avg) + ri(R, 1, 7);
      if (fix.trap) { if (g === 0) continue; win = L[Math.max(0, g - 2)] + ri(R, 1, 4); }
      const prize = fix.trap ? prizeOf(R, Math.max(0, g - 2)) : prizeOf(R, g);
      return { cat, ys, avg, win, prize, name: pick(R, NAMES) };
    }
    return null;
  }
  // 格を選ぶ問題（2段目は「使った物差し」）
  function shinsa(cats, mode, extra = {}) {
    return (R, lv, fx) => {
      let r = null;
      for (let t = 0; t < 50 && !r; t++) r = race(R, pick(R, cats), mode, extra);
      const g = gradeOf(r.cat, r.avg), opts = gradeOpts(g, lv, fx && R);
      return { r, grp: r.cat, rows: sheet(r), lines: lineRows(r.cat, r.avg), media: MEDIA.shinsa, q: askText(r), opts, ans: GRADES[g], why: whyOf(r), v: `${r.cat}:${r.ys.join(".")}:${r.win}:${r.prize}:${r.name}` };
    };
  }
  // 問題1（依頼のとおり）：こえどステークス 3歳・牡牝混合・平均110・勝ち馬112 → G2
  const KOEDO = { name: "こえどステークス", cat: "3m", ys: [109, 111, 110], avg: 110, win: 112, prize: 4000 };
  function koedo() {
    return (R, lv, fx) => {
      const r = KOEDO, g = gradeOf(r.cat, r.avg);
      return { r, grp: r.cat, rows: sheet(r), lines: lineRows(r.cat, r.avg), media: MEDIA.shinsa, q: askText(r), opts: gradeOpts(g, lv, fx && R), ans: GRADES[g], why: whyOf(r), v: "koedo" };
    };
  }
  // 数の選び肢：正解が「大きさの真ん中」ばかりにならないよう、正解より小さい選び肢の数（0〜3）をでたらめに決める（2027-01-02 から。2026-12-22 game-fun：3択74/97・4択108/127が真ん中）
  const MID_FROM = "2027-01-02";
  const midFix = (tag) => { const m = /(\d{4}-\d\d-\d\d)/.exec(String(tag)); return !m || m[1] >= MID_FROM; };
  function byRank(R, ans, cand, n = 3) {
    const a = parseFloat(String(ans).replace(/[^0-9.]/g, "")), val = (x) => parseFloat(String(x).replace(/[^0-9.]/g, ""));
    const lo = cand.filter((x) => val(x) < a), hi = cand.filter((x) => val(x) > a);
    if (n !== 3) { // 決まりの問題：候補が足りる「小さい選び肢の数」だけから、同じ割合で選ぶ
      const ts = Array.from({ length: n + 1 }, (_, i) => i).filter((t) => lo.length >= t && hi.length >= n - t), t = ts[ri(R, 0, ts.length - 1)];
      return [...pickN(R, lo, t), ...pickN(R, hi, n - t)];
    }
    const t = ri(R, 0, 3);
    return lo.length >= t && hi.length >= 3 - t ? [...pickN(R, lo, t), ...pickN(R, hi, 3 - t)] : null;
  }
  // 3年の年間レースレーティングから、3年平均を出す
  function heikin() {
    return (R, lv, fix) => {
      let r, o;
      for (let t = 0; t < 100 && !o; t++) {
        r = race(R, pick(R, GK), "mid");
        if (!r) continue;
        const a = r.avg, cand = [...new Set([avg3([r.ys[0], r.ys[1], r.ys[2] + 3]), Math.max(...r.ys), Math.min(...r.ys), (r.ys[0] + r.ys[1]) / 2, r.win, ...(fix ? [avg3([r.ys[0], r.ys[1], r.ys[2] - 3]), avg3([r.ys[0] - 3, r.ys[1], r.ys[2]]), avg3([r.ys[0] + 3, r.ys[1], r.ys[2]])] : [])].map(f1))].filter((x) => x !== f1(a));
        if (cand.length >= 3) { const ds = fix ? byRank(R, f1(a), cand) : pickN(R, cand, 3); if (ds) o = { ans: f1(a), opts: shuffle(R, [f1(a), ...ds]) }; }
      }
      const y = r.ys.join("・");
      return { r, media: MEDIA.keisan, q: `${r.name}（${GROUPS[r.cat].name}）の年間レースレーティングは、3年前から順に ${y}。今年の勝ち馬は ${r.win}。\n格の目安にする「3年平均」は？`, opts: o.opts, ans: o.ans, why: `(${r.ys.join("＋")})÷3＝${o.ans}。格の目安は、勝ち馬1頭ではなく、年間レースレーティングの3年平均で見ます。`, v: `${r.ys.join(".")}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // 上位4着の公式レーティングから、年間レースレーティングを出す（牡牝混合で入着した牝馬は +4）
  const PLACE = ["1着", "2着", "3着", "4着"];
  function yon() {
    return (R, lv, fix) => {
      let xs, fi, o;
      for (let t = 0; t < 100 && !o; t++) {
        const b = ri(R, 100, 116); xs = [b + ri(R, 0, 4), b + ri(R, -2, 2), b + ri(R, -4, 1), b + ri(R, -5, 0)]; fi = ri(R, 1, 3);
        const add = xs.map((x, i) => (i === fi ? x + 4 : x)), ans = avg4(add);
        if (Math.abs(ans * 2 - Math.round(ans * 2)) > 1e-9) continue; // 平均は .0 か .5 だけ（丸めた数を答えにしない）
        const cand = [...new Set([avg4(xs), avg4(xs.map((x, i) => (i === fi ? x - 4 : x))), xs[0], (xs[0] + xs[1] + xs[2]) / 3, avg4(xs.map((x) => x + 4)), ...(fix ? [avg4(xs.map((x, i) => (i === fi || i === (fi % 3) + 1 ? x + 4 : x))), Math.max(...xs), avg4(xs.map((x, i) => (i === fi ? x + 8 : x)))] : [])].map(f1))].filter((x) => x !== f1(ans));
        if (cand.length >= 3) { const ds = fix ? byRank(R, f1(ans), cand) : pickN(R, cand, 3); if (ds) o = { ans: f1(ans), opts: shuffle(R, [f1(ans), ...ds]) }; }
      }
      const list = xs.map((x, i) => `${PLACE[i]} ${x}${i === fi ? "（牝馬）" : ""}`).join("・");
      return { media: MEDIA.keisan, q: `牡牝混合のレース。今年の上位4着の公式レーティングは ${list}。\nこの年の年間レースレーティングは？`, opts: o.opts, ans: o.ans, why: `牡牝混合のレースで入着した牝馬には4ポンドを足して数えます（${xs[fi]}→${xs[fi] + 4}）。4頭の平均で ${o.ans} です。`, v: `${xs.join(".")}:${fi}:${o.opts.indexOf(o.ans)}` };
    };
  }
  // 降格：年間レースレーティングが目安より3ポンドより多く低い（3歳限定は2ポンド）年が、2年続けば警告・3年続けば自動で格下げ（G3・リステッド）
  const KAKOU = ["そのまま", "警告の手紙", "自動で格下げ"];
  function kakou() {
    return (R) => {
      const cat = pick(R, ["um", "3m", "uf"]), gi = pick(R, [2, 3]), line = GROUPS[cat].lines[gi], d = cat === "3m" ? 2 : 3, n = ri(R, 0, 3);
      const low = () => line - d - ri(R, 1, 4), ok = () => line - d + ri(R, 0, 3); // low は「d ポンドより多く低い」、ok はそうでない
      const ys = [0, 1, 2].map((i) => (i >= 3 - n ? low() : ok()));
      const bad = ys.map((y) => y < line - d), cnt = bad[2] ? (bad[1] ? (bad[0] ? 3 : 2) : 1) : 0, ans = KAKOU[cnt >= 3 ? 2 : cnt === 2 ? 1 : 0];
      const opts = KAKOU.slice();
      return { media: MEDIA.shinsa, q: `${GROUPS[cat].name}の${GRADES[gi]}（目安 ${line}）。年間レースレーティングは、2年前から順に ${ys.join("・")}。\nこのあと、このレースはどうなる？`, opts, ans, why: `${cat === "3m" ? "3歳限定は2ポンド" : "3ポンド"}より多く低い（${line - d}より下）年は ${ys.map((y) => (y < line - d ? "✕" : "○")).join("")}。続けて2年なら警告の手紙、3年なら自動で格下げ（${GRADES[gi]}の決まり。条件を大きく変えると、あと1年もらえることもある）。`, v: `${cat}:${gi}:${ys.join(".")}` };
    };
  }
  // 決まりの問題（出典に書いてあること）。ans：答え、ws：まちがいの選び肢の候補（やさしいは2つ、ほかは3つ使う）、sit：問いの言い方
  // more（数の答えの決まりの問題だけ）：まちがいの数の候補を上下に足したもの。2027-01-02 から、正解より小さい選び肢の数を0〜n でならして選ぶ（正解が端にもなれる。2026-12-25 game-fun：g1 は3択で真ん中 60%・sansai は4択で 76%・hikui は 100%）。足したのはまちがいの数だけで、新しい事実は無い
  function fact(sit, ans, ws, more) {
    return (R, lv, fix) => {
      const si = ri(R, 0, sit.length - 1), n = lv === 0 ? 2 : 3;
      let ds = fix && more ? byRank(R, ans, more, n) : null;
      if (!ds) ds = pickN(R, ws, n);
      const all = more ? [...ws, ...more] : ws;
      return { media: MEDIA.kihon, q: sit[si], opts: shuffle(R, [ans, ...ds]), ans, v: `${si}:${ds.map((d) => all.indexOf(d)).join(".")}` };
    };
  }
  // 種類：id・難しさ・名前・ヒント2つ・出典・作り方。why は作るときに数から書く（決まりの問題は w）。2段目（物差し）は作った問題の grp
  const K = (id, lv, name, look, key, make) => ({ id, lv, name, look, key, src: ["apc", "jra"], make });
  const F = (id, lv, src, name, look, key, w, sit, ans, ws, more) => ({ id, lv, name, look, key, w, src, ans, ws, make: fact(sit, ans, ws, more) });
  const KINDS = [
    // ---- やさしい ----
    K("koedo", 0, "こえどステークスの格は？（問題1）", "3歳限定・牡牝混合の物差しを使います。", "3歳限定・牡牝混合の線は G1 113・G2 108・G3 103・L 98 です。", koedo()),
    K("ue0", 0, "3歳以上・牡牝混合の物差し", "3歳以上・牡牝混合の物差しは、G1 115 から5ずつ下がります。", "G1 115・G2 110・G3 105・リステッド 100。平均がどの線以上かを見ます。", shinsa(["um"], "mid")),
    F("kime", 0, ["apc", "jra"], "格の目安は、上位4着の平均の3年平均", "勝ち馬1頭だけで決まる？", "年間レースレーティング（上位4着の平均）の3年平均で見ます。",
      "格の目安は、その年の上位4着の公式レーティングの平均（年間レースレーティング）を、3年分平均した数で見ます。",
      ["重賞の格の目安にする数字は？", "G1・G2・G3 の目安を決めるのに使う数は？", "格付けの審査で、まず見る数字は？"], "上位4着の3年平均", ["勝ち馬1頭の数", "1着賞金の多さ", "出走した馬の数", "勝ちタイムの速さ"]),
    F("g1", 0, ["apc"], "3歳以上・牡牝混合の G1 は 115 以上", "いちばん上の格の線です。", "3歳以上・牡牝混合の物差しは 115・110・105・100 です。",
      "3歳以上・牡牝混合のレースでは、3年平均が 115 以上で G1 の目安を満たします（G2 110・G3 105・リステッド 100）。",
      ["3歳以上・牡牝混合のレースで、G1 の目安は3年平均がいくつ以上？", "3歳以上・牡牝混合の G1 の線は？", "G1 の目安（3歳以上・牡牝混合）は？"], "115", ["100", "105", "110", "120", "125"], ["95", "100", "105", "110", "120", "125", "130"]),
    F("yonchaku", 0, ["jra", "apc"], "年間レースレーティングは、上位4着の平均", "1着だけ？ 全部の馬？", "1着から4着までの馬の公式レーティングを平均します。",
      "年間レースレーティングは、そのレースの上位4着までの馬の公式レーティングの平均です（JRA の説明）。",
      ["年間レースレーティングは、何着までの馬の平均？", "その年のレースの質を表す数は、何頭の平均？", "年間レースレーティングに数える馬は？"], "1着から4着まで", ["1着だけ", "1着から3着まで", "出走した全部の馬", "1着から8着まで"]),
    // ---- ふつう ----
    K("wakai1", 1, "3歳限定・2歳のレースは、線が低い", "3歳限定は 113 から、2歳は 110 から始まります。", "3歳限定 113・108・103・98、2歳 110・105・100・95 です。", shinsa(["3m", "2m"], "mid")),
    K("himba1", 1, "牝馬限定のレースは、線が4ポンド低い", "同じ年齢の牡牝混合より4ポンド低い物差しです。", "3歳以上の牝馬限定は 111・106・101・96 です。", shinsa(["uf", "3f", "2f"], "mid")),
    K("kachi1", 1, "勝ち馬が強くても、格は上がらない", "勝ち馬1頭の数は、格を決める数ではありません。", "3年平均だけを物差しにあてます。", shinsa(["um", "3m", "uf"], "mid", { trap: true })),
    K("heikin1", 1, "3年平均を出す", "3年分を足して3でわります。", "勝ち馬の数は使いません。", heikin()),
    F("hikui", 1, ["apc"], "牝馬限定の物差しは、4ポンド低い", "同じ年齢の牡牝混合とくらべます。", "115 と 111、113 と 109 をくらべます。",
      "牝馬限定のレースの物差しは、同じ年齢の牡牝混合より4ポンド低くしてあります（G1 なら 115 と 111）。",
      ["牝馬限定のレースの物差しは、同じ年齢の牡牝混合より何ポンド低い？", "3歳以上の G1 の線：牡牝混合 115 と牝馬限定 111 の差は？", "牝馬限定戦の線は、牡牝混合よりどれだけ下？"], "4ポンド", ["同じ（下がらない）", "1ポンド", "10ポンド", "2ポンド"], ["1ポンド", "2ポンド", "3ポンド", "5ポンド", "8ポンド", "10ポンド"]),
    F("atarashi", 1, ["apc"], "新しく重賞になるレースは、G3 から", "いきなり G1 に入れる？", "特別な場合のほかは、G3 として入ります。",
      "重賞の目安を満たして新しく入るレースは、特別な場合のほかは G3 として入ります（APC の決まり）。",
      ["新しく重賞の仲間入りをするレースは、ふつうどの格から？", "目安を満たして初めて重賞になるレースの格は？", "新しい重賞は、特別な場合のほか、どの格で始まる？"], "G3 から", ["G1 から", "G2 から", "賞金の額で決める", "勝ち馬の数で決める"]),
    // ---- むずかしい ----
    K("sakai2", 2, "線のすぐそば：「以上」なら届いている", "線ちょうどは、その格の目安を満たします。", "どの物差しかを先に決めて、線と小数までくらべます。", shinsa(GK, "edge")),
    K("yon2", 2, "牝馬が入着したら +4 して平均", "牡牝混合のレースで入着した牝馬は？", "牝馬の数に4を足してから、4頭の平均を出します。", yon()),
    K("kakou2", 2, "目安を下回る年が続くと、格下げ", "下回った年が、続けて何年か数えます。", "続けて2年で警告の手紙、3年で自動で格下げ（G3・リステッド）。", kakou()),
    F("sansai", 2, ["apc"], "3歳限定は、2ポンドで下回りと数える", "降格の数え方は、3歳限定だけちがいます。", "ふつうは3ポンド、3歳限定は2ポンドより多く低いと数えます。",
      "降格を考えるとき、年間レースレーティングが目安より3ポンドより多く低い年を数えます。3歳限定のレースは2ポンドです。",
      ["降格を考えるとき、3歳限定のレースは目安より何ポンドより多く低い年を数える？", "3歳限定戦の「下回った年」の数え方は？", "格下げの数え方で、3歳限定だけちがう数は？"], "2ポンド", ["3ポンド", "4ポンド", "5ポンド", "1ポンド"], ["0.5ポンド", "1ポンド", "1.5ポンド", "3ポンド", "4ポンド", "5ポンド"]),
  ];
  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end
  // 1問を作る。tag は「種類|種」（例 "ue0|2026-12-01:d0"）。同じ tag ならいつも同じ問題
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv, midFix(tag)), grp = p.grp || null;
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: p.why || k.w, gwhy: grp ? `このレースは「${GROUPS[grp].name}」なので、その物差し（${GROUPS[grp].sub}）を使います。` : "", svg: "", type: "act", ...p, grp, src: (p.src || k.src).map((x) => SRC[x]) };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;
  // 第1回（EPOCH）の1問目は問題1（こえどステークス）にする
  const EPOCH = "2026-12-01";
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    if (date === EPOCH && !e.includes("koedo")) e[0] = "koedo";
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardTags(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }

  const JKZ = { KINDS, BY, GROUPS, GK, GRADES, LV, SRC, MEDIA, NAMES, KOEDO, KAKOU, EPOCH, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN, gradeOf, lineRows, avg3, avg4, f1, sheet };
  if (typeof module !== "undefined" && module.exports) module.exports = JKZ; else root.JKZ = JKZ;
})(typeof self !== "undefined" ? self : this);
