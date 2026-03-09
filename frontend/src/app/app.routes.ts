import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'catalogo' },
  {
    path: 'catalogo',
    loadComponent: () => import('./features/catalog/exam-catalog.component').then((m) => m.ExamCatalogComponent),
  },
];
