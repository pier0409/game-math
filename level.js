/**
 * ============================================================
 * level.js — Level & Question Management Module
 * Math Space Adventure
 * ============================================================
 * Handles:
 *   • Loading questions from embedded data (questions.json)
 *   • Level unlock logic
 *   • Question shuffling & presentation
 *   • Answer validation
 *   • Level-complete detection
 *   • Planet select screen rendering
 * ============================================================
 */

const LevelManager = (() => {

  /* ── Reference to full game data (set by init) ── */
  let _data  = null;
  let _state = null;          // reference to live player state

  /* ── Current active session ── */
  let session = {
    levelData:    null,   // the current level object from _data
    questions:    [],     // shuffled subset
    currentIndex: 0,
    correctCount: 0,
    answered:     false,
  };

  /* ────────────────────────────────────────────
     INIT
  ──────────────────────────────────────────── */
  function init(gameData, playerState) {
    _data  = gameData;
    _state = playerState;
  }

  /* ── Update the state reference (call after state reload) ── */
  function setStateRef(playerState) {
    _state = playerState;
  }

  /* ────────────────────────────────────────────
     LEVEL ACCESS HELPERS
  ──────────────────────────────────────────── */
  function getLevelData(levelNum) {
    return _data.levels.find(l => l.level === levelNum) || null;
  }

  function getTotalLevels() {
    return _data.levels.length;
  }

  function isUnlocked(levelNum) {
    return levelNum <= _state.currentLevel;
  }

  function isCompleted(levelNum) {
    const prog = _state.levelProgress[levelNum];
    return prog && prog.completed;
  }

  function getProgress(levelNum) {
    return _state.levelProgress[levelNum] || {
      completed: false, stars: 0, correctCount: 0, bestScore: 0
    };
  }

  /* ────────────────────────────────────────────
     SESSION START
  ──────────────────────────────────────────── */
  function startLevel(levelNum) {
    const lvl = getLevelData(levelNum);
    if (!lvl) { console.error('Level not found:', levelNum); return false; }

    // Shuffle & take up to 10 questions
    const shuffled = [...lvl.questions]
      .sort(() => Math.random() - 0.5)
      .slice(0, 10);

    session = {
      levelData:    lvl,
      questions:    shuffled,
      currentIndex: 0,
      correctCount: 0,
      answered:     false,
    };

    return true;
  }

  /* ────────────────────────────────────────────
     QUESTION ACCESS
  ──────────────────────────────────────────── */
  function getCurrentQuestion() {
    return session.questions[session.currentIndex] || null;
  }

  function getTotalQuestions() {
    return session.questions.length;
  }

  function getCurrentIndex() {
    return session.currentIndex;
  }

  function isLastQuestion() {
    return session.currentIndex >= session.questions.length - 1;
  }

  function getProgressPercent() {
    if (!session.questions.length) return 0;
    return Math.round((session.currentIndex / session.questions.length) * 100);
  }

  /* ── Shuffled options for current question ── */
  function getShuffledOptions() {
    const q = getCurrentQuestion();
    if (!q) return [];
    return [...q.options].sort(() => Math.random() - 0.5);
  }

  /* ────────────────────────────────────────────
     ANSWER VALIDATION
  ──────────────────────────────────────────── */
  /**
   * Submit an answer for the current question.
   * Returns an object: { correct, correctAnswer, isLast }
   */
  function submitAnswer(selected) {
    if (session.answered) return null;
    session.answered = true;

    const q = getCurrentQuestion();
    const correct = selected === q.answer;

    if (correct) session.correctCount++;

    return {
      correct,
      correctAnswer: q.answer,
      isLast: isLastQuestion(),
    };
  }

  /* ── Advance to next question ── */
  function advance() {
    session.currentIndex++;
    session.answered = false;
  }

  /* ────────────────────────────────────────────
     LEVEL COMPLETE
  ──────────────────────────────────────────── */
  /**
   * Call when all questions are done.
   * Returns a summary object used by game.js.
   */
  function finishLevel(currentScore) {
    const lvl       = session.levelData;
    const total     = session.questions.length;
    const correct   = session.correctCount;
    const bonus     = ScoreSystem.calcBonus(correct, total);
    const stars     = ScoreSystem.calcStars(correct, total);
    const newScore  = currentScore + bonus;
    const perfect   = correct === total;

    // Update state
    const prev = _state.levelProgress[lvl.level] || {};
    _state.levelProgress[lvl.level] = {
      completed:    true,
      stars:        Math.max(prev.stars || 0, stars),
      correctCount: correct,
      bestScore:    Math.max(prev.bestScore || 0, newScore),
    };

    // Unlock next level
    if (lvl.level < getTotalLevels()) {
      _state.currentLevel = Math.max(_state.currentLevel, lvl.level + 1);
      _state.planet       = getLevelData(_state.currentLevel).planet;
    }

    _state.score = newScore;
    _state.stars = (_state.stars || 0) + stars;

    return {
      levelNum:  lvl.level,
      planet:    lvl.planet,
      emoji:     lvl.emoji,
      topic:     lvl.topic,
      total,
      correct,
      bonus,
      stars,
      newScore,
      perfect,
      isLast:    lvl.level >= getTotalLevels(),
      nextLevel: lvl.level + 1,
    };
  }

  /* ────────────────────────────────────────────
     PLANET SELECT SCREEN RENDERING
  ──────────────────────────────────────────── */
  function renderPlanetSelect(containerEl, onSelectCallback) {
    if (!containerEl || !_data) return;
    containerEl.innerHTML = '';

    _data.levels.forEach(lvl => {
      const prog      = getProgress(lvl.level);
      const unlocked  = isUnlocked(lvl.level);
      const completed = isCompleted(lvl.level);
      const isActive  = lvl.level === _state.currentLevel && !completed;
      const stars     = prog.stars || 0;

      const card = document.createElement('div');
      card.className = [
        'planet-card',
        !unlocked  ? 'locked'       : '',
        completed  ? 'completed'    : '',
        isActive   ? 'active-level' : '',
      ].join(' ').trim();

      card.innerHTML = `
        <div class="level-badge">LEVEL ${lvl.level}</div>
        <span class="lock-icon">${!unlocked ? '🔒' : completed ? '✅' : '▶️'}</span>
        <span class="planet-emoji">${lvl.emoji}</span>
        <div class="planet-name">${lvl.planet}</div>
        <div class="planet-topic">${lvl.topic}</div>
        <div class="planet-desc">${lvl.description}</div>
        <div class="star-count">
          ${[1,2,3].map(i => `<span>${i <= stars ? '⭐' : '☆'}</span>`).join('')}
        </div>
        ${completed ? `<div class="best-score">Terbaik: ${prog.bestScore || 0}</div>` : ''}
      `;

      if (unlocked) {
        card.addEventListener('click', () => {
          ScoreSystem.playClick();
          onSelectCallback(lvl.level);
        });
      }

      containerEl.appendChild(card);
    });
  }

  /* ────────────────────────────────────────────
     GETTERS FOR UI
  ──────────────────────────────────────────── */
  function getSessionData()  { return session; }
  function getLevelInfo()    { return session.levelData; }

  /* ────────────────────────────────────────────
     PUBLIC API
  ──────────────────────────────────────────── */
  return {
    init,
    setStateRef,
    getLevelData,
    getTotalLevels,
    isUnlocked,
    isCompleted,
    getProgress,
    startLevel,
    getCurrentQuestion,
    getTotalQuestions,
    getCurrentIndex,
    isLastQuestion,
    getProgressPercent,
    getShuffledOptions,
    submitAnswer,
    advance,
    finishLevel,
    renderPlanetSelect,
    getSessionData,
    getLevelInfo,
  };

})();