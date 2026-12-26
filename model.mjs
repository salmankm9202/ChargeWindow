import {check,integer,round} from './validation.mjs'
export const config={
 name:'ChargeWindow',mark:'CW',category:'EV / ENERGY PLANNING',title:'Overnight charging planner',color:'#086350',
 controls:[['arrival','Plug in at (hour)',0,23,1],['hours','Time connected (h)',1,24,1],['start','Initial charge (%)',0,100,1],['target','Target charge (%)',0,100,1],['power','Charger (kW)',1,22,1],['efficiency','Efficiency (%)',70,100,1]],
 chart:'Grid draw by hour · kWh',legend:['Price-aware','Immediate'],detail:'Hourly schedule',
 columns:['Hour','ct/kWh','Grid kWh','Battery %','Cost €','Immediate kWh'],
 hint:'Adjust your parking window, charge target and charger rating.',
 method:'Rank connected hours by energy price, then allocate up to the charger limit in that order. Restore chronological order to calculate the state of charge. Compare against immediate charging for exactly the same energy.',
 try:'Pin the default plan. Shorten the window to two hours and inspect the remaining battery deficit. Then try a faster charger.',
 limit:'Illustrative hourly tariffs, fixed efficiency and a constant charging rate. No vehicle connection, taper model or battery control.'
}
export function validate(p){
 check(p,config)
 integer(p.capacity,10,200)
 if(!Array.isArray(p.prices)||p.prices.length!==24)throw Error('Supply 24 hourly prices')
 p.prices.forEach(price=>integer(price,0,500))
}
export function compute(p){
 validate(p)
 const hours=Array.from({length:p.hours},(_,i)=>({i,h:(p.arrival+i)%24,price:p.prices[(p.arrival+i)%24]}))
 const needed=Math.max(0,p.target-p.start)*p.capacity/p.efficiency
 function allocate(order){
   let left=needed,cost=0
   const draw=Array(hours.length).fill(0)
   for(const slot of order){
     const units=Math.min(left,p.power)
     draw[slot.i]=units
     left-=units
     cost+=units*slot.price/100
   }
   return {draw,cost,missing:left*p.efficiency/100}
 }
 const smart=allocate([...hours].sort((a,b)=>a.price-b.price||a.i-b.i))
 const immediate=allocate(hours)
 let soc=p.start
 const rows=hours.map(({i,h,price})=>{
   const kwh=smart.draw[i]
   soc+=kwh*p.efficiency/p.capacity
   return [String(h).padStart(2,'0')+':00',price,round(kwh),round(soc),round(kwh*price/100),round(immediate.draw[i])]
 })
 return {metrics:{'Cost (€)':round(smart.cost),'Saved (€)':round(immediate.cost-smart.cost),'Final charge (%)':round(soc),'Missing (kWh)':round(smart.missing)},
   rows,series:rows.map(r=>[r[0].slice(0,2),r[2],r[5]]),
   insight:smart.missing>1e-6?'Target unreachable during this window. Increase the charging time or rated power.':
   'Target met. Charging immediately would cost €'+immediate.cost.toFixed(2)+'. Both plans draw the same energy.'}
}
