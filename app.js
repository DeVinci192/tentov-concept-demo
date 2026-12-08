import {
  buildBitrixLeadPayload,
  formatPhoneMask,
  getSurfaceMode,
  isValidLeadSubmission,
  matchesApplicationFilter
} from './logic.js';

const MODAL_PRESETS = Object.freeze({
  solution: {
    title: 'Подобрать решение под объект',
    subtitle: 'Инженер завода рассчитает количество термоматов и мощность под ваши условия.',
    source: 'Экран 1: Подобрать решение под объект'
  },
  price: {
    title: 'Получить оптовый прайс',
    subtitle: 'Отправим актуальный прайс завода на линейку 220 / 400 / 600 Вт/м² и условия поставки.',
    source: 'Экран 1: Получить оптовый прайс'
  },
  engineer: {
    title: 'Запросить расчёт стоимости',
    subtitle: 'Оставьте рабочий контакт для связи с инженерным отделом «Тентовъ».',
    source: 'Шапка сайта: Запросить расчёт'
  },
  production: {
    title: 'Собственное производство «Тентовъ»',
    subtitle: 'Экран №12 в полной версии сайта: реальные кадры цеха, раскроя, испытаний и отгрузки.',
    source: 'Шапка сайта: Производство'
  },
  task: {
    title: 'Подобрать термоматы под задачу',
    subtitle: 'Укажите телефон, чтобы согласовать модель, размеры и формат поставки (покупка или аренда).',
    source: 'Экран 3: Подобрать термоматы под мою задачу'
  }
});

let currentSurfaceMode = 'concrete';
let currentLeadSource = MODAL_PRESETS.solution.source;
let lastFocusedElement = null;

function setText(id, value) {
  const node = document.getElementById(id);
  if (node) {
    node.textContent = value;
  }
}

function applySurfaceMode(modeKey) {
  const mode = getSurfaceMode(modeKey);
  currentSurfaceMode = mode.key;

  setText('schematic-mode-badge', mode.badge);
  setText('schematic-target-title', mode.targetTitle);
  setText('schematic-target-sub', mode.targetSub);
  setText('schematic-target-sub2', mode.targetSub2);
  setText('schematic-depth-label', mode.depthLabel);
  setText('mode-fact-title', mode.factTitle);
  setText('mode-fact-desc', mode.factDesc);

  const slabRect = document.getElementById('schematic-slab-rect');
  if (slabRect) {
    slabRect.setAttribute('fill', mode.slabFill);
    slabRect.setAttribute('stroke', mode.slabStroke);
  }

  document.querySelectorAll('[data-surface-mode]').forEach((btn) => {
    const isSelected = btn.getAttribute('data-surface-mode') === mode.key;
    btn.setAttribute('aria-pressed', String(isSelected));
  });
}

function initSurfaceSwitch() {
  document.querySelectorAll('[data-surface-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applySurfaceMode(btn.getAttribute('data-surface-mode'));
    });
  });
}

function initMobileMenu() {
  const toggle = document.getElementById('menu-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) {
    return;
  }
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });
}

function initApplicationFilter() {
  const chips = document.querySelectorAll('[data-filter-group]');
  const cards = document.querySelectorAll('[data-app-group]');
  if (!chips.length || !cards.length) {
    return;
  }
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const selected = chip.getAttribute('data-filter-group');
      chips.forEach((item) => {
        item.setAttribute('aria-pressed', String(item === chip));
      });
      cards.forEach((card) => {
        const visible = matchesApplicationFilter(card.getAttribute('data-app-group'), selected);
        card.hidden = !visible;
      });
    });
  });
}

function openModal({ title, subtitle, source }) {
  const backdrop = document.getElementById('lead-modal-backdrop');
  const phoneInput = document.getElementById('lead-phone');
  const errorNode = document.getElementById('lead-error');
  const previewNode = document.getElementById('lead-payload-box');
  if (!backdrop) {
    return;
  }

  lastFocusedElement = document.activeElement;
  currentLeadSource = source;
  setText('modal-title', title);
  setText('modal-subtitle', subtitle);

  if (errorNode) {
    errorNode.hidden = true;
  }
  if (previewNode) {
    previewNode.hidden = true;
  }

  backdrop.hidden = false;
  if (phoneInput) {
    phoneInput.focus();
  }
}

function closeModal() {
  const backdrop = document.getElementById('lead-modal-backdrop');
  if (!backdrop || backdrop.hidden) {
    return;
  }
  backdrop.hidden = true;
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

function initModalTriggers() {
  document.querySelectorAll('[data-open-modal]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      const key = trigger.getAttribute('data-open-modal');
      const customTask = trigger.getAttribute('data-task-name');
      const customSlug = trigger.getAttribute('data-seo-slug');

      if (customTask) {
        openModal({
          title: `Подбор: ${customTask}`,
          subtitle: `В полной версии ведёт на SEO-страницу ${customSlug || ''} или сразу открывает подбор оборудования.`,
          source: `Экран 3: ${customTask} (${customSlug || 'направление'})`
        });
        return;
      }

      const preset = MODAL_PRESETS[key] || MODAL_PRESETS.solution;
      openModal(preset);
    });
  });

  const closeBtn = document.getElementById('modal-close');
  const backdrop = document.getElementById('lead-modal-backdrop');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }
  if (backdrop) {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeModal();
      }
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      closeModal();
    }
  });
}

function initLeadForm() {
  const form = document.getElementById('lead-form');
  const phoneInput = document.getElementById('lead-phone');
  const consentInput = document.getElementById('lead-consent');
  const errorNode = document.getElementById('lead-error');
  const previewBox = document.getElementById('lead-payload-box');
  const previewPre = document.getElementById('lead-payload-json');

  if (!form || !phoneInput || !consentInput) {
    return;
  }

  phoneInput.addEventListener('input', () => {
    phoneInput.value = formatPhoneMask(phoneInput.value);
    if (errorNode) {
      errorNode.hidden = true;
    }
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const valid = isValidLeadSubmission({
      phone: phoneInput.value,
      consent: consentInput.checked
    });

    if (!valid) {
      if (errorNode) {
        errorNode.hidden = false;
      }
      return;
    }

    const payload = buildBitrixLeadPayload({
      source: currentLeadSource,
      phone: phoneInput.value,
      surfaceMode: currentSurfaceMode
    });

    if (previewPre && previewBox) {
      previewPre.textContent = JSON.stringify(payload, null, 2);
      previewBox.hidden = false;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initSurfaceSwitch();
  initApplicationFilter();
  initModalTriggers();
  initLeadForm();
});
