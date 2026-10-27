const test = require('node:test');
const assert = require('node:assert/strict');
const puzzles = require('../src/puzzles.js');
const { solve, conflict, completed } = require('../src/logic');

test('one hundred progressive boards have a unique solution and blank late starts', () => {
  assert.equal(puzzles.length, 100);
  for (const [size, count] of [[5, 10], [6, 10], [7, 20], [8, 20], [9, 20], [10, 20]]) assert.equal(puzzles.filter(p => p.size === size).length, count);
  assert.equal(new Set(puzzles.map(p => `${p.size}:${p.regions.join(',')}:${p.givens.join(',')}`)).size, 100);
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
