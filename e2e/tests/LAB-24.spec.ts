import { expect, test } from '@playwright/test';
import { evidence } from '../support/evidence';
import { typeResult } from '../support/lab';
import { mockApi } from '../support/mock-api';

test('LAB-24: the report is not pre-signed; VALIDA waits for the doctor who validates, and sends that name', async ({ page }) => {
  const api = await mockApi(page);
  await page.goto('/richieste/RL-2026-00060/risultati');

  await expect(page.locator('#results-table')).toContainText('Emoglobina');
  // Every value of the request, as validation needs them all.
  await typeResult(page, 'HB', '14');
  await typeResult(page, 'CREA', '1');
  await typeResult(page, 'K', '4');
  await typeResult(page, 'NA', '140');
  await page.locator('#save-results').click();
  await expect(page.locator('#result-message')).toContainText('Risultati salvati');

  // Nobody has signed yet: the field is empty and VALIDA cannot be pressed.
  await expect(page.locator('#validated-by')).toHaveValue('');
  await expect(page.locator('#validate-results')).toBeDisabled();

  await page.locator('#validated-by').fill('Dr. Marco Gentile');
  await expect(page.locator('#validate-results')).toBeEnabled();
  await evidence(page, 'LAB-24', api);
  await page.locator('#validate-results').click();

  await expect(page).toHaveURL(/\/referti\/RL-2026-00060$/);
  expect(api.validations).toEqual([{ orderId: 'RL-2026-00060', validatedBy: 'Dr. Marco Gentile' }]);
});
