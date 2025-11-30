import { GameManager } from './game/GameManager.js';

window.addEventListener('DOMContentLoaded', () => {
  const game = new GameManager();
  game.init();

  // Expose for debugging
  window.game = game;
});
