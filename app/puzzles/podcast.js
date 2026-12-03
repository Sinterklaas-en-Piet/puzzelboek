// Puzzle 6: build the podcast episode (sentence per part), record it, Amanda cuts and the jury scores.
export function podcast(ctx) {
  const { p } = ctx;
  const parts = ["intro", "item", "outro"];
  const put = {};
  let pick = null, stage = 0, recs = [];
  let area;

  const drawBuild = () => {
    const used = new Set(Object.values(put));
    area.innerHTML = `
      ${parts.map(pt => `<div style="margin:6px 0"><div class="small" style="text-align:left;text-transform:uppercase;letter-spacing:.1em">${p.labels[pt]}</div>
        <button class="slot" data-p="${pt}" style="width:100%;min-height:48px;text-align:left;padding:8px 10px;border-radius:10px;font-family:inherit;font-size:15px;
        border:2px ${put[pt] !== undefined ? "solid #5f3150" : "dashed #b78a5a"};background:${put[pt] !== undefined ? "#f6e3f0" : "#fffaf0"}">
        ${put[pt] !== undefined ? p.sentences[put[pt]].t : "&nbsp;"}</button></div>`).join("")}
      <p class="small" style="margin:10px 0 4px">Zinnen:</p>
      ${p.sentences.map((s, i) => used.has(i) ? "" : `<button class="sen" data-i="${i}" style="display:block;width:100%;text-align:left;margin:5px 0;padding:8px 10px;
        border-radius:10px;font-family:inherit;font-size:15px;border:2px solid ${pick === i ? "#5f3150" : "#b78a5a"};background:${pick === i ? "#ffe3a3" : "#fff"}">${s.t}</button>`).join("")}`;
    area.querySelectorAll(".sen").forEach(b => b.onclick = () => { pick = +b.dataset.i; drawBuild(); });
    area.querySelectorAll(".slot").forEach(b => b.onclick = () => {
      const pt = b.dataset.p;
      if (put[pt] !== undefined) { delete put[pt]; drawBuild(); return; }
      if (pick === null) return;
      put[pt] = pick; pick = null; drawBuild();
    });
  };

  const drawRecord = async () => {
    ctx.setButton("", false);
    ctx.audio.hush(true);   // no music under the recording or the episode
    const canRec = !!(navigator.mediaDevices && window.MediaRecorder);
    area.innerHTML = `
      <div style="text-align:center"><div class="onair" style="display:inline-block;padding:6px 16px;border-radius:8px;background:#5a1f1f;color:#ffb3b3;
        font-weight:600;letter-spacing:.15em">ON AIR</div></div>
      <p style="text-align:center;margin:12px 0">Spreek de drie zinnen in, één voor één.</p>
      <div class="lines">${parts.map((pt, i) => `<div style="display:flex;gap:8px;align-items:center;margin:8px 0">
        <button class="rec" data-i="${i}" style="width:52px;height:52px;border-radius:50%;border:3px solid #5a1f1f;background:#fff;font-size:22px">●</button>
        <div style="flex:1;font-size:15px">${p.sentences[put[pt]].t}</div></div>`).join("")}</div>
      <div class="row" style="margin-top:12px"><button class="btn done" ${canRec ? "disabled" : ""}>Naar Amanda</button></div>
      ${canRec ? `<button class="link skip" style="display:block;margin:10px auto">Geen microfoon? Sla het inspreken over</button>` : `<p class="small">Opnemen lukt niet in deze browser; Amanda doet het zonder.</p>`}`;
    const onair = area.querySelector(".onair");
    let stream = null, rec = null;
    area.querySelectorAll(".rec").forEach(b => b.onclick = async () => {
      const i = +b.dataset.i;
      try {
        if (rec && rec.state === "recording") { rec.stop(); return; }
        stream = stream || await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [];
        rec = new MediaRecorder(stream);
        rec.ondataavailable = e => chunks.push(e.data);
        rec.onstop = () => {
          recs[i] = new Blob(chunks, { type: rec.mimeType });
          b.textContent = "✓"; b.style.background = "#d9f2e0";
          onair.style.background = "#5a1f1f"; onair.style.color = "#ffb3b3";
          if (recs.filter(Boolean).length === 3) area.querySelector(".done").disabled = false;
        };
        rec.start();
        b.textContent = "■"; b.style.background = "#ffd6d6";
        onair.style.background = "#e33"; onair.style.color = "#fff";
      } catch (e) {
        area.querySelector(".done").disabled = false;
      }
    });
    const go = async () => { if (stream) stream.getTracks().forEach(t => t.stop()); await drawJury(); };
    area.querySelector(".done").onclick = go;
    const sk = area.querySelector(".skip");
    if (sk) sk.onclick = go;
  };

  const drawJury = async () => {
    area.innerHTML = `<p style="text-align:center;font-style:italic">Amanda knipt en plakt...</p>
      <div style="height:8px;border-radius:4px;background:#eee;overflow:hidden"><div class="bar" style="height:100%;width:0;background:#5f3150;transition:width 2.2s"></div></div>`;
    requestAnimationFrame(() => { area.querySelector(".bar").style.width = "100%"; });
    await new Promise(r => setTimeout(r, 2400));
    // play the episode: jingle, then Anne's recordings
    const clips = recs.filter(Boolean).map(b => URL.createObjectURL(b));
    area.innerHTML = `<p style="text-align:center;font-size:20px;margin:6px 0">🎙️ <b>Bijbels en Babbels</b></p>
      <p class="small now">De aflevering speelt af...</p><div class="cards" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:12px"></div>`;
    ctx.audio.sfx("jingle", 0.9);
    await new Promise(r => setTimeout(r, 4500));
    for (const c of clips) await new Promise(r => { const a = new Audio(c); a.onended = r; a.onerror = r; a.play().catch(r); });
    ctx.audio.hush(false);
    area.querySelector(".now").textContent = "De jury:";
    const cards = area.querySelector(".cards");
    for (const j of p.jury) {
      await new Promise(r => setTimeout(r, 900));
      cards.insertAdjacentHTML("beforeend", `<div style="width:46%;padding:8px;border-radius:10px;background:#fff;border:2px solid #b78a5a;text-align:center">
        <div style="font-size:30px;font-weight:600;color:#5f3150">${j.score}</div><div style="font-weight:600">${ctx.fill(j.who)}</div>
        <div style="font-size:13px;font-style:italic">${ctx.fill(j.say)}</div></div>`);
      ctx.audio.sfx("pickup", 0.5);
    }
    await new Promise(r => setTimeout(r, 1500));
    ctx.setButton("Uitzenden!", true);
    stage = 3;
  };

  return {
    render(a) { area = a; drawBuild(); ctx.setButton("Opnemen"); },
    check() {
      if (stage === 0) {
        if (parts.some(pt => put[pt] === undefined)) return "Zet bij elk onderdeel een zin.";
        const wrong = parts.filter(pt => p.sentences[put[pt]].part !== pt);
        if (wrong.length) return p.wrongText;
        stage = 1;
        drawRecord();
        return null;
      }
      return stage === 3 ? true : null;
    },
  };
}
