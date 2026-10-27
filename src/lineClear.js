function completedLines(board,cats,marks){
  const rows=[],cols=[],n=board.size;
  for(let row=0;row<n;row++){
    let complete=true;
    for(let col=0;col<n;col++){
      const index=row*n+col;
      if(col===board.solution[row]?!cats.has(index):!marks.has(index)){complete=false;break;}
    }
    if(complete)rows.push(row);
  }
  for(let col=0;col<n;col++){
    let complete=true;
    for(let row=0;row<n;row++){
      const index=row*n+col;
      if(col===board.solution[row]?!cats.has(index):!marks.has(index)){complete=false;break;}
    }
    if(complete)cols.push(col);
  }
  return{rows,cols};
}
module.exports={completedLines};
