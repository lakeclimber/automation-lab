from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import os,hashlib,json,re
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
 page.goto(base+"index.html");expect(page.locator("#hashOriginal")).to_contain_text("bytes")
 def t(sel):return page.locator(sel).inner_text()
 def click(sel):page.locator(sel).click()
 def wait(status):expect(page.locator("#status")).to_have_text(re.compile("^"+status+":"))
 def file(data,name="sample-note.txt"):page.locator("#restored").set_input_files({"name":name,"mimeType":"text/plain","buffer":data})
 data=b"Automation Lab sample\nKeep an independent copy.\n";known=hashlib.sha256(data).hexdigest();bad=bytes([data[0]^1])+data[1:]
 check("actual Web Crypto SHA-256 matches Python",known in t("#hashOriginal"))
 check("restore unavailable without copy",page.locator("#restore").is_disabled())
 check("initial path original ready and comparison pending",page.locator("#path-original").get_attribute("data-state")=="ready" and page.locator("#path-compare").get_attribute("data-state")=="pending")
 click("#saveCopy");check("copy created",page.locator("#restore").is_enabled())
 check("path copy in-memory clearly labelled","In-memory" in t("#path-copy-state"))
 click("#restore");wait("PASS")
 check("restored bytes match",known in t("#hashReturn"))
 check("path restore and compare update",page.locator("#path-return").get_attribute("data-state")=="ready" and page.locator("#path-compare").get_attribute("data-state")=="pass")
 check("comparison focus returns to live result",page.evaluate("document.activeElement.id")=="status")
 click("#mid");check("easy actions hidden",page.locator("#easyActions").is_hidden() and page.locator("#midActions").is_visible())
 check("level change invalidates prior result",t("#hashReturn")=="No returned file yet." and t("#path-compare-state")=="Not checked")
 with page.expect_download() as dl:click("#download")
 sample=Path(dl.value.path()).read_bytes();check("actual original download",sample==data)
 with page.expect_download() as dl:click("#manifest")
 receipt=json.loads(Path(dl.value.path()).read_text());check("downloaded receipt exact",receipt["sha256"]==known and receipt["bytes"]==len(data) and receipt["source"]=="synthetic")
 file(data,"different-name.txt");wait("PASS")
 check("bytes match regardless of filename",known in t("#hashReturn"))
 check("tampered sample same size",len(bad)==len(data))
 file(bad);wait("FAIL");check("bad returned file rejected",hashlib.sha256(bad).hexdigest() in t("#hashReturn"))
 check("path rejects changed sample",page.locator("#path-compare").get_attribute("data-state")=="bad" and "reject" in t("#compareSummary").lower())
 boundary=b"x"*(10*1024*1024);file(boundary,"synthetic-boundary.txt")
 boundary_hash=hashlib.sha256(boundary).hexdigest()
 expect(page.locator("#hashReturn")).to_contain_text(boundary_hash);wait("FAIL")
 check("exact 10 MiB limit can be checked",t("#returnedSize")=="10485760 bytes" and boundary_hash in t("#hashReturn"))
 file(b"x"*(10*1024*1024+1),"synthetic-too-large.txt")
 check("over 10 MiB rejected without read/hash claim","not read" in t("#status") and t("#hashReturn")=="Not checked")
 click("#hard");check("advanced controls visible",page.locator("#hardActions").is_visible())
 click("#intact");wait("PASS");check("intact advanced restore passes",known in t("#hashReturn"))
 intactSize=t("#returnedSize")
 click("#tamper");wait("FAIL");check("same-size advanced restore fails",hashlib.sha256(bad).hexdigest() in t("#hashReturn"))
 check("actual same byte count displayed after tamper",intactSize==t("#returnedSize")==f"{len(data)} bytes")
 check("secondary-copy and no live service caveat visible","not end-to-end encrypted" in page.locator(".guide").inner_text() and "never calls Telegram" in page.locator(".guide").inner_text())
 check("return target is parent audience index",page.locator(".topline a").get_attribute("href")=="../index.html")
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900})
  check(f"no overflow {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 click("#labLargeText")
 check("shared larger text enabled",page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=22 and page.evaluate('sessionStorage.getItem("ai-guide-large")')=="true")
 page.reload();expect(page.locator("#hashOriginal")).to_contain_text("bytes")
 check("larger text preference restored",page.locator("#labLargeText").get_attribute("aria-pressed")=="true")
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900})
  for lev in ["easy","mid","hard"]:
   click("#"+lev);check(f"{lev} large-text fit {w}",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 for w in [320,390]:
  page.set_viewport_size({"width":w,"height":844})
  click("#easy");page.locator("#saveCopy").focus();page.keyboard.press("Enter")
  page.locator("#restore").focus();page.keyboard.press("Enter");wait("PASS");check(f"easy keyboard recovery {w}",known in t("#hashReturn"))
  click("#mid");file(bad);wait("FAIL");check(f"intermediate local tamper at {w}",hashlib.sha256(bad).hexdigest() in t("#hashReturn"))
  click("#hard");page.locator("#intact").focus();page.keyboard.press("Enter");wait("PASS")
  page.locator("#tamper").focus();page.keyboard.press("Enter");wait("FAIL");check(f"advanced keyboard same-size tamper {w}",hashlib.sha256(bad).hexdigest() in t("#hashReturn"))
  if w==390 and os.environ.get("SCREENSHOTS")=="1":page.locator(".flow").screenshot(path=str(p/"mobile-path.png"))
 page.set_viewport_size({"width":1200,"height":900})
 if os.environ.get("SCREENSHOTS")=="1":
  page.locator(".flow").screenshot(path=str(p/"desktop-path.png"))
  page.locator(".fp-grid").screenshot(path=str(p/"desktop-fingerprints.png"))
 check("no runtime errors",not errors);check("no outbound requests",not foreign)
 b.close()
print(len(checks),"browser checks passed")
