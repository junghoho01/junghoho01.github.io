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
    if (moved && e.detail) {
      e.preventDefault();
      return;
    }
    if (i !== current) {
      e.preventDefault();
      show(i);
    }
  };
});
document.addEventListener("keydown", (e) => {
  if (scrollY > innerHeight * 0.65 || e.altKey || e.ctrlKey || e.metaKey)
    return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    show(current + (e.key === "ArrowRight" ? 1 : -1));
  }
});
deck.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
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
  } else if (!reduced.matches && e.pointerType === "mouse") {
    const y =
      (e.clientY - deck.getBoundingClientRect().top) / deck.offsetHeight - 0.5;
    deck.style.setProperty("--ry", (e.clientX / innerWidth - 0.5) * 14 + "deg");
    deck.style.setProperty("--rx", -y * 7 + "deg");
  }
};
function release(e) {
  if (!drag) return;
  const dx = e.clientX - drag.start;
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

// Let the mobile compositor follow scroll without measuring five sticky panels.
const mobile = matchMedia("(max-width: 760px), (pointer: coarse)");
let queued = false;
const clamp = (n) => Math.max(0, Math.min(1, n));
function paint() {
  queued = false;
  if (mobile.matches) return;
  const h = innerHeight;
  const progress = reduced.matches ? 0 : clamp(scrollY / h);
  const hero = $(".hero");
  hero.style.setProperty("--scroll", progress);
  deck.style.transform =
    "translateY(" + progress * 13 + "vh) scale(" + (1 + progress * 0.56) + ")";
  $(".intro").style.opacity = 1 - clamp(progress * 2.4);
  document.body.style.setProperty(
    "--spin",
    (reduced.matches ? 0 : scrollY * 0.19) + "deg",
  );
  projects.forEach((project, i) => {
    const incoming = reduced.matches
      ? 0
      : clamp(project.getBoundingClientRect().top / h);
    const leaving = reduced.matches
      ? 0
      : 1 -
        clamp((projects[i + 1] || $("#about")).getBoundingClientRect().top / h);
    const screens = project.querySelector(".screens");
    screens.style.transform =
      "translateY(" +
      (incoming * 18 - leaving * 12) +
      "vh) scale(" +
      (1 - 0.25 * incoming - 0.14 * leaving) +
      ") rotate(" +
      (i === 1 ? -1 : 1) * incoming * 14 +
      "deg)";
    screens.style.setProperty("--phone", incoming * 45 + "vh");
    project.querySelector(".text").style.transform =
      "translateY(" + (incoming * 8 - leaving * 9) + "vh)";
  });
}
function schedule() {
  if (!mobile.matches && !queued) {
    queued = true;
    requestAnimationFrame(paint);
  }
}
mobile.onchange = () => {
  if (mobile.matches) {
    document
      .querySelectorAll(".hero, .intro, .deck, .screens, .text")
      .forEach((el) => el.removeAttribute("style"));
  } else schedule();
};
addEventListener("scroll", schedule, { passive: true });
addEventListener("resize", schedule);
reduced.onchange = schedule;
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
