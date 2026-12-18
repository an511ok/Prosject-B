import { categories, orderedSpecies, pointAchievements, series, species, tags } from "./data.js?v=20261218-achievement-journey-2";
import { mockStore } from "./mockStore.js";
import { firebaseConfigured } from "./firebase-config.js";
import { signInWithGoogle, signOutFirebaseUser, subscribeToAuthState } from "./firebase-auth.js";

const app = document.querySelector("#app");
const toastRegion = document.querySelector("#toast-region");
const state = { user: null, authReady: false, page: "home", category: "plant", collectionSort: "newest", snapshot: { observations: [], progress: [], points: 0 }, modal: false, photoBlob: null, photoUrl: "", selectedSpeciesId: "", selectedLevelId: "", selectedTags: [], search: "", saving: false };
let recordUrls = [];
let toastTimer;

const esc = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const completedIds = () => new Set(state.snapshot.progress.map((item) => item.speciesId));
const earnedForSeries = (group) => group.speciesIds.filter((id) => completedIds().has(id)).length;
const currentTarget = (category) => orderedSpecies(category).find((item) => !completedIds().has(item.id));
const activeTarget = (category) => species.find((item) => item.id === state.selectedLevelId && item.category === category) || currentTarget(category);
const totalFor = (category) => orderedSpecies(category).length;
const countFor = (category) => state.snapshot.progress.filter((item) => species.find((s) => s.id === item.speciesId)?.category === category).length;
const categoryLabel = (key) => categories[key]?.label || "自然觀察";
const levelLabel = (item) => `第 ${String(item.sequenceOrder).padStart(2, "0")} 關`;
const dateLabel = (iso) => new Intl.DateTimeFormat("zh-TW", { month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const unlockedPointAchievements = (points = state.snapshot.points) => pointAchievements.filter((item) => points >= item.points);
const nextPointAchievement = (points = state.snapshot.points) => pointAchievements.find((item) => points < item.points) || null;
const pointProgress = (points = state.snapshot.points, target = nextPointAchievement(points)) => {
  if (!target) return 100;
  const previous = unlockedPointAchievements(points).at(-1)?.points || 0;
  return Math.max(0, Math.min(100, ((points - previous) / (target.points - previous)) * 100));
};


function toast(message, type = "info") {
  clearTimeout(toastTimer);
  toastRegion.innerHTML = `<div class="toast toast-${type}" role="status"><span class="toast-mark">${type === "error" ? "!" : type === "success" ? "✓" : "i"}</span><span>${esc(message)}</span></div>`;
  toastTimer = setTimeout(() => { toastRegion.innerHTML = ""; }, 4200);
}

async function refresh() {
  if (state.user) {
    try {
      state.snapshot = await mockStore.getSnapshot(state.user);
    }
    catch (error) { toast(error.message || "讀取本機資料時發生問題。", "error"); }
  } else state.snapshot = { observations: [], progress: [], points: 0 };
  render();
}

async function applyAuthUser(firebaseUser) {
  state.user = firebaseUser ? {
    uid: firebaseUser.uid,
    displayName: firebaseUser.displayName || firebaseUser.email || "Google 使用者",
    email: firebaseUser.email || "",
    photoURL: firebaseUser.photoURL || "",
  } : null;
  state.authReady = true;
  if (state.user) {
    try { await mockStore.claimLegacyDemoData(state.user); }
    catch (error) { toast(error.message || "移轉舊觀察紀錄時發生問題。", "error"); }
  }
  await refresh();
}

function authErrorMessage(error) {
  const messages = {
    "auth/unauthorized-domain": "此網站網域尚未加入 Firebase Authentication 的授權網域。",
    "auth/popup-blocked": "瀏覽器封鎖了登入視窗，請允許此網站開啟登入視窗後重試。",
    "auth/popup-closed-by-user": "你已關閉 Google 登入視窗。",
    "auth/cancelled-popup-request": "登入視窗已取消，請再試一次。",
  };
  return messages[error?.code] || error?.message || "Google 登入失敗，請稍後再試。";
}

function safePhotoUrl(blob) {
  const url = URL.createObjectURL(blob); recordUrls.push(url); return url;
}
function clearRecordUrls() { recordUrls.forEach((url) => URL.revokeObjectURL(url)); recordUrls = []; }

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("備份照片讀取失敗，請稍後再試。"));
    reader.readAsDataURL(blob);
  });
}

function backupPhotoFromDataUrl(value) {
  const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value || "");
  if (!match) throw new Error("備份中的照片格式不正確，請選擇由本程式匯出的 JSON 備份。");
  const binary = atob(match[1]);
  if (binary.length > 10 * 1024 * 1024) throw new Error("備份中的單張照片超過 10 MB，無法還原。");
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: "image/jpeg" });
}

