/* java.js — DVI Quiz Engine with AI features
   AI-powered: quiz feedback, AI-generated questions
*/

(function () {
  // ---------- Config ----------
  const CONFIG = {
    questionsPerQuiz: 5,
    optionsPerQuestion: 4,
    localStorageKey: "dvi_results",
    bg: { dark: "dark-bg.png", light: "light-bg.png" },
    appThemeMap: {
      "Email":    { defaultMode: "dark" },
      "Messages": { defaultMode: "light" },
      "Browser":  { defaultMode: "light" },
      "Banking":  { defaultMode: "dark" },
      "Settings": { defaultMode: "light" },
      "Add App":  { defaultMode: "light" }
    },
    returnUrl: "hackathon.html"
  };

  // ---------- Question bank (fallback) ----------
  const BANK = {
    Email: [
      { q: "What's a strong sign an email is phishing?", options: ["Unexpected attachment","Correct grammar","Known sender","Company logo"], a: 0 },
      { q: "What should you avoid clicking in suspicious email?", options: ["Unknown links","Reply","Forward","Mark as read"], a: 0 },
      { q: "Best practice for unknown attachments:", options: ["Scan before opening","Open immediately","Reply asking identity","Save to desktop"], a: 0 },
      { q: "If an email asks for password, you should:", options: ["Never provide it","Send it by reply","Call the sender","Post on chat"], a: 0 },
      { q: "When verifying a link, check:", options: ["Hover to see URL","Click immediately","Forward it","Delete sender"], a: 0 },
      { q: "A secure email uses:", options: ["Encryption","Pop-ups","Plain text only","No subject lines"], a: 0 }
    ],
    Messages: [
      { q: "If a message asks for money urgently, you should:", options: ["Verify identity first","Send money","Ignore forever","Post publicly"], a: 0 },
      { q: "Safe practice for unknown links in messages:", options: ["Don't click; verify first","Click to see content","Share with friends","Reply 'who are you'"], a: 0 },
      { q: "2FA helps by:", options: ["Adding extra verification","Deleting messages","Blocking contacts","Auto-replying"], a: 0 },
      { q: "Public Wi-Fi risk for messaging is:", options: ["Eavesdropping","Faster delivery","Better encryption","No risk"], a: 0 },
      { q: "If a contact's message seems off, you should:", options: ["Confirm via another channel","Assume it's fine","Share it widely","Ignore forever"], a: 0 }
    ],
    Browser: [
      { q: "A secure website URL usually starts with:", options: ["https://","http://","ftp://","file://"], a: 0 },
      { q: "To check a site's certificate, click the:", options: ["Padlock icon","Back button","Refresh","Home icon"], a: 0 },
      { q: "Private/incognito mode prevents:", options: ["Local history storage","All tracking by websites","ISP logging","Malware"], a: 0 },
      { q: "A safe download practice is to:", options: ["Download from official sites","Download from popups","Ignore file type","Open immediately"], a: 0 },
      { q: "Browser extension risk:", options: ["They can access data","They speed up browsing","They block ads only","They never update"], a: 0 }
    ],
    Banking: [
      { q: "Never share this with anyone:", options: ["Your PIN","Your bank name","Your branch address","Your bank's phone number"], a: 0 },
      { q: "If you see an unexpected transfer, you should:", options: ["Contact bank immediately","Ignore it","Post on social media","Forward email"], a: 0 },
      { q: "A secure banking practice is:", options: ["Use official app and 2FA","Use public Wi-Fi for transfers","Share OTP","Write PIN on paper"], a: 0 },
      { q: "Phishing banking messages often ask to:", options: ["Verify account via link","Visit branch in person","Call official number","Ignore"], a: 0 },
      { q: "When logging into online banking on a shared device, you should:", options: ["Always log out after use","Save your password in the browser","Stay logged in for convenience","Use autofill"], a: 0 },
      { q: "A one-time password (OTP) should be:", options: ["Never shared with anyone","Sent to a friend for help","Stored in a notes app","Repeated if asked by support"], a: 0 }
    ],
    Settings: [
      { q: "A strong password should be:", options: ["Long and unique","Your birthday","123456","password"], a: 0 },
      { q: "To protect privacy, you should:", options: ["Review app permissions","Install every app","Share passwords","Disable updates"], a: 0 },
      { q: "When updating software, you should:", options: ["Install official updates promptly","Ignore updates","Download from random sites","Turn off auto-update"], a: 0 },
      { q: "Two-factor authentication (2FA) makes your account:", options: ["Much harder to hack","Slower to log into only","Impossible to recover","Visible to others"], a: 0 },
      { q: "If an app requests access to your contacts and camera for a flashlight feature, you should:", options: ["Deny unnecessary permissions","Allow all permissions","Uninstall immediately","Contact the developer"], a: 0 },
      { q: "A password manager helps by:", options: ["Storing unique passwords securely","Sharing passwords with trusted apps","Generating only short passwords","Auto-posting on your behalf"], a: 0 }
    ],
    "Add App": [
      { q: "Before adding a website app, check:", options: ["Its privacy policy","Its color scheme","Number of ads","Its favicon"], a: 0 },
      { q: "A safe app addition practice is to:", options: ["Use official links and permissions","Grant all permissions","Use same password everywhere","Skip reviews"], a: 0 },
      { q: "When an app asks to access your location, you should:", options: ["Only allow if location is needed","Always allow for full features","Never allow under any circumstances","Ignore the prompt"], a: 0 },
      { q: "Before installing a new app, a good habit is to:", options: ["Read user reviews and ratings","Install immediately","Skip the description","Allow all permissions upfront"], a: 0 },
      { q: "An app downloaded outside an official app store is:", options: ["A higher security risk","Always safer","Faster to install","Required for some features"], a: 0 },
      { q: "If an app you added starts showing unexpected ads, you should:", options: ["Review and remove the app","Ignore it","Click the ads to dismiss them","Install another app to fix it"], a: 0 }
    ]
  };

  // ---------- Utilities ----------
  function $(sel, root = document) { return root.querySelector(sel); }
  function create(tag, cls) { const el = document.createElement(tag); if (cls) el.className = cls; return el; }
  function shuffle(arr) { const a = arr.slice(); for (let i = a.length-1; i>0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (m)=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m])); }

  // ---------- AI helpers ----------
  async function callAI(systemPrompt, userPrompt) {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        system: systemPrompt,
        messages: [{ role: "user", content: userPrompt }]
      })
    });
    const data = await res.json();
    return data.content && data.content[0] ? data.content[0].text : "";
  }

  // ---------- AI: Generate questions ----------
  async function fetchAIQuestions(appId) {
    const systemPrompt = `You are a digital safety educator. Generate exactly 5 multiple-choice quiz questions about ${appId} security and safety for everyday users. 
Return ONLY a JSON array, no markdown, no explanation. Each item: {"q":"question text","options":["correct answer","wrong1","wrong2","wrong3"],"a":0}
The correct answer MUST always be at index 0. Keep questions practical and clear. Vary difficulty slightly.`;
    const userPrompt = `Generate 5 quiz questions about ${appId} digital safety.`;
    try {
      const text = await callAI(systemPrompt, userPrompt);
      const clean = text.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      if (Array.isArray(parsed) && parsed.length >= 3) return parsed.slice(0, 5);
    } catch(e) {}
    return null;
  }

  // ---------- AI: Post-quiz feedback ----------
  async function fetchAIFeedback(appId, details, score) {
    const wrongOnes = details.filter(d => !d.isCorrect);
    const systemPrompt = `You are a friendly digital safety coach giving personalised quiz feedback. Be encouraging but educational. Keep it to 3-4 sentences max. No bullet points — flowing prose only.`;
    const userPrompt = `The user just completed the ${appId} safety quiz and scored ${score}%.
${wrongOnes.length === 0
  ? "They got every question right!"
  : "They got these questions wrong:\n" + wrongOnes.map(d => `- Q: "${d.q}" | Their answer: "${d.chosen}" | Correct: "${d.correct}"`).join("\n")}
Write a short personalised feedback message praising what they did well and giving one key tip about what to improve.`;
    try {
      return await callAI(systemPrompt, userPrompt);
    } catch(e) {
      return null;
    }
  }

  // ---------- Theme ----------
  function getStoredTheme() { return localStorage.getItem("dvi_theme"); }
  function setStoredTheme(mode) { localStorage.setItem("dvi_theme", mode); }
  function applyBackground(mode) {
    const img = mode === "dark" ? CONFIG.bg.dark : CONFIG.bg.light;
    document.body.style.backgroundImage = `url("${img}")`;
    const card = $("#dvi-quiz-card");
    const qcard = $("#dvi-q-card");
    if (card) card.classList.toggle("dark", mode === "dark");
    if (qcard) qcard.classList.toggle("dark", mode === "dark");
  }

  // ---------- Question selection ----------
  function pickQuestions(appId, aiQuestions) {
    if (aiQuestions && aiQuestions.length >= 5) {
      // Shuffle AI questions' options
      const result = aiQuestions.slice(0, CONFIG.questionsPerQuiz).map(q => {
        const copy = JSON.parse(JSON.stringify(q));
        const correct = copy.options[copy.a];
        copy.options = shuffle(copy.options);
        copy.a = copy.options.indexOf(correct);
        return copy;
      });
      return result;
    }
    // fallback to BANK
    const pool = (BANK[appId] || []).slice();
    if (!pool.length) return [];
    const chosen = [];
    const shuffledPool = shuffle(pool);
    let i = 0;
    while (chosen.length < CONFIG.questionsPerQuiz) {
      chosen.push(JSON.parse(JSON.stringify(shuffledPool[i % shuffledPool.length])));
      i++;
    }
    chosen.forEach(q => {
      const correct = q.options[q.a];
      q.options = shuffle(q.options).slice(0, CONFIG.optionsPerQuestion);
      if (!q.options.includes(correct)) q.options[q.options.length-1] = correct;
      q.a = q.options.indexOf(correct);
    });
    return chosen;
  }

  // ---------- Render & flow ----------
  function renderQuiz(appId, questions) {
    const titleEl = $("#dvi-title");
    const subEl = $("#dvi-sub");
    const qCountEl = $("#dvi-q-count");
    const qTextEl = $("#dvi-question");
    const optsEl = $("#dvi-options");
    const feedbackEl = $("#dvi-feedback");
    const progressBar = $("#dvi-progress");
    const prevBtn = $("#prev-btn");
    const nextBtn = $("#next-btn");
    const allSkipBtn = $("#all-skip");

    titleEl.textContent = `Quick Check — ${appId}`;
    subEl.textContent = `AI-powered quiz — ${CONFIG.questionsPerQuiz} questions`;

    const state = { index: 0, answers: Array(questions.length).fill(null), questions };

    function updateProgress() {
      const pct = Math.round(((state.index + 1) / state.questions.length) * 100);
      progressBar.style.width = pct + "%";
    }

    function transitionQuestion(renderFn) {
      const qCard = $("#dvi-q-card");
      qCard.style.opacity = "0";
      qCard.style.transform = "translateY(18px)";
      requestAnimationFrame(() => {
        qCard.style.transition = "opacity 320ms ease, transform 420ms cubic-bezier(.2,.9,.3,1)";
        qCard.style.opacity = "1";
        qCard.style.transform = "translateY(0)";
      });
      setTimeout(() => { renderFn(); }, 120);
    }

    function renderCurrent() {
      const q = state.questions[state.index];
      qCountEl.textContent = `Question ${state.index + 1} of ${state.questions.length}`;
      qTextEl.textContent = q.q;
      optsEl.innerHTML = "";
      feedbackEl.textContent = "";

      q.options.forEach((opt, i) => {
        const btn = create("button", "option-btn");
        btn.innerHTML = `<span>${escapeHtml(opt)}</span>`;
        btn.addEventListener("click", () => {
          state.answers[state.index] = i;
          showFeedback(q, i);
        });
        optsEl.appendChild(btn);
      });

      if (state.answers[state.index] !== null) {
        showFeedback(state.questions[state.index], state.answers[state.index]);
      }

      updateProgress();
      prevBtn.disabled = state.index === 0;
      nextBtn.textContent = state.index === state.questions.length - 1 ? "Finish" : "Next";
    }

    function showFeedback(q, chosenIndex) {
      Array.from(optsEl.children).forEach((b, idx) => {
        b.disabled = true;
        b.classList.remove("option-correct", "option-wrong");
        if (idx === q.a) b.classList.add("option-correct");
        if (idx === chosenIndex && chosenIndex !== q.a) b.classList.add("option-wrong");
      });
      feedbackEl.innerHTML = chosenIndex === q.a
        ? "✓ Correct — good job."
        : `✗ Not quite. Correct: <strong>${escapeHtml(q.options[q.a])}</strong>.`;
    }

    prevBtn.addEventListener("click", () => {
      if (state.index === 0) return;
      state.index--;
      transitionQuestion(renderCurrent);
    });

    nextBtn.addEventListener("click", () => {
      if (state.index === state.questions.length - 1) {
        finishQuiz(state, appId);
      } else {
        state.index++;
        transitionQuestion(renderCurrent);
      }
    });

    allSkipBtn.addEventListener("click", () => {
      if (!confirm("Skip the quiz entirely? This will record a skipped result.")) return;
      recordSkippedResult(appId);
    });

    transitionQuestion(renderCurrent);
  }

  // ---------- Finish & save ----------
  function finishQuiz(state, appId) {
    const total = state.questions.length;
    let correct = 0;
    const details = state.questions.map((q, i) => {
      const chosen = state.answers[i];
      const isCorrect = chosen === q.a;
      if (isCorrect) correct++;
      return { q: q.q, chosen: chosen !== null ? q.options[chosen] : null, correct: q.options[q.a], isCorrect };
    });
    const score = Math.round((correct / total) * 100);
    const stored = JSON.parse(localStorage.getItem(CONFIG.localStorageKey) || "[]");
    const entry = { id: "r_" + Date.now(), appId, date: new Date().toISOString(), score, total, correct, details };
    stored.unshift(entry);
    localStorage.setItem(CONFIG.localStorageKey, JSON.stringify(stored));
    showResults(entry);
  }

  function recordSkippedResult(appId) {
    const stored = JSON.parse(localStorage.getItem(CONFIG.localStorageKey) || "[]");
    const entry = { id: "r_" + Date.now(), appId, date: new Date().toISOString(), score: 0, total: 0, correct: 0, skipped: true, details: [] };
    stored.unshift(entry);
    localStorage.setItem(CONFIG.localStorageKey, JSON.stringify(stored));
    alert("Quiz skipped. Returning to dashboard.");
    window.location.href = CONFIG.returnUrl;
  }

  // ---------- Results UI with AI feedback ----------
  function showResults(entry) {
    const root = $("#dvi-quiz-card");
    if (!root) return;

    const wrongCount = entry.details.filter(d => !d.isCorrect).length;
    const scoreColor = entry.score >= 80 ? "#22c55e" : entry.score >= 50 ? "#f59e0b" : "#ef4444";

    root.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">
        <div>
          <h2 style="font-size:20px;font-weight:700;margin:0;">Results — ${escapeHtml(entry.appId)}</h2>
          <div class="muted" style="margin-top:4px;">${new Date(entry.date).toLocaleString()}</div>
        </div>
        <div style="font-weight:800;font-size:26px;color:${scoreColor};">${entry.score}%</div>
      </div>

      <div id="dvi-ai-feedback" style="
        background: linear-gradient(135deg, rgba(79,70,229,0.08), rgba(6,182,212,0.08));
        border: 1px solid rgba(79,70,229,0.2);
        border-radius: 12px;
        padding: 14px 16px;
        margin-bottom: 16px;
        font-size: 14px;
        line-height: 1.6;
      ">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="font-size:16px;">🤖</span>
          <strong style="font-size:13px;text-transform:uppercase;letter-spacing:0.5px;color:#6366f1;">AI Feedback</strong>
        </div>
        <div id="dvi-ai-feedback-text" style="color:inherit;">
          <span style="opacity:0.5;">Generating personalised feedback…</span>
          <span style="display:inline-block;animation:pulse 1s infinite;">✦</span>
        </div>
      </div>

      <div style="font-size:13px;">
        ${entry.details.map((d,i) => `
          <div style="margin-bottom:10px;padding:10px 12px;border-radius:8px;background:${d.isCorrect ? 'rgba(34,197,94,0.06)' : 'rgba(239,68,68,0.06)'};border:1px solid ${d.isCorrect ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'};">
            <div style="font-weight:600;margin-bottom:4px;">${d.isCorrect ? '✓' : '✗'} Q${i+1}: ${escapeHtml(d.q)}</div>
            <div class="muted">Your answer: <strong>${escapeHtml(d.chosen || "No answer")}</strong>${!d.isCorrect ? ` · Correct: <strong style="color:#22c55e">${escapeHtml(d.correct)}</strong>` : ''}</div>
          </div>`).join("")}
      </div>

      <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px;">
        <button id="dvi-back" class="btn ghost">Back to Dashboard</button>
        <button id="dvi-return" class="btn primary">Retake Quiz</button>
      </div>
    `;

    $("#dvi-back").addEventListener("click", () => { window.location.href = CONFIG.returnUrl; });
    $("#dvi-return").addEventListener("click", () => { window.location.reload(); });

    // Fetch AI feedback async
    fetchAIFeedback(entry.appId, entry.details, entry.score).then(feedback => {
      const el = $("#dvi-ai-feedback-text");
      if (el && feedback) {
        el.style.transition = "opacity 400ms ease";
        el.style.opacity = "0";
        setTimeout(() => {
          el.textContent = feedback;
          el.style.opacity = "1";
        }, 300);
      }
    });
  }

  // ---------- Init ----------
  async function init() {
    const appId = (window.DVI_APP_ID || new URLSearchParams(window.location.search).get("app") || "").trim();
    if (!appId) {
      const root = $("#dvi-quiz-card");
      if (root) root.innerHTML = `<div style="padding:40px;text-align:center;">No app specified.</div>`;
      return;
    }

    const stored = getStoredTheme();
    const appTheme = (CONFIG.appThemeMap[appId] && CONFIG.appThemeMap[appId].defaultMode) || "light";
    const initialMode = stored || appTheme || "light";
    applyBackground(initialMode);

    const themeToggle = $("#theme-toggle");
    if (themeToggle) {
      themeToggle.textContent = initialMode === "dark" ? "Light" : "Dark";
      themeToggle.addEventListener("click", () => {
        const current = getStoredTheme() || initialMode;
        const next = current === "dark" ? "light" : "dark";
        setStoredTheme(next);
        applyBackground(next);
        themeToggle.textContent = next === "dark" ? "Light" : "Dark";
      });
    }

    const allSkip = $("#all-skip");
    if (allSkip) allSkip.textContent = "All Skip";

    // Show loading state while fetching AI questions
    const subEl = $("#dvi-sub");
    const questionArea = $("#dvi-question");
    if (subEl) subEl.textContent = "Loading AI questions…";
    if (questionArea) questionArea.textContent = "Generating fresh questions with AI…";

    // Try AI questions, fall back to BANK
    const aiQuestions = await fetchAIQuestions(appId);
    const questions = pickQuestions(appId, aiQuestions);

    if (subEl) subEl.textContent = aiQuestions ? "AI-generated quiz — 5 questions" : "Quiz — 5 questions";

    renderQuiz(appId, questions);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

})();
