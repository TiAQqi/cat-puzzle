const test = require('node:test');
const assert = require('node:assert/strict');
const puzzles = require('../src/puzzles.js');
const { solve, conflict, completed } = require('../src/logic');

test('every size includes both occupied and empty centres, without a guaranteed cat cell', () => {
  for (const size of new Set(puzzles.map(board => board.size))) {
    const chapter = puzzles.filter(board => board.size === size);
    const low = Math.floor((size - 1) / 2), high = Math.floor(size / 2);
    const central = chapter.filter(board => board.solution.some((col, row) => row >= low && row <= high && col >= low && col <= high));
    assert.ok(central.length > 0 && central.length < chapter.length, `${size}: centre bias`);
    if (size === 6) assert.equal(central.length, 5);
    for (let row = 0; row < size; row++) assert.ok(new Set(chapter.map(board => board.solution[row])).size > 1);
  }
});

test('160 progressive boards have a unique solution and blank late starts', () => {
  assert.equal(puzzles.length, 160);
  for (const [size, count] of [[5, 10], [6, 10], [7, 20], [8, 20], [9, 20], [10, 80]]) assert.equal(puzzles.filter(p => p.size === size).length, count);
  assert.equal(new Set(puzzles.map(p => `${p.size}:${p.regions.join(',')}:${p.givens.join(',')}`)).size, 160);
  for (const [level,board] of puzzles.entries()) {
    if(level>0)assert.ok(puzzles[level-1].size<=board.size);
    if(level<20)assert.ok(board.givens.length>0,board.id);
    if(level>=20)assert.deepEqual(board.givens,[],board.id);
    assert.equal(board.regions.length, board.size ** 2);
    assert.equal(new Set(board.regions).size, board.size);
    const solutions = solve(board);
    assert.equal(solutions.length, 1, board.id);
    assert.deepEqual(solutions[0], board.solution, board.id);
    const cats = new Set(board.solution.map((col, row) => row * board.size + col));
    assert.equal(conflict(board, cats), false, board.id);
    assert.equal(completed(board, cats), true, board.id);
    for (const given of board.givens) assert.ok(cats.has(given));
    for(let region=0;region<board.size;region++){
      const start=board.regions.indexOf(region),seen=new Set([start]),queue=[start];
      for(const index of queue){
        const row=Math.floor(index/board.size),col=index%board.size;
        for(const [r,c] of [[row-1,col],[row+1,col],[row,col-1],[row,col+1]]){
          if(r<0||c<0||r>=board.size||c>=board.size)continue;
          const next=r*board.size+c;
          if(board.regions[next]===region&&!seen.has(next)){seen.add(next);queue.push(next);}
        }
      }
      assert.equal(seen.size,board.regions.filter(value=>value===region).length,board.id);
    }
  }
});
