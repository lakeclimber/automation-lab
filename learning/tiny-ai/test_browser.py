from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os
p=Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=p));Thread(target=s.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{s.server_port}/"
checks=[]
def check(label,ok):
 assert ok,label;checks.append(label);print("PASS",label,flush=True)
with sync_playwright() as pw:
 opts={"headless":True}
 if os.environ.get("CHROME_EXECUTABLE"):opts["executable_path"]=os.environ["CHROME_EXECUTABLE"]
 b=pw.chromium.launch(**opts);c=b.new_context(viewport={"width":1200,"height":900});page=c.new_page();errors=[];out=[]
 def route(r):
  if r.request.url.startswith(base):r.continue_()
  else:out.append(r.request.url);r.abort()
 c.route("**/*",route);page.on("pageerror",lambda e:errors.append(str(e)));page.goto(base+"index.html")
 check("prediction requires training",page.locator("#predict").is_disabled())
 check("visible eight labels",page.locator("#examples .row").count()==8)
 check("default held-out combination",page.locator("#test").input_value()=="apple orange" and "New word combination" in page.locator("#sampleType").inner_text())
 page.locator("#train").click();check("trained locally",page.locator("#trainingStatus").inner_text().startswith("Trained locally on 8"))
 page.locator("#predict").click();check("fruit prediction",page.locator("#result").inner_text().startswith("Model predicts fruit"))
 check("actual two scores",page.locator("#scoreRows .bar").count()==2)
 page.locator("#test").select_option("car train");page.locator("#predict").click();check("transport prediction",page.locator("#result").inner_text().startswith("Model predicts transport"))
 page.locator("#test").select_option("moon stars");page.locator("#predict").click();check("unseen abstains",page.locator("#result").inner_text().startswith("No known words") and page.locator("#scores").is_hidden())
 page.locator("#test").select_option("train apple");page.locator("#predict").click();check("tie abstains",page.locator("#result").inner_text().startswith("The model is tied"))
 page.locator("#test").select_option("apple banana");check("training replay explicitly marked","Training replay" in page.locator("#sampleType").inner_text())
 page.locator("#test").select_option("custom");page.locator("#custom").fill("pear banana");page.locator("#predict").click();check("editable fictional input","Model predicts fruit" in page.locator("#result").inner_text())
 page.locator("#test").select_option("apple orange");page.locator("#predict").click();before=page.locator("#scoreRows p").all_inner_texts()
 page.locator("#poison").click();check("retrained nine rows",page.locator("#trainingStatus").inner_text().startswith("Trained locally on 9") and page.locator("#poison").is_disabled());page.locator("#predict").click();check("mislabelling changes scores",before!=page.locator("#scoreRows p").all_inner_texts() and "Model predicts transport" in page.locator("#result").inner_text())
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900});check(f"no overflow {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 page.locator("#reset").click();check("reset restores eight and requires train",page.locator("#examples .row").count()==8 and page.locator("#predict").is_disabled())
 check("no runtime errors",not errors);check("no outbound requests",not out)
 b.close()
print(len(checks),"browser checks passed")