function validateBackup(payload) {
  if (!payload || payload.format !== "reality-catch-backup" || payload.version !== 1 || !Array.isArray(payload.observations) || !Array.isArray(payload.progress)) {
    throw new Error("這不是支援的現實抓寶備份檔。");
  }
  if (payload.observations.length > 5000 || payload.progress.length > species.length) throw new Error("備份筆數超出可還原範圍。");
  const ids = new Set();
  const observations = payload.observations.map((item) => {
    const chosen = species.find((entry) => entry.id === item?.speciesId && entry.category === item?.category);
    const observedAt = Date.parse(item?.observedAt);
    if (!chosen || typeof item.id !== "string" || !item.id || ids.has(item.id) || !Number.isFinite(observedAt)) throw new Error("備份包含無效或重複的觀察紀錄。");
    ids.add(item.id);
    if (!Array.isArray(item.tags) || item.tags.some((tag) => !tags[item.category].includes(tag))) throw new Error("備份包含不支援的觀察標籤。");
    if (typeof item.completedTarget !== "boolean" || !Number.isFinite(item.pointsAwarded) || item.pointsAwarded < 0 || item.pointsAwarded > chosen.score || item.completedTarget !== (item.pointsAwarded === chosen.score)) throw new Error("備份中的點數資料不正確。");
    const photoBlob = backupPhotoFromDataUrl(item.photoDataUrl);
    const { photoDataUrl, ...record } = item;
    return { ...record, observedAt: new Date(observedAt).toISOString(), photoBlob };
  });
  const completedSpecies = new Set();
  const progress = payload.progress.map((item) => {
    const chosen = species.find((entry) => entry.id === item?.speciesId);
    const completedAt = Date.parse(item?.completedAt);
    if (!chosen || !Number.isFinite(completedAt) || item.seriesId !== chosen.seriesId || item.pointsAwarded !== chosen.score || completedSpecies.has(item.speciesId)) throw new Error("備份中的解鎖進度不正確。");
    completedSpecies.add(item.speciesId);
    return { speciesId: item.speciesId, seriesId: chosen.seriesId, completedAt: new Date(completedAt).toISOString(), pointsAwarded: item.pointsAwarded };
  });
  for (const item of observations) {
    if (item.completedTarget && (!completedSpecies.has(item.speciesId) || item.pointsAwarded === 0)) throw new Error("備份中的目標完成紀錄與進度不一致。");
  }
  for (const speciesId of completedSpecies) {
    if (!observations.some((item) => item.speciesId === speciesId && item.completedTarget)) throw new Error("備份缺少已解鎖目標的觀察紀錄。");
  }
  return { observations, progress };
}

async function exportBackup() {
  const filenameDate = new Date().toISOString().slice(0, 10);
  try {
    const payload = {
      format: "reality-catch-backup", version: 1, exportedAt: new Date().toISOString(),
      observations: await Promise.all(state.snapshot.observations.map(async ({ photoBlob, ...item }) => ({ ...item, photoDataUrl: await readBlobAsDataUrl(photoBlob) }))),
      progress: state.snapshot.progress,
    };
    const file = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a"); link.href = url; link.download = `field-notes-backup-${filenameDate}.json`;
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("備份已下載，請妥善保存 JSON 檔。", "success");
  } catch (error) { toast(error.message || "備份匯出失敗。", "error"); }
}

async function importBackup(file) {
  if (file.size > 100 * 1024 * 1024) throw new Error("備份檔超過 100 MB，無法還原。");
  let payload;
  try { payload = JSON.parse(await file.text()); }
  catch { throw new Error("無法讀取備份 JSON，請確認檔案完整。"); }
  const backup = validateBackup(payload);
  if (!confirm(`將還原 ${backup.observations.length} 則觀察紀錄與 ${backup.progress.length} 個解鎖進度，並取代這個瀏覽器目前的示範資料。要繼續嗎？`)) return;
  await mockStore.restoreBackup(state.user, backup);
  await refresh();
  toast("備份還原完成。", "success");
}

function render() {
  clearRecordUrls();
  if (!state.authReady) { app.innerHTML = `<main class="auth-loading" role="status">正在確認登入狀態…</main>`; return; }
  if (!state.user) { app.innerHTML = renderLogin(); return; }
  app.innerHTML = `${renderHeader()}<main class="main-shell">${renderPage()}</main>${renderMobileNav()}${state.modal ? renderObservationModal() : ""}<footer class="demo-footer"><span>登入使用 Firebase・觀察資料保存在此瀏覽器</span><button class="text-button" data-action="export-backup">匯出備份</button><button class="text-button" data-action="import-backup">還原備份</button><input id="backup-file" class="visually-hidden" type="file" accept="application/json,.json"/><button class="text-button" data-action="clear-data">清除觀察資料</button></footer>`;
  if (state.modal) document.querySelector("#species-search")?.focus();
  app.querySelectorAll('input[type="file"]').forEach((input) => input.addEventListener("cancel", () => toast(input.id === "backup-file" ? "未選取備份，資料沒有變更。" : "未選取新照片，原有照片會保留。", "info")));
}

function renderLogin() {
  const loginHelp = firebaseConfigured ? "登入由 Firebase Authentication 驗證；觀察紀錄仍保存在此瀏覽器。" : "Firebase Web App 設定尚未完成，請填入 firebase-config.js 後啟用登入。";
  return `<main class="login-layout"><section class="login-art" aria-label="自然觀察主視覺"><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div><div class="art-leaf leaf-one">✿</div><div class="art-leaf leaf-two">❧</div><div class="art-bird">⌁</div><div class="art-caption"><span class="eyebrow">NOTICE THE EVERYDAY</span><h2>把好奇心，<br/>帶進日常風景。</h2><p>慢下來，看看身邊正發生什麼。</p></div></section><section class="login-content"><a class="brand" href="#" aria-label="現實抓寶首頁"><span class="brand-mark">野</span><span><b>現實抓寶</b><small>FIELD NOTES</small></span></a><div class="login-copy"><div class="eyebrow">你的自然觀察日誌</div><h1>附近的自然，<br/><em>值得多看一眼。</em></h1><p>跟著小線索出發，認識身邊的植物與鳥類。每一次發現，都成為你的收藏。</p><button class="button button-dark login-button" data-action="login" ${firebaseConfigured ? "" : "disabled"}><span class="google-g">G</span>${firebaseConfigured ? "使用 Google 登入" : "Firebase 尚未設定"} <span class="button-arrow">↗</span></button><p class="login-help">${esc(loginHelp)}</p></div><div class="login-bottom"><span>🌿 不採摘・不捕捉・保持安靜</span><span>Firebase Authentication</span></div></section><div class="demo-ribbon"><span class="status-dot"></span> Google 帳號登入</div></main>`;
}

