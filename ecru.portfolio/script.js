/**
 * =========================================================
 * Ecru — Portfolio 2026
 * Script: script.js
 * 
 * 【STEP 1 & STEP 2: オープンステージ & 膝屈曲連動歩行エンジン】
 * 四角い枠を取り払い、純白の空間で膝をしなやかに曲げながら
 * 自然に歩き回るファッションキャラクターの自律制御
 * =========================================================
 */

document.addEventListener('DOMContentLoaded', () => {

  /* -------------------------------------------------------
     1. モバイルメニューの開閉制御
     ------------------------------------------------------- */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileLinks = document.querySelectorAll('.mobile-nav-link');

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', !isExpanded);
      menuToggle.classList.toggle('is-active');
      mobileDrawer.classList.toggle('is-open');
    });

    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.classList.remove('is-active');
        mobileDrawer.classList.remove('is-open');
      });
    });
  }


  /* -------------------------------------------------------
     2. スムーズスクロール
     ------------------------------------------------------- */
  const anchorLinks = document.querySelectorAll('a[href^="#"]');
  const header = document.getElementById('header');

  anchorLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId === '#' || targetId === '') return;

      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        const headerHeight = header ? header.offsetHeight : 0;
        const elementPosition = targetElement.getBoundingClientRect().top + window.pageYOffset;
        const offsetPosition = elementPosition - headerHeight;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    });
  });


  /* =======================================================
     3. 【核心歩行エンジン】膝がしなやかに曲がる自然な歩行制御
     ======================================================= */
  const stage = document.getElementById('heroOpenStage');
  const walker = document.getElementById('mainWalker');
  const inkCanvas = document.getElementById('stageInkCanvas');
  const bubble = document.getElementById('walkerSpeechBubble');
  const bubbleText = bubble ? bubble.querySelector('.bubble-text') : null;
  const autoWalkBtn = document.getElementById('btnAutoWalkToggle');
  const autoWalkLabel = document.getElementById('autoWalkLabel');
  const btnWalkToWorks = document.getElementById('btnWalkToWorks');

  if (stage && walker && inkCanvas) {

    // 歩行状態の管理
    const walkerState = {
      currentX: 80,         // 現在のX座標(px)
      targetX: 80,          // 目標X座標(px)
      speed: 1.85,          // 歩行速度(px/frame) ※0.72秒の歩行周期と完全同期
      direction: 1,         // 1 = 右向き, -1 = 左向き
      isWalking: false,
      autoWalk: true,
      lastFootstepTime: 0,
      autoTimer: null,
      currentTargetLabel: 'init'
    };

    // 初期位置の設定（ステージ内のバランスの良い位置）
    function initWalkerPosition() {
      const stageWidth = stage.clientWidth;
      walkerState.currentX = stageWidth * 0.28;
      walkerState.targetX = stageWidth * 0.28;
      walker.style.left = `${walkerState.currentX}px`;
    }
    initWalkerPosition();
    window.addEventListener('resize', initWalkerPosition);

    // 吹き出し表示関数
    function showSpeech(text, duration = 2200) {
      if (!bubble || !bubbleText) return;
      bubbleText.textContent = text;
      bubble.classList.add('is-active');
      clearTimeout(bubble._timer);
      bubble._timer = setTimeout(() => {
        bubble.classList.remove('is-active');
      }, duration);
    }

    // 足跡インク（歩行中、足が地面を踏むたびに残る淡いブルーの足跡）
    function spawnFootstepInk(x) {
      const drop = document.createElement('div');
      drop.classList.add('ink-step-drop');
      
      const size = Math.floor(Math.random() * 12) + 22; // 22px〜34px
      // 進行方向に応じた足先位置のオフセット
      const dropX = x + (walkerState.direction === 1 ? 48 : 22);
      const dropY = stage.clientHeight - 42;

      drop.style.width = `${size}px`;
      drop.style.height = `${size * 0.38}px`;
      drop.style.left = `${dropX - size / 2}px`;
      drop.style.top = `${dropY}px`;

      inkCanvas.appendChild(drop);
      setTimeout(() => drop.remove(), 1300);
    }

    // 目的地を踏んだ時の大波紋インク
    function triggerArrivalBurst(x) {
      const burst = document.createElement('div');
      burst.classList.add('ink-burst-wave');

      const size = 190;
      const burstX = x + 35;
      const burstY = stage.clientHeight - 52;

      burst.style.width = `${size}px`;
      burst.style.height = `${size * 0.42}px`;
      burst.style.left = `${burstX - size / 2}px`;
      burst.style.top = `${burstY - (size * 0.42) / 2}px`;

      inkCanvas.appendChild(burst);
      setTimeout(() => burst.remove(), 1500);

      // 到着時のメッセージ
      if (walkerState.currentTargetLabel === 'works') {
        showSpeech('Works へ向けて一歩を踏み出しました✦');
      } else {
        showSpeech('優美に立ち止まりました');
      }
    }

    // 歩行目標を設定して歩き始める
    function walkTo(targetPx, label = 'custom') {
      const stageWidth = stage.clientWidth;
      const maxLimit = stageWidth - 95;
      const minLimit = 15;
      
      walkerState.targetX = Math.max(minLimit, Math.min(maxLimit, targetPx));
      walkerState.currentTargetLabel = label;

      // 進行方向の判定と身体の向き反転（scaleX(1) または scaleX(-1)）
      const dx = walkerState.targetX - walkerState.currentX;
      if (Math.abs(dx) > 2) {
        walkerState.direction = dx > 0 ? 1 : -1;
        walker.style.transform = `scaleX(${walkerState.direction})`;
      }
    }

    // メイン・アニメーションループ (requestAnimationFrame)
    function animateWalkLoop(timestamp) {
      const dx = walkerState.targetX - walkerState.currentX;

      if (Math.abs(dx) > 1.8) {
        // 歩行中
        if (!walkerState.isWalking) {
          walkerState.isWalking = true;
          walker.classList.add('is-walking');
        }

        // 滑らかな移動（速度と脚振りの同期）
        const moveStep = Math.sign(dx) * Math.min(walkerState.speed, Math.abs(dx));
        walkerState.currentX += moveStep;
        walker.style.left = `${walkerState.currentX}px`;

        // 一歩ごとの足跡インク（約0.36秒のステップごとに発生）
        if (timestamp - walkerState.lastFootstepTime > 340) {
          spawnFootstepInk(walkerState.currentX);
          walkerState.lastFootstepTime = timestamp;
        }

      } else {
        // 到着
        if (walkerState.isWalking) {
          walkerState.isWalking = false;
          walker.classList.remove('is-walking');
          triggerArrivalBurst(walkerState.currentX);
        }
      }

      requestAnimationFrame(animateWalkLoop);
    }
    requestAnimationFrame(animateWalkLoop);

    // ステージをクリックして自由に歩かせる
    stage.addEventListener('click', (e) => {
      const rect = stage.getBoundingClientRect();
      const clickX = e.clientX - rect.left - 45;
      walkTo(clickX, 'free-walk');
      showSpeech('そこへ歩きます…');
    });

    // 「作品へ歩いて進む」ボタン
    if (btnWalkToWorks) {
      btnWalkToWorks.addEventListener('click', () => {
        const stageWidth = stage.clientWidth;
        walkTo(stageWidth * 0.75, 'works');
      });
    }

    // 自動お散歩機能（数秒おきに気ままに優雅に歩行）
    function scheduleNextAutoWalk() {
      clearTimeout(walkerState.autoTimer);
      if (!walkerState.autoWalk) return;

      walkerState.autoTimer = setTimeout(() => {
        if (!walkerState.isWalking && walkerState.autoWalk) {
          const stageWidth = stage.clientWidth;
          const points = [
            stageWidth * 0.20,
            stageWidth * 0.45,
            stageWidth * 0.72,
            stageWidth * 0.35,
            stageWidth * 0.60
          ];
          const randomTarget = points[Math.floor(Math.random() * points.length)];
          walkTo(randomTarget, 'stroll');
        }
        scheduleNextAutoWalk();
      }, 5400);
    }
    scheduleNextAutoWalk();

    // 自動お散歩のON/OFF切り替え
    if (autoWalkBtn && autoWalkLabel) {
      autoWalkBtn.addEventListener('click', () => {
        walkerState.autoWalk = !walkerState.autoWalk;
        autoWalkLabel.textContent = walkerState.autoWalk ? 'ON' : 'OFF';
        if (walkerState.autoWalk) {
          showSpeech('自由なお散歩を再開します');
          scheduleNextAutoWalk();
        } else {
          showSpeech('一時停止しました');
          clearTimeout(walkerState.autoTimer);
        }
      });
    }

    // 初回表示の優美な登場
    setTimeout(() => {
      showSpeech('Ecru へようこそ✦', 2500);
      const stageWidth = stage.clientWidth;
      walkTo(stageWidth * 0.58, 'intro');
    }, 800);

  }


  /* -------------------------------------------------------
     4. お問い合わせフォーム送信シミュレーション
     ------------------------------------------------------- */
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');

  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameInput = document.getElementById('formName');
      const emailInput = document.getElementById('formEmail');
      const messageInput = document.getElementById('formMessage');

      if (!nameInput.value.trim() || !emailInput.value.trim() || !messageInput.value.trim()) {
        formStatus.className = 'form-feedback-message is-error';
        formStatus.textContent = '必須項目（お名前・メールアドレス・メッセージ）をご入力ください。';
        return;
      }

      formStatus.className = 'form-feedback-message is-success';
      formStatus.innerHTML = `
        <strong>【送信シミュレーション完了】</strong><br>
        ${escapeHTML(nameInput.value)} 様、メッセージの入力テストありがとうございます。<br>
        ※ 現在は提出用の初版のため、実際のメール送信は行われていません。<br>
        本番運用時は外部メールサービスやフォーム連携へスムーズに接続できます。
      `;

      contactForm.reset();
    });
  }

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
      }[tag] || tag)
    );
  }

});
