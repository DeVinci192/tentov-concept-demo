import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBitrixLeadPayload,
  formatPhoneMask,
  getSurfaceMode,
  isValidLeadSubmission,
  matchesApplicationFilter
} from './logic.js';

test('getSurfaceMode switches between concrete and soil with safe fallback', () => {
  assert.equal(getSurfaceMode('concrete').key, 'concrete');
  assert.equal(getSurfaceMode('soil').key, 'soil');
  assert.equal(getSurfaceMode('unknown').key, 'concrete');
});

test('matchesApplicationFilter filters cards by category and shows all on default', () => {
  assert.equal(matchesApplicationFilter('monolith', 'all'), true);
  assert.equal(matchesApplicationFilter('ground-jbi', 'all'), true);
  assert.equal(matchesApplicationFilter('monolith', 'monolith'), true);
  assert.equal(matchesApplicationFilter('ground-jbi', 'monolith'), false);
});

test('formatPhoneMask normalizes 8/9/7 prefixes into +7 (XXX) XXX-XX-XX', () => {
  assert.equal(formatPhoneMask('89991234567'), '+7 (999) 123-45-67');
  assert.equal(formatPhoneMask('9991234567'), '+7 (999) 123-45-67');
  assert.equal(formatPhoneMask('+7 (812) 555-01-02'), '+7 (812) 555-01-02');
});

test('isValidLeadSubmission requires 11 digits and 152-FZ consent', () => {
  assert.equal(isValidLeadSubmission({ phone: '+7 (999) 123-45-67', consent: true }), true);
  assert.equal(isValidLeadSubmission({ phone: '+7 (999) 123-45', consent: true }), false);
  assert.equal(isValidLeadSubmission({ phone: '+7 (999) 123-45-67', consent: false }), false);
});

test('buildBitrixLeadPayload formats CRM fields cleanly', () => {
  const payload = buildBitrixLeadPayload({
    source: 'Экран 3: Прогрев колонн (/progrev-kolonn/)',
    phone: '9215554433',
    surfaceMode: 'soil'
  });

  assert.equal(payload.PHONE[0].VALUE, '+7 (921) 555-44-33');
  assert.equal(payload.UF_CRM_SURFACE_MODE, 'soil');
  assert.equal(payload.UF_CRM_CONSENT_152FZ, 'Y');
  assert.match(payload.SOURCE_DESCRIPTION, /Прогрев колонн/);
});