function renderHeader() {
  const links = [{ id: "home", label: "總覽", icon: "⌂" }, { id: "explore", label: "探索", icon: "⌕" }, { id: "collection", label: "收藏", icon: "▤" }, { id: "achievements", label: "成就", icon: "✳" }];
  return `<header class="site-header"><div class="header-inner"><a class="brand" href="#" data-action="go" data-page="home"><span class="brand-mark">野</span><span><b>現實抓寶</b><small>FIELD NOTES</small></span></a><nav class="desktop-nav" aria-label="主要導覽">${links.map((link) => `<button class="nav-link ${state.page === link.id ? "active" : ""}" data-action="go" data-page="${link.id}"><span>${link.icon}</span>${link.label}</button>`).join("")}</nav><div class="header-user"><div class="avatar">觀</div><div class="user-meta"><b>${esc(state.user.displayName)}</b><small>Google 帳號</small></div><button class="icon-button logout-button" aria-label="登出 Google 帳號" title="登出" data-action="logout">↗</button></div></div></header>`;
}

function renderMobileNav() {
  const links = [{ id: "home", label: "總覽", icon: "⌂" }, { id: "explore", label: "探索", icon: "⌕" }, { id: "collection", label: "收藏", icon: "▤" }, { id: "achievements", label: "成就", icon: "✳" }];
  return `<nav class="mobile-nav" aria-label="主要導覽">${links.map((link) => `<button class="mobile-nav-link ${state.page === link.id ? "active" : ""}" data-action="go" data-page="${link.id}"><span>${link.icon}</span><small>${link.label}</small></button>`).join("")}</nav>`;
}

function renderPage() {
  if (state.page === "explore") return renderExplore();
  if (state.page === "collection") return renderCollection();
  if (state.page === "achievements") return renderAchievements();
  return renderHome();
}

function renderHome() {
  const plants = currentTarget("plant"); const birds = currentTarget("bird");
  return `<section class="welcome-row"><div><div class="eyebrow">${new Intl.DateTimeFormat("zh-TW", { month: "long", day: "numeric", weekday: "long" }).format(new Date())} ・ 一起出門看看</div><h1>嗨，${esc(state.user.displayName)} <span class="wave">✳</span></h1><p class="muted">日常裡總有新的小小發現。</p></div><div class="streak-chip"><span>✦</span> 累積觀察 <b>${state.snapshot.observations.length}</b> 次</div></section>
    <section class="home-hero"><div class="hero-copy"><span class="hero-kicker">FIELD JOURNAL · No. 01</span><h2>今天，發現一種<br/><em>新的生命。</em></h2><p>挑一個線索，走進身邊的自然。</p><button class="button button-light" data-action="go" data-page="explore">開始探索 <span>↗</span></button></div><div class="hero-illustration" aria-hidden="true"><div class="sun"></div><div class="hero-plant plant-a">❧</div><div class="hero-plant plant-b">✿</div><div class="hero-bird">⌁</div><div class="hill hill-back"></div><div class="hill hill-front"></div><span class="hero-number">01</span><span class="hero-firefly firefly-one">✦</span><span class="hero-firefly firefly-two">✧</span><span class="hero-leaf leaf-drift-one">❧</span><span class="hero-leaf leaf-drift-two">✿</span></div><div class="hero-side-note">WILD THINGS<br/>ARE CLOSER<br/>THAN YOU THINK</div></section>
    <div class="section-heading"><div><div class="eyebrow">YOUR FIELD GUIDE</div><h2>探索進行中</h2></div><button class="inline-link" data-action="go" data-page="explore">查看全部 <span>→</span></button></div>
    <section class="category-grid">${renderCategoryCard("plant", plants)}${renderCategoryCard("bird", birds)}</section>
    ${renderJourneyCard()}
    <section class="overview-bottom"><div class="points-card"><div class="points-icon">✳</div><div><span class="eyebrow">累積探索點數</span><div class="points-value">${state.snapshot.points}<small> pts</small></div></div><span class="points-note">每個新發現<br/>都是一步</span></div><button class="safety-card" data-action="safety"><span class="safety-symbol">♡</span><span><b>友善觀察小約定</b><small>保持距離，讓每個生命自在生活。</small></span><span class="safety-arrow">↗</span></button></section>`;
}

