from pathlib import Path
from urllib.parse import urlparse
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import json, os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Handler,directory=root))
Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}"
tests=[]
def check(label,condition):
 assert condition,label
 tests.append(label);print("PASS",label,flush=True)
with sync_playwright() as pw:
 options={"headless":True}
 if os.environ.get("CHROME_EXECUTABLE"): options["executable_path"]=os.environ["CHROME_EXECUTABLE"]
 browser=pw.chromium.launch(**options)
 context=browser.new_context(accept_downloads=True,viewport={"width":1280,"height":960})
 page=context.new_page();errors=[];foreign=[]
 page.on("pageerror",lambda e:errors.append(str(e)))
 def route(r):
  if r.request.url.startswith(base+"/"): r.continue_()
  else: foreign.append(r.request.url);r.abort()
 context.route("**/*",route)
 page.goto(base+"/index.html");page.wait_for_selector("#fixture .selected")
 def result():return json.loads(page.locator("#jsonView").inner_text())
 check("first 3 partial",result()["coverage"]=={"status":"partial","known_fixture_total":6,"mounted":3,"captured":3})
 check("correct captured IDs",[m["id"] for m in result()["messages"]]==["m04","m05","m06"])
 check("real extracted sender/date/text",result()["messages"][0]["sender"]=="Me" and result()["messages"][0]["timestamp"]=="2026-01-01T09:03:00Z" and "fields" in result()["messages"][0]["text"])
 check("actual DOM highlights",page.locator("#fixture .selected").count()==3)
 page.locator("#load").click();check("load invalidates download",page.locator("#download").is_disabled())
 check("six mounted",page.locator("#fixture .message").count()==6)
 page.locator("#outgoing").click();check("selection still partial",result()["coverage"]["captured"]==3 and result()["coverage"]["status"]=="partial")
 check("outgoing values",all(m["direction"]=="outgoing" for m in result()["messages"]))
 page.locator("#all").click();check("known synthetic complete",result()["coverage"]["status"]=="complete_synthetic_fixture" and len(result()["messages"])==6)
 with page.expect_download() as event: page.locator("#download").click()
 dl=event.value;check("valid downloaded JSON",json.loads(Path(dl.path()).read_text())==result())
 page.locator("#selector").fill("[");check("edited selector invalidates download",page.locator("#download").is_disabled())
 page.locator("#extract").click();check("invalid selector handled",page.locator("#status").inner_text().startswith("Invalid CSS"))
 page.locator("#selector").fill(".sender");page.locator("#extract").click();check("non-message rejected",page.locator("#status").inner_text().startswith("Select message"))
 page.locator("#selector").fill(".not-there");page.locator("#extract").click();check("zero matches explicit",result()["coverage"]["captured"]==0 and result()["coverage"]["status"]=="partial")
 page.locator("#reset").click();check("reset restores 3",result()["coverage"]["mounted"]==3)
 for width in (320,390,768,1280):
  page.set_viewport_size({"width":width,"height":900});check(f"no page overflow at {width}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
  if width==1280:page.screenshot(path=str(root/"qa-1280.png"),full_page=True)
  if width==390:
   page.evaluate("window.scrollTo(0,0)");page.screenshot(path=str(root/"qa-mobile-top.png"))
   page.locator("#selectorH").scroll_into_view_if_needed();page.screenshot(path=str(root/"qa-mobile-select.png"))
   page.locator("#resultH").scroll_into_view_if_needed();page.screenshot(path=str(root/"qa-mobile-output.png"))
 check("no outbound requests",not foreign)
 check("no runtime errors",not errors)
 browser.close()
print(f"{len(tests)} checks passed")
