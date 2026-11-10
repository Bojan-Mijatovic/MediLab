import { expect, test } from '@playwright/test';
import { evidence } from '../support/evidence';
import { typeResult } from '../support/lab';
import { mockApi } from '../support/mock-api';

test('LAB-23: a value typed with a decimal comma is saved with its decimals, also after a second SALVA', async ({ page }) => {
  const api = await mockApi(page);
  await page.goto('/richieste/RL-2026-00060/risultati');

  // Romano Luca (M): the technician types creatinine (2 decimals) and potassium (1 decimal) with the Italian comma.
  await expect(page.locator('#results-table')).toContainText('Creatinina');
  await typeResult(page, 'CREA', '0,95');
  await typeResult(page, 'K', '4,2');
  await page.locator('#save-results').click();
  await expect(page.locator('#result-message')).toContainText('Risultati salvati');
  await expect.poll(() => api.resultWrites.length).toBe(1);

  // A second SALVA without touching anything must not change the stored values.
  await page.locator('#save-results').click();
  await expect.poll(() => api.resultWrites.length).toBe(2);
  await expect(page.locator('#result-message')).toContainText('Risultati salvati');

  await evidence(page, 'LAB-23', api);

  const sent = (i: number, code: string) => api.resultWrites[i].entries.find((e) => e.examCode === code)?.value;
  expect(sent(0, 'CREA'), 'first SALVA: CREA typed as 0,95').toBe(0.95);
  expect(sent(0, 'K'), 'first SALVA: K typed as 4,2').toBe(4.2);
  for (const code of ['CREA', 'K']) {
    const v = sent(1, code);
    if (v !== undefined) expect(v, `second SALVA must not change ${code}`).toBe(code === 'CREA' ? 0.95 : 4.2);
  }
  await expect(page.locator('#value-CREA')).toHaveValue('0,95');
  await expect(page.locator('#value-K')).toHaveValue('4,2');
});
