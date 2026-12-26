import Editor from './Editor.jsx'
import React,{useEffect,useState,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {config as c,validate,compute} from './model.mjs'
import example from './sample.json'
const demo=location.pathname.endsWith('.html')||location.protocol==='file:'
const storage=c.name+'-scenarios-v1'
async function api(path,body){
  const r=await fetch('/api/history'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  const data=await r.json()
  if(!r.ok)throw Error(data.error)
  return data
}
function download(body,ext){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([body],{type:ext==='csv'?'text/csv':'application/json'}))
  link.download=c.name+'.'+ext;link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function plotWidth(values){return Math.max(1,...values.flat().map(Math.abs))}
function Plot({result:r}){
  const max=plotWidth(r.series.map(s=>s.slice(1)))
  return <section><div className="row"><h2>{c.chart}</h2><div className="legend"><i/>{c.legend[0]}<i/>{c.legend[1]}</div></div>
    <div className="chart">{r.series.map(([key,a,b],i)=>
      <div className="pair" key={i} title={key+' · '+c.legend[0]+' '+a+' / '+c.legend[1]+' '+b}>
        <div className="plot"><span style={{height:Math.abs(a)/max*100+'%'}}/><span style={{height:Math.abs(b)/max*100+'%'}}/></div><small>{key}</small>
      </div>)}</div><p>{r.insight}</p>
  </section>
}
function App(){
  const [input,setInput]=useState(example),[old,compare]=useState(null),[history,list]=useState([])
  const [query,filter]=useState(''),[name,rename]=useState('Scenario 1'),[notice,notify]=useState(''),[help,toggle]=useState(false)
  const result=useMemo(()=>compute(input),[input])
  const rows=result.rows.filter(r=>r.join(' ').toLowerCase().includes(query.toLowerCase()))
  function restore(next){validate(next);compute(next);setInput(next);filter('');notify('')}
  function report(e){notify(e.message)}
  async function refresh(){list(demo?JSON.parse(localStorage.getItem(storage)||'[]'):await api(''))}
  useEffect(()=>{refresh().catch(report)},[])
  async function save(){
    if(!name.trim())return notify('Name your scenario first.')
    const item={label:name.trim(),input}
    if(demo){
      const runs=JSON.parse(localStorage.getItem(storage)||'[]')
      if(runs.length>=50)throw Error('Archive full. Export before clearing site data.')
      localStorage.setItem(storage,JSON.stringify([{...item,id:Date.now()},...runs]))
    }else await api('',item)
    await refresh();notify('Saved '+name);rename('Scenario '+(history.length+2))
  }
  async function load(id){
    if(!id)return
    const data=demo?history.find(v=>v.id===+id):await api('/'+id)
    restore(data.input);notify('Scenario restored')
  }
  async function importFile(el){
    const f=el.files[0];el.value=''
    if(!f)return
    if(f.size>150000)throw Error('Limit 150 KB')
    const data=JSON.parse(await f.text())
    restore(data.input??data)
  }
  function exportRows(){
    const esc=v=>'"'+String(typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'"+v:v).replaceAll('"','""')+'"'
    download([c.columns,...rows].map(row=>row.map(esc).join(',')).join('\r\n'),'csv')
  }
  return <>
   <header><strong><em>{c.mark}</em>{c.name}</strong><small>{demo?'Local browser demo':'Node.js · SQLite'} / Synthetic example</small>
    <nav><button onClick={()=>{restore(example);compare(null)}}>Reset</button><label className="button">Import JSON<input type="file" hidden accept=".json" onChange={e=>importFile(e.target).catch(report)}/></label>
    <button className="main" onClick={()=>download(JSON.stringify({input,output:result},null,2),'json')}>Export run ↓</button></nav></header>
   <div className="heading row"><div><small>{c.category}</small><h1>{c.title}</h1></div><button onClick={()=>toggle(!help)}>{help?'Hide guide':'How it works'}</button></div>
   {help&&<section><h2>Method</h2><p>{c.method}</p><h2>Try this</h2><p>{c.try}</p><p>{c.limit}</p></section>}
   <div className="layout"><aside>
    <h2>Scenario</h2><p>{c.hint}</p>
    {c.controls.map(([key,label,min,max,step])=><label key={key}>{label}<b>{input[key]}</b>
      <input type="range" value={input[key]} min={min} max={max} step={step} aria-label={label} onChange={e=>setInput({...input,[key]:+e.target.value})}/></label>)}
    <button className="main" onClick={()=>compare(old?null:result)}>{old?'Clear comparison':'Pin current baseline'}</button>
    <hr/><h2>Saved runs</h2><input aria-label="Scenario name" value={name} maxLength={70} onChange={e=>rename(e.target.value)}/>
    <button onClick={()=>save().catch(report)}>Save scenario</button>
    <select aria-label="Restore saved run" value="" onChange={e=>load(e.target.value).catch(report)}><option value="">Restore saved run</option>{history.map((r,i)=><option value={r.id} key={r.id}>{history.length-i} · {r.label}</option>)}</select>
    <output role="status">{notice}</output>
   </aside><div className="workspace">
    <div className="metrics">{Object.entries(result.metrics).map(([label,value])=><section key={label}><small>{label}</small><strong>{value}</strong>{old&&<output>Δ {+(value-old.metrics[label]).toFixed(3)}</output>}</section>)}</div>
    <Plot result={result}/>
    <Editor input={input} result={result} apply={setInput}/>
    <section><div className="row"><h2>{c.detail} · {rows.length}</h2><nav><input type="search" placeholder="Filter results" aria-label="Filter results" value={query} onChange={e=>filter(e.target.value)}/><button onClick={exportRows}>CSV ↓</button></nav></div>
    <div className="scroll"><table><thead><tr>{c.columns.map(col=><th key={col}>{col}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div>
    {!rows.length&&<p>No matching rows. Clear the filter to show all results.</p>}</section>
   </div></div><footer>{c.limit}</footer>
  </>
}
createRoot(document.querySelector('main')).render(<App/>)
