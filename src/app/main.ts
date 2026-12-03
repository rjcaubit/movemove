import './app.css';
import './coach/coach.css';
import { coachShell } from './coach/chrome.ts';
import { h } from './ui/dom.ts';
import { route, resolve, currentPath, type Cleanup } from './router.ts';
import { coachHome, profileScreen, planScreen, dayScreen, libraryScreen, exerciseScreen, routineScreen, editorScreen, manualScreen, progressScreen, dataScreen } from './coach/screens.ts';
import { labScreen } from './coach/lab.ts';

const home = '/coach';
route(home, coachHome);
route('/coach/perfil', profileScreen);
route('/coach/plano', planScreen);
route('/coach/dia/:id', dayScreen);
route('/coach/exercicios', libraryScreen);
route('/coach/exercicio/:id', exerciseScreen);
route('/coach/rotinas', routineScreen);
route('/coach/rotina/:id', editorScreen);
route('/coach/treino/:id', manualScreen);
route('/coach/livre', manualScreen);
route('/coach/evolucao', progressScreen);
route('/coach/dados', dataScreen);
route('/coach/lab', labScreen);

export function startMoveMove(): void {
  const root = document.getElementById('mm-root');
  if (!root) throw new Error('#mm-root not found');
  let cleanup: Cleanup | void;

  const render = (): void => {
    if (cleanup) {
      try { cleanup(); } catch (err) { console.error(err); }
    }

    let path = currentPath();
    let match = resolve(path);
    if (!match) {
      path = home;
      history.replaceState(null, '', '#' + home);
      match = { screen: coachHome, params: {} };
    }
    const main = h('main', { class: 'shell-main' });
    root.replaceChildren(coachShell(path, main));
    cleanup = match.screen(main, match.params);
    main.scrollTop = 0;
  };

  window.addEventListener('hashchange', render);
  render();
}
