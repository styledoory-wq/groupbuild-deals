import { test } from "vitest";
import { WebSocket } from "ws";
import { spawn, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test.skipIf(!process.env.GITHUB_ACTIONS)("Capture isolated supplier tutorial screens", async () => {
  const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
  const port=5188, debug=9231;
  const chromeBin=process.env.CHROME_BIN || execFileSync("sh",["-c","command -v google-chrome || command -v chromium || command -v chromium-browser"],{encoding:"utf8"}).trim();
  const dir=mkdtempSync(join(tmpdir(),"gb-tutorial-"));
  const vite=spawn(process.execPath,["node_modules/vite/bin/vite.js","--config","vite.review.config.ts","--host","127.0.0.1","--port",String(port),"--strictPort"],{stdio:"ignore"});
  const chrome=spawn(chromeBin,["--headless","--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--no-first-run","--remote-debugging-port="+debug,"--user-data-dir="+dir,"about:blank"],{stdio:"ignore"});
  let ws: WebSocket | undefined;
  try {
    const ready=async(url:string)=>{for(let i=0;i<100;i++){try{const r=await fetch(url);if(r.ok)return;}catch{}await sleep(300);}throw Error("not ready "+url);};
    await ready("http://127.0.0.1:"+port);await ready("http://127.0.0.1:"+debug+"/json/version");
    const pages=await (await fetch("http://127.0.0.1:"+debug+"/json/list")).json() as {type:string,webSocketDebuggerUrl:string}[];
    ws=new WebSocket(pages.find(x=>x.type==="page")!.webSocketDebuggerUrl);
    await new Promise<void>((res,rej)=>{ws!.onopen=()=>res();ws!.onerror=()=>rej(Error("CDP failed"));});
    let id=0;const pending=new Map<number,{res:(v:any)=>void,rej:(v:any)=>void}>();
    ws.onmessage=e=>{const msg=JSON.parse(String(e.data));const p=pending.get(msg.id);if(p){pending.delete(msg.id);msg.error?p.rej(Error(msg.error.message)):p.res(msg.result);}};
    const send=(method:string,params:Record<string,unknown>={})=>new Promise<any>((res,rej)=>{const n=++id;pending.set(n,{res,rej});ws!.send(JSON.stringify({id:n,method,params}));});
    const evaluate=async(js:string)=>{const r=await send("Runtime.evaluate",{expression:js,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result?.value;};
    await send("Page.enable");await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1.5,mobile:true});await send("Emulation.setTouchEmulationEnabled",{enabled:true});
    const waitText=async(t:string)=>{for(let i=0;i<80;i++){if(await evaluate("document.body?.innerText.includes("+JSON.stringify(t)+")")){await sleep(700);return true;}await sleep(300);}console.log("GBQA: missing "+t+"; text: "+String(await evaluate("document.body?.innerText")).slice(0,450));return false;};
    const go=async(route:string,t:string)=>{await send("Page.navigate",{url:"http://127.0.0.1:"+port+route+(route.includes("?")?"&":"?")+"showcase=1"});await sleep(900);return waitText(t);};
    const click=async(t:string)=>evaluate("(()=>{const e=[...document.querySelectorAll('button,a')].find(e=>e.innerText.trim() === "+JSON.stringify(t)+" || e.innerText.trim().includes("+JSON.stringify(t)+"));if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true})()");
    const fill=async(selector:string,value:string)=>evaluate("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e)return false;const proto=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(e,"+JSON.stringify(value)+");e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true})()");
    const scroll=async(t:string)=>{await evaluate("(()=>{const e=[...document.querySelectorAll('h1,h2,h3,legend,label,button')].find(e=>e.textContent.trim().includes("+JSON.stringify(t)+"));e?.scrollIntoView({block:'start'});})()");await sleep(900);};
    const shot=async(name:string)=>{await evaluate("document.activeElement?.blur();document.fonts.ready");await sleep(800);const img=await send("Page.captureScreenshot",{format:"jpeg",quality:74,captureBeyondViewport:false,fromSurface:true});const data=img.data as string;const pieces=data.match(/.{1,5500}/g)!;for(let i=0;i<pieces.length;i++)console.log("GBFRAME:"+name+":"+i+":"+pieces.length+":"+pieces[i]);console.log("GBQA: captured "+name+" "+data.length);};
    if(await go("/supplier","יצירת הצעה חדשה"))await shot("home");
    if(await go("/supplier/offers","ההצעות שלי"))await shot("offers");
    if(await go("/supplier/offers/new","פרטי ההצעה")){
      await fill('input[placeholder="לדוגמה: שדרוג מטבח פרימיום"]',"דלת פנים מעוצבת");await fill('textarea[placeholder="ספר על ההצעה במילים שלך…"]',"דלת פנים כולל מדידה והתקנה");
      await shot("editor");
      await click("המשך");if(await waitText("סוג ההצעה")){
        await click("קבוצת רכישה");await click("אחוז הנחה");
        await fill("#offer-unit-price","1200");await fill('input[aria-label="מדרגה 1: אחוז הנחה"]',"10");
        await click("הוסף מדרגת מחיר");await fill('input[aria-label="מדרגה 2: החל מ- משתתפים"]',"5");await fill('input[aria-label="מדרגה 2: אחוז הנחה"]',"15");await sleep(500);
        await scroll("מדרגות מחיר");await shot("tiers");
        await click("תחזית הכנסה לספק");await scroll("תחזית הכנסה לספק");await shot("forecast");
        await scroll("אזור ביצוע");await shot("audience");
        await click("המשך");if(await waitText("תנאים ופרסום")){await click("אפשרויות מתקדמות");await scroll("אפשרויות מתקדמות");await shot("terms");await evaluate("window.scrollTo(0,document.body.scrollHeight);");await sleep(700);await shot("publish");}
      }
    }
    if(await go("/supplier/leads","סינון לידים"))await shot("leads");else if(await waitText("פניות שממתינות לכם"))await shot("leads");
    if(await go("/supplier/revenue","סה״כ הכנסות"))await shot("revenue");
    if(await go("/supplier/scan","קוד שובר"))await shot("scan");
    if(await go("/supplier/account","מסלולים ותמחור"))await shot("account");
    if(await go("/supplier/plans","כמה אפשר לחסוך בעמלות")){await shot("plans");await scroll("כמה אפשר לחסוך בעמלות");await shot("calculator");}
  } finally {ws?.close();chrome.kill();vite.kill();try{rmSync(dir,{recursive:true,force:true});}catch{}}
}, 240000);