function renderJourneyCard() {
  const points = state.snapshot.points;
  const unlocked = unlockedPointAchievements(points);
  const next = nextPointAchievement(points);
  const currentRank = unlocked.at(-1);
  const progress = next ? pointProgress(points, next) : 100;
  const maxPoints = pointAchievements.at(-1).points;
  return `<section class="journey-card">
    <div class="journey-top"><div class="journey-emblem" aria-hidden="true">${next ? next.icon : "🏆"}</div><div class="journey-copy"><span class="eyebrow">YOUR WILD JOURNEY · ${currentRank ? `RANK ${String(unlocked.length).padStart(2, "0")}` : "RANK 00"}</span><h3>${next ? `下一枚徽章：${esc(next.title)}` : "生態守護者，旅程全破關！"}</h3><p>${next ? `再獲得 ${Math.max(0, next.points - points)} 點即可解鎖 · ${points} / ${next.points} 點` : "所有點數成就都已解鎖，感謝你照顧身邊的自然。"}</p></div><button class="journey-link" data-action="go" data-page="achievements">成就圖鑑 <span>↗</span></button></div>
    <div class="trail-meter"><div class="trail-meter-fill" style="width:${Math.min(100, points / maxPoints * 100)}%"></div></div>
    <div class="trail-nodes" aria-label="自然成就解鎖進度">${pointAchievements.map((item) => { const done = points >= item.points; const current = item.id === next?.id; return `<span class="trail-node ${done ? "is-earned" : current ? "is-next" : "is-locked"}" title="${esc(item.title)} · ${item.points} 點"><i>${done ? "✓" : item.icon}</i></span>`; }).join("")}</div>
    <div class="trail-foot"><span>目前稱號・${esc(currentRank?.title || "新手觀察員")}</span><span>✦ ${points} / ${maxPoints} 點</span></div>
  </section>`;
}

function renderCategoryCard(category, target) {
  const info = categories[category]; const count = countFor(category); const total = totalFor(category); const progress = total ? Math.round(count / total * 100) : 0;
  return `<article class="category-card ${info.color}"><div class="category-card-top"><span class="category-icon">${info.icon}</span><span class="category-state"><i></i>${target ? "探索進行中" : "系列已完成"}</span></div><div class="category-name">${info.label}<span> FIELD NOTES</span></div><div class="category-progress"><div><b>${count}</b><span> / ${total} 種已發現</span></div><span>${progress}%</span></div><div class="progress-track"><span style="width:${progress}%"></span></div><div class="target-teaser"><span class="target-symbol">${category === "plant" ? "✺" : "⌁"}</span><span><small>目前線索 · ${target ? levelLabel(target) : "完成"}</small><b>${target ? "下一個自然線索等你解開" : "這個分類的目標都完成了"}</b></span><button class="round-arrow" data-action="category" data-category="${category}" aria-label="探索${info.label}">↗</button></div></article>`;
}

function renderExplore() {
  const cat = state.category; const info = categories[cat]; const list = orderedSpecies(cat); const suggested = currentTarget(cat); const target = activeTarget(cat); const targetIdx = target ? list.findIndex((item) => item.id === target.id) : list.length; const doneIds = completedIds();
  return `<section class="page-heading"><div><div class="eyebrow">FOLLOW A CLUE, FIND A STORY</div><h1>出發探索 <span class="heading-flower">✳</span></h1><p class="muted">選擇任一關卡開始，完成後獲得點數並更新系列進度。</p></div><div class="page-count"><b>${state.snapshot.points}</b><small>探索點數</small></div></section>
    <div class="category-switch" role="tablist" aria-label="觀察分類"><button role="tab" aria-selected="${cat === "plant"}" class="category-tab ${cat === "plant" ? "active" : ""}" data-action="category" data-category="plant"><span>✿</span>植物 <small>${countFor("plant")}/${totalFor("plant")}</small></button><button role="tab" aria-selected="${cat === "bird"}" class="category-tab ${cat === "bird" ? "active" : ""}" data-action="category" data-category="bird"><span>⌁</span>鳥類 <small>${countFor("bird")}/${totalFor("bird")}</small></button></div>
    ${target ? `<section class="clue-layout"><article class="clue-card ${info.color}"><div class="clue-top"><span class="clue-label"><i></i>${doneIds.has(target.id) ? "已完成關卡" : target.id === suggested?.id ? "建議探索關卡" : "已選擇關卡"}</span><span class="level-tag">${levelLabel(target)}</span></div><div class="clue-emblem">${info.icon}</div><div class="clue-content"><div class="eyebrow">${info.label.toUpperCase()} CLUE · ${String(targetIdx + 1).padStart(2, "0")}</div><h2>猜猜看，<br/><em>這是誰呢？</em></h2><p>${esc(target.clue)}</p><div class="clue-meta"><span><small>所屬系列</small><b>${esc(series.find((s) => s.id === target.seriesId)?.name || "自然發現")}</b></span><span class="meta-divider"></span><span><small>完成可得</small><b class="score-meta">✳ ${target.score} 點</b></span></div><button class="button button-dark start-observation" data-action="observe" data-category="${cat}">${doneIds.has(target.id) ? "再記錄一次" : "開始這一關"} <span>↗</span></button></div><div class="clue-index">${String(targetIdx + 1).padStart(2, "0")} <span>/ ${String(list.length).padStart(2, "0")}</span></div></article><aside class="explore-aside"><div class="aside-illustration">⌁<span>✦</span></div><div class="aside-note"><span class="eyebrow">TAKE IT SLOW</span><h3>不用趕路，<br/>用心看看就好。</h3><p>線索帶你靠近一個答案。記得尊重牠們原本的生活。</p></div><div class="safety-reminder"><span>♡</span><div><b>友善觀察提醒</b><small>不採摘、不捕捉、不餵食，並遠離鳥巢。</small></div></div></aside></section>` : `<section class="all-done-card"><span class="all-done-icon">✿</span><div class="eyebrow">FIELD GUIDE COMPLETE</div><h2>這趟旅程，<br/>你已經全都發現了。</h2><p>感謝你用心記錄身邊的自然。</p></section>`}
    <section class="sequence-section"><div class="section-heading compact"><div><div class="eyebrow">YOUR JOURNEY</div><h2>${info.label}探索序列</h2></div><span class="muted small">${countFor(cat)} / ${list.length} 已完成</span></div><div class="sequence-list">${list.map((item, idx) => { const done = doneIds.has(item.id); const selected = target?.id === item.id; const status = done ? "已完成" : selected ? "目前選取" : "可開始"; const name = done ? esc(item.name) : `第 ${String(idx + 1).padStart(2, "0")} 關探索目標`; return `<button type="button" class="sequence-item ${done ? "is-done" : selected ? "is-current" : "is-ready"}" data-action="select-level" data-species="${item.id}" aria-pressed="${selected}" aria-label="${levelLabel(item)}，${status}，選擇此關卡"><span class="sequence-step">${done ? "✓" : String(idx + 1).padStart(2, "0")}</span><span class="sequence-info"><b>${name}</b><small>${levelLabel(item)} · ${item.score} 點</small></span><span class="sequence-status">${status}</span></button>`; }).join("")}</div></section>`;
}

