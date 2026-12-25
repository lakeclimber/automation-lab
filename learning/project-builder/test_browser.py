import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright,expect
p=Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=p));Thread(target=s.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{s.server_port}/"
checks=[]
def ck(name,ok):
 assert ok,name
 checks.append(name);print("PASS",name,flush=True)
with sync_playwright() as pw:
 opt={"headless":True}
 if os.environ.get("CHROME_EXECUTABLE"):opt["executable_path"]=os.environ["CHROME_EXECUTABLE"]
 b=pw.chromium.launch(**opt)
 c=b.new_context(viewport={"width":1200,"height":900});page=c.new_page();errors=[];outside=[]
 def route(r):
  if r.request.url.startswith(base):r.continue_()
  else:outside.append(r.request.url);r.abort()
 c.route("**/*",route);page.on("pageerror",lambda e:errors.append(str(e)));page.goto(base)
 def click(sel):page.locator(sel).click()
 def text(sel):return page.locator(sel).inner_text()
 def node(n):click(f"[data-node='{n}']")
 def connect():
  for n in range(4):node(n)
 def scenario(k):click(f"[data-project={k}]")
 def run():click("#run")
 ck("3 distinct audience scenarios",page.locator("[data-project]").count()==3)
 ck("run disabled before connections",page.locator("#run").is_disabled())
 node(2);ck("nonadjacent start rejected","Begin at Input" in text("#connection-status"))
 node(0);node(2);ck("skipped step rejected","Connect adjacent" in text("#connection-status"))
 node(1);node(2);node(3);ck("three visually connected links",page.locator(".connector.linked").count()==3 and not page.locator("#run").is_disabled())
 run();ck("student mock blocked for unsupported deadline","Needs revision" in text("#run-state"));ck("run focuses result",page.evaluate("document.activeElement.id")=="run-state")
 ck("student false deadline identified","Unsupported" in text("[data-claim=deadline]") and "unknown" in text("[data-claim=deadline]").lower())
 click("#repair");ck("evidence-only repair preserves unknown","Verified" in text("#run-state") and "Unavailable / unknown" in text("[data-claim=deadline]"))
 click("[data-process=rule]");ck("switching process invalidates old result",not page.locator("#result").is_visible())
 run();ck("actual student extraction verified","Actual deterministic" in text("#result-title") and "Verified" in text("#run-state"))
 click("#normal");ck("switching data invalidates old result",not page.locator("#result").is_visible())
 run();ck("clean student deadline correct","Friday" in text("[data-claim=deadline]"))
 click("[data-verify=none]");run();ck("unchecked rule cannot claim verification","Review needed" in text("#run-state"))
 click("[data-verify=evidence]");run();ck("evidence recheck verifies deterministic result","Verified" in text("#run-state"))
 scenario("creator");ck("scenario resets connections and result",page.locator("#run").is_disabled() and not page.locator("#result").is_visible())
 connect();run();ck("creator mock rejects invented metrics","Needs revision" in text("#run-state") and "2 unsupported" in text("#result-details"))
 click("[data-verify=format]");run();ck("format-only mock remains review-needed","Review needed" in text("#run-state") and "unchecked" in text("[data-claim=forecast]").lower())
 click("[data-verify=evidence]");run();click("#repair");ck("repair removes unsupported forecast",page.locator("[data-claim=forecast]").count()==0 and "Verified" in text("#run-state"))
 ck("creator repair preserves genuine zero and missing","0" in text("[data-claim=comments] .claim-value") and "unknown" in text("[data-claim=saved] .claim-value").lower())
 click("[data-process=rule]");run();ck("actual creator arithmetic","300" in text("[data-claim=delta] .claim-value"))
 ck("creator exact formula evidence","1500 − 1200 = 300" in text("[data-claim=delta]"))
 scenario("business");connect();run();ck("business AI false delivery promise blocked","Needs revision" in text("#run-state") and "Tomorrow" in text("[data-claim=eta]"))
 click("[data-process=rule]");run();ck("business stock threshold alerts","Yes" in text("[data-claim=restock] .claim-value"))
 click("#normal");run();ck("business clean threshold does not alert","No" in text("[data-claim=restock] .claim-value") and "Friday" in text("[data-claim=eta]"))
 click("#reset-wires");ck("clear connections resets run",page.locator(".connector.linked").count()==0 and page.locator("#run").is_disabled())
 page.locator("[data-node='0']").focus();page.keyboard.press("Enter");ck("keyboard selects input",page.locator("[data-node='0']").get_attribute("aria-pressed")=="true")
 page.keyboard.press("Tab");page.keyboard.press("Enter");ck("keyboard links adjacent process","1 of 3" in text("#connection-status"))
 click("#labLargeText");ck("larger text control",page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=22)
 page.reload();ck("shared larger text restored from session",page.locator("#labLargeText").get_attribute("aria-pressed")=="true")
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900})
  for k in ["student","creator","business"]:
   scenario(k);connect();run();ck(f"{k} result fits large text {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 page.set_viewport_size({"width":390,"height":844})
 scenario("student");connect();run();click("#repair");ck("390px student complete and repair works","Verified" in text("#run-state"))
 scenario("creator");connect();click("[data-process=rule]");run();ck("390px creator rule outputs true zero and missing","Verified" in text("#run-state") and "unknown" in text("[data-claim=saved]").lower())
 scenario("business");connect();click("[data-process=rule]");run();click("#normal");run();ck("390px business case switch changes output","No" in text("[data-claim=restock] .claim-value"))
 ck("zero runtime errors",not errors);ck("zero outbound requests",not outside)
 if os.environ.get("SCREENSHOTS")=="1":
  page.locator("#result").screenshot(path=str(p/"mobile-result.png"))
  page.set_viewport_size({"width":1200,"height":900});scenario("creator");connect();run();page.locator(".build-panel").screenshot(path=str(p/"desktop-board.png"));page.locator(".result-panel").screenshot(path=str(p/"desktop-result.png"))
 b.close()
print(len(checks),"browser checks passed")
