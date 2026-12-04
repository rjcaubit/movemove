import { test, expect } from '@playwright/test';
import { DEFAULT_PROFILE, localDate, offsetDate, type Plan } from '../src/app/coach/model.ts';
import { dayKey } from '../src/app/services/format.ts';

test('A landing abre na raiz e as rotas antigas levam ao Coach', async ({ page, baseURL }) => {
  const external: string[] = [];
  const origin = new URL(baseURL!).origin;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  await page.goto('/');
  await expect(page).toHaveURL(origin + '/');
  await expect(page.getByRole('heading', { level: 1, name: /Treine com\s*um plano/ })).toBeVisible();
  const portrait = page.getByRole('img', { name: 'Mulher treinando com um halter em um estúdio' });
  await expect(portrait).toBeVisible();
  await portrait.evaluate((image: HTMLImageElement) => image.decode());
  await expect(page.getByRole('link', { name: 'Montar meu plano' })).toHaveAttribute('href', '/app/#/coach/perfil');
  await expect(page.getByRole('link', { name: 'Explorar exercícios' })).toHaveAttribute('href', '/app/#/coach/exercicios');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.getByText('Preciso usar a câmera?', { exact: true }).click();
  await expect(page.getByText(/Você pode registrar seus treinos manualmente/)).toBeVisible();
  await page.getByRole('link', { name: 'Abrir Coach' }).click();
  await expect(page).toHaveURL(/\/app\/#\/coach$/);
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible();
  for (const path of ['/jogos', '/desafios/novo', '/historico', '/montar', '/sessao']) {
    await page.goto('/app/?games=1#' + path);
    await expect(page).toHaveURL(/#\/coach$/);
    await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible();
  }
  await page.getByRole('link', { name: 'Rotinas', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Rotinas', exact: true })).toBeVisible();
  await expect(page.locator('a[href^="http"]')).toHaveCount(0);
  expect(external).toEqual([]);
});

test('Coach: criar plano, persistir e navegar sem camera', async ({ page }) => {
  await page.goto('/app/#/coach');
  await page.getByRole('button', { name: 'Criar meu plano' }).click();
  await page.getByLabel('Tenho 18 anos ou mais', { exact: false }).check();
  await page.getByRole('button', { name: 'Gerar e revisar plano' }).click();
  await expect(page.getByText('Revise seu plano')).toBeVisible();
  await page.getByRole('button', { name: 'Ativar plano' }).click();
  await expect(page.locator('.coach-day')).toHaveCount(30);
  await page.reload();
  await expect(page.locator('.coach-day')).toHaveCount(30);
  await expect(page.locator('.coach-day.planned').first()).toBeVisible();
});

test('Coach: biblioteca e treino guiado nao precisam de camera', async ({ page }) => {
  await page.addInitScript(() => {
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = async () => { throw new Error('Camera bloqueada para teste'); };
  });
  await page.goto('/app/#/coach/exercicios');
  await expect(page.getByText(/^\d+ exercícios$/)).toBeVisible();
  await page.getByRole('button', { name: /Agachamento.*Pernas/ }).first().click();
  await page.getByRole('button', { name: 'Praticar sem câmera' }).click();
  await expect(page.getByText('Bloco 1 de 1')).toBeVisible();
  await page.getByLabel('Repetições realmente feitas').fill('5');
  await page.getByRole('button', { name: 'Confirmar bloco feito' }).click();
  await page.getByRole('button', { name: 'Salvar resultado' }).click();
  await expect(page.getByRole('button', { name: 'Voltar ao Coach' })).toBeVisible();
});

test('Coach: demonstração 2D, controles e favoritos', async ({page})=>{
 await page.emulateMedia({ reducedMotion: 'reduce' });
 await page.goto('/app/#/coach/exercicios');
 await expect(page.getByText(/^\d+ exercícios$/)).toBeVisible();
 await page.getByRole('button',{name:/Agachamento.*Pernas/}).first().click();
 const guide = page.getByRole('img', { name: 'Demonstração 2D de Agachamento', exact: true });
 await expect(guide).toBeVisible();
 await expect(page.locator('.coach-avatar-canvas')).toHaveCount(0);
 const originalPose = await guide.innerHTML();
 const seek = page.getByRole('slider', { name: 'Posição na demonstração' });
 await seek.fill('1000');
 expect(await guide.innerHTML()).not.toBe(originalPose);
 await page.getByLabel('Velocidade da demonstração').selectOption('0.5');
 await page.getByRole('button', {name:'Reproduzir', exact:true}).click();
 await page.getByRole('button', {name:'Pausar demonstração', exact:true}).click();
 await expect(page.getByRole('button', {name:'Reproduzir', exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Favoritar',exact:true}).click();
 await expect(page.getByRole('button',{name:'Remover favorito'})).toBeVisible();
});

test('Coach: exercícios sem detector não tentam abrir câmera; extras com detector oferecem a câmera',async({page})=>{
 await page.goto('/app/#/coach/exercicios');
 await page.getByRole('combobox', { name: 'Nível do exercício' }).selectOption('intermediario');
 await page.getByRole('button',{name:/^Postura da árvore .*Manual$/}).click();
 await expect(page.getByText('Detecção ainda não disponível para este exercício.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Praticar com câmera'})).toHaveCount(0);
 await page.goto('/app/#/coach/exercicios');
 await page.getByRole('button',{name:/^Barra fixa .*Câmera opcional$/}).click();
 await expect(page.getByText('Câmera frontal. A detecção é estimativa.')).toBeVisible();
 await expect(page.getByRole('button',{name:'Praticar com câmera'})).toBeVisible();
});

test('Coach: combina nível, categoria e equipamento e abre a prática manual', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/#/coach/exercicios');
  const level = page.getByRole('combobox', { name: 'Nível do exercício' });
  const search = page.getByRole('searchbox', { name: 'Pesquisar exercício' });
  await level.selectOption('intermediario');
  await page.getByRole('button', { name: 'Força', exact: true }).click();
  await page.getByText('Mais filtros', { exact: true }).click();
  await page.getByRole('combobox', { name: 'Equipamento', exact: true }).selectOption('halteres');
  await search.fill('supino com halteres');
  await expect(page.getByRole('status').filter({ hasText: /^1 exercício$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Supino com halteres / }).click();
  await expect(page.getByRole('heading', { name: 'Como executar' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Demonstração 2D de Supino com halteres' })).toBeVisible();
  await page.getByRole('button', { name: 'Praticar sem câmera' }).click();
  await expect(page.getByRole('img', { name: 'Demonstração 2D de Supino com halteres' })).toBeVisible();
  await expect(page.getByText('Bloco 1 de 1')).toBeVisible();

  await page.goto('/app/#/coach/exercicios');
  await level.selectOption('avancado');
  await page.getByRole('button', { name: 'Cardio', exact: true }).click();
  await search.fill('afundo com salto');
  await expect(page.getByRole('button', { name: /^Afundo com salto / })).toBeVisible();
  await page.getByText('Mais filtros', { exact: true }).click();
  await page.getByLabel('Sem saltos', { exact: true }).check();
  await expect(page.getByText('Nenhum exercício corresponde aos filtros.')).toBeVisible();
});

test('Coach: restaura o resumo de um treino interrompido antes de salvar', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/#/coach');
  await page.getByRole('button', { name: 'Criar meu plano' }).click();
  for (const day of ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']) {
    await page.getByLabel(day, { exact: true }).check();
  }
  await page.getByLabel('Tenho 18 anos ou mais', { exact: false }).check();
  await page.getByRole('button', { name: 'Gerar e revisar plano' }).click();
  await page.getByRole('button', { name: 'Ativar plano' }).click();
  await page.locator('.coach-day.today').click();
  const exercises = page.getByRole('list', { name: 'Sequência de exercícios' });
  await expect(exercises.getByRole('listitem').first()).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação do Coach' })).toBeHidden();
  await expect(page.locator('.coach-day-dock').getByRole('link', { name: 'Meu plano' })).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar treino', exact: true }).click();
  await expect(page.getByRole('progressbar', { name: 'Progresso da sessão' })).toBeVisible();
  await expect(page.locator('.coach-workout-actions').getByRole('button', { name: 'Confirmar bloco feito' })).toBeInViewport();
  await page.getByLabel('Repetições realmente feitas').fill('5');
  await page.getByRole('button', { name: 'Confirmar bloco feito' }).click();
  await page.getByRole('button', { name: 'Encerrar treino' }).click();
  await page.getByLabel('Esforço percebido').selectOption('hard');
  page.once('dialog', dialog => dialog.accept());
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Resumo do treino' })).toBeVisible();
  await expect(page.getByLabel('Esforço percebido')).toHaveValue('hard');
  await expect(page.getByText(/5 reps/)).toBeVisible();
  await page.getByRole('button', { name: 'Salvar resultado' }).click();
  await expect(page.getByRole('button', { name: 'Voltar ao Coach' })).toBeVisible();
});

test('Coach: biblioteca continua acessível offline após a instalação do cache', async ({ page, context }) => {
  await page.goto('/app/#/coach');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.goto('/app/#/coach/exercicios');
  await expect(page.getByText(/^\d+ exercícios$/)).toBeVisible();
});

test('Coach: câmera negada permite continuar no modo manual', async ({ page }) => {
  const start = dayKey(Date.now());
  const plan: Plan = {
    id: 'camera-coach', version: 1,
    profile: { ...DEFAULT_PROFILE, start, weekdays: [localDate(start).getDay()] },
    days: Array.from({ length: 30 }, (_, index) => {
      const day = { id: 'day-' + (index + 1), date: offsetDate(start, index) };
      return index === 0 ? { ...day, status: 'planned',
        routine: { id: 'camera', title: 'Agachamento', rest: 30, sets: [{ exerciseId: 'agachamento', seconds: 20, reps: 5 }] },
      } : { ...day, status: 'rest' };
    }),
  };
  await page.addInitScript(savedPlan => {
    localStorage.setItem('mm2.coach', JSON.stringify({ v: 1, data: { plan: savedPlan, routines: [] } }));
    if (navigator.mediaDevices) {
      navigator.mediaDevices.getUserMedia = () => {
        localStorage.setItem('test.camera-requested', 'yes');
        return Promise.reject(new DOMException('denied', 'NotAllowedError'));
      };
    }
  }, plan);
  await page.goto('/app/#/coach/dia/day-1');
  await page.getByRole('checkbox', { name: 'Com câmera', exact: true }).check();
  await page.getByRole('button', { name: 'Iniciar treino', exact: true }).click();
  await expect(page).toHaveURL(/#\/coach\/treino\/day-1$/);
  await expect(page.getByText('Permissão da câmera negada. Libere a câmera para este site no navegador ou continue manualmente.')).toBeVisible({ timeout: 35_000 });
  expect(await page.evaluate(() => localStorage.getItem('test.camera-requested'))).toBe('yes');
  await page.getByRole('button', { name: 'Desligar câmera' }).click();
  await page.getByLabel('Repetições realmente feitas').fill('5');
  await page.getByRole('button', { name: 'Confirmar bloco feito' }).click();
  await expect(page.getByRole('heading', { name: 'Resumo do treino' })).toBeVisible();
});

test('Coach: exclusão continua válida depois de reabrir a página', async ({ page }) => {
  await page.goto('/app/#/coach');
  await page.getByRole('button', { name: 'Criar meu plano' }).click();
  await page.getByLabel('Tenho 18 anos ou mais', { exact: false }).check();
  await page.getByRole('button', { name: 'Gerar e revisar plano' }).click();
  await page.getByRole('button', { name: 'Ativar plano' }).click();
  await page.goto('/app/#/coach/dados');
  await expect(page.getByRole('heading', { name: 'Recursos offline' })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Apagar dados do Coach' }).click();
  await expect(page.getByRole('button', { name: 'Criar meu plano' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Criar meu plano' })).toBeVisible();
});

test('Coach: a estimativa de movimento é uma opção que sobrevive ao recarregar (issue #27)', async ({ page }) => {
  await page.goto('/app/#/coach/dados');
  const option = page.getByRole('checkbox', { name: 'Estimativa de movimento' });
  await expect(option).not.toBeChecked();
  await option.check();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Estimativa de movimento' })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('mm2.coach.estimate'))).toBe('on');
});

test('Coach: plano gerado repete séries e o treino percorre série, pausa e bloco', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/app/#/coach');
  await page.getByRole('button', { name: 'Criar meu plano' }).click();
  for (const day of ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']) await page.getByLabel(day, { exact: true }).check();
  await page.getByLabel('Tenho 18 anos ou mais', { exact: false }).check();
  await page.getByRole('button', { name: 'Gerar e revisar plano' }).click();
  await page.getByRole('button', { name: 'Ativar plano' }).click();
  await page.locator('.coach-day.today').click();
  const exercises = page.getByRole('list', { name: 'Sequência de exercícios' });
  await expect(exercises.getByText(/^2× \d+ s$/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Iniciar treino', exact: true }).click();
  // Modo automático ligado por padrão: a contagem 3-2-1 aparece antes do cronômetro. No palco, o botão fica no menu de ajustes (issue #34).
  const menu = page.getByRole('button', { name: 'Ajustes do treino' });
  if (await menu.count()) await menu.click();
  await expect(page.getByRole('button', { name: 'Modo automático ligado' })).toBeVisible();
  if (await menu.count()) await menu.click();
  await expect(page.locator('.coach-countdown')).toBeVisible();
  // Aquecimento é 1 série; pula para chegar ao primeiro bloco com séries.
  await page.getByRole('button', { name: 'Pular bloco' }).click();
  await page.getByRole('button', { name: 'Próximo bloco' }).click();
  await expect(page.getByText('Série 1 de 2')).toBeVisible();
  await page.getByLabel('Repetições realmente feitas').fill('4');
  await page.getByRole('button', { name: 'Série feita' }).click();
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  // Refazer (issue #23): na pausa, volta para a série que acabou de fechar, com as repetições zeradas.
  await page.getByRole('button', { name: 'Refazer série' }).click();
  await expect(page.getByText('Série 1 de 2')).toBeVisible();
  await expect(page.getByLabel('Repetições realmente feitas')).toHaveValue('0');
  await page.getByLabel('Repetições realmente feitas').fill('6');
  await page.getByRole('button', { name: 'Série feita' }).click();
  await page.getByRole('button', { name: 'Próxima série' }).click();
  await expect(page.getByText('Série 2 de 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar bloco feito' })).toBeVisible();
  await page.getByLabel('Repetições realmente feitas').fill('2');
  await page.getByRole('button', { name: 'Confirmar bloco feito' }).click();
  await expect(page.getByRole('heading', { name: 'Descanso' })).toBeVisible();
  // Refazer treino: do resumo volta ao primeiro bloco, com confirmação.
  await page.getByRole('button', { name: 'Encerrar treino' }).click();
  await expect(page.getByRole('heading', { name: 'Resumo do treino' })).toBeVisible();
  await expect(page.getByText(/^8 reps/)).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', { name: 'Refazer treino' }).click();
  await expect(page.getByText(/^Bloco 1 de \d+/)).toBeVisible();
  await page.getByRole('button', { name: 'Encerrar treino' }).click();
  await expect(page.getByText(/^0 reps/)).toBeVisible();
});

test('Coach: laboratório de detectores lista movimentos e registra veredito', async ({ page }) => {
  await page.goto('/app/#/coach/lab');
  await expect(page.getByRole('heading', { name: 'Testar detectores' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navegação do Coach' })).toHaveCount(0);
  const carousel = page.getByRole('listbox', { name: 'Movimento para testar' });
  await carousel.getByRole('option', { name: /^Agachamento por repetições/ }).click();
  await expect(carousel.getByRole('option', { selected: true })).toHaveText(/^Agachamento/);
  await expect(page.getByText(/^detector \w+$/)).toBeVisible();
  await expect(page.getByText(/^\d+ de \d+$/)).toBeVisible();
  await expect(page.getByLabel('Movimento esperado')).toBeVisible();
  await expect(page.getByRole('meter', { name: 'Acerto agora' })).toBeVisible();
  await page.getByRole('button', { name: 'Próximo movimento' }).click();
  await expect(carousel.getByRole('option', { selected: true })).not.toHaveText(/^Agachamento por/);
  await page.getByRole('button', { name: 'Movimento anterior' }).click();
  await page.getByRole('button', { name: 'Falhou' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Agachamento: falhou/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exportar JSON' })).toBeEnabled();
});

test('Coach: o palco oferece tela cheia e sai dela ao encerrar (issue #29)', async ({ page }) => {
  const start = dayKey(Date.now());
  const plan: Plan = {
    id: 'fullscreen-coach', version: 1,
    profile: { ...DEFAULT_PROFILE, start, weekdays: [localDate(start).getDay()] },
    days: Array.from({ length: 30 }, (_, index) => {
      const day = { id: 'day-' + (index + 1), date: offsetDate(start, index) };
      return index === 0 ? { ...day, status: 'planned',
        routine: { id: 'fullscreen', title: 'Agachamento', rest: 30, sets: [{ exerciseId: 'agachamento', seconds: 20, reps: 5 }] },
      } : { ...day, status: 'rest' };
    }),
  };
  await page.addInitScript(savedPlan => {
    localStorage.setItem('mm2.coach', JSON.stringify({ v: 1, data: { plan: savedPlan, routines: [] } }));
    localStorage.setItem('mm2.coach.stage', 'stage');
  }, plan);
  await page.goto('/app/#/coach/treino/day-1');
  const enter = page.getByRole('button', { name: 'Tela cheia', exact: true });
  await expect(enter).toBeVisible();
  await enter.click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(page.getByRole('button', { name: 'Sair da tela cheia', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Encerrar treino', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Resumo do treino' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
});

test('Coach: a voz do personal é uma opção que sobrevive ao recarregar (issue #33)', async ({ page }) => {
  await page.goto('/app/#/coach/dados');
  await expect(page.getByRole('radio', { name: 'Desligado' })).toBeChecked();
  await page.getByRole('radio', { name: 'Voz feminina' }).check();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Voz feminina' })).toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem('mm2.coach.personal'))).toBe('f');
});