function renderCollection() {
  const records = [...state.snapshot.observations].sort((a, b) => {
    const newestFirst = new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime();
    if (state.collectionSort === "oldest") return -newestFirst;
    if (state.collectionSort === "points") return b.pointsAwarded - a.pointsAwarded || newestFirst;
    return newestFirst;
  });
  return `<section class="page-heading"><div><div class="eyebrow">PRIVATE FIELD JOURNAL</div><h1>我的收藏 <span class="heading-flower">▤</span></h1><p class="muted">只屬於你的觀察紀錄，每一次遇見都值得留下。</p></div><div class="collection-total"><b>${records.length}</b><small>則觀察紀錄</small></div></section>
    ${records.length ? `<div class="collection-summary"><span>你的觀察紀錄</span><label class="collection-sort">排序<select id="collection-sort" aria-label="收藏排序"><option value="newest" ${state.collectionSort === "newest" ? "selected" : ""}>最新優先</option><option value="oldest" ${state.collectionSort === "oldest" ? "selected" : ""}>最舊優先</option><option value="points" ${state.collectionSort === "points" ? "selected" : ""}>點數優先</option></select></label></div><section class="observation-grid">${records.map((record) => { const item = species.find((s) => s.id === record.speciesId); const photo = safePhotoUrl(record.photoBlob); return `<article class="observation-card"><div class="observation-photo"><img src="${photo}" alt="${esc(item?.name || "自然觀察")} 的觀察照片"/><span class="photo-category">${categories[record.category]?.icon} ${categoryLabel(record.category)}</span></div><div class="observation-card-body"><div class="observation-card-heading"><div><div class="eyebrow">${dateLabel(record.observedAt)}</div><h3>${esc(item?.name || "未知物種")}</h3></div><span class="record-points ${record.pointsAwarded ? "earned" : ""}">${record.pointsAwarded ? `+${record.pointsAwarded}` : "0"}<small> pts</small></span></div><div class="tag-row">${record.tags.length ? record.tags.map((tag) => `<span class="tag-pill">${esc(tag)}</span>`).join("") : `<span class="tag-muted">未添加觀察標籤</span>`}</div><div class="record-status">${record.completedTarget ? `<span class="status-check">✓</span> 完成目標` : "私人觀察紀錄"}</div></div></article>`; }).join("")}</section>` : `<section class="empty-state"><div class="empty-illustration">▤<span>✿</span></div><div class="eyebrow">A PAGE WAITING FOR YOU</div><h2>收藏簿還是空白的</h2><p>遇見身邊的植物或鳥類，就用照片留下一筆觀察吧。</p><button class="button button-dark" data-action="go" data-page="explore">前往探索 <span>↗</span></button></section>`}`;
}

