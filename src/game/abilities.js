// What each rank does for the player. One function per ability; main.js shows the result.

// NCO: he runs the storeroom. Serving him fills the emptiest tray to the top.
export function ncoRefill(state) {
  let index = 0;
  state.trays.forEach((tray, i) => { if (tray.stockUnits < state.trays[index].stockUnits) index = i; });
  if (state.trays[index].stockUnits >= 10) return null; // everything is full already
  state.trays[index].stockUnits = 10;
  return { index };
}
