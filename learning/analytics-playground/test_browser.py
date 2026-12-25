import os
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
count=0
def check(label,value):
 global count
 assert value,label
 count+=1;print("PASS",label,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(**({"executable_path":os.environ["CHROME_EXECUTABLE"]} if os.environ.get("CHROME_EXECUTABLE") else {}),headless=True);c=b.new_context(viewport={"width":1200,"height":900});page=c.new_page();errors=[];out=[]
 def route(r):
  if r.request.url.startswith(base):r.continue_()
  else:out.append(r.request.url);r.abort()
 c.route("**/*",route);page.on("pageerror",lambda e:errors.append(str(e)));page.goto(base+"index.html")
 check("clickable method and route",page.locator("#sourceNode").inner_text()=="Dashboard pixels" and page.locator("#tiles .tile b").all_inner_texts()==["120","80","9","0","—","3"])
 page.get_by_role("button",name="Blurry picture (simulation)").click()
 check("blur leaves unreliable views blank",page.locator("#tiles .tile b").first.inner_text()=="—" and "Simulated OCR failure" in page.locator("#feedback").inner_text())
 page.get_by_role("button",name="Page text",exact=True).click()
 check("DOM reads six original metrics",page.locator("#tiles .tile b").all_inner_texts()==["120","80","9","0","—","3"])
 page.get_by_role("button",name="Views node removed").click()
 check("DOM selector omission preserved as missing",page.locator("#tiles .tile b").first.inner_text()=="—")
 page.get_by_role("button",name="Official API",exact=True).click()
 check("mock API normally returns 120",page.locator("#tiles .tile b").first.inner_text()=="120")
 page.get_by_role("button",name="Older response (simulation)").click()
 check("simulated lag produces older 90",page.locator("#tiles .tile b").first.inner_text()=="90")
 page.get_by_role("button",name="Permission denied (simulation)").click()
 check("simulated denial never produces false zero",page.locator("#tiles .tile b").all_inner_texts()==["—"]*6)
 page.get_by_role("button",name="Screenshot",exact=True).click()
 check("switching route resets scenario",page.locator("#tiles .tile b").first.inner_text()=="120")
 page.locator("#recordSnapshot").click()
 check("log records real UTC time and missing against zero", "Comments: 0" in page.locator("#logEntries").inner_text() and "Saved: Unavailable" in page.locator("#logEntries").inner_text() and "Z" in page.locator("#logEntries strong").inner_text())
 page.get_by_role("button",name="Official API",exact=True).click()
 page.get_by_role("button",name="Permission denied (simulation)").click()
 page.locator("#recordSnapshot").click()
 check("log preserves previous reading and denied snapshot",page.locator("#logEntries .tile").count()==2 and "Views: Unavailable" in page.locator("#logEntries .tile").first.inner_text())
 page.locator("#clearSnapshots").click()
 check("clear log",page.locator("#logEntries .tile").count()==0)
 page.get_by_role("button",name="Screenshot",exact=True).click()
 page.locator("summary").click()
 page.locator("#ocr").click();raw=page.locator("#ocrOutput").inner_text()
 check("actual OCR preserved",all(x in raw for x in ["Views 120","Reach 80","Likes 9","Comments 0","Saved Unavailable","Shares 3"]))
 check("fixture screenshot loaded",page.locator("img").last.evaluate("e=>e.naturalWidth")>0)
 page.locator("#dom").click();dom=json.loads(page.locator("#domOutput").inner_text());expected={"views":120,"reach":80,"likes":9,"comments":0,"saved":None,"shares":3}
 check("actual DOM extraction",dom==expected)
 page.locator("#api").click();api=json.loads(page.locator("#apiOutput").inner_text())
 check("mock API parsed",api["parsed_metrics"]==expected)
 check("missing saved distinct from real zero",api["parsed_metrics"]["saved"] is None and api["parsed_metrics"]["comments"]==0)
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900});check(f"no overflow {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 check("no external requests",not out);check("no runtime errors",not errors)
 b.close()
print(count,"browser checks passed")
