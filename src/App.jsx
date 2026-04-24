import React, { useState, useEffect } from "react";

const FONT_RETRO = '"Press Start 2P", "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, monospace';

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function fmtDelta(n) {
  if (n > 0) return `+${n}`;
  return `${n}`;
}

function toneBadge(tone) {
  if (tone === "good") return "良好";
  if (tone === "warn") return "要注意";
  return "危険";
}

function moodText(n) {
  if (n >= 6) return "ご機嫌";
  if (n >= 2) return "やや良";
  if (n >= -1) return "普通";
  if (n >= -5) return "不満";
  return "危険";
}

function getGameOverReason({ turfHp, playerMood, bossMood }) {
  if (turfHp <= 0) return "芝死亡（turfHp が 0 以下）";
  if (playerMood <= -10) return "選手激怒（playerMood が -10 以下）";
  if (bossMood <= -10) return "上司激怒（bossMood が -10 以下）";
  return null;
}

function barColor(kind, ratio01) {
  if (kind === "turf") {
    if (ratio01 >= 0.7) return "#2ed573";
    if (ratio01 >= 0.35) return "#ffc107";
    return "#ff4757";
  }
  if (ratio01 >= 0.66) return "#2ed573";
  if (ratio01 >= 0.33) return "#ffc107";
  return "#ff4757";
}

function bigTurfFaceEmoji(turfCondition, turfHp) {
  if (turfHp < 35) return "😰";
  if (turfCondition === "good") return "😊";
  if (turfCondition === "normal") return "😐";
  return "😠";
}

function faceFromEffectP(p) {
  if (p > 0) return "😊";
  if (p === 0) return "😐";
  if (p <= -3) return "😰";
  return "😠";
}

function faceFromEffectB(b) {
  if (b > 0) return "😊";
  if (b === 0) return "😐";
  if (b <= -2) return "😰";
  return "😠";
}

function faceFromEffectT(t) {
  if (t > 0) return "😊";
  if (t === 0) return "😐";
  if (t <= -2) return "😰";
  return "😠";
}

const CARRY_OVER_LINES = [
  "さっきの判断、効いてきてる",
  "前の無理が今出てる",
  "ツケが回ってきたな",
  "さっきの選択、ここで響く",
  "あの時の判断、やっぱり重い",
];

function pickCarryOverLine() {
  return CARRY_OVER_LINES[Math.floor(Math.random() * CARRY_OVER_LINES.length)];
}

const REACTION_LABEL_COL = { player: "#7dd3fc", boss: "#9ca3af", turf: "#4ade80" };

function ReactionMessage({ line, labelColor, face, styleLine }) {
  const t = line ?? "";
  const idx = t.indexOf("：");
  return (
    <div style={styleLine}>
      <span style={{ marginRight: 4, fontSize: 14, lineHeight: 1.25 }}>{face ?? ""}</span>
      {idx === -1 ? (
        <span style={{ color: labelColor }}>{t}</span>
      ) : (
        <>
          <span style={{ color: labelColor }}>{t.slice(0, idx + 1)}</span>
          <span style={{ color: "#e5edf8" }}>{t.slice(idx + 1)}</span>
        </>
      )}
    </div>
  );
}

function complaintAccentColor(s) {
  if (s.startsWith("👤")) return REACTION_LABEL_COL.player;
  if (s.startsWith("👔")) return REACTION_LABEL_COL.boss;
  if (s.startsWith("🌧") || s.startsWith("🌱")) return REACTION_LABEL_COL.turf;
  return "#eef3ff";
}

function turfVisual(condition) {
  if (condition === "good") return { bg: "rgba(46,213,115,0.16)", border: "rgba(46,213,115,0.28)", text: "#d7ffe8", label: "GOOD" };
  if (condition === "normal") return { bg: "rgba(46,213,115,0.10)", border: "rgba(255,193,7,0.26)", text: "#f2ffe7", label: "NORMAL" };
  return { bg: "rgba(255,71,87,0.14)", border: "rgba(255,71,87,0.30)", text: "#ffe8ea", label: "BAD" };
}

function dangerToneFromTurfHp(turfHp) {
  if (turfHp >= 70) return "good";
  if (turfHp >= 35) return "warn";
  return "bad";
}

function dangerToneFromStress(stress) {
  if (stress <= 4) return "good";
  if (stress <= 8) return "warn";
  return "bad";
}

function resultIcon({ deltaTurf, stressDelta, chainText }) {
  if (chainText) return "💀";
  if (deltaTurf <= -15 || stressDelta >= 4) return "💀";
  if (deltaTurf <= -5 || stressDelta >= 2) return "⚠️";
  return "👍";
}

