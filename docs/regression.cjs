const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
async function probe(page,html){
 async function reset(){
 await page.goto('about:blank');await page.setContent(html,{timeout:5000})
 await page.evaluate(()=>{
 window.__blindspotClicks=[]
 document.addEventListener('click',e=>window.__blindspotClicks.push([...document.querySelectorAll('button')].indexOf(e.target.closest('button'))),true)
 document.addEventListener('submit',e=>e.preventDefault(),true)
 })
 }
 await reset()
 const buttons=page.locator('button'),count=await buttons.count(),rows=[]
 if(count>30)throw Error('Use a smaller fixture (up to 30 buttons).')
 for(let i=0;i<count;i++){
 await reset();const el=buttons.nth(i)
 if(!await el.isVisible()||!await el.isEnabled())continue
 const r=await el.evaluate(e=>({label:e.getAttribute('aria-label')||e.innerText||'(unnamed)',tag:e.outerHTML.split('>')[0]}))
 r.index=i;r.actions={}
 for(const key of ['click','Enter','Space']){
 await reset()
 if(key==='click')await el.click()
 else{
 let reached=false
 for(let j=0;j<60;j++){await page.keyboard.press('Tab');if(await el.evaluate(e=>e===document.activeElement)){reached=true;break}}
 if(!reached){r.actions[key]='unreached';continue}
 await page.keyboard.press(key)
 }
 const hits=await page.evaluate(i=>window.__blindspotClicks?.filter(n=>n===i).length,i)
 r.actions[key]=hits===1?'pass':hits===0?'blocked':'review'
 }
 rows.push(r)
 }
 if(!rows.length)throw Error('No visible enabled native buttons.')
 return rows
}
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined});try{const p=await b.newPage({serviceWorkers:"block"});p.setDefaultTimeout(3000);await p.route("**/*",r=>r.abort());const rows=await probe(p,fs.readFileSync(process.argv[2],"utf8"));assert.deepEqual(rows.map(r=>[r.index,r.label]),[[0,"Start application"],[1,"Save draft"]]);for(const row of rows)assert.deepEqual(row.actions,{click:"pass",Enter:"pass",Space:"pass"},row.label);console.log("Activation checks passed")}finally{await b.close()}})()