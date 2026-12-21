"use strict";

// This static review flow never submits a request or sends email.
(() => {
  const documents = {
    catalog: { title: "商品案内・担当者紹介", file: "adviola-services.pdf", description: "4商品セットパックと各社のサービス、担当者の専門性をまとめた総合案内です。" },
    pack: { title: "4商品セットパック", file: "adviola-pack.pdf", description: "映像・経営・IT・補助金相談をまとめたセットパックのご案内です。" },
    video: { title: "会社プロモーション映像", file: "company-promotion.pdf", description: "会社の強みを伝える、約3分のプロモーション映像のご案内です。別サービスの参考情報も含みます。" },
    management: { title: "会社の定期健診", file: "company-checkup.pdf", description: "決算書から利益・資金・借入の状況を整理し、経営判断に役立てる定期健診のご案内です。" },
    technology: { title: "Webサイト・ITの簡易診断", file: "company-it-diagnosis.pdf", description: "現状・課題・対応の優先順位・改善案を診断レポートにまとめます。改善の実施は別途見積です。" },
    subsidy: { title: "補助金相談・申請支援", file: "subsidy-support.pdf", description: "パックに含まれる補助金相談と、別途ご依頼いただく申請支援をご案内します。" },
  };
  const storageKey = "adviola-v4-demo";
  const query = new URLSearchParams(location.search);
  const allowedMaterial = value => Object.hasOwn(documents, value) ? value : "catalog";
  const allowedFlow = value => value === "materials" ? "materials" : "contact";
  const safeString = (value, fallback, limit = 250) => typeof value === "string" && value.trim() ? value.slice(0, limit) : fallback;
  const sample = { company: "株式会社サンプル", name: "山田 太郎", email: "demo@example.com", subject: "4商品セットパック" };
  const productMaterials = {
    "4商品セットパック": "catalog", "会社プロモーション映像": "video", "会社の定期健診": "management",
    "Webサイト・ITの簡易診断": "technology", "補助金の相談": "subsidy", "補助金申請支援": "subsidy",
  };

  function submit(form, flow) {
    if (!form.reportValidity()) return;
    const values = Object.fromEntries(new FormData(form));
    const material = flow === "materials" ? allowedMaterial(values.material) : allowedMaterial(productMaterials[values.inquiry_type]);
    const subject = flow === "materials" ? documents[material].title : values.inquiry_type;
    const record = { company: values.company, name: values.name, email: values.email, subject, material, flow, createdAt: Date.now() };
    let saved = false;
    try { sessionStorage.setItem(storageKey, JSON.stringify(record)); saved = true; } catch { /* Sample data still permits preview when storage is disabled. */ }
    const target = new URL("thanks.html", location.href);
    target.search = new URLSearchParams({ flow, material, ...(saved ? { preview: "submitted" } : {}) });
    location.assign(target.href);
  }
  window.AdviolaDemo = { submit };
  const materialsForm = document.querySelector("#materials-form");
  materialsForm?.addEventListener("submit", event => { event.preventDefault(); submit(materialsForm, "materials"); });
  document.querySelectorAll("[data-material]").forEach(link => {
    link.addEventListener("click", () => {
      if (materialsForm) materialsForm.elements.material.value = allowedMaterial(link.dataset.material);
    });
  });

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
