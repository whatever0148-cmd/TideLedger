const {test}=require('node:test')
const assert=require('node:assert/strict')
const {ledger,records,train,forecast,evaluate}=require('./model.js')

test('default experiment and settlement boundary',()=>{
  assert.equal(ledger(4).buffer,0)
  assert.deepEqual(ledger(21).intervals,[[6,20]])
  assert.equal(ledger(21).buffer,1400)
  assert.equal(ledger(21).days,15)
  assert.equal(ledger(6).days,0)
  assert.deepEqual(ledger(7).intervals,[[6,6]])
  assert.equal(ledger(30).buffer,2000)
})
test('all 900 pairs retain identical totals and exact minimum buffers',()=>{
  for(let a=1;a<=30;a++) for(let b=1;b<=30;b++){
    const A=ledger(a),B=ledger(b)
    for(const [p,r] of [[a,A],[b,B]]){
      assert.equal(r.balances.at(-1),400)
      assert.equal(r.days,Math.max(0,p-6))
      assert.deepEqual(r.intervals,p>6?[[6,p-1]]:[])
      assert.ok(r.balances.every(v=>v+r.buffer>=0))
      if(r.buffer) assert.ok(r.balances.some(v=>v+r.buffer-1<0))
    }
    for(let d=1;d<=30;d++)assert.equal(A.balances[d-1]-B.balances[d-1],2400*((d>=a)-(d>=b)))
  }
})
test('separate negative intervals merge only across adjacent negative closes',()=>{
  assert.deepEqual(ledger(5,[[2,200],[6,2400]]).intervals,[[2,4],[6,30]])
})
test('invalid payout days rejected',()=>{
  for(const v of [0,31,4.5,NaN,'5']) assert.throws(()=>ledger(v),RangeError)
})
test('repeatable data, all training invoices settled before evaluation',()=>{
  const rows=records()
  assert.deepEqual(rows,records())
  assert.equal(rows.length,1800)
  assert.ok(rows.every(r=>r.paid>=1&&r.paid<=30))
  assert.equal(rows[1439].month,24)
  assert.equal(rows[1440].month,25)
  const report=evaluate(rows)
  assert.equal(report.trainN,1440)
  assert.equal(report.testN,360)
  assert.equal(report.positives,282)
  for(const r of rows.slice(1440))r.paid=1
  assert.deepEqual(evaluate(rows).model,report.model)
  assert.equal(evaluate(rows).positives,0)
})
test('every route and due date matches direct replay',()=>{
  const history=records().slice(0,1440),m=train(history)
  for(let route=0;route<3;route++)for(let due=3;due<=21;due++){
    const n=history.filter(r=>r.route===route).map(r=>Math.max(0,due+r.paid-r.due-6))
    const f=forecast(m,route,due)
    assert.equal(f.risk,n.filter(Boolean).length/n.length)
    assert.equal(f.days,n.reduce((s,v)=>s+v,0)/n.length)
  }
})
test('independent held-out scores from date differences alone',()=>{
  const rows=records(),past=rows.slice(0,1440)
  const report=evaluate(rows)
  for(let i=0;i<3;i++){
    let squared=0,absolute=0,missed=0,falseAlarms=0
    for(const row of rows.slice(1440)){
      const actual=Math.max(0,row.paid-row.rent)
      const predicted=i===0?[0]:i===1?[Math.max(0,row.due-row.rent)]:
        past.filter(r=>r.route===row.route).map(r=>Math.max(0,row.due+r.paid-r.due-row.rent))
      const risk=predicted.filter(Boolean).length/predicted.length
      const mean=predicted.reduce((sum,v)=>sum+v,0)/predicted.length
      squared+=(risk-Number(actual>0))**2
      absolute+=Math.abs(actual-mean)
      if(actual&&risk<.5)missed++
      if(!actual&&risk>=.5)falseAlarms++
    }
    const s=report.scores[i]
    assert.ok(Math.abs(s.brier-squared/360)<1e-12)
    assert.ok(Math.abs(s.mae-absolute/360)<1e-12)
    assert.deepEqual([s.missed,s.falseAlarms],[missed,falseAlarms])
  }
})