function renderAchievements() {
  const points = state.snapshot.points;
  const pointUnlocked = unlockedPointAchievements(points);
  const seriesUnlocked = series.filter((group) => earnedForSeries(group) === group.speciesIds.length).length;
  const achievementCount = pointAchievements.length + series.length;
  const unlockedCount = pointUnlocked.length + seriesUnlocked;
  const currentRank = pointUnlocked.at(-1);
  const next = nextPointAchievement(points);
  return `<section class="page-heading"><div><div class="eyebrow">A LITTLE RECOGNITION</div><h1>探索成就 <span class="heading-flower">✳</span></h1><p class="muted">累積探索點數、完成自然圖鑑，逐步點亮你的旅程徽章。</p></div><div class="badge-total"><b>${unlockedCount}<span> / ${achievementCount}</span></b><small>已解鎖成就</small></div></section>
    <section class="achievement-score"><div class="achievement-score-mark">${currentRank?.icon || "🌿"}</div><div><span class="eyebrow">自然探索階級</span><strong>${esc(currentRank?.title || "新手觀察員")}</strong><small>${points} 探索點數</small></div><div class="achievement-progress">${["plant", "bird"].map((cat) => `<div class="achievement-mini"><span>${categories[cat].icon} ${categories[cat].label}</span><b>${countFor(cat)} / ${totalFor(cat)}</b><div class="progress-track"><span style="width:${totalFor(cat) ? countFor(cat) / totalFor(cat) * 100 : 0}%"></span></div></div>`).join("")}</div></section>
    <div class="section-heading"><div><div class="eyebrow">LEVEL UP WITH DISCOVERY POINTS</div><h2>自然旅程徽章</h2></div><span class="muted small">${pointUnlocked.length} / ${pointAchievements.length} 枚已解鎖</span></div>
    <section class="milestone-grid">${pointAchievements.map((item, idx) => { const done = points >= item.points; const isNext = item.id === next?.id; const progress = done ? 100 : isNext ? pointProgress(points, item) : Math.min(100, points / item.points * 100); return `<article class="milestone-card ${done ? "unlocked" : "locked"} ${isNext ? "is-next" : ""}"><div class="milestone-art"><span>${done ? "✓" : item.icon}</span><small>${done ? "獲得徽章" : isNext ? "目前目標" : "尚未解鎖"}</small></div><div class="milestone-copy"><div class="milestone-meta"><span>旅程階級 ${String(idx + 1).padStart(2, "0")}</span><b>✦ ${item.points} 點</b></div><h3>${esc(item.title)}</h3><p>${esc(item.description)}</p><div class="milestone-progress"><div class="progress-track"><span style="width:${progress}%"></span></div><small>${done ? `${item.points} / ${item.points} 點` : `${points} / ${item.points} 點`}</small></div></div></article>`; }).join("")}</section>
    <div class="section-heading"><div><div class="eyebrow">COLLECT YOUR MOMENTS</div><h2>自然圖鑑系列徽章</h2></div><span class="muted small">${seriesUnlocked} / ${series.length} 枚已解鎖</span></div><section class="badge-grid">${series.map((group, idx) => { const count = earnedForSeries(group); const done = count === group.speciesIds.length; return `<article class="badge-card ${done ? "unlocked" : "locked"}"><div class="badge-art badge-${group.category}"><span>${done ? (group.category === "plant" ? "✿" : "✧") : "✳"}</span><small>${done ? "UNLOCKED" : "LOCKED"}</small></div><div class="badge-copy"><span class="eyebrow">${categories[group.category].label}系列 · ${String(idx + 1).padStart(2, "0")}</span><h3>${esc(group.badge)}</h3><p>${esc(group.description)}</p><div class="badge-progress"><div class="progress-track"><span style="width:${count / group.speciesIds.length * 100}%"></span></div><small>${count} / ${group.speciesIds.length} 種已發現</small></div><span class="badge-state">${done ? "✓ 徽章已解鎖" : "⌑ 尚未解鎖"}</span></div></article>`; }).join("")}</section>`;
}

function renderObservationModal() {
  const cat = state.category; const selected = species.find((item) => item.id === state.selectedSpeciesId); const options = species.filter((item) => item.category === cat && (!state.search || item.name.includes(state.search)));
  const hasTarget = Boolean(currentTarget(cat));
  return `<div class="modal-backdrop" data-action="backdrop"><section class="observation-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><div><span class="eyebrow">${categories[cat].label.toUpperCase()} FIELD NOTE</span><h2 id="modal-title">留下觀察紀錄</h2></div><button class="icon-button modal-close" data-action="close-modal" aria-label="關閉">×</button></header><form id="observation-form"><div class="modal-body"><label class="field-label" for="camera-file">觀察照片 <span class="required">必填</span></label><div class="photo-picker ${state.photoBlob ? "has-photo" : ""}">${state.photoBlob ? `<div class="photo-preview"><img src="${state.photoUrl}" alt="觀察照片預覽"/><button type="button" class="replace-photo" data-action="replace-photo">更換照片</button></div>` : `<div class="photo-empty"><span>▧</span><b>把這次遇見拍下來</b><small>支援 JPEG、PNG，單張上限 10 MB</small><div class="photo-actions"><label class="button button-outline photo-btn" for="camera-file">拍攝照片</label><label class="button button-soft photo-btn" for="gallery-file">從相簿選擇</label></div></div>`}<input id="camera-file" class="visually-hidden" type="file" accept="image/*" capture="environment"/><input id="gallery-file" class="visually-hidden" type="file" accept="image/*"/></div><p class="field-hint">照片會在本機重新編碼，並移除可處理的 GPS 位置中繼資料。</p>
    <label class="field-label species-label" for="species-search">你觀察到的物種 <span class="required">必填</span></label><div class="species-select-wrap"><span class="search-icon">⌕</span><input id="species-search" class="species-search" type="search" autocomplete="off" placeholder="搜尋或選擇${categories[cat].label}物種" value="${esc(selected?.name || state.search)}" aria-label="搜尋物種"/>${selected ? `<button type="button" class="clear-selection" data-action="clear-species" aria-label="清除所選物種">×</button>` : ""}<div class="species-options ${state.search && !selected ? "visible" : ""}" id="species-options">${options.map((item) => `<button type="button" class="species-option" data-action="select-species" data-species="${item.id}"><span>${categories[cat].icon}</span><span><b>${esc(item.name)}</b><small>${levelLabel(item)} · ${esc(series.find((group) => group.id === item.seriesId)?.name || "自然觀察")}</small></span><span class="option-points">${item.score} 點</span></button>`).join("") || `<div class="no-options">沒有符合的物種</div>`}</div></div>
    <div class="field-label tags-label">${cat === "plant" ? "植物物候" : "鳥類行為"} <span class="optional">選填・可複選</span></div><div class="tag-picker">${tags[cat].map((tag) => `<button type="button" class="tag-choice ${state.selectedTags.includes(tag) ? "selected" : ""}" data-action="toggle-tag" data-tag="${tag}" aria-pressed="${state.selectedTags.includes(tag)}">${state.selectedTags.includes(tag) ? "✓ " : "+ "}${tag}</button>`).join("")}</div>
    <div class="form-safety"><span>♡</span><p><b>友善觀察提醒</b><br/>不採摘、不捕捉、不餵食，並保持距離、不靠近鳥巢。</p></div></div><footer class="modal-footer"><button type="button" class="button button-ghost" data-action="close-modal" ${state.saving ? "disabled" : ""}>取消</button><button class="button button-dark save-button" type="submit" ${state.saving ? "disabled" : ""}>${state.saving ? `<span class="spinner"></span>正在保存…` : `保存觀察 <span>↗</span>`}</button></footer></form></section></div>`;
}

