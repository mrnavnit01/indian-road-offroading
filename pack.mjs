import { readFileSync, writeFileSync } from 'node:fs'
const read=path=>readFileSync('dist/'+path,'utf8')
const page=read('index.html')
 .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,(_,path)=>'<script type="module">'+read(path).replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/,(_,path)=>'<style>'+read(path)+'</style>')
writeFileSync('dist/Indian-Road-Off-Roading.html',page)
