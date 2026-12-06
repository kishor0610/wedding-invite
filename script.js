(function () {
  const WEDDING_DATE = new Date("2027-04-11T10:30:00+05:30");

  // Cover -> invitation
  const gate = document.getElementById("gate");
  const invite = document.getElementById("invite");
  const song = document.getElementById("song");
  document.getElementById("open-btn").addEventListener("click", () => {
    invite.hidden = false;
    if (!scratchDone) paintCover();
    song.play().catch(() => {});
    gate.classList.add("opening");
    window.scrollTo(0, 0);
    setTimeout(() => { gate.hidden = true; }, 900);
    observeReveals();
    setTimeout(() => {
      const hint = document.getElementById("scroll-hint");
      hint.hidden = false;
      window.addEventListener("scroll", () => { hint.hidden = true; }, { once: true });
    }, 2000);
  });

  // Background song: starts only when the invitation is opened, and the button toggles it
  const musicBtn = document.getElementById("music-toggle");
  const syncMusic = () => {
    const playing = !song.paused;
    musicBtn.classList.toggle("paused", !playing);
    const label = playing ? "Pause music" : "Play music";
    musicBtn.setAttribute("aria-label", label);
    musicBtn.title = label;
  };

  song.addEventListener("play", syncMusic);
  song.addEventListener("pause", syncMusic);
  musicBtn.addEventListener("click", () => {
    if (invite.hidden) return;
    if (song.paused) song.play().catch(() => {});
    else song.pause();
  });
  syncMusic();


  // Falling snow, drawn behind the page content and skipped for reduced motion
  const snowCanvas = document.getElementById("snow");
  const snowCtx = snowCanvas.getContext("2d");
  const flakes = [];
  const FLAKE_COUNT = 90;
  function sizeSnow() {
    snowCanvas.width = window.innerWidth;
    snowCanvas.height = window.innerHeight;
  }
  function makeFlake(randomY) {
    return {
      x: Math.random() * snowCanvas.width,
      y: randomY ? Math.random() * snowCanvas.height : -10,
      r: 1 + Math.random() * 2.5,
      speed: 0.4 + Math.random() * 1.1,
      drift: Math.random() * Math.PI * 2,
    };
  }
  function drawSnow() {
    snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
    snowCtx.fillStyle = "rgba(255, 246, 230, 0.9)";
    flakes.forEach((f) => {
      f.drift += 0.01;
      f.x += Math.sin(f.drift) * 0.4;
      f.y += f.speed;
      if (f.y > snowCanvas.height + 5) Object.assign(f, makeFlake(false));
      snowCtx.beginPath();
      snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      snowCtx.fill();
    });
    requestAnimationFrame(drawSnow);
  }
  sizeSnow();
  for (let i = 0; i < FLAKE_COUNT; i++) flakes.push(makeFlake(true));
  window.addEventListener("resize", sizeSnow);
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) drawSnow();

  // Countdown
  const cd = {
    days: document.getElementById("cd-days"),
    hours: document.getElementById("cd-hours"),
    mins: document.getElementById("cd-mins"),
    secs: document.getElementById("cd-secs"),
  };
  const pad = (n) => String(n).padStart(2, "0");
  function tick() {
    const diff = WEDDING_DATE - new Date();
    if (diff <= 0) {
      cd.days.textContent = cd.hours.textContent = cd.mins.textContent = cd.secs.textContent = "00";
      return;
    }
    cd.days.textContent = Math.floor(diff / 86400000);
    cd.hours.textContent = pad(Math.floor(diff / 3600000) % 24);
    cd.mins.textContent = pad(Math.floor(diff / 60000) % 60);
    cd.secs.textContent = pad(Math.floor(diff / 1000) % 60);
  }
  tick();
  setInterval(tick, 1000);

  // Scroll reveal
  let revealObserver = null;
  function observeReveals() {
    if (revealObserver) return;
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("visible"));
      return;
    }
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    items.forEach((el) => revealObserver.observe(el));
  }

  // Scratch-to-reveal save the date
  const canvas = document.getElementById("scratch");
  const ctx = canvas.getContext("2d");
  const revealBtn = document.getElementById("reveal-btn");
  let scratchDone = false;
  let scratchMoves = 0;

  function paintCover() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    const g = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    g.addColorStop(0, "#ffe9b8");
    g.addColorStop(0.5, "#e9b45a");
    g.addColorStop(1, "#c2401c");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, rect.width, rect.height);
    ctx.fillStyle = "rgba(59, 26, 16, 0.85)";
    ctx.font = "600 16px Cinzel, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Scratch to reveal", rect.width / 2, rect.height / 2);
  }

  function scratchAt(x, y) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  function localPoint(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function finishScratch() {
    if (scratchDone) return;
    scratchDone = true;
    canvas.classList.add("done");
    canvas.style.transition = "opacity 0.8s ease";
    canvas.style.opacity = "0";
    setTimeout(() => { canvas.hidden = true; }, 800);
  }

  let drawing = false;
  canvas.addEventListener("pointerdown", (e) => {
    if (scratchDone) return;
    drawing = true;
    canvas.setPointerCapture(e.pointerId);
    const p = localPoint(e);
    scratchAt(p.x, p.y);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!drawing || scratchDone) return;
    const p = localPoint(e);
    scratchAt(p.x, p.y);
    scratchMoves++;
    if (scratchMoves > 60) finishScratch();
  });
  ["pointerup", "pointercancel"].forEach((evt) =>
    canvas.addEventListener(evt, () => { drawing = false; })
  );

  revealBtn.addEventListener("click", finishScratch);

  paintCover();
  window.addEventListener("resize", () => { if (!scratchDone) paintCover(); });

  // Event links
  document.querySelectorAll(".event-card").forEach((card) => {
    const { title, start, end, location } = card.dataset;
    const fmt = (iso) => new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, "");
    card.querySelector(".event-directions").href =
      "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(location);
    card.querySelector(".event-calendar").href =
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" + encodeURIComponent("Barani weds Kishor: " + title) +
      "&dates=" + fmt(start) + "/" + fmt(end) +
      "&location=" + encodeURIComponent(location);
  });

  // Photo slider
  const track = document.getElementById("slider-track");
  const slides = [...track.querySelectorAll(".slide")];
  const dotsWrap = document.getElementById("slider-dots");
  const prevBtn = document.getElementById("prev-slide");
  const nextBtn = document.getElementById("next-slide");

  slides.forEach((slide, i) => {
    const img = slide.querySelector("img");
    const markMissing = () => {
      img.classList.add("broken");
      slide.classList.add("missing");
    };
    img.addEventListener("error", markMissing);
    if (img.complete && img.naturalWidth === 0) markMissing();
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "dot";
    dot.setAttribute("aria-label", "Go to photo " + (i + 1));
    dot.addEventListener("click", () => goTo(i));
    dotsWrap.appendChild(dot);
  });

  function currentIndex() {
    return Math.round(track.scrollLeft / track.clientWidth);
  }
  function goTo(i) {
    const clamped = Math.max(0, Math.min(slides.length - 1, i));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
  }
  function updateDots() {
    const idx = currentIndex();
    [...dotsWrap.children].forEach((d, i) => d.classList.toggle("active", i === idx));
  }
  track.addEventListener("scroll", updateDots, { passive: true });
  prevBtn.addEventListener("click", () => goTo(currentIndex() - 1));
  nextBtn.addEventListener("click", () => goTo(currentIndex() + 1));
  updateDots();

  // Full-size lightbox
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  function closeLightbox() {
    lightbox.hidden = true;
    lightboxImg.removeAttribute("src");
  }
  slides.forEach((slide) => {
    slide.addEventListener("click", () => {
      const img = slide.querySelector("img");
      if (slide.classList.contains("missing")) return;
      lightboxImg.src = img.getAttribute("src");
      lightbox.hidden = false;
    });
  });
  lightbox.addEventListener("click", closeLightbox);
  document.getElementById("lightbox-close").addEventListener("click", (e) => {
    e.stopPropagation();
    closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  // Guest stepper
  const guestCount = document.getElementById("guest-count");
  document.querySelectorAll("[data-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = Math.min(10, Math.max(1, Number(guestCount.textContent) + Number(btn.dataset.step)));
      guestCount.textContent = next;
    });
  });

  // RSVP
  // Paste the Web app URL from rsvp-apps-script.gs here.
  const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbzifqhxs8OQws3W0923jmgHNRsBuzNMdE1NYvTNXa8jawokXBP2Dm9LjrpJKeSoXBFg/exec";
  const form = document.getElementById("rsvp-form");
  const msg = document.getElementById("rsvp-msg");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = (data.get("name") || "").toString().trim();
    if (!name) {
      msg.textContent = "Please enter your name.";
      msg.classList.add("error");
      form.elements.name.focus();
      return;
    }
    msg.classList.remove("error");

    const attending = data.get("attending") === "yes";
    const functions = data.getAll("functions");
    const guests = guestCount.textContent;
    const note = (data.get("note") || "").toString().trim();

    const rsvp = { name, attending, guests: Number(guests), functions, note, submittedAt: new Date().toISOString() };
    const key = normalizeName(name);
    const saved = JSON.parse(localStorage.getItem("rsvps") || "[]");
    if (saved.some((r) => normalizeName(r.name) === key)) {
      showRsvpError("This name has already sent an RSVP.");
      return;
    }

    if (!RSVP_ENDPOINT) {
      saved.push(rsvp);
      localStorage.setItem("rsvps", JSON.stringify(saved));
      msg.textContent = "Thank you!";
      return;
    }
    msg.textContent = "Sending your RSVP...";
    fetch(RSVP_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(rsvp),
    })
      .then((res) => res.json())
      .then((result) => {
        if (!result.ok) {
          showRsvpError("This name has already sent an RSVP.");
          return;
        }
        saved.push(rsvp);
        localStorage.setItem("rsvps", JSON.stringify(saved));
        msg.textContent = "Thank you!";
        form.reset();
        guestCount.textContent = 2;
      })
      .catch(() => showRsvpError("Sorry, your RSVP could not be sent. Please try again."));
  });

  function normalizeName(value) {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
  }

  function showRsvpError(text) {
    msg.textContent = text;
    msg.classList.add("error");
  }
})();