const REACTION_POOLS = {
  player: {
    good: [
      "👤 選手：お、今日は分かってんじゃん。…明日も頼むわ",
      "👤 選手：これは通る。次もこの路線で頼む",
      "👤 選手：現場の声、ちゃんと聞いたね。評価する",
    ],
    normal: [
      "👤 選手：まあいいけどさ…ギリ許す",
      "👤 選手：ふーん。やった感だけはあるね",
      "👤 選手：微妙だが、まだギリ許容範囲かな",
      "👤 選手：期待はしてないけど、悪くはない",
      "👤 選手：うーん…判断は分かる。体感は別腹だけど",
    ],
    bad: [
      "👤 選手：うわ、微妙。昨日の自分が否定してる",
      "👤 選手：は？ それで試合やれって？ 無理なんだが",
      "👤 選手：無理ゲー感ある。ピッチが味方しないんだけど",
      "👤 選手：その一手、現場だけがツラいやつじゃん",
    ],
  },
  boss: {
    good: [
      "👔 上司：うむ。資料に書ける判断だ。良い",
      "👔 上司：筋が通ってる。説明もつく",
      "👔 上司：この判断なら上も黙るだろう",
    ],
    normal: [
      "👔 上司：まぁ…今回は見逃す。今回はな",
      "👔 上司：可もなく不可もなく。で、根拠は？",
      "👔 上司：保留に一票。数字で持ってこい",
      "👔 上司：悪くはない。ただし次は見てるぞ",
      "👔 上司：様子見、が正解って日もある",
    ],
    bad: [
      "👔 上司：その判断、稟議通らんぞ。顔を見て言え",
      "👔 上司：コストも見た目も負けた。才能だな（皮肉）",
      "👔 上司：説明しろ。今すぐ。沈黙は不利だ",
      "👔 上司：その線、経営の地雷原だぞ",
    ],
  },
  turf: {
    good: [
      "🌱 芝：回復…！ 今日は生きてるって感じがする",
      "🌱 芝：呼吸が戻った。踏んでも逃げない",
      "🌱 芝：このまま守れば伸びる。攻めすぎ注意",
    ],
    normal: [
      "🌱 芝：助かった…ギリ踏ん張れる",
      "🌱 芝：変化なし。淡々と耐久試験",
      "🌱 芝：まだ持つ。でも踏みつけは控えめに",
      "🌱 芝：ギリギリの均衡。判断が命取りになりやすい",
      "🌱 芝：良くも悪くも…今日は中庸だね",
    ],
    bad: [
      "🌱 芝：ちょっと痛い…でもまだ折れない",
      "🌱 芝：無理…それ、理論上は正しいやつ…",
      "🌱 芝：踏んだら鳴く。声が枯れる前に頼む",
      "🌱 芝：もう限界近い。優しさがダメージになる日",
    ],
  },
};

function reactionTierPlayer(p) {
  if (p >= 3) return "good";
  if (p <= -3) return "bad";
  return "normal";
}

function reactionTierBoss(b) {
  if (b >= 2) return "good";
  if (b <= -2) return "bad";
  return "normal";
}

function reactionTierTurf(t) {
  if (t >= 3) return "good";
  if (t <= -3) return "bad";
  return "normal";
}

function pickRandomExcluding(pool, exclude) {
  const filtered = exclude ? pool.filter((line) => line !== exclude) : pool;
  const list = filtered.length ? filtered : pool;
  const idx = Math.floor(Math.random() * list.length);
  return list[idx];
}

function getReactions(effects, prev) {
  const pTier = reactionTierPlayer(effects.P);
  const bTier = reactionTierBoss(effects.B);
  const tTier = reactionTierTurf(effects.T);

  return {
    player: pickRandomExcluding(REACTION_POOLS.player[pTier], prev?.player),
    boss: pickRandomExcluding(REACTION_POOLS.boss[bTier], prev?.boss),
    turf: pickRandomExcluding(REACTION_POOLS.turf[tTier], prev?.turf),
  };
}

function getOverallLine(effects, meta) {
  const { P, B, T } = effects;
  const { stressDelta, chainText, turfConditionAfter } = meta;

  if (chainText) return `${pickCarryOverLine()}。『一手遅い』が現場の正解。`;
  if (stressDelta >= 3) return "理論的には正しい。現場の心が先に折れる。";
  if (turfConditionAfter === "bad" && T <= 0) return "芝が弱いのに、さらに詰めた。未来が泣いてる。";
  if (P >= 2 && B >= 2 && T >= 2) return "奇跡。次のラウンドで現実が殴り返してくる前触れ。";
  if (T <= -2 && (P > 0 || B > 0)) return "その判断、映える。芝は黙って死ぬだけ。";
  if (P < 0 && B < 0 && T > 0) return "芝は助かった。人間関係は助からなかった。";
  if (P <= 0 && B >= 1 && T <= 0) return "上司の機嫌だけ買った。現場と芝は置き去り。";
  if (P >= 1 && B <= 0 && T >= 1) return "現場は快適、芝も元気。稟議だけ荒れる。";
  if (P === 0 && B === 0 && T === 0) return "一応やった感は出た。成果は出てない。";
  if (P <= 0 && B <= 0 && T <= 0) return "全方面に刺さった。才能がある（悪い意味で）。";
  return "理論的には正しい。現場では違う。";
}

function stepCondition(prev, tEffect) {
  // Tがマイナスなら悪化、プラスなら改善（強いプラスのみ改善）
  if (tEffect <= -1) {
    if (prev === "good") return "normal";
    return "bad";
  }
  if (tEffect >= 2) {
    if (prev === "bad") return "normal";
    return "good";
  }
  return prev;
}

function getBetrayalEvent(tag, stressLevel, turfCondition) {
  // ストレス高いほど裏切りやすい（30%→最大45%）
  const p = 0.3 + Math.min(0.15, Math.max(0, stressLevel - 5) * 0.03);
  if (Math.random() >= p) return null;

  const wetPool = [
    { text: "🌧 裏切り：予想外の追い雨。全部ぬかるんだ", delta: { P: -1, B: -1, T: -2 }, turfHpDelta: -10, weather: "rain" },
    { text: "🌧 裏切り：湿度が落ちない。乾かす気持ちだけが先走る", delta: { P: -1, B: 0, T: -1 }, turfHpDelta: -5, weather: "humid" },
    { text: "🌧 裏切り：風が止んだ。『乾く』という概念が失踪", delta: { P: 0, B: -1, T: -1 }, turfHpDelta: -5, weather: "calm" },
  ];
  const dryPool = [
    { text: "🌧 裏切り：夜に雨。散水が『過湿』に変わった", delta: { P: -1, B: -1, T: -2 }, turfHpDelta: -10, weather: "rain" },
    { text: "🌧 裏切り：曇天。乾かしたつもりが乾かない", delta: { P: -1, B: 0, T: -1 }, turfHpDelta: -5, weather: "cloud" },
    { text: "🌧 裏切り：猛暑。芝は焦げ、現場は溶ける", delta: { P: -1, B: 0, T: -2 }, turfHpDelta: -10, weather: "heat" },
  ];

  const pool = tag === "wet" ? wetPool : dryPool;
  const pick = pool[Math.floor(Math.random() * pool.length)];

  // 芝が悪い時は裏切りが刺さりやすい（軽い下駄）
  if (turfCondition === "bad" && (pick.weather === "rain" || pick.weather === "humid")) {
    return { ...pick, text: `${pick.text}（弱った芝に直撃）`, turfHpDelta: pick.turfHpDelta - 5 };
  }
  return pick;
}

