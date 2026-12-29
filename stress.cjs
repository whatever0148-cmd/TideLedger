// A stronger baseline and a deliberately unfavourable change in payment behaviour.
const {records,train,forecast,bills,evaluate}=require('./model.js')
const assert=require('node:assert/strict')
const rows=records()
const history=rows.filter(x=>x.month<=24)
const held=rows.filter(x=>x.month>24)
const fit=train(history)
// Pool the observed lags by giving every route the entire training history.
const pooled=train(history.flatMap(row=>[0,1,2].map(route=>({...row,route}))))
function score(data,model){
  let sum=0, misses=0, alerts=0
  for(const x of data){
    const calendar=[[x.rent,900,'Rent'],...bills.slice(1)]
    const p=forecast(model,x.route,x.due,calendar).risk
    const gap=Number(x.paid>x.rent)
    sum+=(p-gap)**2
    if(gap && p<0.5) misses++
    if(!gap && p>=0.5) alerts++
  }
  return {brier:sum/data.length,misses,alerts}
}
const swapped=held.map(x=>({...x,route:2-x.route}))
const base=score(held,fit)
assert.ok(Math.abs(base.brier-evaluate(rows).scores[2].brier)<1e-12)
assert.deepEqual(score(held,pooled),score(swapped,pooled))
assert.equal(pooled[0].n,1440)
console.table({pooled:score(held,pooled),byRoute:base,routeLabelsSwapped:score(swapped,fit)})
