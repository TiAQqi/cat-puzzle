const test=require('node:test');
const assert=require('node:assert/strict');
const {dailyRecords,monthDays,shiftMonth,calendarAction}=require('../src/dailyCalendar');
test('calendar handles leap years, six rows and year boundaries',()=>{
  assert.equal(monthDays('2024-02').length,29);assert.equal(monthDays('2025-02').length,28);
  const august=monthDays('2026-08');assert.equal(august[30].y,460);
  assert.equal(shiftMonth('2026-01',-1),'2025-12');assert.equal(shiftMonth('2026-12',1),'2027-01');
});
test('only valid completed dates count, with no continuity requirement',()=>{
  const records=dailyRecords({'2026-10-01':1000,'2026-10-10':2000,'2026-10-30':3000,'2026-10-31':1,'2026-02-30':1,'bad':1,'2026-10-02':-1,'2026-10-03':'1000'},'2026-10-30');
  assert.deepEqual(Object.keys(records),['2026-10-01','2026-10-10','2026-10-30']);
});
test('date hit testing ignores blank cells and future dates',()=>{
  const state={calendarMonth:'2026-10',calendarToday:'2026-10-30'};
  assert.equal(calendarAction(35,245,state),null);
  const days=monthDays(state.calendarMonth),today=days[29],future=days[30];
  assert.equal(calendarAction(today.x+20,today.y+20,state),'2026-10-30');
  assert.equal(calendarAction(future.x+20,future.y+20,state),null);
  assert.equal(calendarAction(195,740,state),'play');
});