function getChainEvent({ turfConditionBefore, scenarioTag, betrayal, effects }) {
  // 前ラウンドの因果：状態 × 天候/状況 × 選択結果
  if (turfConditionBefore === "bad") {
    if (betrayal?.weather === "rain" || betrayal?.weather === "humid" || scenarioTag === "wet") {
      return {
        text: `🦠 ${pickCarryOverLine()}。弱った芝が雨にやられた`,
        delta: { P: 0, B: -1, T: -3 },
        turfHpDelta: -15,
        stressDelta: 2,
      };
    }
  }

  if (scenarioTag === "dry" && (betrayal?.weather === "heat" || effects.T <= -1)) {
    return {
      text: `🔥 ${pickCarryOverLine()}。乾燥＋熱でキく`,
      delta: { P: -1, B: 0, T: -2 },
      turfHpDelta: -10,
      stressDelta: 1,
    };
  }

  if (turfConditionBefore === "good" && effects.T >= 2 && !betrayal) {
    return {
      text: `✨ さっきの方向けが回復に効いてる。作業が一歩ラクに`,
      delta: { P: 0, B: 0, T: 1 },
      turfHpDelta: 5,
      stressDelta: -1,
    };
  }

  return null;
}

function getScenario({ round, turfCondition, stressLevel }) {
  const baseWet = {
    id: "wet-base",
    tag: "wet",
    situation: "気温28℃ 湿度85% 前日雨 芝はやや軟弱",
    complaints: ["👤 止まる、刈れ", "👔 見た目重い、映えろ", "🌧 夕方の雨、努力リセット"],
    choices: [
      { id: "cut-low", text: "刈高を下げる", risk: "⚠️芝ダメージ/泥沼", effects: { P: 2, B: 1, T: -3 } },
      { id: "keep", text: "現状維持", risk: "⚠️クレーム蓄積", effects: { P: -1, B: -1, T: 2 } },
      { id: "wait-dry", text: "乾かしてから判断", risk: "⚠️先送り/機会損失", effects: { P: 1, B: 0, T: 1 } },
    ],
  };

  const baseDry = {
    id: "dry-base",
    tag: "dry",
    situation: "晴天続き 芝は乾燥気味",
    complaints: ["👤 硬い、足が死ぬ", "👔 水コスト見てる", "🌧 晴天続き、乾く"],
    choices: [
      { id: "water-heavy", text: "しっかり散水", risk: "⚠️過湿/コスト", effects: { P: 2, B: -2, T: 2 } },
      { id: "endure", text: "我慢して維持", risk: "⚠️選手キレる", effects: { P: -2, B: 1, T: -2 } },
      { id: "water-light", text: "軽く散水", risk: "⚠️中途半端", effects: { P: 1, B: 0, T: 1 } },
    ],
  };

  const disease = {
    id: "disease-risk",
    tag: "wet",
    situation: "芝が弱り気味。葉が薄く、踏圧に負け始めている（病害リスク↑）",
    complaints: ["👤 足元ヤバい", "👔 張替え話NG", "🌧 雨×弱芝＝最悪"],
    choices: [
      { id: "protect", text: "保護優先（踏圧対策）", risk: "⚠️見た目ダウン", effects: { P: -1, B: -1, T: 3 } },
      { id: "cosmetic", text: "見た目優先（軽く攻める）", risk: "⚠️病害加速", effects: { P: 1, B: 2, T: -2 } },
      { id: "minimal", text: "最低限の補修", risk: "⚠️どっちつかず", effects: { P: 0, B: 0, T: 1 } },
    ],
  };

  const complaintSurge = {
    id: "complaint-surge",
    tag: round % 2 === 0 ? "wet" : "dry",
    situation: "連戦で現場が疲弊。小さな不満が『大問題』に見える日（クレーム増量）",
    complaints: ["👤 全部イラ、芝のせい", "👔 現場荒れ、報告が怖い", "🌧 ストレスで判断ズレ"],
    choices: [
      { id: "appease-player", text: "選手の機嫌を取る", risk: "⚠️上司不機嫌", effects: { P: 2, B: -2, T: 0 } },
      { id: "appease-boss", text: "上司の顔色を取る", risk: "⚠️選手爆発", effects: { P: -2, B: 2, T: 0 } },
      { id: "triage", text: "優先順位を切る（現場運用）", risk: "⚠️誰も褒めない", effects: { P: 0, B: 0, T: 1 } },
    ],
  };

  // 分岐優先度：芝がbad → 病害／ストレス高 → クレーム増量／それ以外は交互
  if (turfCondition === "bad") return disease;
  if (stressLevel >= 6) return complaintSurge;
  return round % 2 === 1 ? baseWet : baseDry;
}

