const zh = document.documentElement.lang === "zh-Hans";
const $ = (s) => document.querySelector(s);
const imageDir = zh ? "../" : "";
const chapters = zh ? [
  ["start", "斯托克角", "大西洋<br>之滨", ""],
  ["falls", "塞里雅兰瀑布", "白练如帘", "河水越过崖壁，垂成一道白帘。崖脚下，风卷着水雾掠过草地。"],
  ["ravine", "羽毛峡谷", "深谷一线", "站在崖边，河流细得像一缕松开的线。目光沿着它穿过长满苔藓的岩壁，直到水面消失在转弯处。"],
  ["sky", "入夜", "守候极光", "起初只看得见一丝微光。随后，一道绿光在地平线上弯成弧线，整片夜空都流动起来。"],
] : [
  ["start", "Stokksnes", "The edge of<br>the Atlantic", ""],
  [
    "falls",
    "Seljalandsfoss",
    "The curtain",
    "The river leaves the cliff in one white fold. At its foot, spray travels sideways across the grass.",
  ],
  [
    "ravine",
    "Fjaðrárgljúfur",
    "The cut",
    "From the rim, the river looks like a loose thread. Follow it between the moss-covered walls until the water disappears.",
  ],
  [
    "sky",
    "After dark",
    "The night watch",
    "The first streak is barely visible. Then a band of green bends over the horizon and the whole sky starts to move.",
  ],
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const modal = $("dialog");
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const path = $("#path"),
  lengthOfRoute = path.getTotalLength();
$("#traveled").setAttribute("d", path.getAttribute("d"));
$("#traveled").style.strokeDasharray = lengthOfRoute;
chapters.forEach(([id, name], i) => {
  const num = "0" + (i + 1);
  $("nav").insertAdjacentHTML(
    "beforeend",
    '<a href="#' +
      id +
      '"><img src="' +
      imageDir + i +
      '.webp" alt=""><small>' +
      num +
      "</small>" +
      name +
      "</a>",
  );
  $("#track").insertAdjacentHTML(
    "beforeend",
    '<a href="#' +
      id +
      '" aria-label="' +
      name +
      '"><span>' +
      num +
      "</span>" +
      name +
      "</a>",
  );
});
$("#sound i").innerHTML = "<b></b>".repeat(5);
const birds = Array.from({ length: 9 }, (_, i) => {
  $(".flock").insertAdjacentHTML(
    "beforeend",
    '<svg class="bird" viewBox="0 0 30 18"><path/></svg>',
  );
  return $(".flock").lastChild;
});
const entries = [...document.querySelectorAll("#track a")];
const anchors = [...document.querySelectorAll(".anchors div")];
let current = -1,
  playing = false,
  night = true,
  sky = 1,
  elapsed = 0,
  autoY = 0,
  prevTime = 0,
  raf = 0,
  render;
let x = 0,
  y = 0,
  dx = 0,
  dy = 0;
const canvas = $("canvas");
function setup() {
  try {
    render = landscape(canvas, schedule);
  } catch (e) {
    console.warn(e);
    render = null;
  }
  schedule();
}
canvas.onwebglcontextlost = (e) => {
  e.preventDefault();
  render = null;
  schedule();
};
canvas.onwebglcontextrestored = setup;
function play(on) {
  playing = on;
  autoY = scrollY;
  if (on && scrollY >= document.documentElement.scrollHeight - innerHeight - 2)
    autoY = 0;
  $("#play").setAttribute("aria-pressed", String(on));
  $("#toggle").textContent = zh ? (on ? "暂停旅程" : "播放旅程") : (on ? "Pause journey" : "Play journey");
  schedule();
}
function stop() {
  if (playing) play(false);
}
$("#play").onclick = () => play(!playing);
$("#night").onclick = () => {
  night = !night;
  $("#night").setAttribute("aria-pressed", String(night));
  $("#night span").textContent = zh ? (night ? "日景" : "夜景") : (night ? "Daylight" : "After dark");
  schedule();
};
$("#index").onclick = () => {
  stop();
  modal.showModal();
};
$(".close").onclick = () => modal.close();
function go(i) {
  stop();
  modal.close();
  const n = (i + 4) % 4;
  history.replaceState(null, "", "#" + chapters[n][0]);
  scrollTo({
    top: anchors[n].offsetTop,
    behavior: reduced.matches ? "instant" : "smooth",
  });
}
document.querySelectorAll('a[href^="#"]').forEach(
  (link) =>
    (link.onclick = (e) => {
      e.preventDefault();
      go(chapters.findIndex((item) => "#" + item[0] === link.hash));
    }),
);
$("#next").onclick = () => go(current + 1);
$("#prev").onclick = () => go(current - 1);
addEventListener("keydown", (e) => {
  if (modal.open) return;
  if (e.key === "ArrowRight") go(current + 1);
  if (e.key === "ArrowLeft") go(current - 1);
  if (
    ["ArrowDown", "ArrowUp", "PageUp", "PageDown", "Home", "End", " "].includes(
      e.key,
    )
  )
    stop();
});
addEventListener("wheel", stop, { passive: true });
addEventListener(
  "touchstart",
  (e) => {
    if (!e.target.closest("button")) stop();
  },
  { passive: true },
);
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || reduced.matches) return;
  dx = e.clientX / innerWidth - 0.5;
  dy = e.clientY / innerHeight - 0.5;
});
function schedule() {
  if (!raf) raf = requestAnimationFrame(paint);
}
const mobile = matchMedia("(pointer: coarse), (max-width: 760px)");
let lastScroll = -1,
  lastRoute = -1;
