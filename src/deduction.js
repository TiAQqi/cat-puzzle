// Logical deductions only: this module never reads board.solution or trusts player Xs.
const cache = new WeakMap();
function geometry(board) {
  if (cache.has(board)) return cache.get(board);
  const n = board.size, count = n * n;
  const units = [];
  for (let kind = 0; kind < 3; kind++) for (let id = 0; id < n; id++) {
    const cells = [];
    for (let i = 0; i < count; i++) {
      if ((kind === 0 ? Math.floor(i / n) : kind === 1 ? i % n : board.regions[i]) === id) cells.push(i);
    }
    units.push({ kind, id, cells, name: kind === 0 ? `第 ${id + 1} 行` : kind === 1 ? `第 ${id + 1} 列` : '这片颜色区域' });
  }
  const clashes = Array.from({ length: count }, (_, a) => {
    const ar = Math.floor(a / n), ac = a % n;
    return Uint8Array.from({ length: count }, (_, b) => {
      const br = Math.floor(b / n), bc = b % n;
      return ar === br || ac === bc || board.regions[a] === board.regions[b] || Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1 ? 1 : 0;
    });
  });
  const value = { units, clashes, count };
  cache.set(board, value);
  return value;
}
function candidatesFor(board, cats) {
  const { count, clashes } = geometry(board);
  const candidates = new Set();
  for (let i = 0; i < count; i++) if (![...cats].some(cat => clashes[cat][i])) candidates.add(i);
  return candidates;
}
function nextStep(board, cats, candidates) {
  const { units, clashes } = geometry(board);
  const groups = units.filter(unit => !unit.cells.some(i => cats.has(i)))
    .map(unit => ({ ...unit, available: unit.cells.filter(i => candidates.has(i)) }));
  for (const group of groups) {
    if (!group.available.length) return { type: 'contradiction', group };
    if (group.available.length === 1) {
      return { type: 'place', cells: group.available, evidence: group.cells, title: '找到唯一位置',
        lines: [`${group.name}只能有一只猫，`, '排除冲突后，只剩描边这一格。'], weight: 1 };
    }
  }
  // A unit must contain one cat. Any cell conflicting with EVERY candidate in
  // that unit is impossible, including row/column locks and shared neighbours.
  for (const group of groups.slice().sort((a,b)=>a.available.length-b.available.length||b.kind-a.kind)) {
    const inside = new Set(group.available);
    const cells = [...candidates].filter(i => !inside.has(i) && group.available.every(j => clashes[i][j]));
    if (!cells.length) continue;
    return { type: 'exclude', cells, evidence: group.available, title: '沿着线索排除',
      lines: [group.kind===2?'描边的同色格中必有一只猫，':`${group.name}的描边格中必有一只猫，`, '橙色叉号格与它们都冲突，可排除。'], weight: 4 };
  }
  return null;
}
function applyStep(board, cats, candidates, step) {
  if (step.type === 'place') {
    const index = step.cells[0];
    cats.add(index);
    for (const cell of candidates) if (geometry(board).clashes[index][cell]) candidates.delete(cell);
  } else if (step.type === 'exclude') step.cells.forEach(i => candidates.delete(i));
}
function analyze(board) {
  const cats = new Set(board.givens || []), candidates = candidatesFor(board, cats), steps = [];
  let score = 0, exclusions = 0;
  while (cats.size < board.size) {
    const step = nextStep(board, cats, candidates);
    if (!step || step.type === 'contradiction') break;
    steps.push(step); score += step.weight;
    if (step.type === 'exclude') exclusions++;
    applyStep(board, cats, candidates, step);
  }
  return { solved: cats.size === board.size, score, exclusions, steps, cats: [...cats] };
}
function explainHint(board, placed, marks) {
  const cats = new Set(placed), candidates = candidatesFor(board, cats);
  while (cats.size < board.size) {
    const step = nextStep(board, cats, candidates);
    if (!step || step.type === 'contradiction') return null;
    if (step.type === 'place') return step;
    if (step.cells.some(i => !marks.has(i))) return step;
    applyStep(board, cats, candidates, step);
  }
  return null;
}
module.exports = { analyze, explainHint, geometry };
