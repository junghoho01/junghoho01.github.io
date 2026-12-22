const zh = document.documentElement.lang === "zh-Hans";
const $ = (s) => document.querySelector(s);
const deck = $(".deck");
const slides = [...deck.querySelectorAll("a")];
const caption = $(".caption a");
const projects = [...document.querySelectorAll(".project")];
const names = slides.map((a) =>
  a.querySelector("img").alt.replace(/ (website|网站)$/, ""),
);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let current = 0,
  drag = null,
  moved = false;

function show(index) {
  current = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    const offset = ((i - current + slides.length + 2) % slides.length) - 2;
    slide.dataset.place = offset;
    slide.inert = Math.abs(offset) > 1;
    slide.setAttribute(
      "aria-label",
      (zh ? (offset ? "选择 " : "浏览 ") : (offset ? "Select " : "Explore ")) + names[i],
    );
  });
  caption.firstChild.textContent = names[current] + " ";
  caption.href = slides[current].hash;
}
show(0);
$(".caption button").onclick = () => show(current - 1);
$(".caption button:last-child").onclick = () => show(current + 1);
slides.forEach((slide, i) => {
  slide.ondragstart = (e) => e.preventDefault();
  slide.onclick = (e) => {
    if (!orbiting && moved && e.detail) {
      e.preventDefault();
      return;
    }
    if (!orbiting && i !== current) {
      e.preventDefault();
      show(i);
    }
  };
});
document.addEventListener("keydown", (e) => {
  if (orbiting || scrollY >= hero.offsetHeight || e.altKey || e.ctrlKey || e.metaKey)
    return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    show(current + (e.key === "ArrowRight" ? 1 : -1));
  }
});
deck.onpointerdown = (e) => {
  if (orbiting || !e.isPrimary || e.button !== 0) return;
  moved = false;
  drag = { start: e.clientX, id: e.pointerId };
};
deck.onpointermove = (e) => {
  if (drag && e.pointerId === drag.id) {
    const distance = e.clientX - drag.start;
    if (Math.abs(distance) > 7) {
      moved = true;
      deck.setPointerCapture(e.pointerId);
      deck.classList.add("drag");
      deck.style.translate =
        Math.sign(distance) * Math.min(105, Math.abs(distance) * 0.52) + "px 0";
    }
  } else if (!orbiting && !reduced.matches && e.pointerType === "mouse") {
    const y =
      (e.clientY - deck.getBoundingClientRect().top) / deck.offsetHeight - 0.5;
    deck.style.setProperty("--ry", (e.clientX / innerWidth - 0.5) * 14 + "deg");
    deck.style.setProperty("--rx", -y * 7 + "deg");
  }
};
function release(e) {
  if (!drag) return;
  const dx = (e.clientX ?? drag.start) - drag.start;
  if (e.type === "pointerup" && Math.abs(dx) > 35)
    show(current - Math.sign(dx));
  deck.style.translate = "";
  deck.classList.remove("drag");
  drag = null;
}
window.addEventListener("pointerup", release);
deck.onpointercancel = release;
deck.onpointerleave = () => {
  deck.style.removeProperty("--ry");
  deck.style.removeProperty("--rx");
};
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kuala_Lumpur",
  hour: "2-digit",
  minute: "2-digit",
});
function tick() {
  $("time").textContent = clock.format(new Date());
}
tick();
setInterval(tick, 15000);

// Artwork is built once. Only transforms and opacity change while scrolling.
const hero = $(".hero"), intro = $(".intro"), edge = $(".edge");
const orbit = $(".orbit"), track = $(".track"), seal = $(".seal svg"), burst = $(".burst");
const controls = $(".caption"), runway = $(".runway"), about = $("#about");
const footer = $("footer"), footerMark = $("footer img"), flourish = $(".flourish");
const narrow = matchMedia("(max-width: 760px), (max-aspect-ratio: 4/5)");
const portrait = matchMedia("(max-aspect-ratio: 1/1)");
const signature = $(".signature");
const letters = [...signature.textContent].map(char => {
  const span = document.createElement("span");
  span.textContent = char;
  return span;
});
signature.replaceChildren(...letters);
slides.forEach((slide, i) => {
  const phone = projects[i].querySelector(".screens img + img").cloneNode();
  phone.className = "portrait";
  phone.draggable = false;
  phone.alt = "";
  slide.append(phone);
});
const clamp = (n) => Math.max(0, Math.min(1, n));
function ramp(value, start, end) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}
for (let i = 0; i < 6; i++) {
  const bar = document.createElement("i");
  bar.style.setProperty("--angle", i * 30 + "deg");
  burst.append(bar);
}

