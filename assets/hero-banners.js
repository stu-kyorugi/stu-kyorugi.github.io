/* Shared animated hero banner controller for all public STU Landslagsledning pages.
 * Variants:
 *   - 10% U21 2026        (11 athletes, overlapping discreet name/weight fade, Emma last)
 *   - 10% Junior-VM 2026  (14 athletes, overlapping discreet name/weight fade, Emma last)
 *   - 40% Original        (4 slides – tjej går in på mattan)
 *   - 40% Fight           (5 helmeted kyorugi sequences)
 * Supports ?hero=u21 | ?hero=jvm | ?hero=orig | ?hero=fight override.
 */
(function () {
  const U21_ATHLETES = [
    { num: "01", name: "Emilia Pettersen", wt: "-57 kg" },
    { num: "02", name: "Emilia Millberg", wt: "-57 kg" },
    { num: "03", name: "Eva-Maria Kanalga", wt: "-49 kg" },
    { num: "04", name: "Markus Ribbestad", wt: "-68 kg" },
    { num: "05", name: "Marija Ahlbin", wt: "-67 kg" },
    { num: "06", name: "Kevin Brink", wt: "+87 kg" },
    { num: "07", name: "Felicia Billqvist", wt: "-49 kg" },
    { num: "08", name: "Mussa Marwan", wt: "-54 kg" },
    { num: "10", name: "Oscar Larsson", wt: "-68 kg" },
    { num: "11", name: "Jakob Ayoub", wt: "-63 kg" },
    { num: "09", name: "Emma Kelc Hansson", wt: "-49 kg" }
  ];

  const JVM_ATHLETES = [
    { num: "01", name: "Diego Åberg", wt: "-73 kg" },
    { num: "02", name: "Kevin Johansson", wt: "-55 kg" },
    { num: "03", name: "Victor Settvik", wt: "-63 kg" },
    { num: "04", name: "Emilia Millberg", wt: "-63 kg" },
    { num: "05", name: "Sami Jarrar", wt: "-45 kg" },
    { num: "06", name: "Annie Hägg", wt: "+68 kg" },
    { num: "07", name: "Diana Hajjari", wt: "-49 kg" },
    { num: "09", name: "Marija Ahlbin", wt: "-68 kg" },
    { num: "10", name: "Jakob Ayoub", wt: "-59 kg" },
    { num: "11", name: "Fabiola Danielsson", wt: "-52 kg" },
    { num: "12", name: "Sigrid Johnsson", wt: "-42 kg" },
    { num: "13", name: "Zack Clint", wt: "-51 kg" },
    { num: "14", name: "Oscar Larsson", wt: "-68 kg" },
    { num: "08", name: "Emma Kelc Hansson", wt: "-46 kg" }
  ];

  function buildPortraitSlides(prefix, list) {
    return list.map(function (a, i) {
      const isLast = i === list.length - 1;
      const delay = i * 3.2;
      const dur = isLast ? "5.4" : "4.4";
      const kf = isLast ? "stuPortraitLast" : (i % 2 === 0 ? "stuPortraitA" : "stuPortraitB");
      const capDelay = (delay + 0.35).toFixed(2);
      const capDur = isLast ? "4.8" : "4.0";
      return {
        img: "/assets/hero-" + prefix + "-" + a.num + ".jpg?v=1",
        pos: "74% 18%",
        anim: kf + " " + dur + "s ease-in-out " + delay.toFixed(1) + "s forwards",
        capAnim: "stuAthleteCap " + capDur + "s ease-in-out " + capDelay + "s forwards",
        name: a.name,
        wt: a.wt
      };
    });
  }

  const HERO_VARIANTS = {
    orig: {
      restOpacity: "0.16",
      slides: [
        { img: "/assets/hero-orig-1.jpg?v=1", pos: "74% 55%", anim: "stuOrig1 3.6s ease-in-out 0.0s forwards" },
        { img: "/assets/hero-orig-2.jpg?v=1", pos: "74% 52%", anim: "stuOrig2 3.8s ease-in-out 2.8s forwards" },
        { img: "/assets/hero-orig-3.jpg?v=1", pos: "74% 55%", anim: "stuOrig3 4.0s ease-in-out 5.8s forwards" },
        { img: "/assets/hero-orig-4.jpg?v=1", pos: "74% 48%", anim: "stuOrig4 6.2s ease-in-out 9.0s forwards" }
      ]
    },
    fight: {
      restOpacity: "0.25",
      slides: [
        { img: "/assets/hero-seq-1.jpg?v=3", pos: "72% 36%", anim: "stuFight1 3.6s ease-in-out 0.0s forwards" },
        { img: "/assets/hero-seq-2.jpg?v=3", pos: "74% 38%", anim: "stuFight2 3.7s ease-in-out 2.8s forwards" },
        { img: "/assets/hero-seq-3.jpg?v=3", pos: "72% 36%", anim: "stuFight3 3.7s ease-in-out 5.7s forwards" },
        { img: "/assets/hero-seq-4.jpg?v=3", pos: "74% 38%", anim: "stuFight4 3.8s ease-in-out 8.6s forwards" },
        { img: "/assets/hero-seq-5.jpg?v=3", pos: "74% 34%", anim: "stuFight5 5.0s ease-in-out 11.6s forwards" }
      ]
    },
    u21: {
      restOpacity: "0.25",
      label: "U21 2026",
      slides: buildPortraitSlides("u21", U21_ATHLETES)
    },
    jvm: {
      restOpacity: "0.25",
      label: "Junior-VM 2026",
      slides: buildPortraitSlides("jvm", JVM_ATHLETES)
    }
  };

  function pickHeroVariant() {
    const params = new URLSearchParams(window.location.search);
    const forced = params.get("hero");
    if (forced && HERO_VARIANTS[forced]) return forced;
    const r = Math.random();
    if (r < 0.10) return "u21";   // 10%
    if (r < 0.20) return "jvm";   // 10%
    if (r < 0.60) return "orig";  // 40% (half of remaining 80%)
    return "fight";               // 40% (half of remaining 80%)
  }

  function ensureHeroChrome(header) {
    let heroSeq = header.querySelector(".hero-seq");
    if (!heroSeq) {
      heroSeq = document.createElement("div");
      heroSeq.className = "hero-seq";
      heroSeq.setAttribute("aria-hidden", "true");
      header.insertBefore(heroSeq, header.firstChild);
    }

    let scrim = header.querySelector(".hero-scrim");
    if (!scrim) {
      scrim = document.createElement("div");
      scrim.className = "hero-scrim";
      scrim.setAttribute("aria-hidden", "true");
      heroSeq.insertAdjacentElement("afterend", scrim);
    }

    let meta = header.querySelector(".hero-meta");
    if (!meta) {
      meta = document.createElement("div");
      meta.className = "hero-meta";
      meta.setAttribute("aria-hidden", "true");
      meta.innerHTML = '<div class="hero-athlete"></div><div class="hero-u21-label"></div>';
      header.appendChild(meta);
    }

    let replay = header.querySelector(".hero-replay");
    if (!replay) {
      replay = document.createElement("button");
      replay.type = "button";
      replay.className = "hero-replay";
      replay.setAttribute("aria-label", "Spela om");
      replay.title = "Spela om introduktionssekvensen";
      replay.innerHTML = "&#8635;";
      header.appendChild(replay);
    }

    return {
      heroSeq: heroSeq,
      heroMeta: meta,
      heroAthlete: meta.querySelector(".hero-athlete"),
      heroLabel: meta.querySelector(".hero-u21-label"),
      heroReplay: replay
    };
  }

  function ensureUnionTopbar(header) {
    if (document.querySelector(".stu-union-topbar")) return;
    const bar = document.createElement("div");
    bar.className = "stu-union-topbar";
    bar.innerHTML =
      '<div class="stu-union-topbar-inner">' +
        '<a href="https://www.svenskataekwondounionen.se/" target="_blank" rel="noopener">' +
          '&larr; svenskataekwondounionen.se' +
        '</a>' +
      '</div>';
    header.parentNode.insertBefore(bar, header);
  }

  function init() {
    const header = document.querySelector("header.hero") || document.querySelector("header");
    if (!header) return;
    header.classList.add("hero");
    ensureUnionTopbar(header);

    const path = window.location.pathname;
    const isHome = path === "/" || path === "/index.html";
    if (!isHome) header.classList.add("hero-subpage");

    const els = ensureHeroChrome(header);
    const activeKey = pickHeroVariant();
    const cfg = HERO_VARIANTS[activeKey] || HERO_VARIANTS.fight;

    els.heroSeq.innerHTML = "";
    if (els.heroAthlete) els.heroAthlete.innerHTML = "";
    els.heroSeq.style.setProperty("--rest-opacity", cfg.restOpacity);

    if (els.heroMeta && els.heroLabel) {
      if (cfg.label) {
        els.heroLabel.textContent = cfg.label;
        els.heroMeta.classList.add("show");
      } else {
        els.heroMeta.classList.remove("show");
      }
    }

    cfg.slides.forEach(function (s, idx) {
      const slide = document.createElement("div");
      slide.className = "hero-slide" + (idx === cfg.slides.length - 1 ? " is-last" : "");
      slide.style.backgroundImage = 'url("' + s.img + '")';
      slide.style.backgroundPosition = s.pos;
      slide.dataset.anim = s.anim;
      slide.style.animation = s.anim;
      els.heroSeq.appendChild(slide);

      if (els.heroAthlete && s.name && s.capAnim) {
        const cap = document.createElement("div");
        cap.className = "hero-athlete-item";
        cap.innerHTML = s.name + '<span class="wt">' + s.wt + "</span>";
        cap.dataset.anim = s.capAnim;
        cap.style.animation = s.capAnim;
        els.heroAthlete.appendChild(cap);
      }
    });

    els.heroReplay.addEventListener("click", function () {
      const slides = els.heroSeq.querySelectorAll(".hero-slide");
      const caps = els.heroAthlete ? els.heroAthlete.querySelectorAll(".hero-athlete-item") : [];
      slides.forEach(function (el) { el.style.animation = "none"; });
      caps.forEach(function (c) { c.style.animation = "none"; });
      void els.heroSeq.offsetWidth;
      slides.forEach(function (el) { el.style.animation = el.dataset.anim || ""; });
      caps.forEach(function (c) { c.style.animation = c.dataset.anim || ""; });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
