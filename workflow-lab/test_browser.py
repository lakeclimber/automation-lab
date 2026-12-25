from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import json,os
p=Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=p));Thread(target=server.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{server.server_port}/"
checks=[]
def check(label,ok):
 assert ok,label
 checks.append(label);print("PASS",label,flush=True)
with sync_playwright() as pw:
 opts={"headless":True}
 if os.environ.get("CHROME_EXECUTABLE"):opts["executable_path"]=os.environ["CHROME_EXECUTABLE"]
 b=pw.chromium.launch(**opts);c=b.new_context(accept_downloads=True,viewport={"width":1200,"height":900})
 foreign=[];errors=[]
 def route(r):
  if r.request.url.startswith(base):r.continue_()
  else:foreign.append(r.request.url);r.abort()
 c.route("**/*",route);page=c.new_page();page.on("pageerror",lambda e:errors.append(str(e)))
 page.goto(base+"index.html")
 check("easy starts without automation",page.locator("#run").is_hidden() and page.locator("#quiz").is_visible())
 check("beginner can count visible IDs",page.locator("#easyRows .easy-row").count()==3 and page.locator("#easyRows strong").all_inner_texts()==["m01","m02","m01"])
 page.screenshot(path=str(p/"qa-easy-desktop.png"))
 page.locator("[data-answer='3']").click();check("wrong answer not exported",page.locator("#save").is_disabled())
 page.locator("[data-answer='2']").click();check("correct answer enables verified download",page.locator("#save").is_enabled())
 page.locator("#mid").click();check("mid hides quiz and beginner rows",page.locator("#quiz").is_hidden() and page.locator("#easyRows").is_hidden() and page.locator("#next").is_visible())
 page.locator("#next").click();check("validate step actual output",len(json.loads(page.locator("#output").inner_text())["valid"])==3)
 page.locator("#next").click();check("dedup step 2 unique",len(json.loads(page.locator("#output").inner_text())["unique"])==2)
 page.locator("#next").click();check("verify clean fixture",json.loads(page.locator("#output").inner_text())["status"]=="verified_fixture")
 page.locator("#next").click();check("intermediate output available",page.locator("#save").is_enabled())
 with page.expect_download() as d:page.locator("#save").click()
 check("actual JSON download",json.loads(Path(d.value.path()).read_text())["ready_to_download"])
 page.locator("#hard").click();check("advanced scenario selector",page.locator("#scenario").is_visible())
 for scenario,expected in [("clean",True),("duplicate",True),("conflict",False),("missing",False),("invalid",False)]:
  page.locator("#scenario").select_option(scenario);page.locator("#run").click();check(f"{scenario} gate",page.locator("#save").is_enabled()==expected)
  check(f"{scenario} output",json.loads(page.locator("#output").inner_text())["ready_to_download"]==expected)
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900});page.evaluate("window.scrollTo(0,0)");page.wait_for_timeout(200)
  check(f"no overflow {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
  if w in [390,1200]:page.screenshot(path=str(p/f"qa-{w}.png"))
 check("no runtime errors",not errors)
 check("no outbound requests",not foreign)
 b.close()
print(len(checks),"browser checks passed")