import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
p=Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=p));Thread(target=s.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{s.server_port}/"
checks=[]
def check(label,ok):
 assert ok,label; checks.append(label);print("PASS",label,flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,**({"executable_path":os.environ["CHROME_EXECUTABLE"]} if os.environ.get("CHROME_EXECUTABLE") else {}))
 c=b.new_context(viewport={"width":1200,"height":900});page=c.new_page();errs=[];out=[]
 def route(r):
  if r.request.url.startswith(base):r.continue_()
  else:out.append(r.request.url);r.abort()
 c.route("**/*",route);page.on("pageerror",lambda e:errs.append(str(e)));page.goto(base+"index.html")
 def choose(n):page.locator("#syllabus button").nth(n).click()
 def text(sel):return page.locator(sel).inner_text()
 def click(sel):page.locator(sel).click()
 check("six topics in navigation",page.locator("#syllabus button").count()==6)
 check("practice initially collapsed",not page.locator("#practice").get_attribute("open"))
 check("initial experiment progress",text("#progress").startswith("0 / 6"))
 click("[data-mode=classifier]");check("classifier demonstrates a predicted label","rose" in text("#ai-out"))
 click("[data-mode=generator]");check("generator creates a birthday greeting","birthday" in text("#ai-out").lower())
 click("[data-mode=workflow]");check("workflow demonstrates backup and 3/3 exploration","Backup" in text("#ai-out") and text("#progress").startswith("1 / 6"))
 choose(1);click("[data-prompt=audience]");check("prompt builder changes prompt","beginner" in text("#prompt-text"))
 click("[data-prompt=format]");check("prompt builder changes output format","1." in text("#response-text"))
 click("[data-prompt=limit]");check("prompt builder marks missing details and counts completion","Unknown" in text("#response-text") and text("#progress").startswith("2 / 6"))
 click("[data-prompt=limit]");check("prompt chip is reversible","Unknown" not in text("#response-text"))
 choose(2);click("[data-notice=sat]");check("irrelevant evidence distinguished","Not relevant" in text("#check-result"))
 click("[data-notice=fri]");check("contradictory evidence updates visual and progress","Contradicted" in text("#check-result") and text("#progress").startswith("3 / 6"))
 choose(3);click("[data-red=code]");check("safety red flag explains one-time code","Don't disclose" in text("#experiment-status"))
 click("[data-action=trust]");check("simulated unsafe response warns without completion","Unsafe" in text("#safety-result") and text("#progress").startswith("3 / 6"))
 click("[data-action=verify]");check("safe response gives trusted route and progress","Safe response" in text("#safety-result") and text("#progress").startswith("4 / 6"))
 choose(4);click("[data-source=old]");check("old repost provisional","outdated" in text("#source-out"))
 click("[data-source=new]");check("new official notice supports closed","closed" in text("#source-out"))
 click("[data-source=conflict]");check("source conflict yields uncertainty","Conflicting official" in text("#source-out") and text("#progress").startswith("5 / 6"))
 choose(5);check("grounded revision locked until inspection",page.locator("#revise-grounded").is_disabled())
 for k in ["days","water","light","food"]:click("[data-claim="+k+"]")
 check("unsupported claim explicitly unknown","Unknown" in text("[data-claim=food]") and not page.locator("#revise-grounded").is_disabled())
 click("#revise-grounded");check("source-only revision and six explored","Fertiliser schedule: unknown" in text("#grounded-out") and text("#progress").startswith("6 / 6"))
 page.reload();check("persist all six experiment completions",text("#progress").startswith("6 / 6"))
 click("#practice summary");check("optional questions retained and visible",page.locator(".q").count()==3 and page.locator(".q").first.is_visible())
 click("#practice summary");check("optional questions collapse",not page.locator(".q").first.is_visible())
 page.locator("#search").fill("Resolve conflicting");check("navigation search",page.locator("#syllabus button").count()==1);page.locator("#search").fill("")
 click("#font");check("larger text",page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=21)
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900})
  for n in range(6):
   choose(n)
   check(f"large text topic {n+1} fits at {w}px",page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
  if w==390:
   choose(5)
 page.locator("#font").click();check("standard text restored",page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")==17)
 choose(0);page.locator("[data-mode=classifier]").focus();page.keyboard.press("Enter");check("keyboard activates experiment","rose" in text("#ai-out"))
 click("#next");check("next topic button works",text("#title")=="Ask AI a useful question")
 click("#prev");check("previous topic button works",text("#title")=="What is AI?")
 click("#reset");check("reset clears experiment progress",text("#progress").startswith("0 / 6"))
 page.reload();check("reset persisted",text("#progress").startswith("0 / 6"))
 page.set_viewport_size({"width":390,"height":844})
 choose(0);click("[data-mode=classifier]");click("[data-mode=generator]");click("[data-mode=workflow]");check("390px mobile tool selector works", "Backup" in text("#ai-out"))
 choose(1);click("[data-prompt=audience]");click("[data-prompt=format]");click("[data-prompt=limit]");check("390px mobile prompt toggles work","Unknown" in text("#response-text"))
 choose(2);click("[data-notice=fri]");click("[data-notice=sat]");check("390px mobile evidence inspection works","Not relevant" in text("#check-result"))
 choose(3);click("[data-red=code]");click("[data-action=trust]");click("[data-action=verify]");check("390px mobile safety actions work","Safe response" in text("#safety-result"))
 choose(4);click("[data-source=old]");click("[data-source=new]");click("[data-source=conflict]");check("390px mobile timeline works","Conflicting official" in text("#source-out"))
 choose(5)
 for k in ["days","water","light","food"]:click("[data-claim="+k+"]")
 click("#revise-grounded");check("390px mobile source-only revision works","Fertiliser schedule: unknown" in text("#grounded-out"))
 check("no JS runtime errors",not errs);check("zero outbound requests",not out)
 b.close()
print(len(checks),"checks passed")
