const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1400,height:2000}});
p.on('pageerror',e=>console.log('ERR',e.message,e.stack.split('\n')[1]));
await p.goto('file://'+require('path').resolve(__dirname,'sheet2.html')+(process.argv[3]||''));console.log(await p.title());await p.screenshot({path:process.argv[2]});await b.close()})()
