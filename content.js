// content.js
(() => {
  "use strict";

  // --- 1) Робимо бонуси в шапці клікабельними ---
  function makeBonusLink() {
    const target = document.querySelector(".header-bonus-value");
    if (target && !target.closest("a")) {
      const link = document.createElement("a");
      link.href = "https://brain.com.ua/ukr/cabinet/bonuses/";
      link.style.textDecoration = "none";
      link.style.color = "inherit";
      link.appendChild(target.cloneNode(true));
      target.replaceWith(link);
    }
  }

  // --- 2) Робота з кількістю ---
  const SELECTORS = {
    wrapper: ".quantity-wrapper",
    input: ".quantity",
    inc: ".increment",
    dec: ".decrement",
  };

  const enhanced = new WeakSet();

  function normalize(value, min, step) {
    if (!Number.isFinite(value) || value < min) return min;
    const offset = value - min;
    const steps = Math.ceil(offset / step);
    return min + steps * step;
  }

  // Використовуємо нативний setter, щоб сайт «побачив» нове значення
  function setVal(el, v) {
    const valueSetter = Object.getOwnPropertyDescriptor(el.__proto__, "value").set;
    valueSetter.call(el, String(v));
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function enforceEnabled(input) {
    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes" && m.attributeName === "disabled" && input.disabled) {
          input.disabled = false;
        }
      }
    });
    mo.observe(input, { attributes: true, attributeFilter: ["disabled"] });
    input.disabled = false;
    return mo;
  }

  function enhanceWrapper(wrapper) {
    if (!wrapper || enhanced.has(wrapper)) return;
    const input = wrapper.querySelector(SELECTORS.input);
    const btnInc = wrapper.querySelector(SELECTORS.inc);
    const btnDec = wrapper.querySelector(SELECTORS.dec);
    if (!input || !btnInc || !btnDec) return;

    enhanced.add(wrapper);

    const min = parseInt(input.dataset.qMin, 10) || 1;
    const step = parseInt(input.dataset.qPackage, 10) || 1;

    enforceEnabled(input);

    const getVal = () => {
      const n = parseInt(input.value, 10);
      return Number.isFinite(n) ? n : min;
    };

    // Кнопка +
    btnInc.addEventListener("click", () => {
      const v = getVal() + step;
      setVal(input, v);
    });

    // Кнопка -
    btnDec.addEventListener("click", () => {
      let v = getVal() - step;
      if (v < min) v = min;
      setVal(input, v);
    });

    // Ручний ввід
    input.addEventListener("input", () => {
      const digits = input.value.replace(/\D+/g, "");
      input.value = digits === "" ? "" : String(parseInt(digits, 10));
    });

    // Нормалізація після втрати фокуса
    input.addEventListener("blur", () => {
      const v = parseInt(input.value, 10);
      setVal(input, normalize(Number.isFinite(v) ? v : min, min, step));
    });

    // Стрілки ↑/↓
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setVal(input, getVal() + step);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setVal(input, Math.max(min, getVal() - step));
      } else if (e.key === "Enter") {
        input.blur();
      }
    });
  }

  // --- 3) Ініціалізація ---
  function initExisting() {
    document.querySelectorAll(SELECTORS.wrapper).forEach(enhanceWrapper);
    makeBonusLink();
  }

  const rootObserver = new MutationObserver((mutations) => {
    for (const m of mutations) {
      m.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches && node.matches(SELECTORS.wrapper)) {
          enhanceWrapper(node);
        } else {
          node.querySelectorAll?.(SELECTORS.wrapper).forEach(enhanceWrapper);
        }
        if (node.matches?.(".header-bonus-value") || node.querySelector?.(".header-bonus-value")) {
          makeBonusLink();
        }
      });
    }
  });

  function start() {
    initExisting();
    rootObserver.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
