/* ============================================
   漫画大国｜新サイト（プロナビ第9章）の動き
   どれも「選ぶ → きっかけ → 動かす」の3手で書いている
   ============================================ */
(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const yen = (n) => n.toLocaleString("ja-JP");

  /* ---------- 1. スマホメニュー ---------- */
  const menuBtn = $(".menu-toggle");
  const nav = $("#global-nav");
  const setMenu = (open) => {
    nav.classList.toggle("open", open);
    requestUpdate();
    menuBtn.setAttribute("aria-expanded", String(open));
  };
  menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      setMenu(false);
      menuBtn.focus();
    }
  });

  /* ---------- 2. ページ内のなめらかな移動 ---------- */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id.length > 1 ? document.querySelector(id) : null;
      if (!target) return;
      e.preventDefault();
      setMenu(false);
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
      if (location.protocol !== "file:") history.replaceState(null, "", id);
    });
  });

  /* ---------- 3. 紙がほどける（ファーストビュー） ---------- */
  const hero = $(".hero");
  const stage = $(".hero-stage");
  const shardsBox = $(".shards");
  const heroImg = $(".hero-art img");
  const COLS = 8;
  const ROWS = 5;
  let shards = [];
  let heroVisible = true;
  let ticking = false;

  const buildShards = () => {
    if (reduceMotion.matches || shards.length) return;
    const src = heroImg.currentSrc || heroImg.src;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const s = document.createElement("span");
        s.className = "shard";
        s.dataset.c = c;
        s.dataset.r = r;
        // 中心から外へ散る向き ＋ 少しのゆらぎ
        const fx = (c - (COLS - 1) / 2) / COLS;
        const fy = (r - (ROWS - 1) / 2) / ROWS;
        const rand = (min, max) => min + Math.random() * (max - min);
        s.style.setProperty("--dx", `${(fx * 120 + rand(-18, 18)).toFixed(1)}vw`);
        s.style.setProperty("--dy", `${(fy * 90 + rand(-50, -10)).toFixed(1)}vh`);
        s.style.setProperty("--r", `${rand(-70, 70).toFixed(0)}deg`);
        s.style.setProperty("--img", `url("${src}")`);
        shardsBox.appendChild(s);
        shards.push(s);
      }
    }
    layoutShards();
    hero.classList.add("has-shards");
  };

  // object-fit: cover と同じ計算で、紙片ごとに絵のどこを見せるか決める
  const layoutShards = () => {
    if (!shards.length) return;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const iw = heroImg.naturalWidth || 1600;
    const ih = heroImg.naturalHeight || 900;
    const scale = Math.max(W / iw, H / ih);
    const bw = iw * scale;
    const bh = ih * scale;
    const ox = (W - bw) * 0.5;
    const oy = (H - bh) * 0.55;
    const cw = W / COLS;
    const ch = H / ROWS;
    shards.forEach((s) => {
      const c = Number(s.dataset.c);
      const r = Number(s.dataset.r);
      s.style.setProperty("--bs", `${bw.toFixed(1)}px ${bh.toFixed(1)}px`);
      s.style.setProperty("--bx", `${(ox - c * cw).toFixed(1)}px`);
      s.style.setProperty("--by", `${(oy - r * ch).toFixed(1)}px`);
    });
  };

  /* ---------- 4. 見出しと線 ---------- */
  const reveal = new IntersectionObserver((entries, obs) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("is-in");
      obs.unobserve(e.target);
    }
  });
  $$(".reveal, .map").forEach(el => reveal.observe(el));

  /* ---------- 5. 展示順路 ---------- */
  const root = document.documentElement;
  const worlds = $("#worlds");
  const rooms = $$(".room");
  const tabs = $$(".tab");
  const marks = $$(".meter i");
  const wide = matchMedia("(min-width: 1024px)");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const mobile = matchMedia("(max-width: 767px)");
  const clamp = n => Math.min(1, Math.max(0, n));
  let theater = false;
  let worldsVisible = false;
  let currentRoom = -1;

  function highlight(index) {
    if (currentRoom === index) return;
    currentRoom = index;
    $(".meter span").textContent = "ROOM 0" + (index + 1) + " / 03";
    tabs.forEach((tab,i) => {
      const on = i === index;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      rooms[i].classList.toggle("current", on);
      rooms[i].tabIndex = on ? 0 : -1;
      const body = $(".panel-body", rooms[i]);
      body.tabIndex = on && body.scrollHeight > body.clientHeight ? 0 : -1;
      marks[i].classList.toggle("on", i <= index);
    });
    if (index === 2) rooms[2].classList.add("is-in");
  }

  const travel = () => worlds.offsetHeight - innerHeight;
  function paintRooms() {
    const position = clamp(-worlds.getBoundingClientRect().top / travel()) * 3;
    // 各区間の終わりで次のページを右から差し込む。
    const wipe = i => clamp((position - i + .27) / .24);
    highlight(Number(wipe(1) >= .5) + Number(wipe(2) >= .5));
    rooms.forEach((room,i) => {
      const enter = i ? wipe(i) : 1;
      const leave = i === 2 ? 0 : wipe(i+1);
      room.style.opacity = enter * (1 - leave);
      room.style.setProperty("--shift", (clamp(position - i) * 8 - 4) + "%");
      const x = 104 - enter * 110;
      room.style.clipPath = enter > 0 && enter < 1
        ? `polygon(${x}% 0,100% 0,100% 100%,${x+5}% 100%,${x+2}% 78%,${x+3}% 70%,${x-3}% 42%,${x}% 30%,${x-1}% 22%)`
        : "none";
    });
  }

  function visit(i) {
    const top = worlds.getBoundingClientRect().top + scrollY + travel() * (i + .36) / 3;
    window.scrollTo({top, behavior: reduceMotion.matches ? "auto" : "smooth"});
  }
  tabs.forEach((tab,i) => {
    tab.addEventListener("click", () => visit(i));
    tab.addEventListener("keydown", e => {
      const keys = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1};
      if (!(e.key in keys) && e.key !== "Home" && e.key !== "End") return;
      e.preventDefault();
      const next = e.key === "Home" ? 0 : e.key === "End" ? 2 : (i + keys[e.key] + 3) % 3;
      tabs[next].focus({preventScroll:true});
      visit(next);
    });
  });

  function syncLayout(first = false) {
    const next = wide.matches && motion.matches;
    if (!first && next === theater) return;
    const before = worlds.getBoundingClientRect();
    const reading = before.top <= 80 && before.bottom >= innerHeight / 2;
    const index = theater ? currentRoom : Math.max(0, rooms.findLastIndex(r => r.getBoundingClientRect().top <= innerHeight / 2));
    theater = next;
    worlds.classList.toggle("theater", theater);
    root.classList.toggle("js-theater", theater);
    currentRoom = -1;
    reveal.unobserve(rooms[2]);
    rooms.forEach((room,i) => {
      if (theater) {
        room.setAttribute("role", "tabpanel");
        room.setAttribute("aria-labelledby", tabs[i].id);
      } else {
        for (const attr of ["role","aria-labelledby","tabindex","style"]) room.removeAttribute(attr);
        $(".panel-body",room).removeAttribute("tabindex");
        room.classList.toggle("current", false);
      }
    });
    if (!theater) reveal.observe(rooms[2]);
    if (!first && reading) {
      const target = theater ? worlds.getBoundingClientRect().top + travel() * (index + .36) / 3
        : rooms[index].getBoundingClientRect().top - 88;
      scrollBy(0, target);
    } else if (!first && before.bottom < innerHeight / 2) {
      scrollBy(0, worlds.getBoundingClientRect().bottom - before.bottom);
    }
    if (theater) paintRooms();
  }

  /* 紙片・劇場・読了位置は同じフレームにまとめる。 */
  const bar = $(".progress");
  const dock = $(".dock-cta");
  const actions = $(".hero-actions");
  const reserve = $("#reserve");
  const toTop = $(".to-top");
  function update() {
    ticking = false;
    const y = scrollY;
    const rect = reserve.getBoundingClientRect();
    const booking = rect.top < innerHeight && rect.bottom > 0;
    const hide = !mobile.matches || booking || actions.getBoundingClientRect().bottom > 64
      || nav.classList.contains("open") || !!document.querySelector("input:focus,select:focus,textarea:focus");
    if (hide !== dock.inert) {
      dock.inert = hide;
      dock.setAttribute("aria-hidden", String(hide));
      dock.tabIndex = hide ? -1 : 0;
      dock.classList.toggle("is-hidden", hide);
    }
    toTop.classList.toggle("over-reserve", booking);
    toTop.classList.toggle("is-shown", y > 600);
    if (reduceMotion.matches) return;
    bar.style.setProperty("--read", clamp(y / Math.max(1,root.scrollHeight-innerHeight)));
    if (heroVisible) {
      const range = hero.offsetHeight - stage.offsetHeight;
      const p = range > 0 ? clamp(-hero.getBoundingClientRect().top / range) : 0;
      shardsBox.hidden = p === 0;
      hero.style.setProperty("--p",p.toFixed(3));
    }
    if (theater && worldsVisible) paintRooms();
  }
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }
  function syncMotion() {
    if (reduceMotion.matches) {
      shardsBox.hidden = true;
      hero.classList.toggle("has-shards",false);
      hero.style.setProperty("--p","0");
    } else if (shards.length) {
      hero.classList.add("has-shards");
      layoutShards();
    } else if (heroImg.complete && heroImg.naturalWidth) buildShards();
    else heroImg.addEventListener("load",buildShards,{once:true});
    requestUpdate();
  }
  const track = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.target === hero) heroVisible = e.isIntersecting;
      if (e.target === worlds) worldsVisible = e.isIntersecting;
    }
    requestUpdate();
  });
  [hero, worlds, reserve, actions].forEach(el => track.observe(el));
  wide.addEventListener("change", () => syncLayout());
  motion.addEventListener("change", () => syncLayout());
  reduceMotion.addEventListener("change",syncMotion);
  mobile.addEventListener("change", () => setMenu(false));
  window.addEventListener("scroll",requestUpdate,{passive:true});
  window.addEventListener("resize", () => {
    if (!reduceMotion.matches) layoutShards();
    requestUpdate();
  });
  for (const event of ["focusin","focusout","toggle"]) document.addEventListener(event,requestUpdate,true);
  new ResizeObserver(requestUpdate).observe(document.body);

  /* ---------- 6. 一コマ描く ---------- */
  const canvas = $("#draw-canvas");
  const ctx = canvas.getContext("2d");
  const saveBtn = $("#draw-save");
  const drawStatus = $("#draw-status");
  const strokes = [];
  let current = null;
  let color = "#101b18";

  const paintBase = () => {
    ctx.fillStyle = "#fbfaf1";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // 罫線と二重のコマ枠
    ctx.strokeStyle = "#c9ccbe";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 100; x < 1160; x += 50) { ctx.moveTo(x,50); ctx.lineTo(x,850); }
    for (let y = 100; y < 850; y += 50) { ctx.moveTo(50,y); ctx.lineTo(1150,y); }
    ctx.stroke();
    ctx.strokeRect(50,50,1100,800);
    ctx.strokeStyle = "#101b18";
    ctx.lineWidth = 6;
    ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
  };
  const drawStroke = (st) => {
    if (st.points.length < 1) return;
    ctx.strokeStyle = st.color;
    ctx.lineWidth = st.width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(st.points[0].x, st.points[0].y);
    if (st.points.length === 1) ctx.lineTo(st.points[0].x + 0.1, st.points[0].y);
    st.points.forEach((pt) => ctx.lineTo(pt.x, pt.y));
    ctx.stroke();
  };
  const redraw = () => {
    paintBase();
    strokes.forEach(drawStroke);
    saveBtn.disabled = strokes.length === 0;
  };
  const toCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  };
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    current = { color, width: e.pointerType === "touch" ? 9 : 7, points: [toCanvas(e)] };
    strokes.push(current);
    redraw();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!current) return;
    current.points.push(toCanvas(e));
    redraw();
  });
  const endStroke = () => {
    if (!current) return;
    current = null;
    drawStatus.textContent = `${strokes.length}本の線を描きました。`;
  };
  canvas.addEventListener("pointerup", endStroke);
  canvas.addEventListener("pointercancel", endStroke);

  $$(".tool[data-color]").forEach((btn) => {
    btn.addEventListener("click", () => {
      color = btn.dataset.color;
      $$(".tool[data-color]").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
    });
  });
  $("#draw-undo").addEventListener("click", () => {
    strokes.pop();
    redraw();
    drawStatus.textContent = strokes.length ? `1本取り消しました（残り${strokes.length}本）。` : "まだ何も描いていません。";
  });
  $("#draw-clear").addEventListener("click", () => {
    strokes.length = 0;
    redraw();
    drawStatus.textContent = "全部消しました。";
  });
  saveBtn.addEventListener("click", () => {
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "my-koma.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      drawStatus.textContent = "PNGで保存しました。";
    }, "image/png");
  });
  redraw();

  /* ---------- 7. 予約（見本）：料金の自動計算と入力チェック ---------- */
  const form = $("#reserve-form");
  const dateInput = $("#visit-date");
  const timeSelect = $("#visit-time");
  const total = $("#total");
  const summaryPeople = $("#summary-people");
  const confirmBox = $("#confirm");
  const counters = $$(".counter");
  const MAX_PEOPLE = 10;
  const MAX_DAYS = 90;

  const pad = (n) => String(n).padStart(2, "0");
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  // 日本時間の年月日・時分を端末のタイムゾーンに依存せず取得
  const japanNow = () => {
    const t = new Date(Date.now() + 9 * 3600000);
    return new Date(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes());
  };
  const bounds = () => {
    const today = japanNow();
    today.setHours(0, 0, 0, 0);
    const lastDay = new Date(today);
    lastDay.setDate(lastDay.getDate() + MAX_DAYS);
    dateInput.min = toISO(today);
    dateInput.max = toISO(lastDay);
    return { today, lastDay };
  };
  bounds();
  dateInput.addEventListener("focus", bounds);

  // 入館時間：10:00〜18:00 を30分ごと。今日なら今より後だけ
  const fillTimes = () => {
    const keep = timeSelect.value;
    const now = japanNow();
    const isToday = dateInput.value === toISO(now);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    timeSelect.length = 1;
    for (let m = 10 * 60; m <= 18 * 60; m += 30) {
      if (isToday && m <= nowMin) continue;
      const label = `${Math.floor(m / 60)}:${pad(m % 60)}`;
      timeSelect.add(new Option(label, label));
    }
    if ([...timeSelect.options].some((o) => o.value === keep)) timeSelect.value = keep;
    timeSelect.options[0].text = timeSelect.length > 1 ? "選んでください" : "この日は選べる時間がありません";
  };
  fillTimes();

  const quantity = input => input.value === "" ? 0 :
    /^(?:[0-9]|10)$/.test(input.value) ? Number(input.value) : NaN;
  const fields = counters.map(box => $("input", box));
  const counts = () => Object.fromEntries(fields.map(el => [el.id.slice(2), quantity(el)]));
  const recalc = () => {
    const numbers = fields.map(quantity);
    const people = numbers.reduce((a,b) => a+b, 0);
    const sum = counters.reduce((acc,box,i) => acc + numbers[i] * Number(box.dataset.price), 0);
    total.value = Number.isFinite(people) && people <= MAX_PEOPLE ? yen(sum) : "—";
    summaryPeople.textContent = Number.isFinite(people) ? people + "名" : "人数をご確認ください";
  };

  counters.forEach((box) => {
    const input = $("input", box);
    $$(".step", box).forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!Number.isFinite(quantity(input))) { input.focus(); return; }
        const next = quantity(input) + Number(btn.dataset.step);
        input.value = Math.max(0, Math.min(MAX_PEOPLE, next));
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
    });
  });

  const setError = (input, msgEl, msg) => {
    msgEl.textContent = msg;
    if (input) {
      if (msg) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    return !msg;
  };

  const checkDate = () => {
    const { today, lastDay } = bounds();
    const v = dateInput.value;
    let msg = "";
    if (!v) msg = "来館日を選んでください。";
    else {
      const d = parseISO(v);
      if (d < today) msg = "過ぎた日は選べません。今日以降を選んでください。";
      else if (d > lastDay) msg = `予約できるのは${MAX_DAYS}日先までです。`;
      else if (d.getDay() === 2) msg = "火曜は休館日です。別の日を選んでください。";
    }
    return setError(dateInput, $("#err-date"), msg);
  };
  const checkTime = () => {
    const chosen = timeSelect.value;
    fillTimes();
    const msg = timeSelect.value ? "" : timeSelect.length === 1
      ? "本日の受付は終了しました。別の日を選んでください。"
      : chosen ? "開始時刻を過ぎました。もう一度選んでください。" : "入館時間を選んでください。";
    return setError(timeSelect, $("#err-time"), msg);
  };
  const checkPeople = () => {
    const c = counts();
    const people = c.adult + c.student + c.child + c.infant;
    let msg = "";
    fields.forEach(el => el.removeAttribute("aria-invalid"));
    const invalid = fields.filter(el => !Number.isFinite(quantity(el)));
    if (invalid.length) msg = "各券種の人数は半角の整数で0〜10を入力してください。";
    else if (people < 1) msg = "人数を1名以上にしてください。";
    else if (people > MAX_PEOPLE) msg = `一度に予約できるのは${MAX_PEOPLE}名までです。`;
    else if (c.adult + c.student === 0) msg = "一般か学生の方が1名以上必要です。";
    else if (c.infant > (c.adult + c.student) * 2) msg = "未就学児は一般・学生1名につき2名までです。";
    if (msg) (invalid.length ? invalid : fields).forEach(el => el.setAttribute("aria-invalid", "true"));
    return setError(null, $("#err-people"), msg);
  };
  const checkName = () => {
    const v = $("#name").value.trim();
    return setError($("#name"), $("#err-name"), !v ? "お名前を入れてください。" : v.length > 40 ? "お名前は40文字までです。" : "");
  };
  const checkEmail = () => {
    const v = $("#email").value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    return setError($("#email"), $("#err-email"), !v ? "メールアドレスを入れてください。" : ok ? "" : "メールアドレスの形が正しくありません（例：name@example.com）。");
  };

  dateInput.addEventListener("change", () => { checkDate(); fillTimes(); setError(timeSelect, $("#err-time"), ""); });
  timeSelect.addEventListener("change", checkTime);
  const invalidate = () => {
    if (!confirmBox.hidden) $("#recheck").textContent = "内容が変わりました。もう一度ご確認ください。";
    confirmBox.hidden = true;
    $("#confirm-list").replaceChildren();
  };
  form.addEventListener("change", invalidate);
  form.addEventListener("input", (e) => {
    invalidate();
    if (e.target.closest(".counter")) { recalc(); checkPeople(); }
  });
  $("#name").addEventListener("blur", checkName);
  $("#email").addEventListener("blur", checkEmail);

  form.addEventListener("submit", (e) => {
    e.preventDefault(); // 見本なので送信しない
    recalc();
    const results = [checkDate(), checkTime(), checkPeople(), checkName(), checkEmail()];
    if (results.includes(false)) {
      $("#confirm-list").replaceChildren();
      const firstBad = form.querySelector('[aria-invalid="true"]') || $(".counter input");
      firstBad.focus();
      confirmBox.hidden = true;
      return;
    }
    const c = counts();
    const d = parseISO(dateInput.value);
    const week = "日月火水木金土"[d.getDay()];
    const peopleText = [
      c.adult && `一般${c.adult}名`, c.student && `学生${c.student}名`,
      c.child && `小学生${c.child}名`, c.infant && `未就学児${c.infant}名`,
    ].filter(Boolean).join("・");
    const rows = [
      ["来館日", `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${week}）`],
      ["入館時間", timeSelect.value],
      ["人数", peopleText],
      ["合計", `${total.textContent}円`],
      ["お名前", $("#name").value.trim()],
      ["メール", $("#email").value.trim()],
    ];
    const list = $("#confirm-list");
    list.replaceChildren(...rows.map(([k, v]) => {
      const div = document.createElement("div");
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = k;
      dd.textContent = v; // 入力値は textContent で入れる（HTMLとして解釈させない）
      div.append(dt, dd);
      return div;
    }));
    $("#recheck").textContent = "";
    confirmBox.hidden = false;
    confirmBox.focus();
    confirmBox.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "center" });
  });
  $("#confirm-back").addEventListener("click", () => {
    invalidate();
    $("#recheck").textContent = "";
    dateInput.focus();
  });
  recalc();

  // 入場券の印字は前版の判定・明細生成から独立させる。
  function printTicket() {
    $("#live-date").textContent = dateInput.value.replaceAll("-", ".") || "—";
    $("#live-time").textContent = timeSelect.value || "—";
    $("#live-counts").replaceChildren(...fields.map((field,i) => {
      const part = document.createElement("span");
      const n = quantity(field);
      part.textContent = $("label", counters[i]).firstChild.textContent + " " + (Number.isFinite(n) ? n : "—");
      return part;
    }));
  }
  ["input","change","submit"].forEach(name => form.addEventListener(name,printTicket));
  printTicket();
  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "auto" : "smooth" });
    $(".logo").focus({ preventScroll: true });
  });
  $("button[type=submit]", form).disabled = false;
  root.classList.add("js");
  syncLayout(true);
  syncMotion();
  update();
})();
