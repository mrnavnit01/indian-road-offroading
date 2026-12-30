import {readdirSync} from 'node:fs'
export function inventory(){
 const walk=(folder='')=>{try{return readdirSync('public/'+folder,{withFileTypes:true}).flatMap(f=>f.isDirectory()?walk(folder+f.name+'/'):/\.(hdr|png|webp|jpe?g|glb|mp3|ogg|wav)$/i.test(f.name)?[folder+f.name]:[])}catch{return []}}
 return walk()
}
