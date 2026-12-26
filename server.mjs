import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {validate,compute} from './model.mjs'

export function createApp(filename){
  const db=new DatabaseSync(filename)
  db.exec('CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY, label TEXT, payload TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP)')
  const server=createServer(async(req,res)=>{
    const reply=(status,value)=>{
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
      res.end(JSON.stringify(value))
    }
    try{
      const path=new URL(req.url,'http://localhost').pathname
      if(req.method==='GET'&&path==='/'){
        const page=readFileSync('index.html')
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
        return res.end(page)
      }
      if(req.method==='GET'&&path==='/api/history')
        return reply(200,db.prepare('SELECT id,label,created FROM history ORDER BY id DESC LIMIT 100').all())
      if(req.method==='GET'&&/^\/api\/history\/\d+$/.test(path)){
        const row=db.prepare('SELECT payload FROM history WHERE id=?').get(path.split('/').pop())
        return row?reply(200,JSON.parse(row.payload)):reply(404,{error:'Run not found'})
      }
      if(req.method==='POST'&&['/api/history','/api/run'].includes(path)){
        if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'Expected JSON'})
        const chunks=[]
        let size=0
        for await(const chunk of req){
          size+=chunk.length
          if(size>150000)return reply(413,{error:'Scenario exceeds 150 KB'})
          chunks.push(chunk)
        }
        const {input,label}=JSON.parse(Buffer.concat(chunks).toString())
        validate(input)
        const output=compute(input)
        if(path==='/api/run')return reply(200,output)
        if(typeof label!=='string'||!label.trim()||label.length>70)throw Error('Invalid label')
        const {lastInsertRowid:id}=db.prepare('INSERT INTO history(label,payload) VALUES(?,?)').run(label.trim(),JSON.stringify({input,output}))
        return reply(201,{id})
      }
      reply(404,{error:'Unknown endpoint'})
    }catch(error){
      if(error.code?.startsWith('ERR_SQLITE'))return reply(500,{error:'Could not access history'})
      reply(400,{error:error.message})
    }
  })
  server.on('close',()=>db.close())
  return server
}
if(import.meta.main)createApp(process.env.DB_FILE||'history.db').listen(Number(process.env.PORT||3310),'127.0.0.1')
