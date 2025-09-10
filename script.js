// ---------- App state ----------
let currentSection = 1;
const totalSections = 9;
let audioPlaying = false;
let correctAnswers = 0;
const totalQuestions = 5;

// DOM refs (some are optional depending on HTML)
let nextBtnEl = null, prevBtnEl = null, pageInfoEl = null, progressFillEl = null;

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
    // nextBtnEl = document.getElementById("nextBtn");
    // prevBtnEl = document.getElementById("prevBtn");
    // pageInfoEl = document.getElementById("pageInfo");
    // progressFillEl = document.getElementById("progressFill");

    if (nextBtnEl) nextBtnEl.addEventListener("click", () => { if (currentSection < totalSections) { currentSection++; showSection(currentSection); } });
    if (prevBtnEl) prevBtnEl.addEventListener("click", () => { if (currentSection > 1) { currentSection--; showSection(currentSection); } });

    /* 1) Swap video poster per breakpoint (since <video> poster has no media attr) */
    function setResponsivePosters() {
        const mq = window.matchMedia('(min-width:1024px)');
        const apply = () => {
            document.querySelectorAll('video[data-poster-mobile]').forEach(v => {
                const desk = v.dataset.posterDesktop, mob = v.dataset.posterMobile;
                if (mq.matches && desk) v.poster = desk;
                else if (!mq.matches && mob) v.poster = mob;
            });
        };
        apply();
        mq.addEventListener ? mq.addEventListener('change', apply)
            : mq.addListener(apply); // Safari < 14
    }

    /* 2) Ensure .video-wrapper gets its overlay behavior (you already call initPosterVideos) */
    document.addEventListener('DOMContentLoaded', () => {
        setResponsivePosters();       // <- add this line
        // initPosterVideos();        // you already run this in your file
    });


    updateProgressBar();
    observeSections();
    // wireGlobalNav();
    initPosterVideos();
    highlightActiveRail(); // optional visual polish
});

// ---------- Paging ----------
function showSection(n) {
    document.querySelectorAll(".page").forEach(s => s.classList.remove("visible"));
    setTimeout(() => {
        const t = document.getElementById(`section${n}`);
        if (t) { t.classList.add("visible"); t.scrollIntoView({ behavior: "smooth", block: "start" }); }
    }, 80);
    if (prevBtnEl) prevBtnEl.disabled = n === 1;
    if (nextBtnEl) nextBtnEl.disabled = n === totalSections;
    if (pageInfoEl) pageInfoEl.textContent = `Page ${n} of ${totalSections}`;
    updateProgressBar();
}
function updateProgressBar() { const pct = (currentSection / totalSections) * 100; if (progressFillEl) progressFillEl.style.width = pct + "%"; }
function observeSections() {
    const io = new IntersectionObserver((ents) => { ents.forEach(e => { if (e.isIntersecting) e.target.classList.add("fade-in"); }); }, { threshold: .2, rootMargin: "0px 0px -50px 0px" });
    document.querySelectorAll(".page").forEach(el => io.observe(el));
}

// ---------- Audio ----------
function playAudio(id) {
    const clip = document.getElementById(id); if (!clip) return;
    if (clip.paused) { clip.currentTime = 0; clip.play(); toast("🎵 Playing narration…"); }
    else { clip.pause(); toast("⏸️ Paused"); }
}
function toggleAudio() {
    audioPlaying = !audioPlaying;
    const btn = document.getElementById("audioControl");
    if (btn) { btn.textContent = audioPlaying ? "⏸️" : "🎵"; btn.style.transform = "scale(1.05)"; setTimeout(() => btn.style.transform = "", 150); }
    toast(audioPlaying ? "🎵 Background audio enabled" : "🔇 Background audio disabled");
}

// ---------- Quiz ----------
function selectAnswer(el, isCorrect) {
    const group = el.parentNode; const feedback = group.nextElementSibling;
    group.querySelectorAll("li").forEach(li => { li.className = ""; li.style.pointerEvents = "none"; });
    el.classList.add(isCorrect ? "correct" : "incorrect");
    if (isCorrect) correctAnswers++;
    if (feedback) feedback.textContent = isCorrect ? "✅ Correct!" : "❌ Incorrect!";
}
function showResults() {
    const pct = Math.round((correctAnswers / totalQuestions) * 100);
    toast(`🎯 ${correctAnswers}/${totalQuestions} (${pct}%)\n${pct >= 80 ? "🌟 Ace!" : pct >= 60 ? "👍 Nice — revise a bit." : "📚 Review the chapter."}`);
}

