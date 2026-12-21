"use strict";

// This static review flow never submits a request or sends email.
(() => {
  // One shared brochure for every product; individual product PDFs are not published.
  const documents = {
    catalog: { title: "商品案内・担当者紹介", file: "adviola-services-v1.pdf", description: "4商品セットパック、各商品（映像・定期健診・IT診断・補助金）、担当者の専門性を1冊にまとめた総合案内です（PDF・7ページ）。" },
  };
  const storageKey = "adviola-v4-demo";
  const query = new URLSearchParams(location.search);
  const allowedMaterial = value => Object.hasOwn(documents, value) ? value : "catalog";
  const allowedFlow = value => value === "materials" ? "materials" : "contact";
  const safeString = (value, fallback, limit = 250) => typeof value === "string" && value.trim() ? value.slice(0, limit) : fallback;
  const sample = { company: "株式会社サンプル", name: "山田 太郎", email: "demo@example.com", subject: "4商品セットパック" };

  function submit(form, flow) {
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    const material = "catalog";
    const subject = flow === "materials" ? documents[material].title : values.inquiry_type;
    const record = { company: values.company, name: values.name, email: values.email, subject, material, flow, createdAt: Date.now() };
    let saved = false;
    try { sessionStorage.setItem(storageKey, JSON.stringify(record)); saved = true; } catch { /* Sample data still permits preview when storage is disabled. */ }
    const target = new URL("thanks.html", location.href);
    target.search = new URLSearchParams({ flow, material, ...(saved ? { preview: "submitted" } : {}) });
    location.assign(target.href);
  }
  window.AdviolaDemo = { submit };

  // Direct URLs show fictional sample data. Submitted values are kept in this tab only.
  let saved = null;
  if (query.get("preview") === "submitted") {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(storageKey));
      if (parsed && typeof parsed === "object" && Number.isFinite(parsed.createdAt) && Date.now() - parsed.createdAt < 60 * 60 * 1000) saved = parsed;
      else sessionStorage.removeItem(storageKey);
    } catch { /* Use sample data. */ }
  }
  const flow = allowedFlow(query.get("flow"));
  const material = allowedMaterial(query.get("material"));
  const documentInfo = documents[material];
  const data = {
    company: safeString(saved?.company, sample.company, 150),
    name: safeString(saved?.name, sample.name, 100),
    email: safeString(saved?.email, sample.email, 254),
    subject: flow === "materials" ? documentInfo.title : safeString(saved?.subject, sample.subject),
  };
  Object.entries(data).forEach(([key, value]) => {
    document.querySelectorAll(`[data-demo-${key}]`).forEach(element => { element.textContent = value; });
  });
  function fill(selector, value) { document.querySelectorAll(selector).forEach(element => { element.textContent = value; }); }
  if (flow === "materials") {
    fill("[data-complete-title]", "資料のご請求ありがとうございます。");
    fill("[data-complete-copy]", "選んだ資料をご案内する、メールとダウンロードの流れをご確認ください。");
    fill("[data-subject-label]", "ご希望の資料");
    fill("[data-mail-subject]", "【A＆I ADVIOLA】サービス紹介資料のご案内");
    fill("[data-mail-heading]", "資料のご請求ありがとうございます。");
    fill("[data-mail-copy]", "A＆I ADVIOLAのサービスにご関心をお寄せいただき、ありがとうございます。ご希望の資料を下記のリンクからご覧ください。");
    fill("[data-mail-label]", "ご希望の資料");
  }
  fill("[data-material-title]", documentInfo.title);
  fill("[data-material-description]", documentInfo.description);
  const flowParams = new URLSearchParams({ flow, material, ...(saved ? { preview: "submitted" } : {}) });
  document.querySelectorAll("[data-flow-link]").forEach(link => { link.href = `${link.dataset.flowLink}?${flowParams}`; });
  document.querySelectorAll("[data-materials-url]").forEach(link => {
    link.href = `materials.html?${flowParams}`;
    link.textContent = new URL(link.href).href;
  });
  const pdfPath = `pdfs/${documentInfo.file}`;
  document.querySelectorAll("[data-pdf-open], [data-pdf-download]").forEach(link => { link.href = pdfPath; });
  const cover = document.querySelector("[data-material-preview]");
  if (cover) { cover.src = `pdf-previews/${material}.jpg`; cover.alt = `${documentInfo.title}の表紙`; }
})();
