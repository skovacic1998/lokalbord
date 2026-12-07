// Poster slots include the space around each poster.
export const CELL_WIDTH = 190;
export const CELL_HEIGHT = 260;
export const BOARD_COLUMNS = 10;
export const BOARD_ROWS = 8;
// The board has 80 fixed slots, centred within this visual canvas.
export const BOARD_WIDTH = 2100;
export const BOARD_HEIGHT = 2300;
export const MAX_SCALE = 2;
export const INITIAL_SCALE = 0.1;
const MOBILE_INITIAL_SCALE = 0.55;
const MOBILE_BREAKPOINT = 600;
const VIEW_PADDING = 24;

export type BoardView = { x: number; y: number; scale: number };
export type ViewportSize = { width: number; height: number };
type Spot = { col: number; row: number };

export function toBoardPixels({ col, row }: Spot) {
  return {
    x: (col - (BOARD_COLUMNS - 1) / 2) * CELL_WIDTH,
    y: (row - (BOARD_ROWS - 1) / 2) * CELL_HEIGHT,
  };
}

export function fitScale({ width, height }: ViewportSize) {
  return Math.min(
    MAX_SCALE,
    Math.max(1, width - VIEW_PADDING * 2) / BOARD_WIDTH,
    Math.max(1, height - VIEW_PADDING * 2) / BOARD_HEIGHT,
  );
}

export function fitBoard(size: ViewportSize): BoardView {
  return { x: 0, y: 0, scale: fitScale(size) };
}

export function initialBoardView(size: ViewportSize, spots: readonly Spot[] = []): BoardView {
  const mobile = size.width <= MOBILE_BREAKPOINT;
  const scale = Math.max(fitScale(size), mobile ? MOBILE_INITIAL_SCALE : INITIAL_SCALE);
  // Center the occupied area, while avoiding an empty view on very sparse boards.
  const points = mobile ? spots.map(toBoardPixels) : [];
  const center = points.length ? {
    x: (Math.min(...points.map((point) => point.x)) + Math.max(...points.map((point) => point.x))) / 2,
    y: (Math.min(...points.map((point) => point.y)) + Math.max(...points.map((point) => point.y))) / 2,
  } : { x: 0, y: 0 };
  const visibleNearCenter = points.some((point) =>
    Math.abs(point.x - center.x) * scale <= size.width / 2 - 40 &&
    Math.abs(point.y - center.y) * scale <= size.height / 2 - 56);
  const focus = visibleNearCenter || !points.length ? center : points.reduce((nearest, point) =>
    Math.hypot(point.x - center.x, point.y - center.y) < Math.hypot(nearest.x - center.x, nearest.y - center.y) ? point : nearest);
  return constrainView({ x: -focus.x * scale, y: -focus.y * scale, scale }, size);
}

export function constrainView(view: BoardView, size: ViewportSize): BoardView {
  const scale = Math.min(MAX_SCALE, Math.max(fitScale(size), view.scale));
  // Keep a small margin at the edges; centre axes that already fit in full.
  const limitX = Math.max(0, (BOARD_WIDTH * scale - size.width) / 2 + VIEW_PADDING);
  const limitY = Math.max(0, (BOARD_HEIGHT * scale - size.height) / 2 + VIEW_PADDING);
  return {
    scale,
    x: limitX ? Math.min(limitX, Math.max(-limitX, view.x)) : 0,
    y: limitY ? Math.min(limitY, Math.max(-limitY, view.y)) : 0,
  };
}

// Place new posters from the centre outwards, stopping after all 80 slots are used.
export function findFreeSpot(events: readonly Spot[]): Spot | null {
  const occupied = new Set(events.map((event) => `${event.col},${event.row}`));
  const candidates: Spot[] = [];
  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLUMNS; col++) {
      candidates.push({ col, row });
    }
  }
  candidates.sort((a, b) =>
    (a.col - 4.5) ** 2 + (a.row - 3.5) ** 2 - ((b.col - 4.5) ** 2 + (b.row - 3.5) ** 2)
      || a.row - b.row || a.col - b.col,
  );
  return candidates.find(({ col, row }) => !occupied.has(`${col},${row}`)) ?? null;
}
