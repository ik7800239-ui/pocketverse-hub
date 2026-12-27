/**
 * ad-bridge.js — Unified Web Ads + Capacitor AdMob Adapter
 */
(function () {
  const cfg = window.POCKETVERSE_ADS || { mode: "preview", web: {}, admob: {} };
  const STORAGE_KEY = "pocketverse_ad_metrics_v1";

  function loadMetrics() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"impressions":0,"rewarded":0,"interstitials":0}');
    } catch {
      return { impressions: 0, rewarded: 0, interstitials: 0 };
    }
  }

  function saveMetrics(m) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(m));
    } catch {}
    const el = document.getElementById("ad-metrics-pill");
    if (el) {
      el.textContent = `Ad Slots Active · Views: ${m.impressions} · Rewarded: ${m.rewarded}`;
    }
  }

  function record(kind) {
    const m = loadMetrics();
    if (kind === "rewarded") m.rewarded += 1;
    else if (kind === "interstitial") m.interstitials += 1;
    else m.impressions += 1;
    saveMetrics(m);
  }

  function isSafeConfig() {
    return cfg.familySafeOnly !== false && cfg.allowPopunders !== true;
  }

  function renderSlot(elId, label) {
    const host = document.getElementById(elId);
    if (!host) return;
    if (!isSafeConfig()) {
      host.innerHTML = `<span class="ad-tag">Ad Slot Blocked: Non-Family-Safe / Popunder config rejected</span>`;
      return;
    }
    record("impression");

    if (cfg.mode === "adsense" && cfg.web?.adsenseClient && !cfg.web.adsenseClient.includes("0000000000")) {
      host.innerHTML = `<span class="ad-tag">Advertisement · AdSense Clean Family-Safe (${cfg.web.adsenseClient})</span>`;
      return;
    }

    if (cfg.mode === "adsterra" && cfg.web?.adsterraBannerKey) {
      host.innerHTML = `<span class="ad-tag">Advertisement · Adsterra Non-Adult Banner ${cfg.web.adsterraBannerKey}</span>`;
      return;
    }

    if (cfg.mode === "monetag" && cfg.web?.monetagZoneId) {
      host.innerHTML = `<span class="ad-tag">Advertisement · Monetag Clean Zone ${cfg.web.monetagZoneId}</span>`;
      return;
    }

    const mobNote = cfg.admob?.bannerId ? `AdMob Rating=${cfg.admob.maxAdContentRating || "G"}` : "Clean Preview";
    host.innerHTML = `
      <div class="ad-preview-inner">
        <span class="ad-badge">CLEAN AD SLOT · 18+ BLOCKED</span>
        <span class="ad-title">${label}</span>
        <span class="ad-sub">${cfg.mode.toUpperCase()} · ${mobNote} · Only Clean Non-Adult Ads Allowed</span>
      </div>
    `;
  }

  async function showRewarded(reasonText, onReward) {
    if (cfg.mode === "admob" && window.Capacitor?.Plugins?.AdMob && isSafeConfig()) {
      try {
        await window.Capacitor.Plugins.AdMob.setRequestConfiguration?.({
          maxAdContentRating: cfg.admob.maxAdContentRating || "G",
        });
        await window.Capacitor.Plugins.AdMob.prepareRewardVideoAd({
          adId: cfg.admob.rewardedId,
          isTesting: Boolean(cfg.admob.testingMode),
        });
        await window.Capacitor.Plugins.AdMob.showRewardVideoAd();
        record("rewarded");
        if (typeof onReward === "function") onReward();
        return;
      } catch (e) {
        console.warn("AdMob fallback to preview:", e);
      }
    }

    const modal = document.getElementById("ad-reward-modal");
    const msgEl = document.getElementById("ad-modal-msg");
    const timerEl = document.getElementById("ad-modal-timer");
    const claimBtn = document.getElementById("ad-modal-claim");
    if (!modal || !claimBtn) {
      record("rewarded");
      if (typeof onReward === "function") onReward();
      return;
    }

    msgEl.textContent = reasonText || "Simulating 3-second Rewarded Video Ad (Capacitor AdMob hook ready)...";
    claimBtn.disabled = true;
    modal.classList.remove("hidden");

    let left = 3;
    timerEl.textContent = `Reward unlocks in ${left}s...`;
    const iv = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(iv);
        timerEl.textContent = "Reward Ready! Click Claim to continue.";
        claimBtn.disabled = false;
      } else {
        timerEl.textContent = `Reward unlocks in ${left}s...`;
      }
    }, 1000);

    claimBtn.onclick = () => {
      clearInterval(iv);
      modal.classList.add("hidden");
      record("rewarded");
      if (typeof onReward === "function") onReward();
    };
  }

  function showInterstitial(label) {
    record("interstitial");
    const status = document.getElementById("global-toast");
    if (status) {
      status.textContent = `Interstitial hook triggered (${label}) — ready for AdMob/Adsterra.`;
      status.classList.remove("hidden");
      setTimeout(() => status.classList.add("hidden"), 2500);
    }
  }

  window.AdBridge = {
    init() {
      renderSlot("ad-slot-header", "Top Responsive Banner (728×90 / 320×50 Mobile)");
      renderSlot("ad-slot-mid", "In-Content Native Ad Container");
      renderSlot("ad-slot-footer", "Sticky Anchor / Footer Ad Unit");
      saveMetrics(loadMetrics());
    },
    showRewarded,
    showInterstitial,
    getMetrics: loadMetrics,
  };
})();
