// Загрузка спрайтов. Подключается в index.html до entities и game.js.
// Пока картинка не загрузилась, сущности рисуются запасными фигурами.
const ASSETS = {
  cow:      { img: new Image(), loaded: false, src: 'images/cow_down.svg' },
  fenceH:   { img: new Image(), loaded: false, src: 'images/fence_h.svg' },
  fenceV:   { img: new Image(), loaded: false, src: 'images/fence_v.svg' },
  pillar:   { img: new Image(), loaded: false, src: 'images/pillar.svg' },
  lockDoorH: { img: new Image(), loaded: false, src: 'images/lock_door_h.svg' },
  lockDoorV: { img: new Image(), loaded: false, src: 'images/lock_door_v.svg' },
  key:      { img: new Image(), loaded: false, src: 'images/key.svg' },
  goblet:   { img: new Image(), loaded: false, src: 'images/goblet.svg' },
  pit:      { img: new Image(), loaded: false, src: 'images/pit.svg' },
  cowNegative: { img: new Image(), loaded: false, src: 'images/cow_negative_down.svg' },
  // крытая яма из оригинала: в механике пока не используется,
  // пригодится для будущих состояний ямы
  pitActivated: { img: new Image(), loaded: false, src: 'images/pit_activated.svg' },
  hayBale:  { img: new Image(), loaded: false, src: 'images/hay_bale.svg' },
  hayBaleInPit: { img: new Image(), loaded: false, src: 'images/hay_bale_in_pit.svg' },
  cowGrey:  { img: new Image(), loaded: false, src: 'images/cow_grey_down.svg' },
  tree:     { img: new Image(), loaded: false, src: 'images/tree.svg' },
  bush:     { img: new Image(), loaded: false, src: 'images/bush.svg' },
  blockTile: { img: new Image(), loaded: false, src: 'images/block_tile.svg' },
  button:   { img: new Image(), loaded: false, src: 'images/button.svg' },
  slideUp:  { img: new Image(), loaded: false, src: 'images/slide_up.svg' },
  slideDown: { img: new Image(), loaded: false, src: 'images/slide_down.svg' },
  slideLeft: { img: new Image(), loaded: false, src: 'images/slide_left.svg' },
  slideRight: { img: new Image(), loaded: false, src: 'images/slide_right.svg' },
  arrowRedUp: { img: new Image(), loaded: false, src: 'images/arrow_red_up.svg' },
  arrowRedDown: { img: new Image(), loaded: false, src: 'images/arrow_red_down.svg' },
  arrowRedLeft: { img: new Image(), loaded: false, src: 'images/arrow_red_left.svg' },
  arrowRedRight: { img: new Image(), loaded: false, src: 'images/arrow_red_right.svg' },
  arrowBlueUp: { img: new Image(), loaded: false, src: 'images/arrow_blue_up.svg' },
  arrowBlueDown: { img: new Image(), loaded: false, src: 'images/arrow_blue_down.svg' },
  arrowBlueLeft: { img: new Image(), loaded: false, src: 'images/arrow_blue_left.svg' },
  arrowBlueRight: { img: new Image(), loaded: false, src: 'images/arrow_blue_right.svg' },
  autoDoorH: { img: new Image(), loaded: false, src: 'images/auto_door_h.svg' },
  autoDoorV: { img: new Image(), loaded: false, src: 'images/auto_door_v.svg' },
  // открытые створки: в механике дверь исчезает, спрайт — на будущее
  autoDoorHActivated: { img: new Image(), loaded: false, src: 'images/auto_door_h_activated.svg' },
  autoDoorVActivated: { img: new Image(), loaded: false, src: 'images/auto_door_v_activated.svg' },
  pistonUp: { img: new Image(), loaded: false, src: 'images/piston_up.svg' },
  pistonDown: { img: new Image(), loaded: false, src: 'images/piston_down.svg' },
  pistonLeft: { img: new Image(), loaded: false, src: 'images/piston_left.svg' },
  pistonRight: { img: new Image(), loaded: false, src: 'images/piston_right.svg' },
};

(function loadAssets() {
  for (const key of Object.keys(ASSETS)) {
    const asset = ASSETS[key];
    asset.img.onload = () => {
      asset.loaded = true;
      // если игра уже открыта — перерисовать кадр со спрайтами
      document.dispatchEvent(new CustomEvent('assets-loaded'));
    };
    asset.img.src = asset.src;
  }
})();

// ===== Фоновая музыка (ost/ost.mp3) =====
const MUSIC = (() => {
  const audio = new Audio('ost/ost.mp3');
  audio.loop = true;          // повторять после окончания
  audio.preload = 'auto';
  audio.volume = 0.5;         // громкость 0..1, при желании поменяй

  const unlock = () => {
    if (audio.paused) audio.play().catch(() => {});
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('touchstart', unlock);
  };

  // Пытаемся запустить сразу; если браузер заблокирует —
  // стартуем по первому клику/нажатию клавиши/касанию
  audio.play().catch(() => {
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('touchstart', unlock);
  });

  return audio;
})();