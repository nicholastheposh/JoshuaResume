import {readFileSync,writeFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
const bundled=html.replace(/<script[^>]+src="([^"]+)"[^>]*><\/script>/,(_,src)=>'<script type="module">'+readFileSync('dist'+src,'utf8').replaceAll('</script','<\\/script')+'</script>')
writeFileSync('Play.html',bundled)
