import './styles.css';
import { Game } from './core/Game';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app root container');
}

const game = new Game(root);
void game.init();
