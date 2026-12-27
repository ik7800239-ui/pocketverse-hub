(function () {
  // ── Tab Switching ──────────────────────────────────────────────────────────
  function setTab(tabId) {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tabId);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("hidden", p.id !== `panel-${tabId}`);
    });
  }
  window.setPocketTab = setTab;

  document.querySelectorAll(".tab-btn").forEach((b) => {
    b.addEventListener("click", () => setTab(b.dataset.tab));
  });

  // ── 1. Image Compressor & Converter (100% Client-Side Canvas) ──────────────
  const imgFile = document.getElementById("img-file");
  const imgWidth = document.getElementById("img-maxw");
  const imgQual = document.getElementById("img-qual");
  const imgQualVal = document.getElementById("img-qual-val");
  const imgFmt = document.getElementById("img-fmt");
  const imgStats = document.getElementById("img-stats");
  const imgPreview = document.getElementById("img-preview");
  const imgDl = document.getElementById("img-dl");
  let loadedBitmap = null;
  let loadedSize = 0;

  if (imgQual) {
    imgQual.addEventListener("input", () => {
      imgQualVal.textContent = `${imgQual.value}%`;
    });
  }

  function dataUrlBytes(dataUrl) {
    const idx = dataUrl.indexOf(",");
    if (idx < 0) return 0;
    const b64 = dataUrl.slice(idx + 1);
    const pad = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
    return Math.max(0, Math.floor((b64.length * 3) / 4) - pad);
  }

  function processLoadedImage(imgObj, origBytes) {
    loadedBitmap = imgObj;
    loadedSize = origBytes;
    const maxW = Math.max(120, Number(imgWidth.value) || 1280);
    const scale = imgObj.width > maxW ? maxW / imgObj.width : 1;
    const w = Math.max(1, Math.round(imgObj.width * scale));
    const h = Math.max(1, Math.round(imgObj.height * scale));
    const cvs = document.createElement("canvas");
    cvs.width = w;
    cvs.height = h;
    const ctx = cvs.getContext("2d");
    ctx.drawImage(imgObj, 0, 0, w, h);

    let mime = imgFmt.value || "image/jpeg";
    const q = Math.max(0.1, Math.min(1.0, Number(imgQual.value) / 100));
    let outUrl = cvs.toDataURL(mime, q);
    if (!outUrl || !outUrl.startsWith(`data:${mime}`)) {
      mime = "image/jpeg";
      outUrl = cvs.toDataURL("image/jpeg", q);
    }
    const outBytes = dataUrlBytes(outUrl);
    imgPreview.src = outUrl;
    imgPreview.classList.remove("hidden");
    const ext = mime.split("/")[1] || "jpg";
    imgDl.href = outUrl;
    imgDl.download = `compressed.${ext}`;
    imgDl.classList.remove("hidden");
    const origKb = (origBytes / 1024).toFixed(1);
    const newKb = (outBytes / 1024).toFixed(1);
    const saved = origBytes > 0 ? Math.round((1 - outBytes / origBytes) * 100) : 0;
    imgStats.innerHTML = `Original: <b>${origKb} KB</b> (${imgObj.width}×${imgObj.height}) → Compressed (${ext.toUpperCase()}): <b>${newKb} KB</b> (${w}×${h}) · Saved <b>${saved}%</b>`;
  }

  if (imgFile) {
    imgFile.addEventListener("change", () => {
      const f = imgFile.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const im = new Image();
        im.onload = () => processLoadedImage(im, f.size);
        im.src = String(reader.result || "");
      };
      reader.readAsDataURL(f);
    });
  }

  document.getElementById("btn-img-sample")?.addEventListener("click", () => {
    const cvs = document.createElement("canvas");
    cvs.width = 960;
    cvs.height = 540;
    const ctx = cvs.getContext("2d");
    const grd = ctx.createLinearGradient(0, 0, 960, 540);
    grd.addColorStop(0, "#0f172a");
    grd.addColorStop(0.5, "#10b981");
    grd.addColorStop(1, "#38bdf8");
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText("PocketVerse Sample Image", 140, 270);
    const rawUrl = cvs.toDataURL("image/png");
    const rawBytes = dataUrlBytes(rawUrl);
    processLoadedImage(cvs, rawBytes);
  });

  document.getElementById("btn-img-recompress")?.addEventListener("click", () => {
    if (loadedBitmap) processLoadedImage(loadedBitmap, loadedSize);
  });

  // ── 2. Finance Calculators (EMI & GST) ─────────────────────────────────────
  function calcEmi() {
    const p = Math.max(0, Number(document.getElementById("emi-principal").value) || 0);
    const rAnnual = Math.max(0, Number(document.getElementById("emi-rate").value) || 0);
    const yrs = Math.max(1, Number(document.getElementById("emi-years").value) || 1);
    const n = yrs * 12;
    const r = rAnnual / 12 / 100;
    const emi = r === 0 ? p / n : (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const total = emi * n;
    const interest = Math.max(0, total - p);
    document.getElementById("emi-result").innerHTML = `
      <div>Monthly EMI: <b>₹${emi.toFixed(0)}</b></div>
      <div>Total Interest: <b>₹${interest.toFixed(0)}</b> · Total Payable: <b>₹${total.toFixed(0)}</b></div>
    `;
  }
  document.getElementById("btn-calc-emi")?.addEventListener("click", calcEmi);
  calcEmi();

  function calcGst() {
    const amt = Math.max(0, Number(document.getElementById("gst-amount").value) || 0);
    const rate = Math.max(0, Number(document.getElementById("gst-rate").value) || 0);
    const mode = document.getElementById("gst-mode").value;
    let base, gst, total;
    if (mode === "inc") {
      base = amt / (1 + rate / 100);
      gst = amt - base;
      total = amt;
    } else {
      base = amt;
      gst = (amt * rate) / 100;
      total = base + gst;
    }
    document.getElementById("gst-result").innerHTML = `
      <div>Net Amount: <b>₹${base.toFixed(2)}</b> · GST (${rate}%): <b>₹${gst.toFixed(2)}</b></div>
      <div>Grand Total: <b>₹${total.toFixed(2)}</b></div>
    `;
  }
  document.getElementById("btn-calc-gst")?.addEventListener("click", calcGst);
  calcGst();

  // ── 3. Text, Password & JSON Studio ────────────────────────────────────────
  const txtArea = document.getElementById("dev-text");
  const txtInfo = document.getElementById("dev-text-stats");
  function updateTextStats() {
    const s = txtArea.value || "";
    const words = s.trim() ? s.trim().split(/\s+/).length : 0;
    txtInfo.textContent = `Characters: ${s.length} · Words: ${words} · Lines: ${s ? s.split("\n").length : 0}`;
  }
  txtArea?.addEventListener("input", updateTextStats);
  document.getElementById("btn-upper")?.addEventListener("click", () => { txtArea.value = txtArea.value.toUpperCase(); updateTextStats(); });
  document.getElementById("btn-lower")?.addEventListener("click", () => { txtArea.value = txtArea.value.toLowerCase(); updateTextStats(); });
  document.getElementById("btn-json")?.addEventListener("click", () => {
    try {
      txtArea.value = JSON.stringify(JSON.parse(txtArea.value), null, 2);
      txtInfo.textContent = "Valid JSON formatted!";
    } catch (e) {
      txtInfo.textContent = `JSON error: ${e.message}`;
    }
  });

  document.getElementById("btn-gen-pass")?.addEventListener("click", () => {
    const len = Math.max(8, Math.min(48, Number(document.getElementById("pass-len").value) || 16));
    const charset = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*?";
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    let out = "";
    for (let i = 0; i < len; i += 1) out += charset[arr[i] % charset.length];
    document.getElementById("pass-out").value = out;
  });

  // ── 4A. Mini-Game 1: 2048 Neon ─────────────────────────────────────────────
  let board = Array(16).fill(0);
  let score2048 = 0;
  let best2048 = Number(localStorage.getItem("pv_best_2048") || 0);
  let prevBoard = null;
  let prevScore = 0;

  function spawn2048() {
    const empty = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
    if (!empty.length) return;
    const idx = empty[Math.floor(Math.random() * empty.length)];
    board[idx] = Math.random() < 0.9 ? 2 : 4;
  }

  function render2048() {
    const host = document.getElementById("board-2048");
    if (!host) return;
    host.innerHTML = "";
    board.forEach((v) => {
      const cell = document.createElement("div");
      cell.className = `tile-2048 ${v ? `tile-v-${Math.min(2048, v)}` : ""}`;
      cell.textContent = v ? String(v) : "";
      host.appendChild(cell);
    });
    if (score2048 > best2048) {
      best2048 = score2048;
      localStorage.setItem("pv_best_2048", String(best2048));
    }
    document.getElementById("score-2048").textContent = `Score: ${score2048} · Best: ${best2048}`;
  }

  function slideLine(line) {
    const arr = line.filter((v) => v !== 0);
    for (let i = 0; i < arr.length - 1; i += 1) {
      if (arr[i] === arr[i + 1]) {
        arr[i] *= 2;
        score2048 += arr[i];
        arr[i + 1] = 0;
      }
    }
    const clean = arr.filter((v) => v !== 0);
    while (clean.length < 4) clean.push(0);
    return clean;
  }

  function move2048(dir) {
    const before = board.slice();
    const sBefore = score2048;
    const next = Array(16).fill(0);
    for (let i = 0; i < 4; i += 1) {
      let line = [];
      for (let j = 0; j < 4; j += 1) {
        const idx = dir === "left" ? i * 4 + j : dir === "right" ? i * 4 + (3 - j) : dir === "up" ? j * 4 + i : (3 - j) * 4 + i;
        line.push(board[idx]);
      }
      const sl = slideLine(line);
      for (let j = 0; j < 4; j += 1) {
        const idx = dir === "left" ? i * 4 + j : dir === "right" ? i * 4 + (3 - j) : dir === "up" ? j * 4 + i : (3 - j) * 4 + i;
        next[idx] = sl[j];
      }
    }
    if (next.some((v, i) => v !== before[i])) {
      prevBoard = before;
      prevScore = sBefore;
      board = next;
      spawn2048();
      render2048();
    }
  }

  function reset2048() {
    board = Array(16).fill(0);
    score2048 = 0;
    prevBoard = null;
    spawn2048();
    spawn2048();
    render2048();
  }

  document.getElementById("btn-2048-new")?.addEventListener("click", () => {
    window.AdBridge?.showInterstitial("2048 New Game");
    reset2048();
  });
  document.getElementById("btn-2048-undo-ad")?.addEventListener("click", () => {
    if (!prevBoard) return;
    window.AdBridge?.showRewarded("Watch a short Rewarded Ad to undo your last 2048 move!", () => {
      board = prevBoard.slice();
      score2048 = prevScore;
      prevBoard = null;
      render2048();
    });
  });
  ["up", "down", "left", "right"].forEach((d) => {
    document.getElementById(`btn-2048-${d}`)?.addEventListener("click", () => move2048(d));
  });
  reset2048();

  // ── 4B. Mini-Game 2: Neon Orb Dodger Arcade ────────────────────────────────
  const cvsA = document.getElementById("arcade-canvas");
  const ctxA = cvsA?.getContext("2d");
  const arcScoreEl = document.getElementById("arcade-score");
  let arcRunning = false;
  let arcScore = 0;
  let arcPlayerX = 160;
  let arcDrops = [];
  let arcRaf = 0;

  function drawArcade() {
    if (!ctxA || !cvsA) return;
    ctxA.fillStyle = "#050810";
    ctxA.fillRect(0, 0, cvsA.width, cvsA.height);
    // Player orb
    ctxA.fillStyle = "#10b981";
    ctxA.beginPath();
    ctxA.arc(arcPlayerX, cvsA.height - 24, 12, 0, Math.PI * 2);
    ctxA.fill();
    // Drops
    arcDrops.forEach((d) => {
      ctxA.fillStyle = d.good ? "#38bdf8" : "#ef4444";
      ctxA.beginPath();
      ctxA.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctxA.fill();
    });
  }

  function stepArcade() {
    if (!arcRunning || !cvsA) return;
    if (Math.random() < 0.06) {
      arcDrops.push({
        x: 14 + Math.random() * (cvsA.width - 28),
        y: -10,
        vy: 2.2 + Math.min(4.0, arcScore * 0.04),
        r: Math.random() < 0.45 ? 7 : 9,
        good: Math.random() < 0.45,
      });
    }
    for (let i = arcDrops.length - 1; i >= 0; i -= 1) {
      const d = arcDrops[i];
      d.y += d.vy;
      const dist = Math.hypot(d.x - arcPlayerX, d.y - (cvsA.height - 24));
      if (dist < d.r + 12) {
        if (d.good) {
          arcScore += 10;
          arcDrops.splice(i, 1);
        } else {
          arcRunning = false;
          arcScoreEl.textContent = `Crashed! Score: ${arcScore} — Click Revive (Ad) or Start!`;
          drawArcade();
          return;
        }
      } else if (d.y > cvsA.height + 15) {
        arcDrops.splice(i, 1);
      }
    }
    arcScoreEl.textContent = `Orb Dodger Score: ${arcScore} (Catch Blue, Dodge Red!)`;
    drawArcade();
    arcRaf = requestAnimationFrame(stepArcade);
  }

  document.getElementById("btn-arcade-start")?.addEventListener("click", () => {
    cancelAnimationFrame(arcRaf);
    arcScore = 0;
    arcDrops = [];
    arcRunning = true;
    stepArcade();
  });
  document.getElementById("btn-arcade-revive")?.addEventListener("click", () => {
    window.AdBridge?.showRewarded("Watch Rewarded Ad to revive with cleared obstacles + 25 bonus points!", () => {
      arcDrops = [];
      arcScore += 25;
      arcRunning = true;
      stepArcade();
    });
  });
  document.getElementById("btn-arc-left")?.addEventListener("click", () => { arcPlayerX = Math.max(16, arcPlayerX - 28); drawArcade(); });
  document.getElementById("btn-arc-right")?.addEventListener("click", () => { arcPlayerX = Math.min((cvsA?.width || 320) - 16, arcPlayerX + 28); drawArcade(); });
  cvsA?.addEventListener("mousemove", (e) => {
    if (!arcRunning) return;
    const r = cvsA.getBoundingClientRect();
    arcPlayerX = Math.max(14, Math.min(cvsA.width - 14, ((e.clientX - r.left) / r.width) * cvsA.width));
  });
  drawArcade();

  // Keyboard support for active games
  window.addEventListener("keydown", (e) => {
    const gamesVisible = !document.getElementById("panel-games")?.classList.contains("hidden");
    if (!gamesVisible) return;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      if (e.key === "ArrowLeft") { move2048("left"); arcPlayerX = Math.max(16, arcPlayerX - 22); }
      if (e.key === "ArrowRight") { move2048("right"); arcPlayerX = Math.min((cvsA?.width || 320) - 16, arcPlayerX + 22); }
      if (e.key === "ArrowUp") move2048("up");
      if (e.key === "ArrowDown") move2048("down");
      if (arcRunning) drawArcade();
    }
  });

  // Init AdBridge & optional PWA Service Worker (unregister stale cache on localhost)
  window.AdBridge?.init();
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    if (location.hostname === "127.0.0.1" || location.hostname === "localhost") {
      navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
    } else {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }
})();