function getFutureHint({ turfCondition, stressLevel, scenarioTag }) {
  const hints = [];
  if (turfCondition === "bad") hints.push("🌱 芝が弱っている：雨が来ると病害リスク↑");
  if (turfCondition === "good") hints.push("🌱 芝の調子は良い：守れば伸びる、攻めると崩れる");
  if (stressLevel >= 6) hints.push("🧠 ストレス蓄積中：裏切り確率↑ / クレーム増量の兆し");
  if (stressLevel >= 9) hints.push("⚠️ 限界域：小さな失敗が致命傷になる");
  if (scenarioTag === "wet") hints.push("🌧 湿り気の日：踏むと終わる、見た目を触ると刺さる");
  if (scenarioTag === "dry") hints.push("☀️ 乾燥の日：硬さは不満を産む、焦りはダメージを産む");
  return hints.slice(0, 3);
}

function getFinalSummary({ roundsPlayed, totalTurfDelta, totalPlayerDelta, totalBossDelta, maxStress, finalCondition }) {
  const bias = totalPlayerDelta - totalBossDelta;
  const turfBias = totalTurfDelta;

  let style = "奇跡のバランス型";
  if (maxStress >= 10) style = "ギリギリ綱渡り管理";
  if (turfBias <= -20) style = "攻めすぎて崩壊";
  if (turfBias >= 20) style = "守りすぎた管理";
  if (bias >= 6) style = "現場優先型（上が泣く）";
  if (bias <= -6) style = "上司最優先型（現場が泣く）";

  const grade =
    finalCondition === "good" && maxStress <= 6
      ? "S"
      : finalCondition === "normal" && maxStress <= 8
        ? "A"
        : finalCondition === "bad" && roundsPlayed >= 3
          ? "C"
          : "B";

  const note =
    grade === "S"
      ? "未来を守った。しかも人間関係も燃えてない。珍しい。"
      : grade === "A"
        ? "大事故は避けた。が、次の自分が同じ判断をするとは限らない。"
        : grade === "B"
          ? "勝ち筋は見えた。たぶん。次は別の選択で未来が変わる（はず）。"
          : "崩れた理由は分かる。分かるが、次も同じ罠に落ちる。人間だもの。";

  return { style, grade, note };
}

