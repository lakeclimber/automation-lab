"""Actual local Chrome keyboard/touch, no external requests. Optional screenshots outside runtime."""
import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=ROOT))
Thread(target=s.serve_forever,daemon=True).start()
BASE=f"http://127.0.0.1:{s.server_port}/learning/"
URL=BASE+"adaptive-sampling/"
n=0
def check(label,x):
 global n
 assert x,label
 n+=1;print("PASS",label,flush=True)
def capture(p,filename,locator=None):
 dest=os.environ.get("ADAPTIVE_EVIDENCE")
 if dest:
  path=Path(dest)/filename
  if locator:locator.screenshot(path=str(path))
  else:p.screenshot(path=str(path))
def text(p,id):return p.locator("#"+id).inner_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROME_EXECUTABLE"],headless=True)
 errors=[];remote=[]
 def route(r):
  if r.request.url.startswith(BASE.removesuffix("learning/")):r.continue_()
  else:remote.append(r.request.url);r.abort()
 def context(mobile=False):
  c=b.new_context(viewport={"width":390 if mobile else 1200,"height":844},has_touch=mobile,is_mobile=mobile);c.route("**/*",route);p=c.new_page();p.set_default_timeout(7000);p.on("pageerror",lambda e:errors.append(str(e)));p.on("console",lambda m:errors.append(m.text) if m.type=="error" and ("Content Security Policy" in m.text or "Refused to" in m.text) else None);return c,p
 c,p=context();p.goto(URL)
 check("real local page",p.title().startswith("Adaptive sampling"))
 check("no invented results",p.locator("#results").is_hidden() and p.locator("#jump").is_disabled())
 check("burst chosen by default","genuine zero" in text(p,"scenario-note"))
 p.locator("#run").focus();p.keyboard.press("Enter")
 check("keyboard run renders result",p.locator("#results").is_visible() and p.locator("#jump").is_enabled())
 check("all five timers compared",p.locator("#comparison tr").count()==5)
 check("default measured comparison","38 calls" in text(p,"metrics") and "13 calls" in text(p,"metrics"))
 check("burst detection genuinely worse than fixed 15","11 min later" in text(p,"result-summary") and "7 min later" in text(p,"result-summary"))
 check("budget is honestly not guaranteed","minutes above" in text(p,"budget-note") and "not guaranteed" in text(p,"budget-note"))
 check("chart has real SVG marks",p.locator("#plot circle").count()==38 and p.locator("#plot path").count()==4)
 check("chart accessible description","minute 83" in p.locator("#plot-desc").text_content() and "minute 94" in p.locator("#plot-desc").text_content())
 check("actual zero shown in first decision row",p.locator("#log tr").first.locator("td").nth(1).inner_text()=="0")
 check("stable decisions lengthen timers","Three stable intervals" in text(p,"log"))
 p.locator("#jump").click()
 check("explicit result jump sets focus",p.evaluate("document.activeElement.id")=="results")
 capture(p,"burst-result-desktop.png",p.locator("#results"))
 p.get_by_text("Inspect all 181 synthetic reference minutes as a table",exact=True).click()
 check("full accessible numeric reference",p.locator("#dense-table tr").count()==181)
 check("dense first true zero not missing",p.locator("#dense-table tr").first.locator("td").nth(1).inner_text()=="0")
 p.locator('[data-scenario=steady]').click()
 check("new scenario invalidates stale results",p.locator("#results").is_hidden() and p.locator("#jump").is_disabled())
 p.locator("#run").click()
 check("steady actual call count 31","31 calls" in text(p,"metrics"))
 p.locator("#fixed").select_option("1");p.locator("#run").click()
 check("steady every-minute reference has zero error","181 calls" in text(p,"metrics") and "Mean error: 0 counts" in text(p,"metrics"))
 p.locator('[data-scenario=batch]').click();p.locator("#run").click()
 check("batch delay despite fixed 1-min polling","14 min later" in text(p,"result-summary") and "Mean error: 86.5 counts" in text(p,"metrics"))
 p.locator('[data-scenario=missing]').click();p.locator("#run").click()
 check("missing counted separately with retry","Missing reading; retry in 1 min" in text(p,"log"))
 missing=p.locator("#log tr.missing").first
 check("missing result shown dash rather than zero",missing.locator("td").nth(1).inner_text()=="—")
 check("full dense table labels missing",p.locator("#dense-table tr").nth(28).locator("td").nth(2).inner_text()=="Missing")
 p.locator("#budget").focus();p.keyboard.press("Home")
 check("keyboard budget slider updates label and invalidates","10 counts"==text(p,"budget-label") and p.locator("#results").is_hidden())
 p.locator("#allowed").focus();p.keyboard.press("End")
 check("keyboard rate slider updates",text(p,"allowed-label")=="100 counts/min")
 p.locator("#freshness").select_option("5");p.locator("#rerun").click()
 check("rerun moves focus to results",p.evaluate("document.activeElement.id")=="results")
 check("freshness cap applies to every next decision",all(int(v.inner_text().split()[0])<=5 for v in p.locator("#log tr td:nth-child(7)").all()))
 p.locator("#reset").click()
 check("reset restores default controls",p.locator("#budget").input_value()=="60" and p.locator("#allowed").input_value()=="20" and p.locator("#fixed").input_value()=="15" and p.locator("#results").is_hidden())
 c.close()
 c,m=context(True);m.goto(BASE);m.locator("#largeText").tap();m.goto(URL)
 check("390px module inherits actual larger text",m.locator("#labLargeText").get_attribute("aria-pressed")=="true" and m.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=22)
 check("all guides target adequate",m.locator(".all-guides").bounding_box()["height"]>=44)
 m.locator("#run").tap();m.locator("#jump").tap()
 check("390px actual touch run 38 calls","38 calls" in text(m,"metrics"))
 capture(m,"burst-mobile.png")
 m.locator('[data-scenario=batch]').tap();m.locator("#fixed").select_option("5");m.locator("#run").tap()
 check("390px delayed batch experiment evaluates", "92 calls" in text(m,"metrics") and "37 calls" in text(m,"metrics"))
 m.locator('[data-scenario=missing]').tap();m.locator("#run").tap();m.locator("#jump").tap()
 capture(m,"missing-mobile-results.png")
 check("390px actual missing scenario has distinct rows",m.locator("#log .missing").count()>0)
 # Regression: real pointer tap after keyboard budget change and native freshness select
 # must reach Rerun. A full-width rotated decorative arrow used to cover it.
 for w in (390,320):
  m.set_viewport_size({"width":w,"height":844})
  m.locator("#budget").focus();m.keyboard.press("Home")
  m.locator("#freshness").select_option("5")
  check(f"{w}px mobile budget and freshness applied",m.locator("#budget").input_value()=="10" and m.locator("#freshness").input_value()=="5" and m.locator("#results").is_hidden())
  check(f"{w}px decorative arrows have bounded non-intercepting hitboxes",m.locator(".flow span").evaluate_all("xs=>xs.every(x=>getComputedStyle(x).pointerEvents==='none'&&x.getBoundingClientRect().width<48&&x.getBoundingClientRect().height<48)"))
  m.locator("#rerun").tap(timeout=5000)
  check(f"{w}px real touch Rerun after keyboard Home and select works",m.locator("#results").is_visible() and m.evaluate("document.activeElement.id")=="results" and all(int(v.inner_text().split()[0])<=5 for v in m.locator("#log tr td:nth-child(7)").all()))
  m.locator("#budget").focus();m.keyboard.press("ArrowRight")
  m.locator("#rerun").focus();m.keyboard.press("Enter")
  check(f"{w}px keyboard Rerun re-evaluates after settings change",m.locator("#results").is_visible() and m.evaluate("document.activeElement.id")=="results" and "20-count error target" in text(m,"budget-note"))
 for w in (320,390,768,1200):
  m.set_viewport_size({"width":w,"height":844})
  check(f"{w}px larger text no page overflow",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
  check(f"{w}px controls at least 44px",m.locator("#run").bounding_box()["height"]>=44)
 m.locator("#labLargeText").click()
 for w in (320,390,1200):
  m.set_viewport_size({"width":w,"height":844});check(f"{w}px standard text no page overflow",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 m.set_viewport_size({"width":390,"height":844})
 with m.expect_navigation(wait_until="load"):m.locator(".all-guides").tap()
 check("actual return reaches parent",m.url.endswith("/learning/index.html") and m.locator("#audience button").count()==6)
 check("shared standard font preference returned",m.locator("#largeText").get_attribute("aria-pressed")=="false")
 check("no external runtime requests",not remote)
 check("no JS or CSP errors",not errors)
 b.close()
s.shutdown();print(f"{n} actual Chrome checks passed")
