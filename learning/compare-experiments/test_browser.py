"""Local real Chrome checks, independent deterministic model. No requests beyond loopback."""
import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=ROOT));Thread(target=s.serve_forever,daemon=True).start()
BASE=f"http://127.0.0.1:{s.server_port}/learning/";URL=BASE+"compare-experiments/"
n=0
def ck(label,x):
 global n
 assert x,label
 n+=1;print("PASS",label,flush=True)
def tx(p,id):return p.locator("#"+id).inner_text()
def capture(p,name,loc=None):
 dest=os.environ.get("COMPARE_EVIDENCE")
 if dest:
  if loc:loc.screenshot(path=str(Path(dest)/name))
  else:p.screenshot(path=str(Path(dest)/name))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROME_EXECUTABLE"],headless=True)
 errors=[];remote=[]
 def route(r):
  if r.request.url.startswith(BASE.removesuffix("learning/")):r.continue_()
  else:remote.append(r.request.url);r.abort()
 def ctx(mobile=False):
  c=b.new_context(viewport={"width":390 if mobile else 1200,"height":844},has_touch=mobile,is_mobile=mobile);c.route("**/*",route);p=c.new_page();p.set_default_timeout(7000);p.on("pageerror",lambda e:errors.append(str(e)));p.on("console",lambda m:errors.append(m.text) if m.type=="error" and ("Content Security Policy" in m.text or "Refused to" in m.text) else None);return c,p
 c,p=ctx();p.goto(URL)
 ck("actual module title",p.title().startswith("Compare two experiments"))
 ck("initial honest state",p.locator("#results").is_hidden() and p.locator("#jump").is_disabled())
 ck("fair baseline only hook changes","only the hook differs" in tx(p,"design"))
 ck("paired draw limitation visible, real independent direction may reverse","direction fixed" in tx(p,"paired-limit") and "random variation can reverse" in tx(p,"paired-limit"))
 ck("conditions visually side by side",p.locator(".condition-a").bounding_box()["y"]==p.locator(".condition-b").bounding_box()["y"])
 p.locator("#run").focus();p.keyboard.press("Enter")
 ck("keyboard generates actual results",p.locator("#results").is_visible() and p.locator("#jump").is_enabled())
 ck("default means and difference computed","56.3%" in tx(p,"summary") and "31.3%" in tx(p,"summary") and "-25.0 pp" in tx(p,"summary"))
 ck("all six trials plotted",p.locator("#trial-chart .trial-row").count()==6 and p.locator("#trial-chart .bar").count()==12)
 ck("variation descriptive and not CI","-37.5 pp to -15.0 pp" in tx(p,"uncertainty") and "Not a confidence interval" in tx(p,"uncertainty"))
 ck("higher mean not universal","Version A has the higher paired mean" in tx(p,"conclusion") and "not a universal winner" in tx(p,"conclusion"))
 p.locator("#jump").click();ck("result jump focuses actual result",p.evaluate("document.activeElement.id")=="results")
 p.get_by_text("Inspect measured counts and differences",exact=True).click()
 ck("raw counts independently visible",p.locator("#trials tr").first.inner_text().startswith("1") and "28 / 40" in p.locator("#trials tr").first.inner_text() and "16 / 40" in p.locator("#trials tr").first.inner_text())
 capture(p,"default-results-desktop.png",p.locator("#results"))
 p.locator("#cross").click();ck("reversal computed for both samples","reverses" in tx(p,"cross-summary") and "-25.0 pp" in tx(p,"cross-chart") and "+25.0 pp" in tx(p,"cross-chart"))
 ck("cross focus and no actual viewer claim",p.evaluate("document.activeElement.id")=="cross-result" and "not evidence about any real viewers" in tx(p,"cross-result") and "not sampling uncertainty" in tx(p,"cross-result"))
 capture(p,"reversal-desktop.png",p.locator("#cross-result"))
 p.locator("#confound").click();ck("confounding invalidates results and warns",p.locator("#results").is_hidden() and "clip length" in tx(p,"design"))
 p.locator("#run").click();ck("multiple changes block causal interpretation","cannot isolate the hook" in tx(p,"conclusion"))
 p.locator("#match").click();ck("match fixes duration and cohort",p.locator("#b-length").input_value()==p.locator("#a-length").input_value() and "only the hook differs" in tx(p,"design"))
 p.locator("#b-cohort").select_option("motion");ck("audience confound flagged","audience sample" in tx(p,"design") and p.locator("#results").is_hidden())
 p.locator("#match").click();p.locator("#b-hook").select_option("question");p.locator("#run").click()
 ck("identical experiment no false winner","tied" in tx(p,"conclusion") and "0.0 pp" in tx(p,"summary"))
 p.locator("#reset").click();p.locator("#repeats").select_option("1");p.locator("#rerun").click()
 ck("one trial warns cannot examine spread","Only one complete pair" in tx(p,"uncertainty"))
 p.locator("#missing").check();p.locator("#rerun").click()
 ck("no completed pairs is unknown","No complete matched pairs" in tx(p,"conclusion") and "—" in tx(p,"summary"))
 ck("missing no bar or false zero",p.locator("#trial-chart .bar.missing").count()==1 and "Missing" in tx(p,"trial-chart"))
 p.locator("#reset").click();p.locator("#zero").check();p.locator("#missing").check();p.locator("#rerun").click()
 ck("zero distinct from missing","A: 0.0%" in p.locator("#trial-chart .trial-row").first.inner_text() and "B: 0.0%" in p.locator("#trial-chart .trial-row").first.inner_text() and "Missing" in p.locator("#trial-chart .trial-row").nth(1).inner_text())
 ck("incomplete pairs excluded","5/6" in tx(p,"summary") and "Missing pairs excluded: 1" in tx(p,"uncertainty"))
 ck("table has raw genuine zero and missing","0 / 40" in p.locator("#trials tr").first.text_content() and "Missing" in p.locator("#trials tr").nth(1).text_content())
 p.locator("#seed").select_option("37");ck("new seed invalidates stale result",p.locator("#results").is_hidden() and p.locator("#jump").is_disabled())
 p.locator("#repeats").select_option("12");p.locator("#size").select_option("80");p.locator("#rerun").click()
 ck("repeats and size update actual data",p.locator("#trials tr").count()==12 and "11/12" in tx(p,"summary") and "/ 80" in p.locator("#trials tr").first.text_content())
 p.locator("#reset").click();p.locator("#run").click()
 ck("reset reproduces same seed and means",p.locator("#seed").input_value()=="11" and "-25.0 pp" in tx(p,"summary"))
 c.close()
 c,m=ctx(True);m.goto(BASE);m.locator("#largeText").tap();m.goto(URL)
 ck("390px inherited larger text",m.locator("#labLargeText").get_attribute("aria-pressed")=="true" and m.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=22)
 ck("390px touch target all guides",m.locator(".all-guides").bounding_box()["height"]>=44)
 capture(m,"controls-mobile.png",m.locator(".conditions"))
 m.locator("#confound").tap();ck("390px actual touch flags confound","clip length" in tx(m,"design"))
 m.locator("#match").tap();m.locator("#run").tap();m.locator("#jump").tap()
 ck("390px actual tap run and result focus",m.evaluate("document.activeElement.id")=="results" and "-25.0 pp" in tx(m,"summary"))
 capture(m,"results-mobile.png")
 m.locator("#cross").tap();ck("390px touch reversal","reverses" in tx(m,"cross-summary") and "+25.0 pp" in tx(m,"cross-chart"))
 capture(m,"reversal-mobile.png")
 for w in (320,390,768,1200):
  m.set_viewport_size({"width":w,"height":844})
  ck(f"{w}px large layout fits",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
  ck(f"{w}px targets >=44",m.locator("#rerun").bounding_box()["height"]>=44 and m.locator("#run").bounding_box()["height"]>=44)
 # Actual mobile rerun regression after native select and keyboard change.
 for w in (320,390):
  m.set_viewport_size({"width":w,"height":844})
  m.locator("#seed").select_option("73")
  m.locator("#repeats").select_option("3")
  m.locator("#missing").tap();m.locator("#rerun").tap()
  ck(f"{w}px touch changed controls rerun works",m.locator("#results").is_visible() and m.evaluate("document.activeElement.id")=="results")
  ck(f"{w}px computed table uses three trials",m.locator("#trials tr").count()==3)
  m.locator("#repeats").select_option("6")
  m.locator("#rerun").focus();m.keyboard.press("Enter")
  ck(f"{w}px keyboard rerun uses six trials",m.locator("#trials tr").count()==6 and m.evaluate("document.activeElement.id")=="results")
 m.locator("#labLargeText").tap()
 for w in (320,390,1200):
  m.set_viewport_size({"width":w,"height":844});ck(f"{w}px standard layout fits",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 m.set_viewport_size({"width":390,"height":844})
 with m.expect_navigation(wait_until="load"):m.locator(".all-guides").tap()
 ck("real return reaches parent",m.url.endswith("/learning/index.html") and m.locator("#audience button").count()==6)
 ck("actual returned shared font preference",m.locator("#largeText").get_attribute("aria-pressed")=="false")
 ck("module path stored for future catalog resume",m.evaluate("JSON.parse(sessionStorage.getItem('ai-last-opened-lab-v1')).path")=="compare-experiments/")
 ck("no outbound runtime requests",not remote);ck("no JS or CSP errors",not errors)
 b.close()
s.shutdown();print(f"{n} actual Chrome checks passed")
