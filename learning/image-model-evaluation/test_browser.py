"""Isolated real-Chrome browser QA; never sends real images or external requests."""
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(Quiet,directory=ROOT));Thread(target=s.serve_forever,daemon=True).start()
BASE=f"http://127.0.0.1:{s.server_port}/learning/"
CAPTURE=os.getenv("IMAGE_EVAL_SCREENSHOTS")=="1";OUT=Path(os.getenv("IMAGE_EVAL_EVIDENCE",str(ROOT/"evidence")))
if CAPTURE:OUT.mkdir(parents=True,exist_ok=True)
def capture(p,name,loc=None):
 if CAPTURE:(loc or p).screenshot(path=str(OUT/name))
n=0
def check(label,ok):
 global n
 assert ok,label
 n+=1;print("PASS",label,flush=True)
def text(p,selector):return p.locator(selector).inner_text()
def layout(p,w,large):
 p.set_viewport_size({"width":w,"height":844})
 if (p.locator("#labLargeText").get_attribute("aria-pressed")=="true")!=large:p.locator("#labLargeText").click()
 check(f"{w}px {'larger' if large else 'normal'} text fits",p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 box=p.locator(".all-guides").bounding_box();check(f"{w}px {'larger' if large else 'normal'} return target >=44px",min(box["height"],box["width"])>=44)
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,**({"executable_path":os.environ["CHROME_EXECUTABLE"]} if os.getenv("CHROME_EXECUTABLE") else {}))
 c=b.new_context(viewport={"width":1200,"height":900});p=c.new_page();p.set_default_timeout(7000);errors=[];remote=[]
 def route(r):
  if r.request.url.startswith(BASE.removesuffix("learning/")):r.continue_()
  else:remote.append(r.request.url);r.abort()
 def watch(p):
  p.on("pageerror",lambda e:errors.append(str(e)))
  p.on("console",lambda m:errors.append(m.text) if m.type=="error" and ("Content Security Policy" in m.text or "Refused" in m.text) else None)
 c.route("**/*",route);watch(p);p.goto(BASE+"image-model-evaluation/")
 check("three progressive headings",p.locator("main .eyebrow").count()==3)
 check("initial training tiles all selected",p.locator("#train-grid button[aria-pressed=true]").count()==12)
 check("screen reader names uniquely identify training tiles",len(set(p.locator("#train-grid button").evaluate_all("xs=>xs.map(x=>x.getAttribute('aria-label'))")))==12)
 check("canvas real 24x24 pixels, image data nonempty",p.locator("#train-grid canvas").first.evaluate("x=>x.width===24&&x.height===24&&new Set(x.getContext('2d').getImageData(0,0,24,24).data).size>3"))
 check("test disabled before training",p.locator("#test").is_disabled() and p.locator("#results").is_hidden() and p.locator("#go-test").is_disabled())
 p.locator("#train").focus();p.keyboard.press("Enter")
 check("keyboard trains actual feature prototypes","Trained locally on 12" in text(p,"#train-status") and p.locator("#prototype-grid .panel").count()==2)
 check("trained model offers explicit test route",p.locator("#go-test").is_enabled())
 p.locator("#go-test").focus();p.keyboard.press("Enter")
 check("keyboard jump focuses test controls",p.evaluate("document.activeElement.id")=="test-area")
 check("bars visually fill using real values",p.locator("#prototype-grid .bar span").first.evaluate("el=>el.getBoundingClientRect().width>0"))
 p.locator("#test").click()
 check("shape-first mixed test 8/8 correct",text(p,"#accuracy")=="100% (8/8)" and text(p,"#abstained")=="0")
 check("actual confusion matrix diagonal",[x.inner_text() for x in p.locator("#matrix-body td").all()]==["4","0","0","0","4","0"])
 check("class accuracies have independent denominator","Circle: 4 / 4 correct" in text(p,"#class-accuracy") and "Square: 4 / 4 correct" in text(p,"#class-accuracy"))
 check("eight held-out tiles rendered",p.locator("#prediction-grid canvas").count()==8)
 check("screen reader names report distinct prediction tiles",len(set(p.locator("#prediction-grid button").evaluate_all("xs=>xs.map(x=>x.getAttribute('aria-label'))")))==8 and "Predicted:" in p.locator("#prediction-grid button").first.get_attribute("aria-label"))
 p.locator("#prediction-grid button").first.focus();p.keyboard.press("Enter")
 check("keyboard reveals real distances and non-confidence","Distance to circle" in text(p,"#prediction-detail") and "nearest prototype" in text(p,"#prediction-detail"))
 p.locator("#balanced").click();check("preset invalidates old test result",p.locator("#results").is_hidden() and p.locator("#test").is_disabled() and p.locator("#go-test").is_disabled())
 p.locator("#train-grid [data-tile=tr-c1]").focus();p.keyboard.press("Enter")
 check("keyboard toggles training tile",p.locator("#train-grid [data-tile=tr-c1]").get_attribute("aria-pressed")=="false" and "5 circles" in text(p,"#train-summary"))
 check("focus retained on rerender",p.evaluate("document.activeElement.dataset.tile")=="tr-c1")
 for i in range(2,7):p.locator(f"#train-grid [data-tile=tr-c{i}]").click()
 check("missing class blocked","Both labels needed" in text(p,"#train-summary") and p.locator("#train").is_disabled())
 p.locator("#imbalanced").click();check("imbalance preset shows 6:1 counts","6 circles · 1 squares" in text(p,"#train-summary"))
 p.locator("#train").click();p.locator("#test").click()
 check("imbalance not claimed always harmful",text(p,"#accuracy")=="100% (8/8)")
 p.locator("#shortcut").click()
 check("shortcut uses misleading subset",p.locator("#misleading").get_attribute("aria-pressed")=="true" and "3 circles · 3 squares" in text(p,"#train-summary"))
 check("shortcut tests colour reversal",p.locator("#swap").get_attribute("aria-pressed")=="true" and text(p,"#weight-label")=="0% shape · 100% colour")
 check("shortcut reversal shows 0/8 all wrong",text(p,"#accuracy")=="0% (0/8)" and text(p,"#abstained")=="0")
 check("shortcut matrix off-diagonal",[x.inner_text() for x in p.locator("#matrix-body td").all()]==["0","4","0","4","0","0"])
 p.locator("#prediction-grid button").first.click()
 check("wrong prediction still exposes concrete distances","Blue" not in text(p,"#prediction-detail") and "Square predicted" in text(p,"#prediction-detail"))
 capture(p,"shortcut-matrix-desktop.png",p.locator("#results"))
 p.locator("#repair").click()
 check("repair same set returns 8/8",p.locator("#swap").get_attribute("aria-pressed")=="true" and text(p,"#accuracy")=="100% (8/8)")
 check("comparison transparently indicates both changed factors","Both training coverage and feature weights change" in text(p,"#comparison-note"))
 check("comparison preserves 0/8 vs 8/8 results","0/8 correct" in text(p,"#comparison-grid") and "8/8 correct" in text(p,"#comparison-grid"))
 capture(p,"comparison-desktop.png",p.locator("#comparison"))
 p.locator("#colour-first").click()
 check("feature setting invalidates previous run",p.locator("#results").is_hidden() and p.locator("#test").is_enabled())
 p.locator("#rerun").click();check("balanced colour-only abstains, not fake correct",text(p,"#accuracy")=="0% (0/8)" and text(p,"#abstained")=="8" and text(p,"#answered")=="0/8")
 check("rerun moves keyboard focus to results section",p.evaluate("document.activeElement.id")=="test-area")
 p.locator("#prediction-grid button").first.click()
 check("ties clearly explain threshold","≤ 0.12: too close" in text(p,"#prediction-detail"))
 check("abstention matrix last column counted",[x.inner_text() for x in p.locator("#matrix-body td").all()]==["0","0","4","0","0","4"])
 p.locator("#shape-weight").focus();p.keyboard.press("End")
 check("slider keyboard changes actual weight",text(p,"#weight-label")=="100% shape · 0% colour")
 p.locator("#test").click();check("shape-only repairs same dataset",text(p,"#accuracy")=="100% (8/8)")
 for w in [320,390,1200]:
  for large in [False,True]:layout(p,w,large)
 p.set_viewport_size({"width":1200,"height":900});p.locator("#reset").click()
 check("reset starts clean balanced untrained state",p.locator("#test").is_disabled() and p.locator("#results").is_hidden() and p.locator("#comparison").is_hidden() and p.locator("#balanced").get_attribute("aria-pressed")=="true" and text(p,"#weight-label")=="80% shape · 20% colour")
 # Mobile actual touch interactions and return to real guide.
 mctx=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True);mctx.route("**/*",route);m=mctx.new_page();watch(m);m.goto(BASE)
 m.locator("#largeText").tap();m.locator("#audience button").nth(0).tap();m.goto(BASE+"image-model-evaluation/")
 check("mobile shared larger text loaded",m.locator("#labLargeText").get_attribute("aria-pressed")=="true")
 check("mobile 390 content fits",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 check("390px all 12 training tiles visible, compact three columns",m.locator("#train-grid button").count()==12 and len(set(m.locator("#train-grid button").evaluate_all("xs=>xs.map(x=>Math.round(x.getBoundingClientRect().left))")))==3 and m.locator("#train-grid button").first.bounding_box()["height"]>=44)
 m.locator("#train-grid [data-tile=tr-c1]").tap();check("touch changes selection",m.locator("#train-grid [data-tile=tr-c1]").get_attribute("aria-pressed")=="false")
 m.locator("#shortcut").tap();check("touch shortcut has visible real failure","0/8 correct" in text(m,"#feature-status"))
 capture(m,"shortcut-mobile.png",m.locator("#feature-status"))
 m.locator("#repair").tap();check("touch repair succeeds",text(m,"#accuracy")=="100% (8/8)" and m.locator("#comparison").is_visible())
 capture(m,"comparison-mobile.png",m.locator("#comparison"));capture(m,"matrix-mobile.png",m.locator(".table-wrap"))
 m.locator("#train-grid").scroll_into_view_if_needed();capture(m,"training-mobile.png",m.locator("#train-grid"))
 with m.expect_navigation(wait_until="load"):m.locator(".all-guides").tap()
 check("back target actual parent page and guide preference",m.url.startswith(BASE) and "Explore patterns" in text(m,"#routeTitle"))
 check("shared larger text survives mobile return",m.locator("#largeText").get_attribute("aria-pressed")=="true")
 check("no outside requests",not remote);check("no JS or CSP errors",not errors)
 b.close()
s.shutdown();print(f"{n} actual Chrome checks passed",flush=True)
