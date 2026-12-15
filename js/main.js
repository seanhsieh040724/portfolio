const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const state = {
  lang: localStorage.getItem("portfolio-lang") || "zh",
  index: 0,
  timer: 0,
};

const heroFocus = {
  aura: "center 20%",
  snapbox: "center 22%",
  octa: "center 16%",
  blossom: "center 40%",
  mezzanine: "center 46%",
  yebadi: "center",
  aceris: "center",
};

function t(entry) {
  if (!entry) return "";
  return entry[state.lang] || entry.zh;
}

function applyStaticLang() {
  document.documentElement.lang = state.lang === "zh" ? "zh-Hant" : "en";
  document.querySelectorAll("[data-zh]").forEach((node) => {
    node.textContent = node.dataset[state.lang] || node.dataset.zh;
  });
  document.querySelectorAll("[data-lang]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.lang === state.lang));
  });
  document.title = "PRODUCT & UIUX DESIGN";
}

function cover(project) {
  if (project.hero) return project.hero;
  return sheet(project);
}

function sheet(project) {
  if (project.images && project.images.length) return project.images[0];
  return project.sections[0].images[0];
}

function boardMarkup(images, title, layout) {
  const kind = layout === "pair" || layout === "screens" ? ` ${layout}` : "";
  const cards = images
    .map((src) => `<img src="${src}" alt="${title}" loading="lazy" />`)
    .join("");
  return `<div class="boards${kind}">${cards}</div>`;
}

let heroBuilt = false;

function renderHero() {
  if (!heroBuilt) {
    const slides = window.PROJECTS.map((project) => {
      const position = heroFocus[project.id] || "center 30%";
      return `<div class="slide"><img src="${cover(project)}" alt="${project.title}" style="object-position:${position}" /></div>`;
    }).join("");
    document.getElementById("hero-frame").innerHTML = `<div class="hero-track">${slides}</div>`;
    heroBuilt = true;
  }
  showSlide(state.index);
}

function showSlide(index) {
  const total = window.PROJECTS.length;
  state.index = (index + total) % total;
  document.querySelectorAll("#hero-frame .slide").forEach((slide, i) => {
    slide.classList.toggle("is-on", i === state.index);
  });
  document.getElementById("hero-dots").innerHTML = window.PROJECTS.map((project, i) => {
    const current = i === state.index ? ' aria-current="true"' : "";
    return `<button type="button" data-dot="${i}" aria-label="${project.title}"${current}></button>`;
  }).join("");
}

function go(step) {
  showSlide(state.index + step);
}

function armAutoplay() {
  window.clearInterval(state.timer);
  if (reduced) return;
  state.timer = window.setInterval(() => go(1), 6500);
}

document.querySelector(".hero").addEventListener("click", (event) => {
  const arrow = event.target.closest("[data-dir]");
  if (arrow) {
    go(Number(arrow.dataset.dir));
    armAutoplay();
    return;
  }
  const dot = event.target.closest("[data-dot]");
  if (dot) {
    showSlide(Number(dot.dataset.dot));
    armAutoplay();
  }
});

document.getElementById("hero-frame").addEventListener("click", () => {
  const project = window.PROJECTS[state.index];
  document.getElementById(`case-${project.id}`)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
});

function renderCases() {
  document.getElementById("cases").innerHTML = window.PROJECTS.map((project, index) => {
    const lead = sheet(project);
    const screens = project.layout === "screens";
    const extra = project.sections
      ? project.sections
          .map((section) => {
            const images = section.images.filter((src) => src !== lead);
            if (!images.length) return "";
            const layout = section.layout === "pair" || section.title.zh === "載具模型" ? "pair" : "";
            return `
            <div class="block">
              <h4>${t(section.title)}</h4>
              ${boardMarkup(images, project.title, layout)}
            </div>`;
          })
          .join("")
      : screens
        ? ""
        : boardMarkup(project.images.slice(1), project.title, "");
    return `
      <article class="case reveal" id="case-${project.id}">
        <div class="case-copy">
          <p class="meta">${String(index + 1).padStart(2, "0")} — ${t(project.group)}</p>
          <h3>${project.title}</h3>
          <p class="sub">${t(project.subtitle)}</p>
          <p class="summary">${t(project.summary)}</p>
        </div>
        <div class="case-visual">
          ${screens ? boardMarkup(project.images, project.title, "screens") : `${project.sections && project.hero ? `<img src="${project.hero}" alt="${project.title}" />` : ""}<img src="${lead}" alt="${project.title}" />`}
          ${project.sections || screens || !project.images || project.images.length < 2 ? "" : extra}
        </div>
        ${project.sections ? `<div class="case-more">${extra}</div>` : ""}
      </article>`;
  }).join("");
  watchReveals();
}

let observer;
function watchReveals() {
  if (observer) observer.disconnect();
  const nodes = document.querySelectorAll(".reveal");
  if (reduced) {
    nodes.forEach((node) => node.classList.add("show"));
    return;
  }
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("show");
      });
    },
    { threshold: 0.12 }
  );
  nodes.forEach((node) => observer.observe(node));
}

document.querySelectorAll("[data-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    state.lang = button.dataset.lang;
    localStorage.setItem("portfolio-lang", state.lang);
    applyStaticLang();
    showSlide(state.index);
    renderCases();
  });
});

function onScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const progress = max > 0 ? window.scrollY / max : 0;
  document.querySelector(".progress").style.transform = `scaleX(${progress})`;
}

window.addEventListener("scroll", onScroll, { passive: true });

applyStaticLang();
renderHero();
renderCases();
armAutoplay();
onScroll();
