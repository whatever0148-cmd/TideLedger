"use strict"
const $=id=>document.getElementById(id)
const money=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US')
const names=['Nia','Sol'], colors=['#006566','#ae361e']
const days=Array.from({length:30},(_,i)=>i+1)
let dates=[4,21],selected=18,accounts
const svgText=(x,y,s,color='#405864',anchor='middle',size=13)=>`<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="${size}">${s}</text>`
const path=(d,c,w=1,extras='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${extras}/>`
const strands=(n,fn)=>Array.from({length:n},(_,j)=>fn(j/(n-1))).join('')
$('weave').innerHTML=colors.map((c,k)=>strands(36,t=>{
 const y=k?1-t:t
 return path(`M0 ${76+21*y} C90 ${108-75*t} 100 ${k?194-65*t:-54+87*t} 204 ${82+44*y-28*k} C271 ${k?12+106*y:190-75*y} 335 ${k?-58+88*y:174-106*y} 460 ${67+23*t}`,c,.89)
})).join('')
$('people').innerHTML=names.map((name,k)=>`<div class="person ${k?'b':'a'}">
<div class="line"><label for="pay${k}">${name}</label><output id="date${k}" for="pay${k}"></output></div>
<input type="range" id="pay${k}" aria-label="${name} payout day" min="1" max="30">
<div class="measure"><span><strong id="length${k}"></strong>negative days</span><span><strong id="buffer${k}"></strong>min. buffer</span></div>
<p class="period" id="period${k}"></p></div>`).join('')
function activity(day) {
 const list=names.flatMap((name,k)=>dates[k]===day?[name+' paid']:[])
 for(const [d,amt,label] of Tide.bills) if(d===day) list.push(label+' '+money(-amt))
 return list.join(' · ')||'No entries'
}
function chart(){
 const w=$('chart').clientWidth, mobile=w<560,h=mobile?258:338
 const left=mobile?48:68,right=w-12,step=(right-left)/29
 const x=d=>left+step*(d-1), y=n=>37+(2400-n)*(h-84)/4400
 let html=''
 for(const v of [2400,1200,0,-1000,-2000]){
   html+=svgText(left-9,y(v)+4,money(v),'#405864','end',mobile?11:13)
   html+=path('M'+left+' '+y(v)+'H'+right,v?'#cad0c5':'#132f40',v?.8:1.4,v?'stroke-dasharray="3 4"':'')
 }
 for(const d of [1,6,12,18,24,30]){
   html+=svgText(x(d),h-9,d===1?'Day 1':d)
 }
 for(const [d,amount,what] of Tide.bills){
   html+=path('M'+x(d)+' 25V'+(h-37),'#d7d7ca')
   html+=svgText(x(d),15,mobile?money(-amount):what+' '+money(-amount),'#4b6066','middle',mobile?11:13)
 }
 html+=path('M'+x(selected)+' 24V'+(h-36),'#152f40',1.4,'stroke-dasharray="4 3"')
 accounts.forEach(({balances},k)=>{
   const tone=colors[k]
   html+=strands(mobile?9:13,t=>{
     const points=balances.map((value,i)=>{
       const same=value===accounts[1-k].balances[i]
       const taper=mobile?5:9
       return y(value)+(same?(k?1:-1)*t:(2*t-1))*taper*(.82+.18*Math.sin(i*.93+2*k))
     })
     let d='M'+x(1)+' '+points[0]
     for(let i=1;i<30;i++){
       const a=x(i),b=x(i+1),p=points[i-1],q=points[i]
       const s=(t-.5)*.62
       d+=' C'+(a+step*(.56+s))+' '+p+' '+(b-step*(.56-s))+' '+q+' '+b+' '+q
     }
     return path(d,tone,mobile?.72:.86)
   })
 })
 for(const d of days) accounts.forEach(({balances},k)=>{
    const value=balances[d-1],same=value===accounts[1-k].balances[d-1]
    if(same&&k)return
    const important=d===selected||dates.includes(d)
    html+=`<circle cx="${x(d)}" cy="${y(value)}" r="${important?(mobile?4:6):mobile?1.65:2.7}" fill="#fffbed" stroke="${same?'#132f40':colors[k]}" stroke-width="${important?2:1}"/>`
 })
 const low=Math.max(...accounts.map(a=>a.buffer))
 if(low){
   const i=accounts.findIndex(a=>a.buffer===low),d=accounts[i].balances.indexOf(-low)+1
   const end=x(d)>w*.64
   html+=svgText(x(d)+(end?-8:8),y(-low)+(low===2000?-14:25),'Low '+money(-low),colors[i],end?'end':'start',mobile?12:15)
 }
 $('chart').innerHTML=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${html}</svg>`
}
function inspect(day){
 selected=day
 $('prev').disabled=day===1
 $('next').disabled=day===30
 $('dayInfo').innerHTML=`<b>Day ${day}</b><span>${activity(day)}</span>`+accounts.map((a,k)=>`<b class="${k?'b':'a'}">${names[k]} ${money(a.balances[day-1])}</b>`).join('')
 for(const tr of $('entries').rows) tr.classList.toggle('chosen',tr.rowIndex===day)
 chart()
}
function render(){
 accounts=dates.map(d=>Tide.ledger(d))
 accounts.forEach((a,k)=>{
   $('pay'+k).value=dates[k]
   $('pay'+k).setAttribute('aria-valuetext','Day '+dates[k])
   $('date'+k).textContent='Day '+dates[k]
   $('length'+k).textContent=a.days
   $('length'+k).nextSibling.textContent=a.days===1?'negative day':'negative days'
   $('buffer'+k).textContent=money(a.buffer)
   $('period'+k).textContent=a.days?'Below zero · '+a.intervals.map(([lo,hi])=>lo===hi?'Day '+lo:'Days '+lo+'–'+hi).join(', ').replaceAll('–','⁠–⁠'):'Never below zero'
 })
 $('entries').innerHTML=days.map(d=>`<tr><td>${d}</td><td>${activity(d)}</td>`+accounts.map(a=>`<td class="${a.balances[d-1]<0?'b':''}">${money(a.balances[d-1])}</td>`).join('')+'</tr>').join('')
 inspect(selected)
}
function pick(e){
 const w=$('chart').clientWidth,left=w<560?48:68
 const dx=e.clientX-$('chart').getBoundingClientRect().left
 inspect(Math.min(30,Math.max(1,1+Math.round(29*(dx-left)/(w-left-12)))))
}
$('chart').onpointermove=e=>{if(e.pointerType==='mouse')pick(e)}
$('chart').onclick=pick
$('prev').onclick=()=>inspect(selected-1)
$('next').onclick=()=>inspect(selected+1)
for(const k of [0,1]) $('pay'+k).oninput=e=>{dates[k]=+e.target.value;render()}
$('match').onclick=()=>{dates[1]=dates[0];render()}
$('swap').onclick=()=>{dates.reverse();render()}
$('reset').onclick=()=>{dates=[4,21];selected=18;render()}
window.addEventListener('resize',chart)
$('daily').addEventListener('toggle',()=>{if($('daily').open&&location.hash==='#daily') $('daily').scrollIntoView()})
document.querySelector('a[href="#daily"]').onclick=()=>{$('daily').open=true}
render()
const result=Tide.evaluate()
$('due').innerHTML=days.slice(2,21).map(d=>`<option value="${d}">Day ${d}</option>`).join('')
$('due').value=5
function updateRisk(){
 const f=Tide.forecast(result.model,$('route').selectedIndex,+$('due').value)
 $('prob').textContent=(100*f.risk).toFixed(1)+'%'
 $('history').textContent=`${f.gaps} of ${f.n} past delays would leave a gap on this calendar. The mean was ${f.days.toFixed(2)} negative days.`
 $('distribution').innerHTML=`<div style="width:${100*f.risk}%"></div>`
}
$('due').onchange=$('route').onchange=updateRisk
updateRisk()
$('actual').textContent=result.positives+' had a gap.'
$('scores').innerHTML=result.scores.map(s=>`<tr><td>${s.name}</td><td>${s.brier.toFixed(4)}</td><td>${s.mae.toFixed(2)}</td><td>${s.missed}</td><td>${s.falseAlarms}</td></tr>`).join('')
