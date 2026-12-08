/**
 * Pure domain data and functions for Tentov B2B Concept (Screens 1-3).
 * Follows clean-code-ub-mode: pure functions, single source of truth, CRAP < 10.
 */

export const SURFACE_MODES = Object.freeze({
  concrete: Object.freeze({
    key: 'concrete',
    badge: 'Режим: прогрев монолитного бетона',
    targetTitle: 'Монолитный бетон',
    targetSub: 'Равномерный набор прочности',
    targetSub2: 'по всему сечению конструкции',
    depthLabel: 'Прогрев в глубину плиты (от 200 до 400 мм)',
    slabFill: '#24344D',
    slabStroke: '#6E84A3',
    factTitle: 'Безопасный режим гидратации бетона',
    factDesc:
      'Мягкий поверхностный нагрев исключает локальное закипание влаги и температурные трещины в конструкции.'
  }),
  soil: Object.freeze({
    key: 'soil',
    badge: 'Режим: оттаивание мёрзлого грунта',
    targetTitle: 'Промёрзший грунт',
    targetSub: 'Послойное размораживание',
    targetSub2: 'без костров и тепловых пушек',
    depthLabel: 'Оттаивание в глубину (до 57 см по замерам)',
    slabFill: '#2D2A26',
    slabStroke: '#9A8B73',
    factTitle: 'Земляные работы без зимних простоев',
    factDesc:
      'Подготовка траншей, котлованов и участков ремонта инженерных коммуникаций при отрицательных температурах.'
  })
});

export function getSurfaceMode(modeKey) {
  return SURFACE_MODES[modeKey] || SURFACE_MODES.concrete;
}

export function matchesApplicationFilter(cardGroup, activeFilter) {
  if (!activeFilter || activeFilter === 'all') {
    return true;
  }
  return cardGroup === activeFilter;
}

export function extractDigits(rawValue) {
  return String(rawValue || '').replace(/\D/g, '');
}

export function normalizeRussianPhoneDigits(rawValue) {
  const digits = extractDigits(rawValue);
  if (!digits) {
    return '';
  }
  if (digits[0] === '8') {
    return ('7' + digits.slice(1)).slice(0, 11);
  }
  if (digits[0] !== '7') {
    return ('7' + digits).slice(0, 11);
  }
  return digits.slice(0, 11);
}

export function formatPhoneMask(rawValue) {
  const digits = normalizeRussianPhoneDigits(rawValue);
  if (!digits) {
    return '';
  }
  const tail = digits.slice(1);
  if (!tail) {
    return '+7';
  }
  let formatted = '+7 (' + tail.slice(0, 3);
  if (tail.length >= 3) {
    formatted += ')';
  }
  if (tail.length > 3) {
    formatted += ' ' + tail.slice(3, 6);
  }
  if (tail.length > 6) {
    formatted += '-' + tail.slice(6, 8);
  }
  if (tail.length > 8) {
    formatted += '-' + tail.slice(8, 10);
  }
  return formatted;
}

export function isValidLeadSubmission({ phone, consent }) {
  const digits = normalizeRussianPhoneDigits(phone);
  return Boolean(consent) && digits.length === 11;
}

export function buildBitrixLeadPayload({ source, phone, surfaceMode }) {
  return {
    TITLE: 'Заявка с сайта Тентовъ (концепт первых 3 экранов)',
    SOURCE_DESCRIPTION: source || 'Первый экран',
    PHONE: [{ VALUE: formatPhoneMask(phone), VALUE_TYPE: 'WORK' }],
    UF_CRM_SURFACE_MODE: getSurfaceMode(surfaceMode).key,
    UF_CRM_CONSENT_152FZ: 'Y'
  };
}
