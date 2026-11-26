const fs = require('node:fs');
const path = require('node:path');
const { solve } = require('../src/logic');
const { analyze } = require('../src/deduction');
const existing = require('../src/puzzles');
let seed = 20261029;
function rand() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function shuffled(items) { const copy = [...items]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; }
function make(size, minimumScore = 0) {
  for (let attempt = 0; attempt < 3000000; attempt++) {
    const columns = shuffled(Array.from({ length: size }, (_, i) => i));
    if (columns.some((col, row) => row && Math.abs(col - columns[row - 1]) <= 1)) continue;
    const regions = Array(size * size).fill(-1);
    let frontier = [];
    const counts = Array(size).fill(1);
    const small = new Set(shuffled(Array.from({ length: size }, (_, i) => i)).slice(0, size - 3));
    const caps = Array.from({ length: size }, (_, i) => small.has(i) ? 2 + (rand() < (minimumScore ? .8 : .25) ? 1 : 0) : size * size);
    for (let row = 0; row < size; row++) {
      const index = row * size + columns[row]; regions[index] = row;
      frontier.push(index);
    }
    while (frontier.length) {
      const next = [];
      for (const index of shuffled(frontier)) {
        const row = Math.floor(index / size), col = index % size;
        const neighbors = shuffled([[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]]);
        for (const [r, c] of neighbors) {
          if (counts[regions[index]] >= caps[regions[index]]) break;
          if (r < 0 || c < 0 || r >= size || c >= size) continue;
          const target = r * size + c;
          if (regions[target] !== -1) continue;
          regions[target] = regions[index]; counts[regions[index]]++; next.push(target);
        }
      }
      frontier = next;
    }
    if (regions.includes(-1)) continue;
    const regionSizes = Array(size).fill(0);
    regions.forEach(region => regionSizes[region]++);
    if (regionSizes.some(count => count < 2)) continue;
    const board = { size, regions, givens: [] };
    const solutions = solve(board);
    if(solutions.length !== 1)continue;
    const analysis = analyze(board);
    if (!analysis.solved || analysis.exclusions < size - 7 || analysis.score < minimumScore) continue;
    if (solutions.length === 1) return { ...board, solution: solutions[0], difficulty: { score: analysis.score, deductions: analysis.exclusions } };
  }
  throw new Error(`Could not make size ${size}`);
}
// Preserve unchanged boards and their records. Rebuild only the biased 6x6 chapter.
const boards = existing.slice(0, 100);
const seen = new Set(boards.map(board => `${board.size}:${board.regions.join(',')}:${board.givens.join(',')}`));
function hasCentralCat(board) {
  const low = Math.floor((board.size - 1) / 2), high = Math.floor(board.size / 2);
  return board.solution.some((col, row) => row >= low && row <= high && col >= low && col <= high);
}
const introduction = [];
const centralCounts = [0, 0];
while (introduction.length < 10) {
  const board = make(6);
  const central = Number(hasCentralCat(board));
  if (centralCounts[central] >= 5) continue;
  const key = `6:${board.regions.join(',')}:`;
  if (seen.has(key)) continue;
  seen.add(key); centralCounts[central]++;
  // Keep a single introductory given away from the centre.
  board.givens = [board.solution.map((col, row) => row * 6 + col).find(index => index < 12 || index >= 24)];
  const analysis = analyze(board);
  board.difficulty = { score: analysis.score, deductions: analysis.exclusions };
  introduction.push(board);
}
introduction.sort((a, b) => a.difficulty.score - b.difficulty.score);
introduction.forEach((board, i) => { board.id = `level-${i + 11}`; boards[i + 10] = board; });
for (const [size, target] of [[10, 60]]) {
  const pool = [];
  const minimumScore = 38;
  while (pool.length < target * 2) {
    const board = make(size, minimumScore);
    const key = `${board.size}:${board.regions.join(',')}:${board.givens.join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    pool.push(board);
    if (pool.length % 20 === 0) console.log(`${size}x${size}: ${pool.length} logical puzzles ready`);
  }
  pool.sort((a, b) => a.difficulty.score - b.difficulty.score);
  for (let i = 0; i < target; i++) {
    const board = pool[Math.floor(i * (pool.length - 1) / (target - 1))];
    board.id = `level-${boards.length + 1}`;
    boards.push(board);
  }
}
fs.writeFileSync(path.join(__dirname, '../src/puzzles.js'), 'module.exports = [\n' + boards.map(board => '  ' + JSON.stringify(board)).join(',\n') + '\n];\n');
console.log(`Generated ${boards.length} unique-solution puzzles`);
