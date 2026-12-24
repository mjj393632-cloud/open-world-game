// Saltwind Vale — shared constants: world size, speeds, palette, quest text sizes.
export const WORLD_W = 3600;
export const WORLD_H = 2600;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PLAYER_WALK_SPEED = 205;
export const PLAYER_SPRINT_SPEED = 318;
export const SCOOTER_TOP_SPEED = 452;
export const SCOOTER_ACCEL = 340;
export const INTERACT_RADIUS = 96;
export const DISCOVER_RADIUS = 330;
export const DAY_LENGTH_SECONDS = 360;

export const PALETTE = {
  ink: '#20303a',
  parchment: '#fff3d6',
  parchmentEdge: '#8a6a3b',
  gold: '#ffc94d',
  coral: '#ff7a59',
  teal: '#147d82',
  deepTeal: '#0d4f5c',
  leaf: '#4d9b57',
  leafDark: '#2e6b3e',
  sand: '#f2d492',
  sea: '#2e9db8',
  seaDeep: '#176b8c',
  roofRed: '#c6503c',
  roofBlue: '#3e6fa3',
  roofGold: '#d99a35',
  stone: '#9aa3a8',
  stoneDark: '#6d777d',
};

export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';
export const FONT_UI = '"Trebuchet MS", Verdana, sans-serif';

export const CONTROLS_LINES = [
  'WASD / Arrows — walk or ride',
  'Shift — sprint    E — talk, mount, ring',
  'M / Tab — island map    Click — set route pin',
  'Mouse wheel — zoom    P — pause    R — restart',
];