// Contour lines, a rose, a torus, a watch dial and an architectural vault.
function illustration(id) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-500 -500 1000 1000");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("drawing");
  const repeat = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join("");
  switch (id) {
    case "nord":
      svg.innerHTML = repeat(36, i =>
        `<path transform="translate(0 ${i*15-260}) rotate(${i*.35-7})"
          d="M-430 150C-200 120 -425 -190 -97 -100S90 175 265 -37S600 -155 700 -270"/>`);
      break;
    case "orea":
      svg.innerHTML = repeat(32, i =>
        `<ellipse rx="182" ry="315" cy="-92" transform="rotate(${i*11.25})"/>`);
      break;
    case "axial":
      svg.innerHTML = repeat(48, i =>
        `<ellipse rx="111" ry="178" cy="-233" transform="rotate(${i*7.5}) rotate(${i*7.5} 0 -233)"/>`);
      break;
    case "tempo":
      svg.innerHTML = '<circle r="352"/><circle r="360"/><circle r="401"/>' +
        repeat(180, i => `<path d="M0 -396V${i%15 ? i%3 ? -390 : -383 : -365}" stroke-width="${i%15 ? 1 : 4}" transform="rotate(${i*2})"/>`);
      break;
    case "riff":
      svg.innerHTML = repeat(23, i => `<circle r="${110 + 14*i}"/>`);
      break;
    case "ruang":
      svg.innerHTML = repeat(25, i =>
        `<path transform="translate(${i*5} ${i*2}) scale(${1-i*.027})" d="M-410 500V-12a410 410 0 0 1 820 0V500"/>`);
  }
  return svg;
}
const panels = projects.map((project) => {
  const drawing = illustration(project.id);
  project.prepend(drawing);
  return { project, drawing, text: project.querySelector(".text"), screens: project.querySelector(".screens") };
});