function updateSpeciesOptions() {
  const input = document.querySelector("#species-search"); const holder = document.querySelector("#species-options");
  if (!input || !holder) return;
  state.search = input.value;
  // Editing a selected name starts a new search; never submit the stale selection.
  state.selectedSpeciesId = "";
  const options = species.filter((item) => item.category === state.category && item.name.includes(state.search));
  holder.classList.toggle("visible", Boolean(state.search));
  holder.innerHTML = options.map((item) => `<button type="button" class="species-option" data-action="select-species" data-species="${item.id}"><span>${categories[state.category].icon}</span><span><b>${esc(item.name)}</b><small>${levelLabel(item)} · ${esc(series.find((group) => group.id === item.seriesId)?.name || "自然觀察")}</small></span><span class="option-points">${item.score} 點</span></button>`).join("") || `<div class="no-options">沒有符合的物種</div>`;
}

function resetPhoto() { if (state.photoUrl) URL.revokeObjectURL(state.photoUrl); state.photoUrl = ""; state.photoBlob = null; }

async function normalizeImage(file) {
  if (!file.type.startsWith("image/")) throw new Error("請選擇 JPEG 或 PNG 格式的圖片。");
  if (file.size > 10 * 1024 * 1024) throw new Error("照片超過 10 MB，請選擇較小的照片。");
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error("無法讀取這張照片，請改用 JPEG 或 PNG 檔案。"); }
  const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  if (!blob) throw new Error("照片處理失敗，請換一張照片再試。");
  if (blob.size > 10 * 1024 * 1024) throw new Error("照片處理後仍超過 10 MB，請選擇較小的照片。");
  return blob;
}

function showSaveResult(result, chosen, pointsBefore) {
  const next = currentTarget(state.category);
  const group = series.find((item) => item.id === chosen.seriesId);
  const seriesCount = group ? earnedForSeries(group) : 0;
  const seriesDone = group && seriesCount === group.speciesIds.length;
  const newlyCompletedBadge = result.completedTarget && seriesDone;
  const newlyUnlocked = result.completedTarget ? pointAchievements.find((item) => pointsBefore < item.points && state.snapshot.points >= item.points) : null;
  const nextMilestone = nextPointAchievement();
  const milestoneProgress = pointProgress();
  state.modal = false; state.saving = false; resetPhoto(); state.selectedSpeciesId = ""; state.selectedLevelId = ""; state.selectedTags = []; state.search = "";
  render();
  const overlay = document.createElement("div"); overlay.className = "result-backdrop"; overlay.innerHTML = `<section class="result-card" role="dialog" aria-modal="true"><button class="icon-button result-close" aria-label="關閉結果" data-result-close>×</button><div class="result-leaf-spark" aria-hidden="true">❧ ✦ ❧</div><div class="result-seal ${result.completedTarget ? "complete" : "saved"}">${result.completedTarget ? "✓" : "▤"}</div><div class="eyebrow">${result.completedTarget ? "LEVEL COMPLETE" : "FIELD NOTE SAVED"}</div><h2>${result.completedTarget ? "探索破關，發現收入囊中！" : "觀察紀錄已保存。"}</h2><p>${result.completedTarget ? `你完成了「${esc(chosen.name)}」的探索目標。` : `已收藏「${esc(chosen.name)}」，這該關已完成，這次沒有重複發放點數。`}</p>${result.completedTarget ? `<div class="result-points">+${result.pointsAwarded}<small>探索點數</small></div>` : `<div class="result-zero">本次得分 <b>0 點</b></div>`}${newlyUnlocked ? `<div class="milestone-unlock-note"><span>${newlyUnlocked.icon}</span><div><small>新成就解鎖</small><b>${esc(newlyUnlocked.title)}</b><em>自然旅程階級 ${String(pointAchievements.indexOf(newlyUnlocked) + 1).padStart(2, "0")}</em></div><strong>GET!</strong></div>` : ""}<div class="result-series"><span>✳</span><div><small>${esc(group?.name || "自然發現")}系列進度</small><b>${seriesCount} / ${group?.speciesIds.length || 0} 種已發現</b></div>${seriesDone ? `<strong>徽章解鎖</strong>` : ""}</div>${newlyCompletedBadge ? `<div class="badge-unlock-note">✧ 系列徽章解鎖：${esc(group.badge)}</div>` : ""}${nextMilestone ? `<div class="next-achievement"><div class="next-achievement-head"><span>${nextMilestone.icon}</span><div><small>下一枚旅程徽章</small><b>${esc(nextMilestone.title)}</b></div><strong>${state.snapshot.points} / ${nextMilestone.points}</strong></div><div class="progress-track"><span style="width:${milestoneProgress}%"></span></div></div>` : `<div class="next-achievement achievement-complete">🌿 所有自然旅程徽章都已解鎖！</div>`}${next ? `<div class="next-target-note"><span>建議繼續的未完成關卡</span><b>${categoryLabel(state.category)} · ${levelLabel(next)}（也可自由挑選）</b></div>` : `<div class="next-target-note"><span>分類目標完成</span><b>你已發現所有${categoryLabel(state.category)}目標！</b></div>`}<button class="button button-dark result-done" data-result-done>繼續探索 <span>↗</span></button></section>`;
  document.body.append(overlay); overlay.querySelector("[data-result-done]").addEventListener("click", () => { overlay.remove(); state.page = "explore"; refresh(); }); overlay.querySelector("[data-result-close]").addEventListener("click", () => overlay.remove());
}

