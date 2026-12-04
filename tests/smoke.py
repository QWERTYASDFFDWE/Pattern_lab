"""Fresh synthetic browser state only; no personal files."""
import os, json, threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as p:
        launch={"headless":True}
        if os.getenv("CHROMIUM_PATH"): launch["executable_path"]=os.environ["CHROMIUM_PATH"]
        browser=p.chromium.launch(**launch)
        context=browser.new_context(viewport={"width":390,"height":844})
        page=context.new_page();errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(url,wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && genomes.length>0",timeout=60000)
        page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=60000)
        result=page.evaluate("""()=>{const r=rng(42),rows=[];for(const t of ENGINE_TYPES){const g=univFresh(t,r,0);if(!valid(g))throw Error('invalid '+t);const a=new Uint8ClampedArray(64*4),b=new Uint8ClampedArray(64*4);const sample=(f,out)=>{for(let i=0;i<64;i++)f(i%8/3.5-1,Math.floor(i/8)/3.5-1,out,4*i)};sample(compile(g),a);sample(compile(g),b);if(a.some((v,i)=>v!==b[i])||a.some((v,i)=>i%4===3&&v!==255))throw Error('render '+t);rows.push(t);}return rows;}""")
        assert len(result)>=22, result
        # A synthetic legacy checkpoint using only a pre-v42 engine.
        old=page.evaluate("""()=>{let p=labExperiment();p.format='pattern-lab-pop-v41';p.genomes=Array.from({length:6},(_,i)=>univFresh('neural',rng(i+10),0));p.parents=[];return p;}""")
        page.evaluate("(p)=>labRestoreExperiment(p)",old)
        assert page.evaluate("genomes.every(valid) && generation===0")
        page.evaluate("""()=>{for(const [k,v] of [['labLimit','2'],['labRep','0'],['labAutoSave','0'],['labRest','0'],['labFast','1']])$(k).value=v;labRun()}""")
        page.wait_for_function("!labRunning && generation===2",timeout=120000)
        assert page.evaluate("genomes.every(valid)")
        assert page.evaluate("labWrite()")
        saved=page.evaluate("({gen:generation,id:coldId,format:labExperiment().format})")
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && generation===2",timeout=60000)
        assert page.evaluate("coldId") == saved["id"]
        context.set_offline(True)
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && generation===2",timeout=60000)
        assert page.evaluate("coldId") == saved["id"]
        context.set_offline(False)
        # Independent regression extension task, if supplied.
        extra=ROOT/"tests/engine-regression.py"
        if extra.exists():
            import runpy
            runpy.run_path(str(extra))["run"](page)
        assert not errors, errors
        print(json.dumps({"engines":result,"generation":saved["gen"],"format":saved["format"],"legacy_restore":True,"checkpoint_reload":True,"offline_reload":True,"page_errors":errors},ensure_ascii=False))
        browser.close()
finally:
    server.shutdown();server.server_close()