function paint(now) {
  raf = 0;
  const scroll = scrollY;
  const moving = playing || scroll !== lastScroll;
  if (
    mobile.matches &&
    !reduced.matches &&
    now - prevTime < (moving ? 15 : 32)
  ) {
    schedule();
    return;
  }
  lastScroll = scroll;
  const stride = anchors[0].offsetHeight;
  const total = document.documentElement.scrollHeight - innerHeight;
  if (!stride || total <= 0 || document.hidden) return;
  const dt = Math.min((now - prevTime) / 1000, 0.15);
  prevTime = now;
  if (playing) {
    autoY += (dt * total) / 38;
    scrollTo({ top: autoY, behavior: "instant" });
    if (autoY >= total) play(false);
  }
  const raw = scrollY / stride,
    base = Math.min(3, Math.floor(Math.max(0, raw)));
  const local = clamp(raw - base),
    route = clamp(scrollY / total);
  const fade = base === 3 ? 0 : smooth((local - 0.6) / 0.4);
  const chapter = base + (fade >= 0.5 ? 1 : 0);
  const motion = !reduced.matches;
  if (motion) elapsed += dt;
  x += (dx - x) * 0.085;
  y += (dy - y) * 0.085;
  sky = motion
    ? sky + (Number(night) - sky) * Math.min(1, dt * 3.2)
    : Number(night);
  if (Math.abs(sky - Number(night)) < 0.002) sky = Number(night);
  const ok = render?.(
    base,
    motion ? local : 0,
    fade,
    elapsed,
    sky * (1 - smooth((local - 0.19) / 0.43)),
    motion ? x : 0,
    motion ? y : 0,
  );
  document.body.classList.toggle("rendered", !!ok);
  canvas.style.visibility = ok ? "visible" : "hidden";
  if (!ok) {
    $(".still").style.backgroundImage = "url(" + imageDir + chapter + ".webp)";
    $(".still").style.filter =
      night && chapter === 0
        ? "brightness(.48) saturate(1.8) hue-rotate(18deg)"
        : "brightness(.76)";
  }
  if (current !== chapter) {
    current = chapter;
    const [id, name, title, note] = chapters[current];
    $("#location").textContent = "0" + (current + 1) + "   /   " + name;
    $("h2").innerHTML = title;
    $(".entry p").textContent = note;
    $("#down").href = "#" + chapters[(current + 1) % 4][0];
    $("#down span").textContent =
      zh ? (current === 3 ? "回到起点" : "向下滚动") : (current === 3 ? "Back to start" : "Scroll to explore");
    $("#down b").textContent = current === 3 ? "↑" : "↓";
    $("#night").hidden = current !== 0;
    document.querySelectorAll("nav a,#track a").forEach((a) => {
      if (a.hash === "#" + id) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    });
    changeSound();
  }
  if (route !== lastRoute) {
    lastRoute = route;
    $(".intro").style.opacity = chapter ? 0 : 1 - smooth(local * 3);
    $(".entry").style.opacity = 1 - 4 * fade * (1 - fade);
    $(".entry").style.transform =
      "translateY(" +
      (motion ? (chapter === base ? -fade : 1 - fade) * 60 : 0) +
      "px)";
    const pos = path.getPointAtLength(route * lengthOfRoute);
    $("circle").setAttribute(
      "transform",
      "translate(" + (pos.x - 12) + " " + (pos.y - 80) + ")",
    );
    $("#traveled").style.strokeDashoffset = lengthOfRoute * (1 - route);
    const percent = (zh ? "路线 / " : "Route / ") + Math.round(route * 100) + "%";
    if ($("aside small").textContent !== percent)
      $("aside small").textContent = percent;
    entries.forEach((a, i) =>
      a.style.setProperty("--pct", clamp(i === 3 ? local / 0.1875 : raw - i)),
    );
  }
  $(".flock").style.opacity =
    chapter === 0 && motion ? (1 - fade) * (1 - sky) : 0;
  if (!chapter && motion && sky < 0.99)
    birds.forEach((bird, i) => {
      const phase = (elapsed * 0.043 + 0.23 + i * 0.008) % 1;
      const wing = 8 * Math.sin(elapsed * (4 + i * 0.19) + i);
      bird.style.transform =
        "translate(" +
        (phase * 132 - 15 + Math.sin(i * 57) * 4) +
        "vw," +
        (38 -
          10 * phase +
          Math.cos(i * 53) * 3 +
          Math.sin(elapsed * 0.6 + i) * 1.1) +
        "vh) scale(" +
        (innerWidth < 760 ? 0.42 : 0.68) * (1 + 0.35 * Math.cos(i)) +
        ")";
      bird.firstChild.setAttribute(
        "d",
        "M0 " +
          (9 - wing) +
          " Q8 5 15 9 Q22 5 30 " +
          (8 - wing) +
          " Q21 7 15 12 Q10 7 0 " +
          (9 - wing),
      );
    });
  if ((motion && !modal.open) || playing) schedule();
}
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", schedule);
modal.onclose = schedule;
reduced.onchange = schedule;
let ac, master, surf, filter, tones;
function setupSound() {
  ac = new AudioContext();
  master = ac.createGain();
  master.gain.value = 0;
  master.connect(ac.destination);
  const noise = ac.createBuffer(1, ac.sampleRate * 7, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const waves = ac.createBufferSource();
  filter = ac.createBiquadFilter();
  surf = ac.createGain();
  waves.buffer = noise;
  waves.loop = true;
  waves.connect(filter).connect(surf).connect(master);
  const swell = ac.createOscillator(),
    depth = ac.createGain();
  swell.frequency.value = 0.11;
  depth.gain.value = 140;
  swell.connect(depth).connect(filter.frequency);
  swell.start();
  waves.start();
  tones = [0, 1, 2, 3].map((i) => {
    const tone = ac.createOscillator(),
      level = ac.createGain();
    level.gain.value = 0.019 / (1 + i * 0.33);
    tone.connect(level).connect(master);
    tone.start();
    return tone;
  });
  changeSound();
}
function changeSound() {
  if (!ac) return;
  const time = ac.currentTime;
  filter.frequency.setTargetAtTime([410, 1380, 680, 260][current], time, 0.45);
  surf.gain.setTargetAtTime([0.18, 0.13, 0.105, 0.035][current], time, 0.6);
  const notes = [
    [110, 164.81, 220.2, 277.18],
    [98, 146.83, 220, 293.66],
    [82.41, 123.47, 196, 246.94],
    [110, 164.81, 329.63, 493.88],
  ];
  tones.forEach((tone, i) =>
    tone.frequency.setTargetAtTime(notes[current][i], time, 0.65),
  );
}
let timer;
$("#sound").onclick = async () => {
  const on = $("#sound").getAttribute("aria-pressed") === "false";
  if (!ac) setupSound();
  clearTimeout(timer);
  if (on) await ac.resume();
  master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.13);
  if (!on) timer = setTimeout(() => ac.suspend(), 650);
  $("#sound").setAttribute("aria-pressed", String(on));
  $("#sound span").textContent = zh ? (on ? "声音开" : "声音关") : (on ? "Sound on" : "Sound off");
};
document.onvisibilitychange = () => {
  if (document.hidden) {
    stop();
    if (ac) ac.suspend();
  } else {
    if (ac && $("#sound").getAttribute("aria-pressed") === "true") ac.resume();
    schedule();
  }
};
setup();
