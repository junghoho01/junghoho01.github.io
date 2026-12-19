const $ = (s) => document.querySelector(s);
const chapters = [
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
chapters.forEach(([id, name, title, copy], i) => {
  $("#scenes").insertAdjacentHTML(
    "beforeend",
    '<section id="' +
      id +
      '"><div class="frame"><img alt="" src="' +
      (i + 1) +
      '.webp"><div class="copy"><small>0' +
      (i + 1) +
      " / " +
      name +
      "</small><h3>" +
      title +
      "</h3><p>" +
      copy +
      '</p><a href="#' +
      (chapters[i + 1]?.[0] || "start") +
      '">' +
      (i === 2 ? "Return to the beginning ↑" : "Next chapter ↓") +
      "</a></div></div></section>",
  );
  $("nav").insertAdjacentHTML(
    "beforeend",
    '<a href="#' + id + '">0' + (i + 1) + " &nbsp; " + name + "</a>",
  );
});
$("#index").onclick = () => $("dialog").showModal();
$(".close").onclick = $("nav").onclick = () => $("dialog").close();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const path = $("#path"),
  len = path.getTotalLength();
$("use").style.strokeDasharray = len;
$("use").style.stroke = "inherit";
const clamp = (x) => Math.max(0, Math.min(1, x));
let pending = false;
function paint() {
  pending = false;
  const h = $(".cover").offsetHeight;
  if (!h || document.documentElement.scrollHeight <= innerHeight) return;
  const ratio = clamp(
    scrollY / (document.documentElement.scrollHeight - innerHeight),
  );
  const point = path.getPointAtLength(len * ratio);
  $("circle").setAttribute(
    "transform",
    "translate(" + (point.x - 12) + " " + (point.y - 80) + ")",
  );
  $("use").style.strokeDashoffset = len * (1 - ratio);
  $("aside small").textContent =
    ratio === 0 ? "Scroll to travel" : Math.round(ratio * 100) + "% / Route";
  const t = reduced.matches ? 0 : clamp(scrollY / h);
  $("h1").style.transform = "translateY(" + t * 70 + "%)";
  $(".image").style.transform = "scale(" + (1 + t * 0.32) + ")";
  $(".subtitle").style.opacity = 1 - 3 * t;
  document.querySelectorAll("#scenes section").forEach((section) => {
    const y = section.getBoundingClientRect().top / h;
    const p = reduced.matches ? 0 : clamp((1 - y) / 1.6);
    const frame = section.firstChild;
    frame.firstChild.style.transform =
      "scale(" + (1.18 - p * 0.18) + ") translateY(" + (p - 1) * 6 + "%)";
    frame.lastChild.style.transform =
      "translateY(" + Math.max(0, y) * 28 + "vh)";
    frame.lastChild.style.opacity = reduced.matches ? 1 : clamp(1.4 - 2 * y);
  });
}
function schedule() {
  if (!pending) requestAnimationFrame(paint);
  pending = true;
}
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", schedule);
reduced.onchange = schedule;
paint();
let audio;
function shore() {
  const ac = new AudioContext();
  const noise = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const waves = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    gain = ac.createGain();
  waves.buffer = noise;
  waves.loop = true;
  filter.frequency.value = 540;
  gain.gain.value = 0.11;
  waves.connect(filter).connect(gain).connect(ac.destination);
  const swell = ac.createOscillator(),
    depth = ac.createGain();
  swell.frequency.value = 0.105;
  depth.gain.value = 360;
  swell.connect(depth).connect(filter.frequency);
  swell.start();
  waves.start();
  for (const f of [110, 164.81, 220.3, 277.18]) {
    const tone = ac.createOscillator(),
      level = ac.createGain();
    tone.frequency.value = f;
    level.gain.value = 0.013;
    tone.connect(level).connect(ac.destination);
    tone.start();
  }
  return ac;
}
$("#sound").onclick = async (e) => {
  const button = e.currentTarget,
    on = button.getAttribute("aria-pressed") === "false";
  audio ??= shore();
  await (on ? audio.resume() : audio.suspend());
  button.setAttribute("aria-pressed", String(on));
  button.lastChild.textContent = on ? " Sound on" : " Sound off";
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden && $("#sound").getAttribute("aria-pressed") === "true")
    $("#sound").click();
});
