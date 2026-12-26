/* Player for the engineer's-eye clips: captions and chapters from js/clips.js,
   one question that pauses the video, optional narration by the device's own
   Arabic voice, and a link into the same scene in live 3D. */
window.PLAYER = {
  mount(el, c, { root = "../", start = 0, onDone = () => {} } = {}) {
    const q = (s) => el.querySelector(s), time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`, pc = (t) => (t / c.dur) * 100, live = location.protocol !== "file:";
    el.innerHTML = `<div class="vid" id="vid"><video src="${root}assets/video/${c.id}.mp4" poster="${root}assets/video/${c.id}.jpg" playsinline muted preload="metadata" aria-label="${c.title}"></video>
      <button class="big" aria-label="شغّل الفيديو"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button><p class="vcap" role="status"></p><div class="vask" hidden role="dialog" aria-label="سؤال"></div></div>
      <div class="vbar"><button class="btn sm" data-p="play">شغّل</button><div class="seek"><input type="range" min="0" max="${c.dur}" step="0.1" value="0" aria-label="وقت الفيديو">${c.caps.map((k) => `<i style="left:${pc(k[0])}%"></i>`).join("")}<b style="left:${pc(c.ask.at)}%" title="سؤال"></b></div><span class="num vt">0:00 / ${time(c.dur)}</span>
      <button class="btn line sm" data-p="rate" aria-label="السرعة">سرعة 1</button><button class="btn line sm" data-p="say" aria-pressed="false" hidden>اقرأ لي</button><button class="btn line sm" data-p="full">ملء الشاشة</button></div>
      <div class="row vgo">${live ? `<a class="btn" href="${root}vr/fpv.html?clip=${c.id}">ادخل المشهد وانظر حولك</a>` : ""}<span class="small muted">محاكاة ثلاثية الأبعاد من موضع عين المهندس، وليست تصويرًا حقيقيًا. الأعطال فيها سيناريو للتدريب.</span></div>
      <ol class="chap">${c.caps.map((k) => `<li><button data-t="${k[0]}"><span class="num">${time(k[0])}</span>${k[1]}</button></li>`).join("")}</ol>`;
    const v = q("video"), seek = q("input"), cap = q(".vcap"), ask = q(".vask"), play = q("[data-p=play]"), big = q(".big"), say = q("[data-p=say]"), synth = window.speechSynthesis;
    let solved = false, prev = 0, voice = null, speak = false, raf = 0; const rates = [1, 0.75, 1.5];
    const findVoice = () => { voice = synth?.getVoices().find((x) => /^ar/i.test(x.lang)); say.hidden = !voice; }; if (synth) { findVoice(); synth.addEventListener?.("voiceschanged", findVoice); }
    const hush = () => synth?.cancel(), read = (s) => { if (!speak || !voice) return; hush(); const u = new SpeechSynthesisUtterance(s); u.voice = voice; u.lang = voice.lang; u.rate = v.playbackRate; synth.speak(u); };
    const go = () => { if (!ask.hidden) return; if (v.ended || v.currentTime >= c.dur - 0.1) { v.currentTime = 0; prev = 0; } v.play().catch(() => {}); };
    const show = () => {
      const t = v.currentTime; seek.value = t; q(".vt").textContent = `${time(t)} / ${time(c.dur)}`; const i = c.caps.findLastIndex((k) => k[0] <= t), s = i < 0 ? "" : c.caps[i][1];
      if (cap.textContent !== s) { cap.textContent = s; if (s && !v.paused) read(s); el.querySelectorAll(".chap button").forEach((b, j) => b.setAttribute("aria-current", j === i)); }
      if (!solved && !v.paused && prev < c.ask.at && t >= c.ask.at && t - prev < 2) { v.pause(); question(); } prev = t;
    };
    const tick = () => { show(); raf = v.paused || !v.isConnected ? 0 : requestAnimationFrame(tick); };
    function question() {
      const n = c.id.length % 3, order = [0, 1, 2].map((j) => (j + n + 1) % 3); hush(); ask.hidden = false; cap.hidden = true; big.hidden = true;
      ask.innerHTML = `<div><b>${c.ask.q}</b>${order.map((j) => `<button data-o="${j}">${c.ask.o[j]}</button>`).join("")}<p role="status"></p></div>`; ask.querySelector("button").focus({ preventScroll: true });
    }
    ask.onclick = (e) => {
      if (e.target.closest("[data-on]")) { ask.hidden = true; cap.hidden = false; return go(); }
      const b = e.target.closest("[data-o]"); if (!b || b.disabled) return; const ok = b.dataset.o === "0"; b.className = ok ? "right" : "wrong"; b.disabled = true; const p = ask.querySelector("p");
      if (!ok) { p.textContent = "فكّر مرة أخرى."; return; } solved = true; ask.querySelectorAll("[data-o]").forEach((x) => (x.disabled = true)); p.innerHTML = `<b>صحيح.</b> ${c.ask.why}<br><button data-on class="on">أكمل الفيديو</button>`; p.querySelector("button").focus({ preventScroll: true });
    };
    v.onplay = () => { play.textContent = "أوقف"; big.hidden = true; if (!raf) raf = requestAnimationFrame(tick); if (cap.textContent) read(cap.textContent); }; v.onpause = () => { play.textContent = "شغّل"; big.hidden = !ask.hidden; hush(); show(); }; v.onseeked = show;
    v.onended = () => { play.textContent = "أعد"; big.hidden = false; onDone(solved); }; v.onerror = () => { cap.textContent = "تعذر تحميل الفيديو. تأكد من اتصالك ثم أعد تحميل الصفحة."; };
    const toggle = () => (v.paused ? go() : v.pause()); play.onclick = big.onclick = v.onclick = toggle;
    const jump = (t) => { if (!ask.hidden) { ask.hidden = true; cap.hidden = false; big.hidden = false; } prev = t; v.currentTime = t; }; seek.oninput = () => jump(+seek.value);
    q("[data-p=rate]").onclick = (e) => { rates.push(rates.shift()); v.playbackRate = rates[0]; e.target.textContent = `سرعة ${rates[0]}`; };
    say.onclick = () => { speak = !speak; say.setAttribute("aria-pressed", speak); say.textContent = speak ? "أوقف القراءة" : "اقرأ لي"; speak ? read(cap.textContent) : hush(); };
    q("[data-p=full]").onclick = () => { const b = q(".vid"); if (document.fullscreenElement) document.exitFullscreen(); else if (b.requestFullscreen) b.requestFullscreen(); else v.webkitEnterFullscreen?.(); };
    q(".chap").onclick = (e) => { const b = e.target.closest("button"); if (b) { jump(+b.dataset.t); go(); } }; addEventListener("pagehide", hush);
    /* Python's simple server has no byte ranges, so seeking would restart the clip. Load the whole file there. */
    if (live && /^(localhost|127\.|\[::1\])/.test(location.hostname)) fetch(v.src).then((x) => x.blob()).then((x) => { const t = v.currentTime, on = !v.paused; v.src = URL.createObjectURL(x); v.currentTime = t; if (on) v.play().catch(() => {}); }).catch(() => {});
    if (start) v.addEventListener("loadedmetadata", () => jump(start), { once: true });
    return { stop() { hush(); v.pause(); cancelAnimationFrame(raf); }, video: v };
  },
};