export default function App() {
  // core
  const [turfHp, setTurfHp] = useState(100);
  const [playerMood, setPlayerMood] = useState(0);
  const [bossMood, setBossMood] = useState(0);
  const [round, setRound] = useState(1);

  // persistent meta
  const [turfCondition, setTurfCondition] = useState("good"); // good | normal | bad
  const [stressLevel, setStressLevel] = useState(0);

  // phase
  const [phase, setPhase] = useState("decision"); // decision | result
  const [pickedId, setPickedId] = useState(null);
  const [result, setResult] = useState(null);
  const [revealStep, setRevealStep] = useState(0); // 0..5
  const [timers, setTimers] = useState([]);
  const [history, setHistory] = useState([]);
  const [lastReactions, setLastReactions] = useState({ player: "", boss: "", turf: "" });

  // stats for summary
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [totalTurfDelta, setTotalTurfDelta] = useState(0);
  const [totalPlayerDelta, setTotalPlayerDelta] = useState(0);
  const [totalBossDelta, setTotalBossDelta] = useState(0);
  const [maxStress, setMaxStress] = useState(0);

  const [gameOver, setGameOver] = useState(false);
  const [gameOverReason, setGameOverReason] = useState("");

  const [turfAnim, setTurfAnim] = useState("");

  useEffect(() => {
    const id = "google-font-press-start-2p";
    if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = "https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap";
      document.head.appendChild(link);
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  const scenario = getScenario({ round, turfCondition, stressLevel });
  const futureHints = getFutureHint({ turfCondition, stressLevel, scenarioTag: scenario.tag });

  const turfDangerTone = dangerToneFromTurfHp(turfHp);
  const stressDangerTone = dangerToneFromStress(stressLevel);
  const isDangerBackground = turfDangerTone === "bad" || stressDangerTone === "bad" || turfCondition === "bad";
  const isRainBackground = scenario.tag === "wet";

  const pageBackground = isDangerBackground
    ? "linear-gradient(180deg, #2d1b2e 0%, #1a0a12 50%, #0d0508 100%)"
    : isRainBackground
      ? "linear-gradient(180deg, #1a2744 0%, #0f1729 55%, #080c14 100%)"
      : "linear-gradient(180deg, #1e2a4a 0%, #121a2e 50%, #0a0e18 100%)";
  const pagePattern =
    "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.12) 2px, rgba(0,0,0,0.12) 4px)";

  const styles = {
    scanlines: {
      pointerEvents: "none",
      position: "fixed",
      inset: 0,
      zIndex: 0,
      opacity: 0.07,
      background:
        "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 3px)",
    },
    vignette: {
      pointerEvents: "none",
      position: "fixed",
      inset: 0,
      zIndex: 0,
      background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.45) 100%)",
    },
    page: {
      position: "relative",
      zIndex: 1,
      height: "100vh",
      maxHeight: "100vh",
      background: `${pageBackground}, ${pagePattern}`,
      color: "#e8f0ff",
      display: "flex",
      justifyContent: "center",
      alignItems: "stretch",
      padding: 8,
      boxSizing: "border-box",
      fontFamily: FONT_RETRO,
      fontSize: 18,
      lineHeight: 1.25,
      overflow: "hidden",
      textRendering: "optimizeLegibility",
      imageRendering: "pixelated",
    },
    app: {
      width: "100%",
      maxWidth: 560,
      height: "100%",
      maxHeight: "100%",
      position: "relative",
      zIndex: 1,
      display: "flex",
      flexDirection: "column",
      minHeight: 0,
    },
    title: {
      fontSize: 18,
      letterSpacing: 0.5,
      margin: "4px 0 6px",
      fontWeight: 400,
      color: "#fff3a0",
      textShadow: "3px 3px 0 #1a1030, 0 0 12px rgba(255, 210, 90, 0.35)",
      lineHeight: 1.25,
      flexShrink: 0,
    },
    card: {
      background: "linear-gradient(180deg, #252b45 0%, #161b2e 100%)",
      border: "3px solid #c9a227",
      borderRadius: 4,
      padding: 8,
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,0.06), 0 0 0 2px #2a1810, 6px 6px 0 rgba(0,0,0,0.45)",
      flex: 1,
      minHeight: 0,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
    },
    header: { display: "grid", gap: 6, flex: "0 0 auto" },
    main: {
      flex: "1 1 auto",
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
      gap: 6,
      minHeight: 0,
    },
    footerBar: { flex: "0 0 auto", marginTop: 6, display: "grid", gap: 6 },
    statusGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
      gap: 6,
    },
    stat: {
      background: "rgba(0,0,0,0.35)",
      border: "2px solid #4a6fa5",
      borderRadius: 4,
      padding: "6px 7px",
      boxShadow: "inset 0 2px 0 rgba(255,255,255,0.05)",
    },
    statLabel: { fontSize: 12, opacity: 0.92, marginBottom: 2, fontWeight: 400, color: "#a8c8ff", lineHeight: 1.25 },
    statValue: {
      fontSize: 13,
      fontWeight: 400,
      display: "flex",
      alignItems: "baseline",
      gap: 4,
      flexWrap: "wrap",
      color: "#f0f6ff",
      lineHeight: 1.25,
    },
    badge: (tone) => ({
      fontSize: 12,
      padding: "2px 6px",
      borderRadius: 4,
      border: "2px solid rgba(255,255,255,0.25)",
      lineHeight: 1.25,
      background:
        tone === "good"
          ? "rgba(46, 213, 115, 0.22)"
          : tone === "warn"
            ? "rgba(255, 193, 7, 0.28)"
            : "rgba(255, 71, 87, 0.26)",
      boxShadow: "2px 2px 0 rgba(0,0,0,0.35)",
    }),
    chip: (tone) => ({
      fontSize: 12,
      padding: "2px 6px",
      borderRadius: 4,
      border: "2px solid rgba(255,255,255,0.2)",
      background: tone === "bad" ? "rgba(255,71,87,0.15)" : tone === "good" ? "rgba(46,213,115,0.15)" : "rgba(255,255,255,0.08)",
      opacity: 0.98,
      lineHeight: 1.25,
    }),
    barWrap: {
      marginTop: 4,
      background: "rgba(0,0,0,0.45)",
      border: "2px solid #2d3f66",
      borderRadius: 4,
      overflow: "hidden",
      height: 10,
      boxShadow: "inset 0 2px 4px rgba(0,0,0,0.5)",
    },
    barFill: (w, color) => ({
      width: `${w}%`,
      height: "100%",
      background: `linear-gradient(180deg, ${color}cc, ${color})`,
      boxShadow: "0 0 8px rgba(255,255,255,0.15)",
      transition: "width 220ms ease",
    }),
    bigTurf: (vis) => ({
      display: "grid",
      placeItems: "center",
      padding: "8px 10px",
      borderRadius: 4,
      background: `linear-gradient(180deg, ${vis.bg}, rgba(0,0,0,0.25))`,
      border: `2px solid ${vis.border}`,
      color: vis.text,
      textAlign: "center",
      boxShadow: "inset 0 0 0 2px rgba(0,0,0,0.2), 3px 3px 0 rgba(0,0,0,0.35)",
      flex: "0 0 auto",
    }),
    bigTurfFace: { fontSize: 40, lineHeight: 1, marginBottom: 4, filter: "drop-shadow(2px 2px 0 rgba(0,0,0,0.5))" },
    bigTurfLabel: { fontSize: 18, opacity: 0.95, letterSpacing: 0.5, fontWeight: 400, lineHeight: 1.25 },
    bigTurfSub: { fontSize: 18, opacity: 0.9, marginTop: 2, lineHeight: 1.25 },
    sectionTitle: {
      fontSize: 18,
      opacity: 0.95,
      margin: "4px 0 4px",
      fontWeight: 400,
      color: "#ffd56a",
      textShadow: "2px 2px 0 #1a1030",
      lineHeight: 1.25,
      flexShrink: 0,
    },
    situation: {
      fontSize: 18,
      lineHeight: 1.25,
      padding: 8,
      borderRadius: 4,
      background: "rgba(0,0,0,0.25)",
      border: "2px solid #3d5a80",
    },
    complaintBox: {
      flex: "0 1 auto",
      minHeight: 0,
      overflow: "hidden",
      display: "flex",
      flexDirection: "column",
    },
    complaintList: { display: "grid", gap: 4, marginTop: 4, overflow: "hidden" },
    complaintItem: {
      padding: "6px 8px",
      borderRadius: 4,
      background: "rgba(0,0,0,0.35)",
      border: "2px solid #5c6b8a",
      lineHeight: 1.25,
      fontSize: 15,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      color: "#eef3ff",
      boxShadow: "2px 2px 0 rgba(0,0,0,0.35)",
    },
    hints: {
      padding: 8,
      borderRadius: 4,
      background: "rgba(255,193,7,0.12)",
      border: "2px solid rgba(255,193,7,0.45)",
      lineHeight: 1.25,
      fontSize: 18,
      color: "#fff6d6",
    },
    choices: { display: "grid", gap: 8, marginTop: 8 },
    btn: (variant, disabled) => ({
      width: "100%",
      padding: "11px 10px",
      borderRadius: 4,
      fontSize: 20,
      fontFamily: FONT_RETRO,
      fontWeight: 400,
      lineHeight: 1.25,
      border:
        variant === "secondary"
          ? "3px solid #8b9bb5"
          : variant === "danger"
            ? "3px solid #ff6b81"
            : "3px solid #7ec8ff",
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.55 : 1,
      background:
        variant === "primary"
          ? "linear-gradient(180deg, #3b82f6 0%, #1d4ed8 55%, #153ea8 100%)"
          : variant === "danger"
            ? "linear-gradient(180deg, #ff6b81 0%, #d63045 55%, #9b1c2e 100%)"
            : "linear-gradient(180deg, #3a455c 0%, #252d3d 100%)",
      color: "#f8fafc",
      boxShadow: disabled ? "none" : "3px 3px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.12)",
      transition: "transform 100ms ease, filter 100ms ease",
      userSelect: "none",
      touchAction: "manipulation",
      textAlign: "left",
      textShadow: "2px 2px 0 rgba(0,0,0,0.4)",
    }),
    btnRow: { display: "grid", gridTemplateColumns: "1fr", gap: 8, marginTop: 8 },
    riskTag: {
      display: "inline-block",
      marginTop: 4,
      fontSize: 14,
      opacity: 0.95,
      padding: "2px 8px",
      borderRadius: 4,
      border: "2px solid rgba(255,255,255,0.2)",
      background: "rgba(0,0,0,0.35)",
      color: "#dbe7ff",
      lineHeight: 1.25,
    },
    note: {
      marginTop: 4,
      padding: 8,
      borderRadius: 4,
      background: "rgba(59,130,246,0.12)",
      border: "2px solid rgba(96,165,250,0.45)",
      lineHeight: 1.25,
      fontSize: 15,
      color: "#e8f1ff",
      overflow: "hidden",
      minHeight: 0,
      flex: "1 1 auto",
    },
    resultLine: {
      padding: "6px 8px",
      borderRadius: 4,
      background: "rgba(0,0,0,0.35)",
      border: "2px solid #4a5f88",
      lineHeight: 1.25,
      fontSize: 14,
      whiteSpace: "nowrap",
      overflow: "hidden",
      textOverflow: "ellipsis",
      color: "#eef3ff",
      boxShadow: "2px 2px 0 rgba(0,0,0,0.35)",
    },
    hr: { height: 2, background: "rgba(255,255,255,0.12)", margin: "8px 0", border: "none", boxShadow: "0 1px 0 rgba(0,0,0,0.4)" },
    miniGrid: { display: "grid", gap: 4, marginTop: 6 },
    subtle: { opacity: 0.88, fontSize: 13, marginTop: 4, color: "#b8c9e8", lineHeight: 1.25 },
    footer: {
      textAlign: "center",
      opacity: 0.65,
      fontSize: 11,
      marginTop: 8,
      color: "#8fa6cc",
      lineHeight: 1.25,
      flexShrink: 0,
    },
  };

  const clearTimers = () => {
    timers.forEach((t) => clearTimeout(t));
    setTimers([]);
  };

  const startReveal = () => {
    setRevealStep(0);
    const ids = [];
    for (let i = 1; i <= 5; i += 1) ids.push(setTimeout(() => setRevealStep(i), i * 500));
    setTimers(ids);
  };

  const onPick = (choiceId) => {
    if (gameOver) return;
    if (phase !== "decision") return;

    const choice = scenario.choices.find((c) => c.id === choiceId);
    if (!choice) return;

    clearTimers();
    setPickedId(choiceId);

    const before = { turfHp, playerMood, bossMood, turfCondition, stressLevel };

    const betrayal = getBetrayalEvent(scenario.tag, stressLevel, turfCondition);
    const effects0 = choice.effects;
    const effects1 = betrayal
      ? { P: effects0.P + betrayal.delta.P, B: effects0.B + betrayal.delta.B, T: effects0.T + betrayal.delta.T }
      : effects0;

    const chain = getChainEvent({ turfConditionBefore: turfCondition, scenarioTag: scenario.tag, betrayal, effects: effects1 });
    const effects2 = chain
      ? { P: effects1.P + chain.delta.P, B: effects1.B + chain.delta.B, T: effects1.T + chain.delta.T }
      : effects1;

    const turfDelta = effects2.T * 5 + (betrayal?.turfHpDelta ?? 0) + (chain?.turfHpDelta ?? 0);

    const stressDeltaBase = (effects2.P < 0 ? 1 : 0) + (effects2.B < 0 ? 1 : 0) + (turfDelta <= -10 ? 1 : 0) + (betrayal ? 1 : 0);
    const stressDelta = clamp(stressDeltaBase + (chain?.stressDelta ?? 0), -2, 6);

    const stressAfter = clamp(stressLevel + stressDelta, 0, 12);
    const turfConditionAfter = stepCondition(turfCondition, effects2.T);

    const after = {
      turfHp: before.turfHp + turfDelta,
      playerMood: before.playerMood + effects2.P,
      bossMood: before.bossMood + effects2.B,
      turfCondition: turfConditionAfter,
      stressLevel: stressAfter,
    };

    // 先にステータス反映（結果画面で「変化」を味わわせる）
    setTurfHp(after.turfHp);
    setPlayerMood(after.playerMood);
    setBossMood(after.bossMood);
    setTurfCondition(after.turfCondition);
    setStressLevel(after.stressLevel);

    setRoundsPlayed((x) => x + 1);
    setTotalTurfDelta((x) => x + turfDelta);
    setTotalPlayerDelta((x) => x + effects2.P);
    setTotalBossDelta((x) => x + effects2.B);
    setMaxStress((x) => Math.max(x, after.stressLevel));

    const title =
      effects2.T <= -2
        ? "攻めすぎ"
        : effects2.T >= 2
          ? "芝優先"
          : effects2.P < 0 && effects2.B < 0
            ? "誰得"
            : effects2.P > 0 && effects2.B > 0
              ? "顔色最優先"
              : "様子見";

    const summaryTag =
      turfDelta <= -10
        ? "芝ダメージ"
        : turfDelta >= 10
          ? "芝回復"
          : stressDelta >= 3
            ? "ストレス増"
            : after.turfCondition === "bad"
              ? "危険域"
              : "板挟み";

    const meta = { stressDelta, chainText: chain?.text ?? "", turfConditionAfter };

    const reactions = getReactions(effects2, lastReactions);
    setLastReactions(reactions);

    if (turfDelta < 0) {
      setTurfAnim("turf-anim-shake");
      setTimeout(() => setTurfAnim(""), 280);
    } else if (turfDelta > 0) {
      setTurfAnim("turf-anim-good");
      setTimeout(() => setTurfAnim(""), 280);
    }

    setResult({
      round,
      title,
      choiceText: choice.text,
      risk: choice.risk,
      betrayalText: betrayal?.text ?? "",
      chainText: chain?.text ?? "",
      overall: getOverallLine(effects2, meta),
      reactions,
      faces: { p: faceFromEffectP(effects2.P), b: faceFromEffectB(effects2.B), t: faceFromEffectT(effects2.T) },
      delta: {
        turf: turfDelta,
        player: effects2.P,
        boss: effects2.B,
        stress: stressDelta,
      },
      before,
      after,
      summaryTag,
    });

    setHistory((prev) => [{ round, title, summary: `${choice.text} → ${summaryTag}` }, ...prev].slice(0, 14));

    setPhase("result");
    startReveal();

    const reason = getGameOverReason({ turfHp: after.turfHp, playerMood: after.playerMood, bossMood: after.bossMood });
    if (reason) {
      setGameOver(true);
      setGameOverReason(reason);
      setPhase("result");
      clearTimers();
    }
  };

  const onNext = () => {
    if (gameOver) return;
    if (phase !== "result") return;
    clearTimers();
    setPickedId(null);
    setResult(null);
    setRevealStep(0);
    setRound((r) => r + 1);
    setPhase("decision");
  };

  const onRestart = () => {
    clearTimers();
    setTurfHp(100);
    setPlayerMood(0);
    setBossMood(0);
    setRound(1);
    setTurfCondition("good");
    setStressLevel(0);
    setPhase("decision");
    setPickedId(null);
    setResult(null);
    setRevealStep(0);
    setHistory([]);
    setLastReactions({ player: "", boss: "", turf: "" });
    setRoundsPlayed(0);
    setTotalTurfDelta(0);
    setTotalPlayerDelta(0);
    setTotalBossDelta(0);
    setMaxStress(0);
    setGameOver(false);
    setGameOverReason("");
    setTurfAnim("");
  };

  const turfTone = turfHp >= 70 ? "good" : turfHp >= 35 ? "warn" : "bad";
  const playerTone = playerMood >= -2 ? "good" : playerMood >= -7 ? "warn" : "bad";
  const bossTone = bossMood >= -2 ? "good" : bossMood >= -7 ? "warn" : "bad";

  const turfRatio = clamp(turfHp, 0, 100) / 100;
  const playerRatio = (clamp(playerMood, -10, 10) + 10) / 20;
  const bossRatio = (clamp(bossMood, -10, 10) + 10) / 20;
  const stressRatio = clamp(stressLevel, 0, 12) / 12;

  const conditionTone = turfCondition === "good" ? "good" : turfCondition === "bad" ? "bad" : "warn";
  const turfVis = turfVisual(turfCondition);

  const finalSummary = getFinalSummary({
    roundsPlayed,
    totalTurfDelta,
    totalPlayerDelta,
    totalBossDelta,
    maxStress,
    finalCondition: turfCondition,
  });

  return (
    <>
      <style>
        {`
        @keyframes gs-turf-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          50% { transform: translateX(5px); }
          75% { transform: translateX(-3px); }
        }
        @keyframes gs-turf-good {
          0% { transform: scale(1); }
          50% { transform: scale(1.05); }
          100% { transform: scale(1); }
        }
        .turf-anim-shake { animation: gs-turf-shake 0.25s ease 1; }
        .turf-anim-good { animation: gs-turf-good 0.25s ease 1; }
      `}
      </style>
      <div style={styles.vignette} aria-hidden />
      <div style={styles.scanlines} aria-hidden />
      <div style={styles.page}>
      <div style={styles.app}>
        <div style={styles.title}>芝しごと・クレームサバイバル</div>

        <div style={styles.card}>
          <div style={styles.header}>
            <div style={styles.statusGrid}>
              <div style={styles.stat}>
                <div style={styles.statLabel}>🌱 芝HP</div>
                <div style={styles.statValue}>
                  {clamp(Math.round(turfHp), -999, 999)}
                  <span style={styles.badge(turfTone)}>{toneBadge(turfTone)}</span>
                </div>
                <div style={styles.barWrap}>
                  <div style={styles.barFill(Math.round(turfRatio * 100), barColor("turf", turfRatio))} />
                </div>
              </div>

              <div style={styles.stat}>
                <div style={styles.statLabel}>🧠 ストレス</div>
                <div style={styles.statValue}>
                  {stressLevel}
                  <span style={styles.badge(stressDangerTone)}>{toneBadge(stressDangerTone)}</span>
                </div>
                <div style={styles.barWrap}>
                  <div style={styles.barFill(Math.round(stressRatio * 100), barColor("mood", stressRatio))} />
                </div>
              </div>

              <div style={styles.stat}>
                <div style={styles.statLabel}>🎮 R / 機嫌</div>
                <div style={styles.statValue}>
                  <span>R{round}</span>
                  <span style={{ opacity: 0.55 }}>|</span>
                  <span>👤{playerMood}</span>
                  <span style={styles.badge(playerTone)}>{moodText(playerMood)}</span>
                  <span style={{ opacity: 0.55 }}>/</span>
                  <span>👔{bossMood}</span>
                  <span style={styles.badge(bossTone)}>{moodText(bossMood)}</span>
                </div>
              </div>
            </div>
          </div>

          <div style={styles.main}>
            <div className={turfAnim} style={{ ...styles.bigTurf(turfVis), transformOrigin: "center center" }}>
              <div style={styles.bigTurfFace}>{bigTurfFaceEmoji(turfCondition, turfHp)}</div>
              <div style={styles.bigTurfLabel}>芝の状態：{turfVis.label}</div>
              <div style={styles.bigTurfSub}>{scenario.tag === "wet" ? "🌧 雨っぽい日" : "☀️ 乾き気味の日"}</div>
            </div>

            {gameOver ? (
              <div style={{ ...styles.note, flex: "1 1 auto", minHeight: 0 }}>
                <div style={{ fontWeight: 900, marginBottom: 4, fontSize: 18, lineHeight: 1.25 }}>ゲームオーバー</div>
                <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.25 }}>{gameOverReason}</div>
                <div style={{ marginTop: 6, opacity: 0.92, fontSize: 14, lineHeight: 1.25 }}>
                  評価：{finalSummary.style}（{finalSummary.grade}）
                </div>
                <div style={{ marginTop: 4, opacity: 0.92, fontSize: 14, lineHeight: 1.25 }}>{finalSummary.note}</div>
              </div>
            ) : phase === "decision" ? (
              <div style={{ display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0, overflow: "hidden" }}>
                <div style={styles.sectionTitle}>クレーム（3行）</div>
                <div style={styles.complaintBox}>
                  <div style={styles.complaintList}>
                    {scenario.complaints.slice(0, 3).map((c, i) => (
                      <div key={i} style={styles.complaintItem} title={c}>
                        <span style={{ color: complaintAccentColor(c) }}>{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ ...styles.note, flex: "1 1 auto", minHeight: 0 }}>
                {revealStep >= 1 ? (
                  <>
                    <div style={{ fontWeight: 900, marginBottom: 4, fontSize: 18, lineHeight: 1.25 }}>
                      {resultIcon({
                        deltaTurf: Math.round(result?.delta?.turf ?? 0),
                        stressDelta: Math.round(result?.delta?.stress ?? 0),
                        chainText: result?.chainText ?? "",
                      })}{" "}
                      結果：{result?.title}
                    </div>
                    <div style={{ opacity: 0.92 }}>
                      行動：<span style={{ fontWeight: 900 }}>{result?.choiceText}</span>
                    </div>
                  </>
                ) : (
                  <div style={{ fontWeight: 900 }}>結果を集計中…</div>
                )}

                {revealStep >= 2 ? (
                  <div style={styles.miniGrid}>
                    <ReactionMessage
                      line={result?.reactions?.player}
                      labelColor={REACTION_LABEL_COL.player}
                      face={result?.faces?.p}
                      styleLine={styles.resultLine}
                    />
                    <ReactionMessage
                      line={result?.reactions?.boss}
                      labelColor={REACTION_LABEL_COL.boss}
                      face={result?.faces?.b}
                      styleLine={styles.resultLine}
                    />
                    <ReactionMessage
                      line={result?.reactions?.turf}
                      labelColor={REACTION_LABEL_COL.turf}
                      face={result?.faces?.t}
                      styleLine={styles.resultLine}
                    />
                  </div>
                ) : null}

                {revealStep >= 4 ? (
                  <>
                    <div style={styles.hr} />
                    <div style={styles.resultLine}>
                      🌱芝HP {Math.round(result?.before?.turfHp ?? 0)}→{Math.round(result?.after?.turfHp ?? 0)}（{fmtDelta(Math.round(result?.delta?.turf ?? 0))}）
                    </div>
                    <div style={styles.resultLine}>
                      🧠ストレス {Math.round(result?.before?.stressLevel ?? 0)}→{Math.round(result?.after?.stressLevel ?? 0)}（{fmtDelta(Math.round(result?.delta?.stress ?? 0))}）
                    </div>
                  </>
                ) : null}

                {revealStep >= 5 ? (
                  <>
                    <div style={styles.hr} />
                    <div style={{ fontWeight: 900, fontSize: 15, lineHeight: 1.25, overflow: "hidden" }}>{result?.overall}</div>
                  </>
                ) : null}
              </div>
            )}
          </div>

          <div style={styles.footerBar}>
            {gameOver ? (
              <button onClick={onRestart} style={styles.btn("danger", false)}>
                リスタート
              </button>
            ) : phase === "decision" ? (
              <div style={styles.choices}>
                {scenario.choices.map((ch) => {
                  const isPicked = pickedId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => onPick(ch.id)}
                      style={{
                        ...styles.btn(isPicked ? "primary" : "secondary", false),
                        outline: isPicked ? "3px solid #fbbf24" : "none",
                        outlineOffset: isPicked ? 2 : 0,
                      }}
                    >
                      <div style={{ display: "grid", gap: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                          <span>{ch.text}</span>
                        </div>
                        <span style={styles.riskTag}>{ch.risk}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <button onClick={onNext} style={styles.btn("primary", false)} disabled={revealStep < 5}>
                  次へ
                </button>
                <div style={styles.subtle}>※ 全表示後に押せます</div>
              </>
            )}
          </div>
        </div>

        <div style={styles.footer}>App.jsx 1ファイル / useStateのみ / 状態引き継ぎ / 分岐シナリオ / 因果イベント / 結果フェーズ</div>
      </div>
    </div>
    </>
  );
}

