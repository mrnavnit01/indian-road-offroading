import {inventory} from './assets.mjs'
import { defineConfig } from 'vite'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  define:{__FILES__:JSON.stringify(inventory())},base:'./',plugins:[tailwind()],
  build:{target:'es2022',assetsInlineLimit:2000000,chunkSizeWarningLimit:1600},
})
