"use strict";

// Registration is served by a separate API in production and the preview server locally.
(() => {
  const form = document.querySelector('#materials-form');
  if (!form) return;
  const status = form.querySelector('.form-status');
  const result = form.querySelector('.materials-result');
  const button = form.querySelector('button[type="submit"]');
  const configured = document.querySelector('meta[name="materials-api"]')?.content.trim();
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const endpoint = configured || (local ? location.origin + '/api' : '');
  document.querySelectorAll('[data-material]').forEach(link => {
    link.addEventListener('click', () => {
      form.elements.material.value = link.dataset.material;
      result.hidden = true;
      result.querySelector('a').removeAttribute('href');
      status.textContent = '';
    });
  });
  form.addEventListener('change', () => {
    result.hidden = true;
    result.querySelector('a').removeAttribute('href');
    status.textContent = '';
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    result.hidden = true;
    result.querySelector('a').removeAttribute('href');
    if (!form.reportValidity()) return;
    if (!endpoint) {
      status.textContent = '現在、資料の登録受付を準備中です。下のお問い合わせフォームからご相談ください。';
      return;
    }
    button.disabled = true;
    status.textContent = '登録内容を確認しています…';
    try {
      const data = Object.fromEntries(new FormData(form));
      data.consent = form.elements.consent.checked;
      const response = await fetch(endpoint.replace(/\/$/, '') + '/material-registrations', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data), signal: AbortSignal.timeout(20000),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || '登録できませんでした。時間をおいてお試しください。');
      // Only accept token links on the registration API's own origin.
      const download = new URL(payload.download_path, endpoint);
      if (download.origin !== new URL(endpoint).origin || !download.pathname.startsWith('/api/downloads/')) {
        throw new Error('資料のリンクを確認できませんでした。');
      }
      result.querySelector('a').href = download.href;
      result.hidden = false;
      status.textContent = 'ご登録ありがとうございます。下のボタンから資料をお受け取りください。';
      form.reset();
      result.querySelector('a').focus({ preventScroll: true });
    } catch (error) {
      status.textContent = error.name === 'TimeoutError'
        ? '接続に時間がかかっています。時間をおいて再度お試しください。'
        : error instanceof TypeError
          ? '受付に接続できませんでした。時間をおいて再度お試しください。'
          : error.message;
    } finally {
      button.disabled = false;
    }
  });
})();

// Select the offer in the inquiry form while preserving the user's message.
document.querySelectorAll(".product-inquiry[data-product]").forEach((link) => {
  link.addEventListener("click", () => {
    const inquiryType = document.querySelector('#contact-form select[name="inquiry_type"]');
    if (inquiryType) {
      inquiryType.value = link.dataset.product.startsWith("4商品セットパック")
        ? "4商品セットパック" : link.dataset.product;
      inquiryType.dispatchEvent(new Event("change", { bubbles: true }));
    }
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

  const form = document.querySelector("#contact-form");
  const status = form.querySelector(".form-status");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    status.textContent = "入力内容を確認しました。制作確認用のため、送信はされていません。";
    status.setAttribute("tabindex", "-1");
    status.focus();
  });

  const contact = document.querySelector("#contact");
  const mobileCta = document.querySelector(".mobile-cta");
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      mobileCta.classList.toggle("is-hidden", entry.isIntersecting);
    }).observe(contact);
  }
})();
