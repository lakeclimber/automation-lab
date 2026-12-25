from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,csv,io
p=Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=p.parent));Thread(target=s.serve_forever,daemon=True).start();origin=f"http://127.0.0.1:{s.server_port}/";base=origin+"sensor-data/"
checks=[]
def ck(name,ok):
 assert ok,name
 checks.append(name);print("PASS",name,flush=True)
with sync_playwright() as pw:
 opt={"headless":True}
 if os.environ.get("CHROME_EXECUTABLE"):opt["executable_path"]=os.environ["CHROME_EXECUTABLE"]
 b=pw.chromium.launch(**opt);c=b.new_context(viewport={"width":1200,"height":900},accept_downloads=True);page=c.new_page();errors=[];remote=[]
 def route(r):
  if r.request.url.startswith(origin):r.continue_()
  else:remote.append(r.request.url);r.abort()
 c.route("**/*",route);page.on("pageerror",lambda e:errors.append(str(e)));page.on("console",lambda m:errors.append(m.text) if m.type=="error" and ("Content Security Policy" in m.text or "Refused to" in m.text) else None);page.goto(base)
 def click(sel):page.locator(sel).click()
 def t(sel):return page.locator(sel).inner_text()
 def run():click("#run")
 def field(minute,k):return page.locator(f"[data-minute='{minute}'] [data-field='{k}']").text_content()
 def level(k):click("#"+k)
 def fault(k):click(f"[data-fault={k}]")
 def threshold(v):page.locator("#threshold").fill(str(v))
 ck("three progressive lessons",page.locator("[data-level]").count()==3)
 ck("initial observe controls uncluttered",not page.locator("#fault-controls").is_visible() and not page.locator("#rule-panel").is_visible())
 ck("return link targets parent index",page.locator(".all-guides").get_attribute("href")=="../index.html")
 ck("shared session records this local lab only",page.evaluate("JSON.parse(sessionStorage.getItem('ai-last-opened-lab-v1')).path")=="sensor-data/")
 ck("return link touch target is at least 44px",page.locator(".topline a").bounding_box()["height"]>=44 and page.locator(".topline a").bounding_box()["width"]>=44)
 page.locator("#run").focus();page.keyboard.press("Enter");ck("collect preserves keyboard focus on Run",page.evaluate("document.activeElement.id")=="run")
 ck("jump results becomes available on collection",page.locator("#jump-results").is_visible())
 page.keyboard.press("Tab");ck("next keyboard stop is Jump to results",page.evaluate("document.activeElement.id")=="jump-results");page.keyboard.press("Enter");ck("jump to results intentionally focuses result section",page.evaluate("document.activeElement.id")=="data-panel")
 run();ck("default actual seven scheduled readings",t("#scheduled")=="7" and t("#present")=="7")
 ck("accessible SVG title and desc",page.locator("#plot-title").count()==1 and page.locator("#plot-desc").count()==1)
 ck("actual checked pot line and four mean points drawn",page.locator("[data-series=clean]").count()==1 and page.locator("[data-series=mean-point]").count()==4)
 if os.environ.get("SCREENSHOTS")=="1":page.locator(".plot-wrap").screenshot(path=str(p/"desktop-clean-chart.png"))
 ck("genuine numeric zero preserved",field(0,"raw")=="0" and field(0,"clean")=="0")
 ck("zero reference is a distinct sample kind and excluded from pot mean",field(0,"kind")=="zero-reference" and field(0,"mean3")=="—" and field(10,"mean3")=="—")
 ck("reference check has own square marker and explicit legend",page.locator("rect[data-series=reference]").count()==1 and "Separate zero reference check" in t(".legend") and page.locator("[data-series=raw]").count()==6)
 ck("timestamp and units are logged","2026-01-01 08:05:00Z"==field(5,"timestamp") and field(5,"unit")=="a.u.")
 page.locator("#interval").select_option("1");ck("interval change invalidates old series",not page.locator("#data-panel").is_visible() and not page.locator("#jump-results").is_visible())
 run();ck("one minute gives 31 readings",t("#scheduled")=="31" and page.locator("#table tr").count()==31)
 page.locator("#interval").select_option("10");run();ck("ten minutes gives four readings",t("#scheduled")=="4")
 level("uncertainty");ck("uncertainty exposes fault controls and not test rule",page.locator("#fault-controls").is_visible() and not page.locator("#rule-panel").is_visible())
 fault("missing");run();ck("missing vs genuine-zero counts",t("#missing")=="2" and field(0,"raw")=="0" and field(30,"raw")=="—")
 ck("missing latest not smoothed or filled",field(30,"mean3")=="—" and field(30,"clean")=="—")
 ck("plot has explicit missing marker explanation","Missing marker" in t(".legend") and page.locator("[data-series=missing]").count()==2)
 fault("outlier");run();ck("actual raw invalid point remains in log",field(20,"raw")=="130" and field(20,"clean")=="—" and field(20,"quality")=="out-of-range")
 ck("quality tally rejects one independent outlier",t("#rejected")=="1" and t("#eligible")=="1")
 ck("rejected raw point plotted and no mean gap filled",page.locator("[data-series=raw][data-rejected=true]").count()==1 and page.locator("[data-series=mean-point]").count()==0)
 fault("missing");fault("outlier");fault("offset");run();ck("uncorrected calibration refuses checked data",t("#eligible")=="0" and field(0,"raw")=="12" and field(0,"clean")=="—")
 click("#calibrate");run();ck("known calibration restores reference zero",field(0,"raw")=="12" and field(0,"clean")=="0" and t("#eligible")=="4")
 fault("offset");ck("calibration disabled after no offset",page.locator("#calibrate").is_disabled())
 level("alert");run();ck("latest decision requires test action","Choose a threshold" in t("#rule-state"))
 threshold(100);click("#rule");ck("known latest value below demo threshold","below threshold" in t("#rule-state"))
 threshold(0);click("#rule");ck("threshold revision changes deterministic decision","at or above threshold" in t("#rule-state"))
 fault("missing");run();click("#rule");ck("latest missing withholds rule","Decision withheld" in t("#rule-state") and "missing" in t("#rule-state"))
 fault("missing");fault("outlier");run();click("#rule");ck("latest out-of-range withholds rule","Decision withheld" in t("#rule-state") and "invalid" in t("#rule-state"))
 fault("outlier");fault("offset");run();click("#rule");ck("latest uncorrected offset withholds rule","Decision withheld" in t("#rule-state") and "calibration" in t("#rule-state"))
 click("#calibrate");run();click("#rule");ck("known calibration makes latest reading usable","at or above threshold" in t("#rule-state"))
 fault("offset");fault("noise");page.locator("#interval").select_option("5");run()
 nearest=round(int(t("#latest-clean").split()[0])/5)*5
 threshold(nearest);click("#rule");ck("noise band withholds nearby threshold","Decision withheld" in t("#rule-state") and "noise band" in t("#rule-state"))
 threshold(100);click("#rule");ck("far threshold outside known noise band yields local result","below threshold" in t("#rule-state"))
 ck("mean requires at least three checked points",field(0,"mean3")=="—" and field(10,"mean3")=="—" and field(15,"mean3")!="—")
 fault("noise");fault("missing");run()
 if not page.locator("#table").is_visible():click("#readings summary")
 with page.expect_download() as dl:click("#download")
 rows=list(csv.DictReader(io.StringIO(Path(dl.value.path()).read_text())))
 ck("actual CSV has zero, missing, quality, timestamps, unit, synthetic source",rows[0]["raw"]=="0" and rows[0]["sample_kind"]=="zero-reference" and rows[-1]["sample_kind"]=="pot-reading" and rows[-1]["raw"]=="" and rows[-1]["quality"]=="missing" and rows[-1]["source"]=="synthetic" and rows[-1]["unit"]=="a.u." and rows[-1]["timestamp_utc"].endswith("Z"))
 click("#labLargeText");ck("larger text setting uses shared session key",page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=22 and page.evaluate('sessionStorage.getItem("ai-guide-large")')=="true")
 page.reload();ck("larger text preference restored",page.locator("#labLargeText").get_attribute("aria-pressed")=="true")
 page.set_viewport_size({"width":390,"height":844});level("observe");run()
 ck("390px larger-text chart tick labels enlarge",page.locator(".axis-tick").first.evaluate("x=>parseInt(getComputedStyle(x).fontSize)")>=19 and page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 if os.environ.get("SCREENSHOTS")=="1":page.locator(".plot-wrap").screenshot(path=str(p/"mobile-large-chart.png"))
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900})
  for lev in ["observe","uncertainty","alert"]:
   level(lev);run()
   if not page.locator("#table").is_visible():click("#readings summary")
   ck(f"{lev} large text/log fits {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 for w in [320,390]:
  page.set_viewport_size({"width":w,"height":844})
  level("observe");page.locator("#interval").focus();page.keyboard.press("Home");page.keyboard.press("End");page.keyboard.press("Enter");page.locator("#run").focus();page.keyboard.press("Enter")
  ck(f"{w}px keyboard collects readings",page.locator("#data-panel").is_visible())
  level("uncertainty");page.locator("[data-fault=missing]").focus();page.keyboard.press("Enter");page.locator("#run").focus();page.keyboard.press("Enter")
  ck(f"{w}px keyboard injects missing",t("#missing")=="2")
  level("alert");page.locator("#rule").focus();page.keyboard.press("Enter")
  ck(f"{w}px keyboard latest missing rule withheld","Decision withheld" in t("#rule-state"))
  if w==390 and os.environ.get("SCREENSHOTS")=="1":page.locator("#rule-panel").screenshot(path=str(p/"mobile-rule.png"))
 page.set_viewport_size({"width":1200,"height":900});level("alert")
 if page.locator("[data-fault=outlier]").get_attribute("aria-pressed")!="true":fault("outlier")
 run()
 if os.environ.get("SCREENSHOTS")=="1":
  page.locator("#data-panel").screenshot(path=str(p/"desktop-chart.png"))
 mobile=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True);mobile.route("**/*",route);m=mobile.new_page();m.on("pageerror",lambda e:errors.append(str(e)));m.goto(base)
 m.locator("#labLargeText").tap();m.locator("#uncertainty").tap();m.locator("[data-fault=offset]").tap();m.locator("#run").tap();ck("390px touch known miscalibration removes checked readings",m.locator("#eligible").inner_text()=="0")
 m.locator("#calibrate").tap();m.locator("#run").tap();ck("390px touch known correction restores data",m.locator("#eligible").inner_text()=="7")
 m.locator("#alert").tap();m.locator("[data-fault=missing]").tap();m.locator("#run").tap();m.locator("#rule").tap();ck("390px touch latest missing rule withheld", "Decision withheld" in m.locator("#rule-state").inner_text())
 ck("390px touch jump to results and guides target are usable",m.locator("#jump-results").is_visible() and m.locator(".topline a").bounding_box()["height"]>=44)
 m.locator("#jump-results").tap();ck("390px touch jump focuses results",m.evaluate("document.activeElement.id")=="data-panel")
 mobile.close()
 ck("no runtime errors",not errors);ck("zero outbound requests",not remote)
 b.close()
print(len(checks),"browser checks passed")