let stage, queued = false, measuring = true, orbiting = false;
function measure() {
  measuring = false;
  const height = hero.offsetHeight;
  runway.style.setProperty("--hero-height", height + "px");
  document.body.classList.toggle("directed", !reduced.matches);
  const h = orbit.offsetHeight || innerHeight;
  const w = hero.clientWidth;
  stage = {
    w, h, start: height - h, distance: runway.offsetHeight - height,
    dx: track.offsetWidth / 2, dy: track.offsetHeight / 2,
    shift: height - h / 2 - deck.offsetTop - deck.offsetHeight / 2,
    width: slides[0].offsetWidth, small: narrow.matches,
    work: runway.offsetHeight, end: about.offsetTop, footerY: footer.offsetTop, footerHeight: footer.offsetHeight,
  };
  let top = stage.work;
  for (const panel of panels) {
    panel.incoming = undefined;
    panel.top = top;
    panel.height = panel.project.offsetHeight;
    top += panel.height;
    panel.project.style.setProperty("--panel-height", panel.height + "px");
  }
}
function setOrbit(active) {
  if (orbiting === active) return;
  orbiting = active;
  hero.classList.toggle("orbiting", active);
  if (active) {
    hero.classList.add("has-scrolled");
    if (drag) release({ type: "pointercancel" });
    slides.forEach((a, i) => {
      a.inert = false;
      a.setAttribute("aria-label", (zh ? "浏览 " : "Explore ") + names[i]);
    });
  } else {
    slides.forEach(a => a.removeAttribute("style"));
    show(current);
  }
}
function gallery(p) {
  const { w, h, dx, dy, shift, width, small } = stage;
  const enter = ramp(p, .075, .42);
  const exit = ramp(p, .78, 1.12);
  const turn = ramp(p, .22, 1.1);
  const fade = 1 - ramp(p, .01, .2);
  setOrbit(p > .075);
  deck.inert = p > 1.06;
  controls.inert = edge.inert = orbiting;
  intro.style.opacity = controls.style.opacity = edge.style.opacity = fade;
  intro.style.transform = `translateY(${(fade-1)*h*.13}px)`;
  orbit.style.opacity = ramp(p, .16, .41);
  track.style.opacity = 1 - exit;
  seal.style.opacity = 1 - ramp(p, .76, .91);
  seal.style.transform = `rotate(${-175*turn}deg)`;
  // Replace the enlarged spokes with a solid fill once they cover the viewport.
  const zoom = ramp(p, .8, 1.42);
  const solid = p >= 1.31;
  orbit.style.background = solid ? "var(--accent)" : "";
  burst.style.visibility = solid ? "hidden" : "";
  burst.style.transform = `rotate(${220 * turn + 135 * zoom}deg) scale(${.4 + enter*.6 + zoom*24})`;
  const sign = ramp(p, .93, 1.17);
  signature.style.opacity = sign;
  const cover = clamp((p-1)*stage.distance/h);
  signature.style.transform = `translateY(${cover*h*.5}px) scale(${(.44 + sign*.56) * (1 - cover*cover)})`;
  letters.forEach((span, i) => {
    const lift = 1 - ramp(p, .91+i*.017, 1.1+i*.017);
    span.style.transform = `translateY(${lift*45}%) rotate(${lift*8}deg)`;
  });
  if (!orbiting || deck.inert) return;

  const scale = portrait.matches
    ? Math.min(w * .59, h * .33) / width
    : Math.min(w * .235, h * .34) / width;
  const flip = ramp(p, .16, .37);
  deck.classList.toggle("turned", flip >= .5);
  deck.style.setProperty("--flip", flip*180 + "deg");
  slides.forEach(a => {
    const pos = Number(a.dataset.place);
    const dir = Math.sign(pos);
    const far = Math.abs(pos) > 1;
    const angle = pos * 2 * Math.PI / slides.length + turn * Math.PI * 1.23 - Math.PI * .37;
    const radius = enter * (1 + exit * 1.7);
    const startX = pos * width * (small ? 1.01 : 1.02);
    const x = startX * (1-enter) + Math.sin(angle) * dx * radius;
    const y = shift * enter + Math.cos(angle) * dy * radius;
    const tilt = dir * (small ? 7 : 5) * (1-enter) + Math.sin(angle) * enter * 14;
    const yaw = dir * (small ? -31 : -29) * (1-enter) + Math.sin(angle) * enter * 16;
    const initial = pos ? (small ? .95 : .91) : 1;
    const size = initial * (1-enter) + scale * enter * (1 + .08 * Math.cos(angle) + exit);
    a.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y}px,0) rotateY(${yaw}deg) rotateZ(${tilt}deg) scale(${size})`;
    a.style.opacity = (far ? ramp(p, .14, .35) : 1) * (1 - ramp(p,.92,1.09));
  });
}
function paint() {
  queued = false;
  if (measuring) measure();
  const { h, start, distance, work, end, small } = stage;
  const scroll = scrollY;
  const still = reduced.matches;
  const p = still || !distance ? 0 : Math.max(0, (scroll - start) / distance);
  if (scroll <= work || still) gallery(p);
  for (const panel of panels) {
    const { top, height, screens, text, drawing } = panel;
    const incoming = still ? 0 : clamp((top - scroll) / h);
    const leaving = still ? 0 : clamp((scroll + h - top - height) / h);
    const direction = panel.project.id === "axial" ? -1 : 1;
    if (panel.incoming === incoming && panel.leaving === leaving) continue;
    panel.incoming = incoming;
    panel.leaving = leaving;
    const offset = incoming - leaving;
    screens.style.transform = `translateY(${offset * h * (small ? .07 : .14)}px) scale(${1 - .21 * incoming - .1 * leaving}) rotate(${direction * incoming * 10}deg)`;
    screens.style.setProperty("--phone", incoming * h * (small ? .18 : .36) + "px");
    text.style.transform = `translateY(${offset*h*.08}px)`;
    drawing.style.rotate = direction * offset * (panel.project.id === "ruang" ? 6 : 35) + "deg";
  }
  if (scroll < h) $(".logo img").style.transform = `rotate(${still ? 0 : scroll*.27}deg)`;
  if (scroll + h >= end || still) {
    const reveal = (scroll + innerHeight - stage.footerY) / stage.footerHeight;
    const finish = still ? 1 : ramp(reveal, 0, .65);
    footerMark.style.transform = `rotate(${finish * 270}deg) scale(${1 + 1.4*(1-finish)})`;
    flourish.style.strokeDashoffset = still ? 0 : 1 - ramp(reveal, .49, .97);
  }
}
function schedule() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(paint);
}
function resize() {
  measuring = true;
  schedule();
}
const observer = new ResizeObserver(resize);
[hero, ...projects, about, footer].forEach(el => observer.observe(el));
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", resize);
reduced.onchange = resize;
paint();

const modal = $("dialog");
const player = $("iframe");
const devices = [...document.querySelectorAll(".devices button")];
function setDevice(phone) {
  player.classList.toggle("phone", phone);
  devices.forEach((button, i) =>
    button.setAttribute("aria-pressed", String(Boolean(i) === phone)),
  );
}
devices.forEach((button, i) => (button.onclick = () => setDevice(i === 1)));
projects.forEach((project, i) => {
  const preview = project.querySelector(".screens");
  preview.setAttribute("aria-label", (zh ? "预览 " : "Preview ") + names[i]);
  preview.onclick = () => {
    const url = project.querySelector(".launch").href;
    setDevice(false);
    $(".toolbar strong").textContent = names[i];
    $(".toolbar a").href = url;
    player.title = names[i] + (zh ? " 网站预览" : " live website");
    player.src = url;
    modal.showModal();
    $(".close").focus();
  };
});
$(".close").onclick = () => modal.close();
modal.onclose = () => {
  if (!modal.open) player.removeAttribute("src");
};
player.addEventListener("load", () => {
  // Follow language changes inside a live preview.
  const url = player.contentDocument?.URL;
  if (modal.open && url?.startsWith(location.origin + "/")) {
    $(".toolbar a").href = url;
  }
});
