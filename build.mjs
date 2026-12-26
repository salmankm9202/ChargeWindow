import {build} from 'esbuild'
import {readFileSync,writeFileSync} from 'node:fs'
import {config} from './model.mjs'
const {outputFiles}=await build({entryPoints:['app.jsx'],bundle:true,write:false,minify:true,legalComments:'inline',define:{'process.env.NODE_ENV':'"production"'}})
const script=outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
writeFileSync('index.html',`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${config.name} · ${config.title}</title>
<style>:root{--accent:${config.color}}${readFileSync('style.css','utf8')}</style><body><main></main><script>${script}</script></body></html>`)
