function solve(board, limit = 2) {
  const { size, regions } = board;
  const usedColumns = new Set();
  const usedRegions = new Set();
  const placement = [];
  const solutions = [];
  function visit(row) {
    if (solutions.length >= limit) return;
    if (row === size) { solutions.push([...placement]); return; }
    for (let column = 0; column < size; column++) {
      if (board.givens && board.givens.some(index => Math.floor(index / size) === row && index % size !== column)) continue;
      const region = regions[row * size + column];
      if (usedColumns.has(column) || usedRegions.has(region)) continue;
      if (row > 0 && Math.abs(column - placement[row - 1]) <= 1) continue;
      usedColumns.add(column); usedRegions.add(region); placement[row] = column;
      visit(row + 1);
      usedColumns.delete(column); usedRegions.delete(region);
    }
  }
  visit(0);
  return solutions;
}

function conflict(board, cats) {
  const { size, regions } = board;
  const rowSet = new Set(), colSet = new Set(), regionSet = new Set();
  for (const index of cats) {
    const row = Math.floor(index / size), col = index % size, region = regions[index];
    if (rowSet.has(row) || colSet.has(col) || regionSet.has(region)) return true;
    rowSet.add(row); colSet.add(col); regionSet.add(region);
  }
  const cells = [...cats];
  for (let a = 0; a < cells.length; a++) for (let b = a + 1; b < cells.length; b++) {
    const ar = Math.floor(cells[a] / size), ac = cells[a] % size;
    const br = Math.floor(cells[b] / size), bc = cells[b] % size;
    if (Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1) return true;
  }
  return false;
}

function completed(board, cats) { return cats.size === board.size && !conflict(board, cats); }
module.exports = { solve, conflict, completed };
