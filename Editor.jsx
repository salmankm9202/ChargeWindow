import React,{useState} from 'react'
export default function Editor({input,apply}){
 const [slot,choose]=useState(18)
 const prices=input.prices
 return <section><h2>Tariff editor</h2><p>Select an hour and change the tariff. Prices repeat at midnight.</p>
 <div className="tariffs">{prices.map((rate,h)=><button key={h} aria-pressed={slot===h} onClick={()=>choose(h)}>
 <small>{String(h).padStart(2,'0')}:00</small><br/>{rate} ct</button>)}</div>
 <label>Price for {slot}:00 · {prices[slot]} ct/kWh<input type="range" min="0" max={Math.max(80,prices[slot])} value={prices[slot]} onChange={e=>apply({...input,prices:prices.map((v,i)=>slot===i?+e.target.value:v)})}/></label>
 <label>Battery · {input.capacity} kWh<input type="range" min="10" max="200" value={input.capacity} onChange={e=>apply({...input,capacity:+e.target.value})}/></label></section>
}
