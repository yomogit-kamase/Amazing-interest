"use strict";

// v4 has one form for both inquiries and brochure requests; it uses the static demo flow in demo.js.
const contactForm = document.querySelector("#contact-form");
const submitLabel = contactForm.querySelector("[data-submit-label]");

// Show only the fields for the chosen purpose. Disabled fieldsets are skipped by validation and FormData.
function setPurpose(purpose) {
  const next = purpose === "materials" ? "materials" : "contact";
  contactForm.querySelector(`input[name="purpose"][value="${next}"]`).checked = true;
  contactForm.querySelectorAll(".purpose-group").forEach((group) => {
    const active = group.dataset.purpose === next;
    group.hidden = !active;
    group.disabled = !active;
  });
  submitLabel.textContent = next === "materials" ? "資料を請求する（デモ）" : "問い合わせを送信する（デモ）";
}
contactForm.querySelectorAll('input[name="purpose"]').forEach((radio) => {
  radio.addEventListener("change", () => setPurpose(radio.value));
});
setPurpose(new URLSearchParams(location.search).get("purpose"));

// Select the offer in the inquiry form while preserving the user's message.
document.querySelectorAll(".product-inquiry[data-product]").forEach((link) => {
  link.addEventListener("click", () => {
    setPurpose("contact");
    contactForm.elements.inquiry_type.value = link.dataset.product.startsWith("4商品セットパック")
      ? "4商品セットパック" : link.dataset.product;
  });
});

// Brochure links open the same form with the requested document selected.
document.querySelectorAll("[data-material]").forEach((link) => {
  link.addEventListener("click", () => {
    setPurpose("materials");
    contactForm.elements.material.value = window.AdviolaDemo.allowedMaterial(link.dataset.material);
  });
});

(() => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#main-nav");
  const mobileQuery = window.matchMedia("(max-width: 820px)");

  const closeMenu = () => {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "メニューを開く");
    navigation.classList.remove("is-open");
    document.body.classList.remove("menu-open");
  };

  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true";
    menuButton.setAttribute("aria-expanded", String(open));
    menuButton.setAttribute("aria-label", open ? "メニューを閉じる" : "メニューを開く");
    navigation.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });
  mobileQuery.addEventListener("change", closeMenu);

  const slides = [...document.querySelectorAll(".slide")];
  const dotWrap = document.querySelector(".slider-dots");
  const pauseButton = document.querySelector(".slider-pause");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0;
  let timer = null;
  let paused = reducedMotion.matches;

  slides.forEach((slide, slideIndex) => {
    const dot = document.createElement("button");
    dot.className = `slider-dot${slideIndex === 0 ? " is-active" : ""}`;
    dot.type = "button";
    dot.setAttribute("aria-label", `${slideIndex + 1}枚目を表示`);
    dot.addEventListener("click", () => {
      showSlide(slideIndex);
      restart();
    });
    dotWrap.append(dot);
  });
  const dots = [...dotWrap.children];

  function showSlide(nextIndex) {
    slides[index].classList.remove("is-active");
    dots[index].classList.remove("is-active");
    index = (nextIndex + slides.length) % slides.length;
    slides[index].classList.add("is-active");
    dots[index].classList.add("is-active");
  }
  function start() {
    clearInterval(timer);
    if (!paused) timer = setInterval(() => showSlide(index + 1), 5200);
  }
  function restart() { if (!paused) start(); }
  document.querySelector(".slider-button.prev").addEventListener("click", () => { showSlide(index - 1); restart(); });
  document.querySelector(".slider-button.next").addEventListener("click", () => { showSlide(index + 1); restart(); });
  pauseButton.addEventListener("click", () => {
    paused = !paused;
    pauseButton.setAttribute("aria-pressed", String(paused));
    pauseButton.textContent = paused ? "再生" : "一時停止";
    start();
  });
  if (paused) {
    pauseButton.setAttribute("aria-pressed", "true");
    pauseButton.textContent = "再生";
  }
  start();

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    window.AdviolaDemo.submit(contactForm, contactForm.elements.purpose.value === "materials" ? "materials" : "contact");
  });

  const contact = document.querySelector("#contact");
  const mobileCta = document.querySelector(".mobile-cta");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      mobileCta.classList.toggle("is-hidden", entry.isIntersecting);
    }).observe(contact);
  }
})();
