import os from 'node:os'
// Some containers allow listening but cannot enumerate network adapters.
// Use loopback in that case, while preserving normal Vite CLI flags on PCs.
try { os.networkInterfaces() } catch {
 const host=process.argv.indexOf('--host')
 if(host!==-1&&!process.argv[host+1]){
   process.argv.push('127.0.0.1')
   console.log('Network interface list unavailable. Using localhost only.')
 }
}
await import('./node_modules/vite/bin/vite.js')
