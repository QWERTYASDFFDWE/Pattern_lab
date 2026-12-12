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
        # Integration-specific assertions using synthetic state only.
        integration=page.evaluate("""async()=>{const g=genomes[0],m={samples:0,yields:0,activeMs:0,maxSliceMs:0};const f=compile(g),a=new Uint8ClampedArray(17*17*4),b=new Uint8ClampedArray(a.length);for(let y=0;y<17;y++)for(let x=0;x<17;x++)f(2*(x+.5)/17-1,2*(y+.5)/17-1,a,(y*17+x)*4);if(!await renderBudgetGrid(f,b,17,()=>false,null,m)||a.some((v,i)=>v!==b[i])||m.samples!==289)throw Error('integrated render mismatch');const t=getEngine(g).type,k='refine|'+t;failureRecord43(strategyState.failure43,'refine',t,generation,true);const risk=strategyState.failure43[k].risk;if(!(risk>0&&risk<=1)||Math.abs(failureRisk43(strategyState.failure43,'refine',t,generation+24)-risk/2)>1e-10)throw Error('failure decay');const cp=JSON.parse(JSON.stringify(labExperiment()));if(cp.format!=='pattern-lab-pop-v47')throw Error('format');await labRestoreExperiment(cp);if(strategyState.failure43[k]?.risk!==risk)throw Error('failure restore');return {key:k,risk,gen:generation,samples:m.samples};}""")
        assert page.evaluate("labWrite()")
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy",timeout=60000)
        assert page.evaluate("(i)=>generation===i.gen && strategyState.failure43[i.key]?.risk===i.risk",integration)
        print(json.dumps({"v43_integration":integration,"failure_checkpoint_reload":True,"render_equivalence":True}))
        v44=page.evaluate("""async()=>{const assert=(x,msg)=>{if(!x)throw Error(msg)};const d=discoveryBlank44(),arm='fresh',type='space42';const p0=discoveryForecast44(d,arm,type);assert(p0.p===.5,'prior');discoveryObserve44(d,arm,type,1,0,p0,true);const p1=discoveryForecast44(d,arm,type);assert(p1.p>p0.p,'learn');const before=JSON.stringify(d.stats);discoveryObserve44(d,arm,type,5,0,p1,true);assert(JSON.stringify(d.stats)===before&&discoveryMetrics44(d).n===1,'holdout');const g=univFresh(type,rng(44),generation);assert(g.space42.version===2&&valid(g),'v2');const legacy=clone(g);legacy.space42.version=1;assert(valid(legacy),'v1');const render=(f)=>{const a=new Float64Array(100);for(let i=0;i<25;i++)f(i%5/2-1,Math.floor(i/5)/2-1,a,4*i);return Array.from(a)};const old=render(compileSpace42V1(legacy));assert(JSON.stringify(old)===JSON.stringify(render(compile(legacy))),'legacy render');const newer=render(compile(g));assert(newer.every(Number.isFinite),'v2 finite');const cp=JSON.parse(JSON.stringify(labExperiment()));cp.format='pattern-lab-pop-v43';cp.genomes=[legacy,g,...cp.genomes.slice(2)];cp.parents=[];await labRestoreExperiment(cp);assert(genomes[0].space42.version===1&&genomes[1].space42.version===2,'legacy checkpoint');assert(JSON.stringify(old)===JSON.stringify(render(compile(genomes[0]))),'legacy checkpoint render');strategyState.discovery44=d;const expected=JSON.stringify(d);const p=JSON.parse(JSON.stringify(labExperiment()));await labRestoreExperiment(p);assert(JSON.stringify(strategyState.discovery44)===expected,'forecast restore');return {p0:p0.p,p1:p1.p,audit:1,expected,gen:generation,legacyPixels:25};}""")
        assert page.evaluate("labWrite()")
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy",timeout=60000)
        assert page.evaluate("(i)=>generation===i.gen && JSON.stringify(strategyState.discovery44)===i.expected && genomes[0].space42.version===1 && genomes[1].space42.version===2",v44)
        print(json.dumps({"v44_integration":{"prior":v44["p0"],"posterior":v44["p1"],"holdout":v44["audit"],"legacy_pixels":v44["legacyPixels"],"checkpoint_reload":True}}))
        # V0.45: actual scheduled pair, persisted pending state, paired evaluation.
        page.evaluate("""async()=>{const cp=JSON.parse(JSON.stringify(labExperiment()));cp.format='pattern-lab-pop-v44';cp.generation=7;cp.genomes=Array.from({length:6},(_,i)=>univFresh('neural',rng(450+i),7));cp.parents=[];delete cp.universalMemory.transfer45;cp.labSettings.count='6';await labRestoreExperiment(cp);if(univState.transfer45.rows.length||univState.transfer45.pending)throw Error('legacy transfer state');$('transfer45Enabled').value='1';$('labLimit').value='1';$('labRep').value='0';$('labEval').value='off';$('labAutoSave').value='0';$('labRest').value='0';$('labFast').value='1';}""")
        page.evaluate("()=>{labRun()}")
        page.wait_for_function("!labRunning && generation===8",timeout=120000)
        pending=page.evaluate("""()=>{const p=univState.transfer45.pending;if(!p||p.slot!==4||genomes.length!==6)throw Error('scheduled pair');const a=genomes[p.slot],b=genomes[p.slot+1];if(!valid(a)||!valid(b)||getEngine(a).type!==p.to||getEngine(b).type!==p.to||p.from===p.to||a.meta.transfer45!=='control'||b.meta.transfer45!=='transfer'||a.engine.blend!==b.engine.blend||JSON.stringify(a.layers)===JSON.stringify(b.layers))throw Error('pair mismatch');for(const g of [a,b]){const out=new Float64Array(4);compile(g)(.2,-.3,out,0);if(!out.every(Number.isFinite))throw Error('pair render');}return p;}""")
        assert page.evaluate("labWrite()")
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && generation===8",timeout=60000)
        assert page.evaluate("(p)=>JSON.stringify(univState.transfer45.pending)===JSON.stringify(p)",pending)
        page.evaluate("()=>{labRun()}")
        page.wait_for_function("!labRunning && generation===9",timeout=120000)
        paired=page.evaluate("""()=>{const s=univState.transfer45,m=transfer45Metrics(s);if(s.pending||s.rows.length!==1||s.rows[0].gen!==8||![m.quality,m.novelty].every(Number.isFinite))throw Error('paired outcome');return {row:s.rows[0],metrics:m};}""")
        assert page.evaluate("labWrite()")
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && generation===9",timeout=60000)
        assert page.evaluate("(p)=>JSON.stringify(univState.transfer45.rows[0])===JSON.stringify(p.row)",paired)
        print(json.dumps({"v45_integration":paired,"pending_reload":True,"paired_result_reload":True,"population":6}))
        # V0.46: independent deterministic audit and scheduled generation.
        v46=page.evaluate("""async()=>{const cp=JSON.parse(JSON.stringify(labExperiment()));cp.format='pattern-lab-pop-v45';cp.generation=16;cp.genomes=Array.from({length:6},(_,i)=>univFresh('neural',rng(460+i),16));cp.parents=[];delete cp.multiEvaluation.comparison;cp.labSettings.count='6';await labRestoreExperiment(cp);if(multiState.comparison.rows.length)throw Error('legacy comparison');$('comp46Enabled').value='1';$('labLimit').value='1';$('labRep').value='0';$('labEval').value='off';$('labAutoSave').value='0';$('labRest').value='0';$('labFast').value='1';const job=analysisJob;const before=JSON.stringify({genomes,evoSeed,archive,univ:univSnapshot(),strategy:strategySnapshot(),multi:multiSnapshot()});const a=await comp46Audit(genomes,generation,evoSeed,job),b=await comp46Audit(genomes,generation,evoSeed,job);if(!a||JSON.stringify(a)!==JSON.stringify(b)||!comp46RowValid(a))throw Error('audit repeatability');if(before!==JSON.stringify({genomes,evoSeed,archive,univ:univSnapshot(),strategy:strategySnapshot(),multi:multiSnapshot()}))throw Error('audit changed learning state');$('comp46Enabled').value='0';if(await comp46Audit(genomes,generation,evoSeed,job)!==null)throw Error('audit off');$('comp46Enabled').value='1';return a;}""")
        page.evaluate("()=>{labRun()}")
        page.wait_for_function("!labRunning && generation===17",timeout=120000)
        row=page.evaluate("""()=>{const rows=multiState.comparison.rows;if(rows.length!==1||rows[0].generation!==16||genomes.length!==6||!comp46RowValid(rows[0]))throw Error('scheduled comparison');return rows[0];}""")
        assert row == v46, (row,v46)
        assert page.evaluate("labWrite()")
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && generation===17",timeout=60000)
        assert page.evaluate("(r)=>JSON.stringify(multiState.comparison.rows[0])===JSON.stringify(r) && multiState.comparison.rows.length===1 && $('comp46Enabled').value==='1'",row)
        print(json.dumps({"v46_integration":row,"repeatable":True,"isolated":True,"disabled_skip":True,"checkpoint_reload":True,"population":6}))
        # Same cohort control, audit isolation, legacy migration and offline continuity.
        page.evaluate("""async()=>{
          const cp=JSON.parse(JSON.stringify(labExperiment()));
          if(cp.format!=='pattern-lab-pop-v47')throw Error('export version');
          cp.format='pattern-lab-pop-v46';
          delete cp.multiEvaluation.coe47;
          delete cp.labSettings.coe47Enabled;
          $('coe47Enabled').value='1';
          await labRestoreExperiment(cp);
          if($('coe47Enabled').value!=='0'||multiState.coe47.rounds)throw Error('legacy default');
          const prev=multiSnapshot();
          const state=coe47Empty();
          for(let j=0;j<1000;j++)coe47Update(state,{structure:0,scale:100,local:100,legacy:100,novelty:100},false);
          if(Math.abs(state.weights[0]-.36)>1e-10||coe47Restore({...state,weights:[1,0,0,0,0]}).rounds)throw Error('bounds');
          const entries=[0,1].map(i=>({visual:new Uint8Array(260),multi:{structure:i*100,scale:50,local:50}}));
          const rank=()=>[{i:0,score:50,baseQ:50},{i:1,score:37,baseQ:50}];
          $('multiEnabled').value='1';
          multiState.coe47=coe47Restore(state);
          const a=rank(),b=rank();
          multiRank(a,entries);
          $('coe47Enabled').value='1';
          multiRank(b,entries);
          if(a[0].i!==0||b[0].i!==1||b[0].multi.fixedWinner!==0)throw Error('fixed control');
          multiCommit(b,null);
          const expected=JSON.stringify(multiState.coe47);
          multiRestore({...prev,coe47:state, audits:[]});
          const fields={structure:10,scale:20,local:30};
          multiCommit(b,{generation:17,type:'neural',selected:fields,fresh:fields,ms:1,distance:0,agreement:100});
          if(multiState.coe47.changed!==1||multiState.coe47.rounds!==1001)throw Error('disagreement');
          if(JSON.parse(expected).weights.some((w,i)=>Math.abs(w-multiState.coe47.weights[i])>1e-10))throw Error('audit leaked');
          multiRestore(prev);
          $('labLimit').value='2';
          $('labRest').value='0';
          $('labAutoSave').value='0';
          $('labFast').value='1';
        }""")
        page.evaluate("()=>{labRun()}")
        page.wait_for_function("!labRunning && generation===19",timeout=120000)
        adaptive=page.evaluate("()=>multiSnapshot().coe47")
        assert adaptive["rounds"]==2 and abs(sum(adaptive["weights"])-1)<1e-9
        assert page.evaluate("labWrite()")
        context.set_offline(True)
        page.reload(wait_until="load",timeout=60000)
        page.wait_for_function("!pwaInitializing && !busy && generation===19",timeout=60000)
        assert page.evaluate("()=>multiSnapshot().coe47")==adaptive
        assert page.evaluate("()=> $('coe47Enabled').value==='1'")
        print(json.dumps({"v47_offline":adaptive}))
        assert not errors, errors
        print(json.dumps({"engines":result,"generation":saved["gen"],"format":saved["format"],"legacy_restore":True,"checkpoint_reload":True,"offline_reload":True,"page_errors":errors},ensure_ascii=False))
        browser.close()
finally:
    server.shutdown();server.server_close()
