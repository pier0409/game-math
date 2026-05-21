/**
 * ============================================================
 * score.js — Scoring, Audio & Visual Effects Module
 * Math Space Adventure
 * ============================================================
 * Handles:
 *   • Score calculation & bonus logic
 *   • Star rating per level
 *   • Web Audio API sound effects
 *   • Confetti animation
 *   • Floating score popup
 *   • Feedback toast
 * ============================================================
 */

const ScoreSystem = (() => {

  /* ────────────────────────────────────────────
     SCORE CONSTANTS
  ──────────────────────────────────────────── */
  const POINTS = {
    CORRECT:      10,
    WRONG:        -5,
    BONUS_PERFECT: 50,   // 10/10 correct
    BONUS_GREAT:   30,   // 7-9/10 correct
    BONUS_OK:      20,   // 4-6/10 correct
    BONUS_MIN:     10,   // 1-3/10 correct
  };

  /* ── Calculate bonus based on correct count out of total ── */
  function calcBonus(correct, total) {
    const ratio = correct / total;
    if (ratio === 1)     return POINTS.BONUS_PERFECT;
    if (ratio >= 0.7)    return POINTS.BONUS_GREAT;
    if (ratio >= 0.4)    return POINTS.BONUS_OK;
    return POINTS.BONUS_MIN;
  }

  /* ── Calculate star rating (1–3) ── */
  function calcStars(correct, total) {
    const ratio = correct / total;
    if (ratio === 1)   return 3;
    if (ratio >= 0.7)  return 2;
    if (ratio >= 0.4)  return 1;
    return 0;
  }

  /* ── Apply correct-answer score delta ── */
  function applyCorrect(currentScore) {
    return currentScore + POINTS.CORRECT;
  }

  /* ── Apply wrong-answer score delta (floor at 0) ── */
  function applyWrong(currentScore) {
    return Math.max(0, currentScore + POINTS.WRONG);
  }

  /* ────────────────────────────────────────────
     WEB AUDIO
  ──────────────────────────────────────────── */
  let audioCtx = null;

  function _getCtx() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    // Resume if suspended (browser autoplay policy)
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function _playTone(frequencies, type = 'sine', volume = 0.28, spacing = 0.12) {
    try {
      const ctx = _getCtx();
      frequencies.forEach((freq, i) => {
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * spacing);
        gain.gain.setValueAtTime(volume, ctx.currentTime + i * spacing);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * spacing + 0.35);
        osc.start(ctx.currentTime + i * spacing);
        osc.stop(ctx.currentTime + i * spacing + 0.4);
      });
    } catch (e) { /* ignore if audio unavailable */ }
  }

  function playCorrect() {
    _playTone([523, 659, 784], 'sine', 0.28, 0.10);
  }

  function playWrong() {
    _playTone([350, 220], 'sawtooth', 0.18, 0.15);
  }

  function playLevelComplete() {
    _playTone([523, 659, 784, 1047], 'sine', 0.28, 0.15);
  }

  function playGameComplete() {
    _playTone([523, 659, 784, 880, 1047, 1175], 'sine', 0.25, 0.12);
  }

  function playClick() {
    _playTone([800], 'sine', 0.15, 0);
  }

  /* ────────────────────────────────────────────
     FLOATING SCORE POPUP
  ──────────────────────────────────────────── */
  function showScorePopup(text, color) {
    const popup = document.createElement('div');
    popup.className = 'score-popup';
    popup.textContent = text;
    popup.style.cssText = `
      position: fixed;
      left: ${25 + Math.random() * 50}%;
      top: 38%;
      color: ${color};
      font-family: 'Fredoka One', cursive;
      font-size: 2rem;
      font-weight: 900;
      pointer-events: none;
      z-index: 9000;
      animation: scoreFloat 1s ease-out forwards;
      text-shadow: 0 0 15px ${color};
    `;
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 1050);
  }

  /* ────────────────────────────────────────────
     FEEDBACK TOAST
  ──────────────────────────────────────────── */
  function showFeedback(isCorrect, scoreText) {
    const toast  = document.getElementById('feedbackToast');
    const emoji  = document.getElementById('feedbackEmoji');
    const text   = document.getElementById('feedbackText');
    const score  = document.getElementById('feedbackScore');

    const correctEmojis = ['🌟','✨','🎯','⭐','🎉','🔥','💫'];
    const wrongEmojis   = ['😅','🤔','💪','😊','🙈'];
    const correctWords  = ['Luar Biasa!','Hebat!','Benar!','Keren!','Mantap!','Top!'];
    const wrongWords    = ['Coba Lagi!','Hampir!','Ayo Semangat!','Tetap Coba!','Pasti Bisa!'];

    if (isCorrect) {
      toast.className = 'feedback-toast correct-toast show';
      emoji.textContent = correctEmojis[Math.floor(Math.random() * correctEmojis.length)];
      text.textContent  = correctWords[Math.floor(Math.random() * correctWords.length)];
      text.style.color  = 'var(--neon-green)';
    } else {
      toast.className = 'feedback-toast wrong-toast show';
      emoji.textContent = wrongEmojis[Math.floor(Math.random() * wrongEmojis.length)];
      text.textContent  = wrongWords[Math.floor(Math.random() * wrongWords.length)];
      text.style.color  = '#ef4444';
    }
    score.textContent = scoreText;
  }

  function hideFeedback() {
    const toast = document.getElementById('feedbackToast');
    if (toast) toast.className = 'feedback-toast';
  }

  /* ────────────────────────────────────────────
     CONFETTI
  ──────────────────────────────────────────── */
  const CONFETTI_COLORS = [
    '#ff4dff','#00f5ff','#ffe600','#39ff14',
    '#ff6b00','#ff4444','#ffffff','#a259ff',
  ];

  function launchConfetti(count = 90) {
    const container = document.getElementById('confettiContainer');
    if (!container) return;

    for (let i = 0; i < count; i++) {
      const piece   = document.createElement('div');
      const color   = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
      const left    = Math.random() * 100;
      const delay   = Math.random() * 1.8;
      const dur     = 2.2 + Math.random() * 2;
      const size    = 8 + Math.random() * 10;
      const isRound = Math.random() > 0.5;

      piece.style.cssText = `
        position: absolute;
        left: ${left}%;
        top: -20px;
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border-radius: ${isRound ? '50%' : '3px'};
        animation: confettiFall ${dur}s linear ${delay}s forwards;
        box-shadow: 0 0 4px ${color};
      `;
      container.appendChild(piece);
      setTimeout(() => piece.remove(), (delay + dur) * 1000 + 300);
    }
  }

  /* ────────────────────────────────────────────
     STAR ANIMATION (level complete overlay)
  ──────────────────────────────────────────── */
  function animateStars(starsEarned) {
    ['star1','star2','star3'].forEach((id, i) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('earned');
      el.textContent = '⭐';
      if (i < starsEarned) {
        setTimeout(() => {
          el.classList.add('earned');
        }, 350 + i * 220);
      }
    });
  }

  /* ────────────────────────────────────────────
     PUBLIC API
  ──────────────────────────────────────────── */
  return {
    POINTS,
    calcBonus,
    calcStars,
    applyCorrect,
    applyWrong,
    playCorrect,
    playWrong,
    playLevelComplete,
    playGameComplete,
    playClick,
    showScorePopup,
    showFeedback,
    hideFeedback,
    launchConfetti,
    animateStars,
  };

})();