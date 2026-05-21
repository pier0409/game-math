/**
 * ============================================================
 * storage.js — LocalStorage Management Module
 * Math Space Adventure
 * ============================================================
 * Handles all read/write operations to localStorage.
 * Also provides high-score management.
 * ============================================================
 */

const Storage = (() => {

  const KEYS = {
    STATE:  'mathSpace_playerState',
    SCORES: 'mathSpace_highScores',
  };

  /* ── Default player state (mirrors player.json template) ── */
  const DEFAULT_STATE = {
    playerName: '',
    currentLevel: 1,
    planet: 'Merkurius',
    score: 0,
    stars: 0,
    levelProgress: {
      1: { completed: false, stars: 0, correctCount: 0, bestScore: 0 },
      2: { completed: false, stars: 0, correctCount: 0, bestScore: 0 },
      3: { completed: false, stars: 0, correctCount: 0, bestScore: 0 },
      4: { completed: false, stars: 0, correctCount: 0, bestScore: 0 },
      5: { completed: false, stars: 0, correctCount: 0, bestScore: 0 },
    },
    totalGamesPlayed: 0,
    lastPlayed: '',
  };

  /* ── Load player state from localStorage ── */
  function loadState() {
    try {
      const raw = localStorage.getItem(KEYS.STATE);
      if (!raw) return deepClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      // Merge with defaults so new fields are always present
      return deepMerge(deepClone(DEFAULT_STATE), parsed);
    } catch (e) {
      console.warn('Storage.loadState failed, using defaults:', e);
      return deepClone(DEFAULT_STATE);
    }
  }

  /* ── Save player state to localStorage ── */
  function saveState(state) {
    try {
      state.lastPlayed = new Date().toISOString();
      localStorage.setItem(KEYS.STATE, JSON.stringify(state));
      return true;
    } catch (e) {
      console.error('Storage.saveState failed:', e);
      return false;
    }
  }

  /* ── Reset all player progress ── */
  function resetState() {
    try {
      localStorage.removeItem(KEYS.STATE);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ── Get high scores list (max 10 entries) ── */
  function getHighScores() {
    try {
      const raw = localStorage.getItem(KEYS.SCORES);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  /* ── Save a new high score entry ── */
  function saveHighScore(name, score, starsEarned) {
    try {
      let scores = getHighScores();
      const entry = {
        name: name || 'Astronot',
        score,
        stars: starsEarned || 0,
        date: new Date().toLocaleDateString('id-ID', {
          day: '2-digit', month: 'short', year: 'numeric'
        }),
      };
      scores.push(entry);
      scores.sort((a, b) => b.score - a.score);
      scores = scores.slice(0, 10);           // keep top 10
      localStorage.setItem(KEYS.SCORES, JSON.stringify(scores));
      return scores.findIndex(s => s.score === score && s.name === name) + 1; // rank
    } catch (e) {
      console.error('Storage.saveHighScore failed:', e);
      return -1;
    }
  }

  /* ── Reset high-score board ── */
  function resetHighScores() {
    localStorage.removeItem(KEYS.SCORES);
  }

  /* ── Utility: deep clone ── */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /* ── Utility: deep merge (target ← source) ── */
  function deepMerge(target, source) {
    for (const key of Object.keys(source)) {
      if (
        source[key] !== null &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key]) &&
        typeof target[key] === 'object' &&
        target[key] !== null
      ) {
        deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
    return target;
  }

  /* ── Public API ── */
  return {
    loadState,
    saveState,
    resetState,
    getHighScores,
    saveHighScore,
    resetHighScores,
    DEFAULT_STATE,
  };

})();