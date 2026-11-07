import { expect, test } from '@playwright/test';
import { evidence } from '../support/evidence';
import { typeResult } from '../support/lab';
import { mockApi } from '../support/mock-api';

// LAB-21: in Inserimento risultati a value typed with the Italian decimal comma must keep its decimals.
test('LAB-21: Creatinina typed as 1,35 is saved as 1.35 and flagged H for Ferrari Giulia', async ({ page }) => {
  const api = await mockApi(page);

  // 1 - Richieste > RL-2026-00058 (Ferrari Giulia) > Risultati
  await page.goto('/richieste/RL-2026-00058/risultati');
  await expect(page.locator('#results-table')).toContainText('Creatinina');

  // 2 - Creatinina: type 1,35 and press SALVA
  await typeResult(page, 'CREA', '1,35');
  await page.locator('#save-results').click();
  await expect(page.locator('#result-message')).toContainText('Risultati salvati');

  const creaRow = page.locator('#results-table tbody tr', { hasText: 'Creatinina' });

  await evidence(page, 'LAB-21', api);

  // 3 - the field keeps 1,35 (not 1), the value sent is 1.35, and it is above the female range (0,50 – 1,00).
  await expect(page.locator('#value-CREA')).toHaveValue('1,35');
  expect(api.resultWrites[0].entries).toContainEqual({ examCode: 'CREA', value: 1.35 });
  await expect(creaRow.locator('.flag')).toHaveText('H');
});
