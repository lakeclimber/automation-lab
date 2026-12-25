import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright, expect
p=Path(__file__).resolve().parent
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(H,directory=p));Thread(target=s.serve_forever,daemon=True).start();base=f"http://127.0.0.1:{s.server_port}/"
n=0
def check(label,x):
 global n
 assert x,label
 n+=1;print("PASS",label)
with sync_playwright() as pw:
 b=pw.chromium.launch(**({"executable_path":os.environ["CHROME_EXECUTABLE"]} if os.environ.get("CHROME_EXECUTABLE") else {}),headless=True);c=b.new_context(viewport={"width":1200,"height":900});page=c.new_page();errors=[];external=[]
 def route(r):
  if r.request.url.startswith(base):r.continue_()
  else:external.append(r.request.url);r.abort()
 c.route("**/*",route);page.on("pageerror",lambda e:errors.append(str(e)));page.goto(base)
 check("six audience routes",page.locator("#audience button").count()==6)
 page.locator("#largeText").click()
 check("global large text active",page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=22)
 page.set_viewport_size({"width":390,"height":844})
 for lab in ["tiny-ai","analytics-playground","learning-hub","project-builder","backup-restore","sensor-data","image-model-evaluation","adaptive-sampling","compare-experiments"]:
  page.goto(base+lab+"/")
  check("shared larger text on "+lab,page.evaluate("parseInt(getComputedStyle(document.body).fontSize)")>=21)
  check("larger text fits "+lab,page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 page.goto(base)
 check("larger text still enabled after return",page.locator("#largeText").get_attribute("aria-pressed")=="true")
 page.locator("#largeText").click()
 page.set_viewport_size({"width":1200,"height":900})
 for i,title in enumerate(["Explore patterns","Make everyday","Understand instead","Make better content","Save time","Build, test"]):
  page.locator("#audience button").nth(i).click()
  check("tailored guide "+str(i+1),title in page.locator("#routeTitle").inner_text() and page.locator("#steps a").count()==(3 if i<2 else 4) and page.locator("#tools a").count()>=1 and page.locator("#audience button[aria-pressed=true]").count()==1)
  should_backup=i in (1,3,4,5)
  check("backup optional route matches audience "+str(i+1),page.locator("#optional-backup").is_visible()==should_backup)
  if should_backup:
   check("backup recommendation launch path "+str(i+1),page.locator("#optional-backup a").get_attribute("href")=="backup-restore/")
  should_sensor=i in (2,5)
  check("sensor optional route matches audience "+str(i+1),page.locator("#optional-sensor").is_visible()==should_sensor)
  if should_sensor:
   check("sensor recommendation launch path "+str(i+1),page.locator("#optional-sensor a").get_attribute("href")=="sensor-data/")
  should_image=i in (0,2,3,5)
  check("image evaluation optional route matches audience "+str(i+1),page.locator("#optional-image").is_visible()==should_image)
  if should_image:
   check("image recommendation launch path "+str(i+1),page.locator("#optional-image a").get_attribute("href")=="image-model-evaluation/")
   if i==0:check("children recommendation is adult-guided with no personal pictures","trusted adult" in page.locator("#optional-image").inner_text() and "No camera or personal pictures" in page.locator("#optional-image").inner_text())
  should_adaptive=i in (2,3,5)
  check("adaptive sampling optional route matches audience "+str(i+1),page.locator("#optional-adaptive").is_visible()==should_adaptive)
  if should_adaptive:
   check("adaptive recommendation launch path "+str(i+1),page.locator("#optional-adaptive a").get_attribute("href")=="adaptive-sampling/")
  should_compare=i in (2,3,5)
  check("compare experiments optional route matches audience "+str(i+1),page.locator("#optional-compare").is_visible()==should_compare)
  if should_compare:
   check("compare recommendation launch path "+str(i+1),page.locator("#optional-compare a").get_attribute("href")=="compare-experiments/")
  check("optional recommendations have no duplicate header",page.locator("#optional-labs > strong").count()==1)
  for href in page.locator("#steps a").evaluate_all("els=>els.map(e=>e.href)"):
   sub=c.new_page();sub.on("pageerror",lambda e:errors.append(str(e)));res=sub.goto(href)
   check("linked experiment "+href.split(base)[-1],res and res.status==200)
   if "#" in href:
    tid=href.split("#")[-1];expected=sub.evaluate("(id)=>window.AI_CURRICULUM.find(t=>t.id===id).title",tid)
    check("selected intended topic "+tid,sub.locator("#title").inner_text()==expected)
    if "scenario=everyday" in href:
     check("everyday prompt scenario","fictional community library notice" in sub.locator("#prompt-text").inner_text())
     sub.locator("[data-prompt=format]").click();check("everyday response makes useful next steps","10 am" in sub.locator("#response-text").inner_text() and "membership card" in sub.locator("#response-text").inner_text())
     sub.locator("[data-prompt=limit]").click();check("everyday response flags missing details","Unknown: closing time" in sub.locator("#response-text").inner_text())
    if "scenario=beginner" in href:
     check("beginner prompt scenario","clouds form" in sub.locator("#prompt-text").inner_text())
     sub.locator("[data-prompt=format]").click();check("beginner response explains process","evaporates" in sub.locator("#response-text").inner_text() and "condenses" in sub.locator("#response-text").inner_text())
    if "scenario=creator" in href:
     check("creator prompt scenario",sub.locator("#prompt-text").inner_text().startswith("Plan a video"))
     sub.locator("[data-prompt=format]").click();check("creator response uses shots","Wide shot" in sub.locator("#response-text").inner_text())
    if "scenario=business" in href:
     check("business prompt scenario","customer" in sub.locator("#prompt-text").inner_text())
     sub.locator("[data-prompt=limit]").click();check("business response does not invent availability","Unknown: actual stock" in sub.locator("#response-text").inner_text())
   if "project-builder/" in href:
    expected_project=href.split("scenario=")[-1] if "scenario=" in href else "student"
    check("project suggested scenario "+expected_project,sub.locator("[data-project][aria-pressed=true]").get_attribute("data-project")==expected_project)
   sub.close()
 page.locator("#audience button").nth(0).click()
 page.locator("#steps a").first.click()
 with page.expect_navigation(wait_until="load"):
  page.locator("a",has_text="All guides").click()
 expect(page.locator("#routeTitle")).to_have_text("Explore patterns with a trusted adult")
 check("chosen guide survives returning from an experiment",page.locator("#routeTitle").inner_text()=="Explore patterns with a trusted adult")
 page.locator("#audience button").nth(3).click()
 check("Flow adult eligibility stated", "18+" in page.locator("#tools").inner_text())
 page.locator("#audience button").nth(2).click()
 page.set_viewport_size({"width":390,"height":844})
 page.locator("#steps a").first.click()
 page.wait_for_timeout(200)
 check("mobile direct route scrolls to the lesson",page.locator("#lesson").evaluate("e=>e.getBoundingClientRect().top>=-5 && e.getBoundingClientRect().top<40"))
 check("mobile direct route focuses the lesson",page.evaluate("document.activeElement.id")== "lesson")
 with page.expect_navigation(wait_until="load"):
  page.locator("a",has_text="All guides").click()
 expect(page.locator("#routeTitle")).to_have_text("Understand instead of copying")
 check("student guide restored",page.locator("#routeTitle").inner_text()=="Understand instead of copying")
 for w in [320,390,768,1200]:
  page.set_viewport_size({"width":w,"height":900});check("no overflow "+str(w),page.evaluate("document.documentElement.scrollWidth<=innerWidth"))
 check("no network outside sandbox",not external);check("no JavaScript errors",not errors)
 b.close()
print(n,"integration checks passed")
