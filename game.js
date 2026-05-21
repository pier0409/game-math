/**
 * ============================================================
 * game.js — Main Game Controller
 * Math Space Adventure
 * ============================================================
 * Orchestrates all modules:
 *   Storage  → saves / loads player state
 *   LevelManager → questions, unlock, session logic
 *   ScoreSystem  → points, audio, effects
 *   CanvasEngine → background animation
 *
 * Also owns all screen transitions and UI updates.
 * ============================================================
 */

/* ── Wait for DOM + fetch questions.json ── */
document.addEventListener('DOMContentLoaded', () => {

  /* ── Fetch game data (questions.json) ── */
  fetch('questions.json')
    .then(r => r.json())
    .then(data => Game.init(data))
    .catch(err => {
      console.error('Failed to load questions.json:', err);
      alert('⚠️ Gagal memuat data soal. Pastikan file questions.json tersedia.');
    });
});

/* ============================================================
   GAME CONTROLLER
   ============================================================ */
const Game = (() => {

  /* ── Module-level state ── */
  let state     = null;   // player state object
  let gameData  = null;   // questions.json content

  /* ────────────────────────────────────────────
     INIT
  ──────────────────────────────────────────── */
  function init(data) {
    gameData = data;

    // Load or create player state
    state = Storage.loadState();

    // Boot modules
    LevelManager.init(gameData, state);
    CanvasEngine.init(document.getElementById('bgCanvas'));

    // Restore name input
    const nameInput = document.getElementById('playerNameInput');
    if (state.playerName) nameInput.value = state.playerName;

    // Enter key → start
    nameInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') startGame();
    });

    // Show menu
    showScreen('menuScreen');

    // Inject dynamic CSS keyframes needed by score.js
    _injectKeyframes();
  }

  function _injectKeyframes() {
    if (document.getElementById('dynamicKF')) return;
    const style = document.createElement('style');
    style.id = 'dynamicKF';
    style.textContent = `
      @keyframes scoreFloat {
        from { opacity:1; transform:translateY(0) scale(1); }
        to   { opacity:0; transform:translateY(-90px) scale(1.1); }
      }
      @keyframes confettiFall {
        to { transform:translateY(105vh) rotate(720deg); opacity:0; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ────────────────────────────────────────────
     SCREEN MANAGEMENT
  ──────────────────────────────────────────── */
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const scr = document.getElementById(id);
    if (scr) scr.classList.add('active');

    // Per-screen setup
    if (id === 'levelScreen')  _setupLevelScreen();
    if (id === 'scoreScreen')  _setupScoreScreen();
    if (id === 'menuScreen')   _syncMenuNameInput();
  }

  // Expose globally so HTML onclick="" attributes can call it
  window.showScreen = showScreen;

  /* ────────────────────────────────────────────
     MENU
  ──────────────────────────────────────────── */
  function _syncMenuNameInput() {
    const inp = document.getElementById('playerNameInput');
    if (state.playerName) inp.value = state.playerName;
  }

  function startGame() {
    const inp  = document.getElementById('playerNameInput');
    const name = inp.value.trim();

    if (!name) {
      inp.style.borderColor = '#ef4444';
      inp.style.boxShadow   = '0 0 20px rgba(239,68,68,0.5)';
      inp.placeholder       = '👆 Ketik namamu dulu ya!';
      inp.focus();
      setTimeout(() => {
        inp.style.borderColor = '';
        inp.style.boxShadow   = '';
        inp.placeholder       = 'Ketik namamu di sini...';
      }, 2200);
      return;
    }

    ScoreSystem.playClick();
    state.playerName = name;
    Storage.saveState(state);
    LevelManager.setStateRef(state);

    launchLevel(state.currentLevel);
  }
  window.startGame = startGame;

  function confirmReset() {
    ScoreSystem.playClick();
    if (confirm('⚠️ Yakin ingin mereset semua progress?\nSkor dan level akan dihapus!')) {
      Storage.resetState();
      state = Storage.loadState();
      LevelManager.setStateRef(state);
      document.getElementById('playerNameInput').value = '';
      showScreen('menuScreen');
      _showToastMsg('✅ Progress berhasil direset!', '#39ff14');
    }
  }
  window.confirmReset = confirmReset;

  /* ────────────────────────────────────────────
     LEVEL SELECT
  ──────────────────────────────────────────── */
  function _setupLevelScreen() {
    const chip = document.getElementById('levelPlayerChip');
    if (chip) chip.textContent = `👨‍🚀 ${state.playerName || 'Astronot'}`;

    const grid = document.getElementById('planetsGrid');
    LevelManager.renderPlanetSelect(grid, (levelNum) => launchLevel(levelNum));
  }

  /* ────────────────────────────────────────────
     LAUNCH A LEVEL
  ──────────────────────────────────────────── */
  function launchLevel(levelNum) {
    if (!LevelManager.isUnlocked(levelNum)) {
      _showToastMsg('🔒 Selesaikan level sebelumnya dulu!', '#ef4444');
      return;
    }

    const ok = LevelManager.startLevel(levelNum);
    if (!ok) return;

    state.currentLevel = levelNum;
    Storage.saveState(state);

    // Rocket transition → show game screen
    _rocketTransition(() => {
      showScreen('gameScreen');
      _renderGameHeader();
      _renderQuestion();
    });
  }
  window.launchLevel = launchLevel;

  /* ────────────────────────────────────────────
     ROCKET TRANSITION (CSS-based)
  ──────────────────────────────────────────── */
  function _rocketTransition(callback) {
    const el = document.getElementById('rocketTransition');
    el.classList.remove('flying');
    el.style.opacity = '0';

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.opacity = '1';
        el.classList.add('flying');
        setTimeout(() => {
          el.classList.remove('flying');
          el.style.opacity = '0';
          callback();
        }, 1450);
      });
    });
  }

  /* ────────────────────────────────────────────
     GAME SCREEN – HEADER
  ──────────────────────────────────────────── */
  function _renderGameHeader() {
    const lvl = LevelManager.getLevelInfo();
    _setText('hdrPlayer',      state.playerName || 'Astronot');
    _setText('hdrPlanet',      lvl.planet);
    _setText('hdrScore',       state.score);
    _setText('gamePlanetEmoji',lvl.emoji);
    _setText('gamePlanetName', lvl.planet);
    _setText('gamePlanetTopic',lvl.topic);
    _setText('progTotal',      LevelManager.getTotalQuestions());
  }

  /* ────────────────────────────────────────────
     QUESTION RENDERING
  ──────────────────────────────────────────── */
  function _renderQuestion() {
    const q     = LevelManager.getCurrentQuestion();
    const idx   = LevelManager.getCurrentIndex();
    const total = LevelManager.getTotalQuestions();
    const pct   = LevelManager.getProgressPercent();

    // Texts
    _setText('questionNumber', `Soal ${idx + 1} dari ${total}`);
    _setText('questionText',   q.question);
    _setText('progCurrent',    idx + 1);
    _setText('progPct',        pct + '%');

    // Progress bar
    const fill = document.getElementById('progressFill');
    if (fill) fill.style.width = pct + '%';

    // Options
    const grid = document.getElementById('optionsGrid');
    grid.innerHTML = '';
    const opts = LevelManager.getShuffledOptions();
    opts.forEach(opt => {
      const btn = document.createElement('button');
      btn.className   = 'option-btn';
      btn.textContent = opt;
      btn.addEventListener('click', () => _onAnswer(btn, opt));
      grid.appendChild(btn);
    });

    // Entrance animation on the card
    const card = document.getElementById('questionCard');
    card.style.transition = 'none';
    card.style.transform  = 'scale(0.88) translateY(18px)';
    card.style.opacity    = '0';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        card.style.transition = 'all 0.42s cubic-bezier(0.34,1.56,0.64,1)';
        card.style.transform  = 'scale(1) translateY(0)';
        card.style.opacity    = '1';
      });
    });
  }

  /* ────────────────────────────────────────────
     ANSWER HANDLER
  ──────────────────────────────────────────── */
  function _onAnswer(btn, selected) {
    const result = LevelManager.submitAnswer(selected);
    if (!result) return;   // already answered

    // Disable all options
    document.querySelectorAll('.option-btn').forEach(b => b.disabled = true);

    if (result.correct) {
      btn.classList.add('correct');
      state.score = ScoreSystem.applyCorrect(state.score);
      ScoreSystem.showFeedback(true,  '+10 poin! 🌟');
      ScoreSystem.showScorePopup('+10', '#39ff14');
      ScoreSystem.playCorrect();
    } else {
      btn.classList.add('wrong');
      // Highlight correct answer
      document.querySelectorAll('.option-btn').forEach(b => {
        if (Number(b.textContent) === result.correctAnswer) b.classList.add('correct');
      });
      state.score = ScoreSystem.applyWrong(state.score);
      ScoreSystem.showFeedback(false, '-5 poin 😔');
      ScoreSystem.showScorePopup('-5', '#ef4444');
      ScoreSystem.playWrong();
    }

    // Live score update
    _setText('hdrScore', state.score);
    Storage.saveState(state);

    setTimeout(() => {
      ScoreSystem.hideFeedback();
      _nextQuestion(result.isLast);
    }, 1650);
  }

  function _nextQuestion(isLast) {
    if (isLast) {
      _onLevelComplete();
    } else {
      LevelManager.advance();
      _renderQuestion();
    }
  }

  /* ────────────────────────────────────────────
     LEVEL COMPLETE
  ──────────────────────────────────────────── */
  function _onLevelComplete() {

    // Progress bar penuh
    const fill =
    document.getElementById(
        'progressFill'
    );

    if(fill){

        fill.style.width =
        '100%';

    }

    _setText(
        'progPct',
        '100%'
    );

    // Ringkasan level

    const summary =
    LevelManager.finishLevel(
        state.score
    );

    Storage.saveState(
        state
    );

    Storage.saveHighScore(

        state.playerName,

        state.score,

        summary.stars

    );

    // Isi overlay

    _setText(

        'lvlCompleteEmoji',

        summary.perfect

        ? '🏆'

        :

        summary.correct /
        summary.total >=0.7

        ? '🎉'

        : '😊'

    );

    _setText(

        'lvlCompleteTitle',

        summary.perfect

        ? 'SEMPURNA!'

        :

        'Level Selesai!'

    );

    _setText(

        'lvlCompleteSubtitle',

`${summary.correct}
dari
${summary.total}
benar

· Bonus
+${summary.bonus}
poin`

    );

    _setText(

        'lvlCorrect',

`${summary.correct}
/${summary.total}`

    );

    _setText(

        'lvlBonus',

`+${summary.bonus}`

    );

    _setText(

        'lvlTotal',

        state.score

    );

    // ===== NEXT LEVEL =====

    const nextBtn =

    document.getElementById(
        'nextLevelBtn'
    );

    if(nextBtn){

        // Jika level terakhir

        if(summary.isLast){

            nextBtn.style.display =
            'flex';

            nextBtn.textContent =
            'Selesai';

            nextBtn.onclick = () => {

                document
                .getElementById(
                    'levelCompleteOverlay'
                )
                .classList
                .remove(
                    'show'
                );

                showScreen(
                    'menuScreen'
                );

            };

        }

        else{

            nextBtn.style.display =
            'flex';

            nextBtn.textContent =
            'Next Level';

            nextBtn.onclick = () => {

                ScoreSystem
                .playClick();

                document
                .getElementById(
                    'levelCompleteOverlay'
                )
                .classList
                .remove(
                    'show'
                );

                setTimeout(()=>{

                    launchLevel(

                        summary
                        .nextLevel

                    );

                },300);

            };

        }

    }

    // Animasi bintang

    ScoreSystem.animateStars(
        summary.stars
    );

    // Tampilkan popup

    setTimeout(()=>{

        document
        .getElementById(
            'levelCompleteOverlay'
        )
        .classList
        .add(
            'show'
        );

        ScoreSystem
        .playLevelComplete();

        if(
            summary.perfect
        ){

            ScoreSystem
            .launchConfetti();

        }

        },500);

    }

  /* ────────────────────────────────────────────
     OVERLAY CONTROLS
  ──────────────────────────────────────────── */
  function closeLevelOverlay() {
    document.getElementById('levelCompleteOverlay').classList.remove('show');
  }
  window.closeLevelOverlay = closeLevelOverlay;

  function nextLevel() {
    ScoreSystem.playClick();
    const summary = LevelManager.getSessionData();
    const nextNum = summary.levelData.level + 1;
    closeLevelOverlay();
    if (nextNum <= LevelManager.getTotalLevels()) {
      setTimeout(() => launchLevel(nextNum), 300);
    }
  }
  window.nextLevel = nextLevel;

  function closeGameComplete() {
    document.getElementById('gameCompleteOverlay').classList.remove('show');
  }
  window.closeGameComplete = closeGameComplete;

  function playAgain() {
    ScoreSystem.playClick();
    closeGameComplete();
    // Full reset of progress but keep name
    const savedName = state.playerName;
    Storage.resetState();
    state = Storage.loadState();
    state.playerName = savedName;
    Storage.saveState(state);
    LevelManager.setStateRef(state);
    launchLevel(1);
  }
  window.playAgain = playAgain;

  /* ────────────────────────────────────────────
     HIGH SCORE SCREEN
  ──────────────────────────────────────────── */
  function _setupScoreScreen() {
    const scores = Storage.getHighScores();
    const list   = document.getElementById('scoreList');
    if (!list) return;

    if (!scores.length) {
      list.innerHTML = '<div class="empty-score">🚀 Belum ada skor tersimpan.<br>Ayo mainkan dulu!</div>';
      return;
    }

    const rankClass = ['gold','silver','bronze'];
    const rankEmoji = ['🥇','🥈','🥉'];

    list.innerHTML = scores.map((s, i) => `
      <div class="score-item">
        <span class="score-rank ${rankClass[i] || 'other'}">${rankEmoji[i] || (i + 1)}</span>
        <div class="score-info">
          <div class="score-name">${_escHtml(s.name)}</div>
          <div class="score-date">${s.date} · ${'⭐'.repeat(s.stars || 0)}</div>
        </div>
        <span class="score-points">${s.score}</span>
      </div>
    `).join('');
  }

  /* ────────────────────────────────────────────
     UTILITY
  ──────────────────────────────────────────── */
  function _setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function _escHtml(str) {
    return String(str)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;');
  }

  function _showToastMsg(msg, color) {
    const t = document.createElement('div');
    t.style.cssText = `
      position:fixed; bottom:30px; left:50%; transform:translateX(-50%);
      background:rgba(0,10,30,0.95); border:2px solid ${color};
      color:${color}; padding:12px 28px; border-radius:50px;
      font-family:'Fredoka One',cursive; font-size:1.1rem;
      z-index:9999; box-shadow:0 0 20px ${color}44;
      animation:scoreFloat 2.5s ease-out forwards;
    `;
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ────────────────────────────────────────────
     PUBLIC API
  ──────────────────────────────────────────── */
  return { init, showScreen, startGame, launchLevel };

})();