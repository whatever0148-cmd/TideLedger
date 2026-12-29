"use strict"
const Tide = (() => {
  const income = 2400
  const bills = [[6,900,'Rent'],[12,300,'Software'],[18,200,'Utilities'],[26,600,'Materials']]
  const routes = ['Direct','Studio','Agency']
  function ledger(paid, calendar=bills) {
    if (!Number.isInteger(paid) || paid<1 || paid>30) throw RangeError('Expected day 1 to 30')
    const balances=[], intervals=[]
    let balance=0, buffer=0, days=0
    for(let day=1;day<=30;day++){
      if(day===paid) balance+=income
      for(const [date,amount] of calendar) if(day===date) balance-=amount
      if(balance<0){
        if(days===0 || intervals.at(-1)[1]!==day-1) intervals.push([day,day])
        else intervals.at(-1)[1]=day
        days++
        buffer=Math.max(buffer,-balance)
      }
      balances.push(balance)
    }
    return {balances,intervals,days,buffer}
  }

  // Independent artificial invoices. Each month finishes before the next begins.
  function records(seed=60817) {
    const random=n=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      return Math.floor(seed/4294967296*n)
    }
    const delays=[[-2,-1,0,0,0,1,2,4],[-1,0,0,1,2,3,5,7],[0,1,2,3,4,5,7,9]]
    return Array.from({length:1800},(_,i)=>{
      const route=random(3),due=3+random(19),rent=4+random(8)
      const paid=due+delays[route][random(8)]
      return {month:1+Math.floor(i/60),route,due,paid,rent}
    })
  }
  function train(history) {
    return routes.map((_,r)=>{
      const counts=new Map()
      for(const {route,due,paid} of history) if(route===r){
        const lag=paid-due
        counts.set(lag,(counts.get(lag)||0)+1)
      }
      const n=Array.from(counts.values()).reduce((a,b)=>a+b,0)
      if(!n) throw Error('Missing payout route')
      return {n,weights:Array.from(counts,([lag,count])=>({lag,count})).sort((a,b)=>a.lag-b.lag)}
    })
  }
  function forecast(model,route,due,calendar=bills) {
    const {weights,n}=model[route]
    let gaps=0,total=0
    for(const {lag,count} of weights) {
      const {days}=ledger(due+lag,calendar)
      if(days) gaps+=count
      total+=days*count
    }
    return {risk:gaps/n,days:total/n,gaps,n}
  }
  function evaluate(data=records()){
    const trainSet=data.filter(r=>r.month<=24), test=data.filter(r=>r.month>24)
    const model=train(trainSet)
    const scores=['Monthly surplus','Paid on due date','Learned timing'].map(name=>({name,brier:0,mae:0,missed:0,falseAlarms:0}))
    let positives=0
    for(const {route,due,rent,paid} of test){
      const calendar=[[rent,900,'Rent'],...bills.slice(1)]
      const estimates=[{risk:0,days:0},{days:ledger(due,calendar).days},forecast(model,route,due,calendar)]
      const actual=ledger(paid,calendar).days, event=Number(actual>0)
      positives+=event
      estimates.forEach(({risk,days},i)=>{
        const p=risk??Number(days>0), s=scores[i]
        s.brier+=(p-event)**2/test.length
        s.mae+=Math.abs(days-actual)/test.length
        if(p<0.5 && event) s.missed++
        if(p>=0.5 && !event) s.falseAlarms++
      })
    }
    return {scores,positives,model,trainN:trainSet.length,testN:test.length}
  }
  return {income,bills,routes,ledger,records,train,forecast,evaluate}
})()
if(typeof module!=='undefined') module.exports=Tide