// ---------- Toast ----------
function toast(msg) {
    const n = document.createElement("div");
    n.style.cssText = `position:fixed;inset:auto 0 30px 0;margin:auto;max-width:360px;background:linear-gradient(45deg,#6e56cf,#6246ea);color:#fff;font-weight:800;padding:14px 16px;border-radius:14px;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,.25);z-index:9999;opacity:0;transform:translateY(12px);transition:.3s`;
    n.innerHTML = msg.replace(/\n/g, "<br>");
    document.body.appendChild(n);
    requestAnimationFrame(() => { n.style.opacity = "1"; n.style.transform = "translateY(0)"; });
    setTimeout(() => { n.style.opacity = "0"; n.style.transform = "translateY(12px)"; setTimeout(() => n.remove(), 300); }, 2500);
}

// ---------- Keyboard & touch nav (axis-locked) ----------
function wireGlobalNav() {
    document.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" && currentSection < totalSections) { currentSection++; showSection(currentSection); }
        if (e.key === "ArrowLeft" && currentSection > 1) { currentSection--; showSection(currentSection); }
        if (e.key === " ") { e.preventDefault(); toggleAudio(); }
    });

    const surface = document.querySelector('.ebook-shell') || document;
    let startX = 0, startY = 0, axis = null, swiping = false;
    const isInteractive = (el) => el.closest('video,audio,button,a,input,select,textarea,.quiz-options,.chip-audio');

    surface.addEventListener('touchstart', (e) => {
        if (isInteractive(e.target)) return;
        const t = e.changedTouches[0]; startX = t.clientX; startY = t.clientY; axis = null; swiping = true;
    }, { passive: true });

    surface.addEventListener('touchmove', (e) => {
        if (!swiping || isInteractive(e.target)) return;
        const t = e.changedTouches[0]; const dx = t.clientX - startX; const dy = t.clientY - startY;
        if (axis === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (axis === 'x') e.preventDefault();
    }, { passive: false });

    surface.addEventListener('touchend', (e) => {
        if (!swiping || isInteractive(e.target)) { swiping = false; axis = null; return; }
        const t = e.changedTouches[0]; const dx = t.clientX - startX;
        if (axis === 'x' && Math.abs(dx) > 50) {
            if (dx < 0 && currentSection < totalSections) { currentSection++; showSection(currentSection); }
            else if (dx > 0 && currentSection > 1) { currentSection--; showSection(currentSection); }
        }
        swiping = false; axis = null;
    }, { passive: true });
}

/* ---------- Poster-first video (section 2 & any .video-wrapper) ---------- */
function initPosterVideos() {
    document.querySelectorAll(".video-wrapper").forEach(wrapper => {
        const video = wrapper.querySelector("video"); if (!video) return;
        video.removeAttribute("autoplay"); video.removeAttribute("controls");

        let overlay = wrapper.querySelector(".play-overlay");
        if (!overlay) { overlay = document.createElement("button"); overlay.type = "button"; overlay.className = "play-overlay"; overlay.setAttribute("aria-label", "Play video"); wrapper.appendChild(overlay); }

        const showOverlay = (show) => { wrapper.classList.toggle("playing", !show); if (show) video.removeAttribute("controls"); };
        const enableControls = () => { if (!video.hasAttribute("controls")) video.setAttribute("controls", ""); };
        const tryPlay = () => { enableControls(); const p = video.play(); if (p && p.catch) { p.catch(() => { video.muted = true; video.play().then(() => setTimeout(() => video.muted = false, 0)).catch(() => showOverlay(true)); }); } };

        overlay.addEventListener("click", () => {
            showOverlay(false);
            if (video.readyState < 2) { const onReady = () => { video.removeEventListener("loadeddata", onReady); tryPlay(); }; video.addEventListener("loadeddata", onReady); try { video.load(); } catch { } }
            else tryPlay();
        });
        video.addEventListener("play", () => showOverlay(false));
        video.addEventListener("ended", () => { video.pause(); video.currentTime = 0; try { video.load(); } catch { } showOverlay(true); });
        video.addEventListener("pause", () => { if (video.currentTime === 0) showOverlay(true); });

        showOverlay(true);
    });
}

/* ---------- Optional: highlight active rail ---------- */
function highlightActiveRail() {
    const sections = document.querySelectorAll('.page.with-sidebar');
    const rails = [...sections].map(s => s.querySelector('.side-rail'));
    const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const rail = entry.target.querySelector('.side-rail'); if (!rail) return;
            if (entry.isIntersecting) { rails.forEach(r => r && r.classList.remove('active')); rail.classList.add('active'); }
        });
    }, { threshold: .6, rootMargin: '-10% 0px -30% 0px' });
    sections.forEach(sec => io.observe(sec));
}
