const test = require('node:test');
const assert = require('node:assert/strict');
const puzzles = require('../src/puzzles');
const { analyze, explainHint } = require('../src/deduction');

test('all boards can be completed by explanations without reading the answer', () => {
  for (const puzzle of puzzles) {
    const { solution, ...board } = puzzle;
    Object.defineProperty(board, 'solution', { get() { throw new Error('Hints must reason, not read the answer'); } });
    const answers = new Set(solution.map((col, row) => row * board.size + col));
    const cats = new Set(board.givens), marks = new Set();
    let count = 0;
    while (cats.size < board.size && count++ < 200) {
      const hint = explainHint(board, cats, marks);
      assert.ok(hint, `${board.id}: missing explanation`);
      if (hint.type === 'place') {
        assert.ok(answers.has(hint.cells[0]), `${board.id}: incorrect placement`);
        cats.add(hint.cells[0]); marks.delete(hint.cells[0]);
      } else for (const index of hint.cells) {
        assert.ok(!answers.has(index), `${board.id}: excluded a solution`);
        marks.add(index);
      }
    }
    assert.equal(cats.size, board.size, board.id);
    assert.ok(analyze(board).solved, board.id);
  }
});

test('incorrect player Xs cannot trick the hint into a wrong answer', () => {
  for (const board of puzzles) {
    const missing = board.solution.map((col, row) => row * board.size + col).find(i => !board.givens.includes(i));
    const cats = new Set(board.solution.map((col, row) => row * board.size + col).filter(i => i !== missing));
    const hint = explainHint(board, cats, new Set([missing]));
    assert.equal(hint.type, 'place');
    assert.deepEqual(hint.cells, [missing]);
  }
});

test('later boards have no single-cell giveaways and increasing deduction scores within each size', () => {
  for (let i = 20; i < puzzles.length; i++) {
    const board = puzzles[i], counts = Array(board.size).fill(0);
    board.regions.forEach(region => counts[region]++);
    assert.ok(counts.every(count => count >= 2), board.id);
    const result = analyze(board);
    assert.equal(result.score, board.difficulty.score);
    assert.ok(result.exclusions >= board.size - 7, board.id);
    if (i >= 100) assert.ok(result.exclusions >= 7, board.id);
    if (i > 20 && i !== 100 && puzzles[i - 1].size === board.size) assert.ok(board.difficulty.score >= puzzles[i - 1].difficulty.score);
  }
});
