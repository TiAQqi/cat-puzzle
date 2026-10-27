const {solve}=require('../src/logic');
let seed=20260928;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function candidate(n){
  const cols=shuffle(Array.from({length:n},(_,i)=>i));
  if(cols.some((col,row)=>row&&Math.abs(col-cols[row-1])<=1))return null;
  const regions=Array(n*n).fill(-1);let frontier=[];
  const singleton=new Set(shuffle(Array.from({length:n},(_,i)=>i)).slice(0,Math.min(n>=10?5:n===7?3:4,n-2)));
  for(let row=0;row<n;row++){let i=row*n+cols[row];regions[i]=row;if(!singleton.has(row))frontier.push(i);}
  while(frontier.length){let next=[];for(const i of shuffle(frontier)){
    const row=Math.floor(i/n),col=i%n;
    for(const [r,c] of shuffle([[row-1,col],[row+1,col],[row,col-1],[row,col+1]])){
      if(r<0||c<0||r>=n||c>=n)continue;let j=r*n+c;if(regions[j]!==-1)continue;
      regions[j]=regions[i];next.push(j);
    }
  }frontier=next;}
  return {size:n,regions,givens:[],solution:cols};
}
for(const n of [5,6,7,8,9,10]){
  let unique=0,valid=0,start=Date.now(),minimum=Infinity,maximum=0;
  for(let i=0;i<10000;i++){
    const board=candidate(n);if(!board)continue;valid++;
    const count=solve(board).length;if(count===1)unique++;minimum=Math.min(minimum,count);maximum=Math.max(maximum,count);
  }
  console.log(n,{valid,unique,minimum,maximum,ms:Date.now()-start});
}
