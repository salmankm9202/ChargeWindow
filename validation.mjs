export function check(input,config){
  if(!input || typeof input!=='object')throw Error('Expected a scenario object')
  for(const [key,label,lo,hi,step] of config.controls){
    const v=input[key]
    if(!Number.isFinite(v)||v<lo||v>hi||Math.abs((v-lo)/step-Math.round((v-lo)/step))>1e-7)
      throw Error(label+' must be between '+lo+' and '+hi+' in steps of '+step)
  }
}
export function records(rows,min,max){
  if(!Array.isArray(rows)||rows.length<min||rows.length>max)throw Error('Expected '+min+' to '+max+' records')
  const ids=new Set()
  for(const row of rows){
    if(!row||typeof row.id!=='string'||!/^[A-Za-z0-9-]{1,24}$/.test(row.id)||ids.has(row.id))throw Error('Missing or duplicate record ID')
    ids.add(row.id)
  }
}
export function integer(value,min,max){
  if(!Number.isInteger(value)||value<min||value>max)throw Error('Expected integer between '+min+' and '+max)
}
export const round=v=>Math.round(v*100)/100
