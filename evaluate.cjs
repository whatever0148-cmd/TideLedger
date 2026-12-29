const {records,evaluate}=require('./model.js')
const rows=records()
if(process.argv.includes('--csv')){
  console.log('month,route,due,paid,rent')
  for(const r of rows)console.log([r.month,r.route,r.due,r.paid,r.rent].join(','))
}else{
  const {trainN,testN,positives,scores}=evaluate(rows)
  console.log({trainN,testN,positives})
  console.table(scores.map(s=>({...s,brier:s.brier.toFixed(4),mae:s.mae.toFixed(2)})))
}
