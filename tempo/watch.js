const zh = document.documentElement.lang === "zh-Hans";
const $ = (s) => document.querySelector(s);
for (let i = 0; i < 60; i++) {
  const tag = i % 5 ? "i" : "b";
  const a = ' style="--a:' + i * 6 + 'deg"';
  $(".marks").insertAdjacentHTML(
    "beforeend",
    "<" +
      tag +
      a +
      "></" +
      tag +
      ">" +
      (i % 5 || i === 15 ? "" : "<span" + a + ">" + (i / 5 || 12) + "</span>"),
  );
}
for (const [x, y, r] of [
  [15, 15, 40],
  [54, 41, 36],
  [14, 57, 30],
  [59, 15, 23],
  [40, 53, 14],
]) {
  $(".engine").insertAdjacentHTML(
    "beforeend",
    '<div class="gear" style="inset:' +
      y +
      "% auto auto " +
      x +
      "%;width:" +
      r +
      "%;height:" +
      r +
      '%;--speed:' + (12 + r / 3) + 's;--direction:' + (x % 2 ? 'reverse' : 'normal') + '"></div>',
  );
}
const buttons = document.querySelectorAll(".swatches button");
buttons.forEach(
  (b) =>
    (b.onclick = () => {
      buttons.forEach((a) => a.setAttribute("aria-pressed", String(a === b)));
      document.body.style.setProperty(
        "--band",
        getComputedStyle(b).backgroundColor,
      );
      $(".swatches small").textContent = b.ariaLabel;
    }),
);
$("#light").onclick = (e) =>
  e.target.setAttribute(
    "aria-pressed",
    String(document.body.classList.toggle("night")),
  );
// The sound is opt-in and only plays while the watch is visible.
let audio, sound = false, lastSecond = -1;
const soundButton = $("#sound");
soundButton.onclick = async () => {
  sound = !sound;
  if (sound) {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
    } catch { sound = false; }
  }
  soundButton.setAttribute("aria-pressed", String(sound));
  soundButton.textContent = zh ? (sound ? "声音开" : "声音关") : (sound ? "Sound on" : "Sound off");
};
function clickTick() {
  if (!sound || !audio || document.hidden || $("main").getBoundingClientRect().bottom < 0) return;
  const oscillator = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(1650, now);
  oscillator.frequency.exponentialRampToValueAtTime(700, now + .018);
  gain.gain.setValueAtTime(.025, now);
  gain.gain.exponentialRampToValueAtTime(.0001, now + .022);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now); oscillator.stop(now + .025);
}
let format;
function zone(timeZone) {
  format = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    second: "2-digit",
  });
  tick();
}
const hands = document.querySelectorAll(".hands b");
function tick() {
  const values = Object.fromEntries(
    format.formatToParts(new Date()).map((v) => [v.type, v.value]),
  );
  const { day, hour, minute, second } = values;
  if (second !== lastSecond) { lastSecond = second; clickTick(); }
  $("time").textContent = day;
  $("output").textContent = [hour, minute, second].join(":");
  const min = +minute + second / 60;
  [hour * 30 + min * 0.5, min * 6, second * 6].forEach(
    (a, i) => (hands[i].style.transform = "rotate(" + a + "deg)"),
  );
}
zone();
setInterval(tick, 500);
document.querySelectorAll(".cities button").forEach(
  (b) =>
    (b.onclick = () => {
      zone(b.dataset.zone);
      $(".rail small").firstChild.textContent = b.textContent + " ";
      $(".hero small").lastChild.textContent = " " + b.textContent + " / T–01";
      location.hash = "start";
    }),
);
const parts = zh ? [
  ["机芯", "手腕摆动时，自动陀随之转动，为发条上链。表盘下的齿轮组将动力传至指针。"],
  ["表盘", "大号数字搭配宽指针，读时一目了然。开启夜光，在暗处也能看清刻度。"],
  ["表镜", "抛光精钢表圈环绕蓝宝石水晶表镜。平整的镜面让反光集中在边缘。"],
] : [
  [
    "Movement",
    "A rotor winds the mainspring as the wrist moves. Below the dial, a train of gears carries that energy to the hands.",
  ],
  [
    "Dial",
    "Oversized numerals and broad hands keep the time legible. Switch on Lume to see the markings after dark.",
  ],
  [
    "Crystal",
    "A polished steel bezel frames the sapphire crystal. The flat surface keeps reflections at the edges.",
  ],
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x) => Math.max(0, Math.min(1, x));
const layers = [".case", ".dial", ".hands", ".bezel", ".crystal"].map($);
let previous = -1, lastOpen = -1, pending = false;
function paint() {
  const stageHeight = $(".stage").offsetHeight;
  const distance = $("main").offsetHeight - stageHeight;
  if (!stageHeight || distance <= 0) return;
  const p = clamp(scrollY / distance);
  const mobile = innerWidth <= 800;
  const open = reduced.matches ? +(p > 0.16) : clamp((p - 0.04) * 4);
  const idx = Math.max(0, Math.min(2, Math.floor((p - 0.24) * 4)));
  if (open === lastOpen && idx === previous) return;
  lastOpen = open;
  const gap = $(".watch").offsetWidth * open;
  if (idx !== previous) {
    $(".spec small").textContent = "0" + (idx + 1) + (zh ? " / 03 — 腕表构造" : " / 03 — Anatomy");
    $(".spec h3").textContent = parts[idx][0];
    $(".spec p").textContent = parts[idx][1];
    previous = idx;
  }
  $(".hero").style.opacity = 1 - clamp(open * 2);
  $(".hero").inert = open > 0.5;
  $(".spec").style.opacity = clamp(open * 2 - 1);
  const w = $(".watch");
  const tilt = open * (56 + idx * 4);
  w.style.transform =
    "scale(" +
    (1 - open * (mobile ? 0.44 : 0.36)) +
    ") rotateZ(" +
    (15 - open * 28) +
    "deg) rotateY(" +
    (mobile ? 0 : tilt) +
    "deg)";

  layers.forEach((el, i) => {
    // Project layer separation onto the screen to avoid flattened 3D groups
    // in WebKit when the luminous dial uses filters.
    const depth = gap * [-0.78, -0.17, 0.08, 0.46, 0.78][i];
    const angle = tilt * Math.PI / 180;
    el.style.transform = mobile
      ? "translateX(" + depth * Math.sin(angle) + "px) scaleX(" + Math.cos(angle) + ")"
      : "translateZ(" + depth + "px)";
    el.style.opacity = open === 1 && [0, 1, 1, 2, 2][i] !== idx ? 0.68 : 1;
  });
  for (const el of document.querySelectorAll(".band,.lugs,.crown"))
    el.style.opacity = 1 - open;
}
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => { pending = false; paint(); });
}
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", () => { lastOpen = -1; schedule(); });
new ResizeObserver(schedule).observe($("main"));
reduced.onchange = paint;
paint();
