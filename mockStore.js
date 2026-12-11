import { categories, orderedSpecies, series, species } from "./data.js";

const DB_NAME = "reality-catch-demo";
const DB_VERSION = 2;
const AUTH_KEY = "reality-catch-demo-auth";
const DEMO_USER = { uid: "local-demo-user", displayName: "自然觀察者", email: "demo@example.local" };

function openDb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) return reject(new Error("此瀏覽器不支援本機資料保存。請改用新版 Chrome、Safari 或 Edge。"));
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = request.result;
      if (!db.objectStoreNames.contains("observations")) db.createObjectStore("observations", { keyPath: "id" });
      if (!db.objectStoreNames.contains("progress")) db.createObjectStore("progress", { keyPath: "key" });
      if (!db.objectStoreNames.contains("users")) db.createObjectStore("users", { keyPath: "uid" });
      if (event.oldVersion > 0) {
        const tx = request.transaction;
        tx.objectStore("observations").clear();
        tx.objectStore("progress").clear();
        tx.objectStore("users").clear();
        try { localStorage.removeItem(AUTH_KEY); } catch { /* local storage may be unavailable */ }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("無法開啟本機資料庫。"));
  });
}

async function readAll(storeName) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const req = tx.objectStore(storeName).getAll();
    let records = [];
    req.onsuccess = () => { records = req.result; };
    req.onerror = () => { db.close(); reject(req.error); };
    tx.oncomplete = () => { db.close(); resolve(records); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error("讀取本機資料失敗。")); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error("讀取本機資料失敗。")); };
  });
}

export const mockStore = {
  currentUser() {
    try { return localStorage.getItem(AUTH_KEY) ? DEMO_USER : null; }
    catch { return null; }
  },
  async signIn() {
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (!navigator.onLine) throw new Error("目前沒有網路連線，請確認連線後再試一次。 ");
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction("users", "readwrite");
      tx.objectStore("users").put({ ...DEMO_USER, createdAt: new Date().toISOString() });
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    localStorage.setItem(AUTH_KEY, "signed-in");
    return DEMO_USER;
  },
  signOut() {
    localStorage.removeItem(AUTH_KEY);
  },
  async getSnapshot(user) {
    if (!user) throw new Error("請先登入示範帳號，再查看個人資料。");
    const [observations, allProgress] = await Promise.all([readAll("observations"), readAll("progress")]);
    const progress = allProgress.filter((item) => item.uid === user.uid);
    return {
      observations: observations.filter((item) => item.uid === user.uid).sort((a, b) => b.observedAt.localeCompare(a.observedAt)),
      progress,
      points: progress.reduce((sum, item) => sum + item.pointsAwarded, 0),
    };
  },
  async restoreBackup(user, { observations, progress }) {
    if (!user) throw new Error("登入狀態已失效，請重新登入後再還原。");
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(["observations", "progress"], "readwrite");
      const observationStore = tx.objectStore("observations");
      const progressStore = tx.objectStore("progress");
      observationStore.clear();
      progressStore.clear();
      observations.forEach((item) => observationStore.put({ ...item, uid: user.uid }));
      progress.forEach((item) => progressStore.put({ ...item, uid: user.uid, key: `${user.uid}_${item.speciesId}` }));
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error || new Error("還原失敗，原有紀錄沒有變更。"));
      tx.onerror = () => reject(tx.error || new Error("還原失敗，原有紀錄沒有變更。"));
    }).finally(() => db.close());
  },
  async saveObservation(user, { category, speciesId, tags: selectedTags, photoBlob }) {
    if (!user) throw new Error("登入狀態已失效，請重新登入後再保存。");
    if (!navigator.onLine) throw new Error("目前沒有網路連線，紀錄尚未保存。請連線後重試。");
    await new Promise((resolve) => setTimeout(resolve, 550));
    const chosenSpecies = species.find((item) => item.id === speciesId && item.category === category);
    if (!chosenSpecies) throw new Error("找不到所選物種，請重新選擇。");
    const userProgress = (await readAll("progress")).filter((item) => item.uid === user.uid);
    const completed = new Set(userProgress.map((item) => item.speciesId));
    const currentTarget = orderedSpecies(category).find((item) => !completed.has(item.id));
    const matchesCurrentTarget = currentTarget?.id === speciesId;
    const observedAt = new Date().toISOString();
    const db = await openDb();
    const key = `${user.uid}_${speciesId}`;
    const observationId = `obs_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(["observations", "progress"], "readwrite");
      let result;
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        db.close();
        if (error) reject(error); else resolve(result);
      };
      const timer = setTimeout(() => {
        try { tx.abort(); } catch { /* the transaction may already be closing */ }
        finish(new Error("本機資料保存逾時，尚未發放分數。請再試一次。"));
      }, 8000);
      tx.oncomplete = () => finish();
      tx.onabort = () => finish(tx.error || new Error("紀錄保存失敗，請稍後重試。"));
      tx.onerror = () => finish(tx.error || new Error("紀錄保存失敗，請稍後重試。"));
      const progressStore = tx.objectStore("progress");
      const existingReq = progressStore.get(key);
      existingReq.onsuccess = () => {
        const isFirstTargetCompletion = matchesCurrentTarget && !existingReq.result;
        const pointsAwarded = isFirstTargetCompletion ? chosenSpecies.score : 0;
        const observation = {
          id: observationId, uid: user.uid, speciesId, category, photoPath: `local-demo/${observationId}/photo`,
          photoBlob, observedAt, createdAt: observedAt, tags: selectedTags, pointsAwarded,
          completedTarget: isFirstTargetCompletion,
        };
        result = { observation, completedTarget: isFirstTargetCompletion, pointsAwarded };
        tx.objectStore("observations").add(observation);
        if (isFirstTargetCompletion) {
          progressStore.add({ key, uid: user.uid, speciesId, seriesId: chosenSpecies.seriesId, completedAt: observedAt, pointsAwarded });
        }
      };
      existingReq.onerror = () => { try { tx.abort(); } catch { /* handled by transaction events */ } };
    });
  },
  async clearDemoData() {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(["observations", "progress", "users"], "readwrite");
      tx.objectStore("observations").clear(); tx.objectStore("progress").clear(); tx.objectStore("users").clear();
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
    db.close(); localStorage.removeItem(AUTH_KEY);
  },
};

export { categories, orderedSpecies, series, species };