app.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "backdrop" && event.target !== button) return;
  if (action === "login") {
    button.disabled = true; button.innerHTML = `<span class="spinner"></span>正在開啟 Google 登入…`;
    try { await signInWithGoogle(); state.page = "home"; }
    catch (error) { render(); toast(authErrorMessage(error), "error"); }
  }
  if (action === "logout") {
    try { await signOutFirebaseUser(); state.modal = false; resetPhoto(); await applyAuthUser(null); }
    catch (error) { toast(authErrorMessage(error), "error"); }
  }
  if (action === "go") { state.page = button.dataset.page; state.modal = false; resetPhoto(); await refresh(); }
  if (action === "category") { state.category = button.dataset.category; state.selectedLevelId = ""; if (state.modal) { state.selectedSpeciesId = ""; state.selectedTags = []; state.search = ""; } await refresh(); }
  if (action === "select-level") { state.selectedLevelId = button.dataset.species; state.page = "explore"; render(); }
  if (action === "observe") { state.category = button.dataset.category || state.category; state.modal = true; state.saving = false; state.photoBlob = null; state.photoUrl = ""; state.selectedSpeciesId = activeTarget(state.category)?.id || ""; state.selectedTags = []; state.search = ""; render(); }
  if (action === "close-modal") { state.modal = false; state.saving = false; resetPhoto(); state.selectedSpeciesId = ""; state.selectedTags = []; state.search = ""; render(); }
  if (action === "replace-photo") document.querySelector("#camera-file")?.click();
  if (action === "select-species") { state.selectedSpeciesId = button.dataset.species; state.search = ""; render(); }
  if (action === "clear-species") { state.selectedSpeciesId = ""; state.search = ""; render(); document.querySelector("#species-search")?.focus(); }
  if (action === "toggle-tag") { const tag = button.dataset.tag; state.selectedTags = state.selectedTags.includes(tag) ? state.selectedTags.filter((item) => item !== tag) : [...state.selectedTags, tag]; render(); }
  if (action === "safety") toast("友善觀察：不採摘、不捕捉、不餵食，保持距離並遠離鳥巢。", "info");
  if (action === "export-backup") await exportBackup();
  if (action === "import-backup") document.querySelector("#backup-file")?.click();
  if (action === "clear-data") {
    if (confirm("要清除此瀏覽器的示範帳號、觀察紀錄與進度嗎？此動作無法復原。")) { await mockStore.clearDemoData(); state.user = null; state.page = "home"; state.snapshot = { observations: [], progress: [], points: 0 }; await refresh(); }
  }
});

app.addEventListener("input", (event) => { if (event.target.matches("#species-search")) updateSpeciesOptions(); });
app.addEventListener("change", async (event) => {
  if (event.target.matches("#collection-sort")) {
    state.collectionSort = event.target.value;
    render();
    app.querySelector("#collection-sort")?.focus();
    return;
  }
  if (event.target.matches("#backup-file")) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    try { await importBackup(file); }
    catch (error) { toast(error.message || "備份還原失敗，原有資料沒有變更。", "error"); }
    return;
  }
  if (!event.target.matches("#camera-file, #gallery-file")) return;
  const file = event.target.files?.[0]; event.target.value = "";
  if (!file) { toast("尚未選取照片，原有資料沒有變更。", "info"); return; }
  try {
    const normalized = await normalizeImage(file); resetPhoto(); state.photoBlob = normalized; state.photoUrl = URL.createObjectURL(normalized); render();
  } catch (error) { toast(error.message || "照片讀取失敗，請再試一次。", "error"); }
});

app.addEventListener("submit", async (event) => {
  if (event.target.id !== "observation-form") return;
  event.preventDefault();
  const chosen = species.find((item) => item.id === state.selectedSpeciesId && item.category === state.category);
  if (!state.photoBlob) { toast("請先拍攝或選擇一張觀察照片。", "error"); return; }
  if (!chosen) { toast("請先選擇你觀察到的物種。", "error"); document.querySelector("#species-search")?.focus(); return; }
  state.saving = true; render();
  try {
    const pointsBefore = state.snapshot.points;
    const result = await mockStore.saveObservation(state.user, { category: state.category, speciesId: chosen.id, tags: [...state.selectedTags], photoBlob: state.photoBlob });
    state.selectedLevelId = "";
    await refresh(); showSaveResult(result, chosen, pointsBefore);
  } catch (error) { state.saving = false; render(); toast(error.message || "保存失敗，紀錄尚未完成；請檢查連線後重試。", "error"); }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.modal && !state.saving) { state.modal = false; resetPhoto(); state.selectedSpeciesId = ""; state.selectedTags = []; render(); }
});

subscribeToAuthState(applyAuthUser, (error) => {
  state.authReady = true;
  state.user = null;
  state.snapshot = { observations: [], progress: [], points: 0 };
  render();
  toast(authErrorMessage(error), "error");
}).catch((error) => {
  state.authReady = true;
  state.user = null;
  render();
  toast(authErrorMessage(error), "error");
});
