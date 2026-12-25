"""Actual Chrome QA for session-only navigation, accessibility and tailored simulations."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright, expect
ROOT=Path(__file__).resolve().parent.parent
class Silent(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(("127.0.0.1",0),partial(Silent,directory=ROOT))
Thread(target=s.serve_forever,daemon=True).start()
BASE=f"http://127.0.0.1:{s.server_port}/learning/"
CAPTURE=os.environ.get("POLISH_SCREENSHOTS")=="1"
OUT=Path(os.environ.get("POLISH_EVIDENCE_DIR",str(ROOT/"evidence")))
if CAPTURE:OUT.mkdir(parents=True,exist_ok=True)
def capture(page,name):
    if CAPTURE:page.screenshot(path=str(OUT/name))
n=0
def check(label,ok):
    global n
    assert ok,label
    n+=1;print("PASS",label,flush=True)
def state(p):
    return (p.locator('#catalog-guide').get_attribute("aria-pressed"),p.locator("#catalog-level").input_value(),p.locator("#catalog-status").input_value())
def ids(p):
    return p.locator("#catalog-grid [data-module-id]").evaluate_all("xs=>xs.map(x=>x.dataset.moduleId)")
def go(p,locator,method="click"):
    with p.expect_navigation(wait_until="load"):getattr(locator,method)()
def layout(p,w,label):
    p.set_viewport_size({"width":w,"height":844})
    check(f"{label} {w}px no horizontal overflow",p.evaluate("document.documentElement.scrollWidth<=innerWidth"))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROME_EXECUTABLE"],headless=True)
    c=b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    errors=[];remote=[]
    def route(r):
        if r.request.url.startswith(BASE.removesuffix("learning/")):r.continue_()
        else:remote.append(r.request.url);r.abort()
    c.route("**/*",route)
    p=c.new_page();p.on("pageerror",lambda e:errors.append(str(e)));p.on("console",lambda m:errors.append(m.text) if m.type=="error" and ("Content Security Policy" in m.text or "Refused to" in m.text) else None);p.set_default_timeout(8000)
    p.goto(BASE)
    check("fresh tab has no invented resume",p.locator("#session-resume").is_hidden())
    p.locator("#audience button").nth(1).tap()
    p.locator("#largeText").tap()
    p.locator("#catalog-guide").tap()
    p.locator("#catalog-level").select_option("beginner")
    p.locator("#catalog-status").select_option("available")
    p.locator("#catalog-pathway summary").tap()
    check("everyday beginner available filters",ids(p)==["foundations","safe-backup"])
    check("pathway mirrors cards and availability",p.locator("#pathway-stages a").count()==2 and "Coming later" not in p.locator("#pathway-stages").inner_text())
    p.locator("#catalog-status").select_option("coming-later")
    check("empty filtered pathway has no launches",p.locator("#pathway-stages a").count()==0 and ids(p)==[])
    p.locator("#catalog-status").select_option("available")
    go(p,p.locator("#steps a").nth(1),"tap")
    check("real everyday guide opened tailored prompt",p.locator("#prompt-case").input_value()=="everyday")
    check("everyday selector >=44px",p.locator("#prompt-case").bounding_box()["height"]>=44)
    check("everyday selector inherits comfortable larger text",p.locator("#prompt-case").evaluate("x=>parseInt(getComputedStyle(x).fontSize)")>=21)
    p.locator("[data-prompt=format]").tap();p.locator("[data-prompt=limit]").tap()
    check("everyday useful result and uncertainty","10 am" in p.locator("#response-text").inner_text() and "closing time" in p.locator("#response-text").inner_text())
    p.locator("#prompt-case").select_option("beginner")
    p.locator("[data-prompt=format]").tap()
    check("beginner is a genuinely different case","evaporates" in p.locator("#response-text").inner_text() and "library" not in p.locator("#response-text").inner_text())
    p.locator("#prompt-case").select_option("everyday")
    p.locator("[data-prompt=format]").tap();p.locator("[data-prompt=limit]").tap()
    p.locator("#experiment").scroll_into_view_if_needed();capture(p,"polish-everyday-mobile.png")
    go(p,p.locator(".all-guides"),"tap")
    expect(p.locator("#catalog-guide")).to_have_attribute("aria-pressed","true")
    check("guide filter and both selects survive actual return",state(p)==("true","beginner","available"))
    check("guide choice and large text survive",p.locator("#audience button").nth(1).get_attribute("aria-pressed")=="true" and p.locator("#largeText").get_attribute("aria-pressed")=="true")
    check("pathway remains expanded",p.locator("#catalog-pathway").get_attribute("open") is not None)
    check("resume accurately names latest module", "Explore AI" in p.locator("#session-resume .resume-primary").inner_text() and p.locator("#session-resume .resume-primary").get_attribute("href")=="learning-hub/?scenario=everyday#prompting")
    check("resume caveat and next suggested backup","not completion" in p.locator("#session-resume").inner_text() and p.locator(".resume-next").get_attribute("href")=="backup-restore/")
    p.locator("#session-resume").scroll_into_view_if_needed();capture(p,"polish-resume-mobile.png")
    p.locator("#catalog-controls").scroll_into_view_if_needed();capture(p,"polish-filters-mobile.png")
    for w in (320,390,1200):layout(p,w,"front door larger text")
    p.locator("#session-resume").scroll_into_view_if_needed();capture(p,"polish-resume-desktop.png")
    p.set_viewport_size({"width":390,"height":844})
    go(p,p.locator(".resume-primary"),"tap")
    check("reopen preserves topic/case not experiment chip state",p.locator("#prompt-case").input_value()=="everyday" and p.locator("[data-prompt][aria-pressed=true]").count()==0)
    # Actual in-lab topic navigation must update remembered route.
    p.locator("#next").tap()
    check("next topic visible",p.locator("#title").inner_text()=="Catch a wrong AI answer")
    go(p,p.locator(".all-guides"),"tap")
    check("resume follows in-lab next topic",p.locator(".resume-primary").get_attribute("href").endswith("#verify"))
    p.locator("#catalog-reset").tap()
    check("visible reset restores all three filters",state(p)==("false","all","all") and len(ids(p))==7)
    check("reset leaves guide choice intact",p.locator("#audience button").nth(1).get_attribute("aria-pressed")=="true")
    # Each existing lab gets a real route, touch/keyboard target, responsive boundary and prior state check.
    paths=["learning-hub/","tiny-ai/","analytics-playground/","project-builder/","backup-restore/","sensor-data/"]
    for path in paths:
        p.locator("#catalog-level").select_option("all")
        p.locator("#catalog-status").select_option("available")
        go(p,p.locator(f'#catalog-grid a.module-launch[href="{path}"]'),"tap")
        check(path+" opens actual page",p.url.startswith(BASE+path))
        ret=p.locator(".all-guides")
        for w in (320,390,1200):
            layout(p,w,path+" larger text")
            box=ret.bounding_box()
            check(path+f" {w}px return target >=44",box["height"]>=44 and box["width"]>=44)
        p.set_viewport_size({"width":390,"height":844})
        ret.focus()
        check(path+" return keyboard focus",p.evaluate("document.activeElement.classList.contains('all-guides')"))
        if path=="learning-hub/":
            p.locator("[data-mode=classifier]").tap();check("foundation live tool interaction","rose" in p.locator("#ai-out").inner_text())
        elif path=="tiny-ai/":
            p.locator("#train").tap();p.locator("#predict").tap();check("real tiny model interaction","Model predicts fruit" in p.locator("#result").inner_text())
        elif path=="analytics-playground/":
            p.get_by_role("button",name="Page text",exact=True).tap();check("real DOM method selected",p.locator("#sourceNode").inner_text()!="Dashboard pixels")
        elif path=="project-builder/":
            p.locator('[data-project=business]').tap()
            for i in range(4):p.locator(f'[data-node="{i}"]').tap()
            p.locator("[data-process=rule]").tap();p.locator("#run").tap()
            check("workflow run produces verified result","Verified" in p.locator("#run-state").inner_text())
        elif path=="backup-restore/":
            p.locator("#hard").tap();p.locator("#intact").tap();expect(p.locator("#status")).to_contain_text("PASS:")
            check("backup real intact verification",p.locator("#status").inner_text().startswith("PASS:"))
        else:
            p.locator("#alert").tap();p.locator("[data-fault=missing]").tap();p.locator("#run").tap();p.locator("#jump-results").tap()
            check("sensor jump reaches result without replacing source","data-panel"==p.evaluate("document.activeElement.id") and p.locator("#missing").inner_text()=="2")
            p.locator("#rule").tap();check("sensor rule withheld for latest missing","Decision withheld" in p.locator("#rule-state").inner_text())
            check("sensor mobile enlarged ticks",p.locator(".axis-tick").first.evaluate("x=>parseInt(getComputedStyle(x).fontSize)")>=19)
        ret.focus()
        with p.expect_navigation(wait_until="load"):p.keyboard.press("Enter")
        check(path+" keyboard return keeps filters",state(p)==("false","all","available"))
        check(path+" resume reflects actual visited lab",p.locator(".resume-primary").get_attribute("href").startswith(path))
        if path=="project-builder/":check("workflow case switching remembered",p.locator(".resume-primary").get_attribute("href")=="project-builder/?scenario=business")
    # Optional student sensor recommendation and real return/resume, with filters preserved.
    p.locator("#audience button").nth(2).tap();p.locator("#catalog-guide").tap()
    p.locator("#catalog-level").select_option("intermediate")
    check("student intermediate guide suggests sensor and tiny model",ids(p)==["tiny-model","sensor-data"] and p.locator("#optional-sensor a").count()==1)
    check("student guidance has no duplicate optional header",p.locator("#optional-labs > strong").count()==1 and p.locator("#optional-backup").is_hidden())
    go(p,p.locator("#optional-sensor a"),"tap")
    check("390px student optional route opens sensor with larger text",p.url.startswith(BASE+"sensor-data/") and p.locator("#labLargeText").get_attribute("aria-pressed")=="true")
    p.locator("#uncertainty").tap();p.locator("[data-fault=offset]").tap();p.locator("#run").tap()
    check("known simulated sensor offset excludes checked readings",p.locator("#eligible").inner_text()=="0")
    p.locator("#calibrate").tap();p.locator("#run").tap()
    check("390px known correction recovers observations",p.locator("#eligible").inner_text()=="7")
    for w in (320,390,768,1200):layout(p,w,"sensor after actual run")
    p.set_viewport_size({"width":390,"height":844})
    go(p,p.locator(".all-guides"),"tap")
    check("sensor return preserves student guide, larger text and filters",p.locator("#audience button").nth(2).get_attribute("aria-pressed")=="true" and p.locator("#largeText").get_attribute("aria-pressed")=="true" and state(p)==("true","intermediate","available"))
    check("resume names sensor and does not claim progress",p.locator(".resume-primary").get_attribute("href")=="sensor-data/" and "not completion" in p.locator("#session-resume").inner_text())
    go(p,p.locator(".resume-primary"),"tap")
    check("sensor resume opens module not saved experiment state",p.locator("#observe").get_attribute("aria-pressed")=="true" and p.locator("#data-panel").is_hidden())
    go(p,p.locator(".all-guides"),"tap")
    # Browser back and reload.
    p.locator("#catalog-level").select_option("intermediate")
    p.locator("#catalog-guide").tap();p.locator("#catalog-all").tap()
    go(p,p.locator('#catalog-grid a.module-launch[href="tiny-ai/"]'),"tap")
    p.go_back(wait_until="load")
    check("browser back retains filter",state(p)==("false","intermediate","available"))
    check("browser back updates resume",p.locator(".resume-primary").get_attribute("href")=="tiny-ai/")
    p.reload(wait_until="load")
    check("reload same tab retains filter and resume",state(p)==("false","intermediate","available") and p.locator(".resume-primary").get_attribute("href")=="tiny-ai/")
    # Corrupt values rejected rather than creating a link/injecting content.
    p.evaluate("sessionStorage.setItem('ai-catalog-filters-v1',JSON.stringify({active:'bogus',level:'bogus',status:'bogus'}));sessionStorage.setItem('ai-last-opened-lab-v1',JSON.stringify({path:'https://evil.test'}))")
    p.reload(wait_until="load");check("invalid state defaults safely",state(p)==("false","all","all") and p.locator("#session-resume").is_hidden())
    p2=c.new_page();p2.goto(BASE)
    check("separate new tab has no saved preferences or resume",state(p2)==("false","all","all") and p2.locator("#session-resume").is_hidden())
    check("no unintended outbound requests",not remote);check("no JS errors",not errors)
    b.close()
s.shutdown();print(f"{n} actual Chrome checks passed",flush=True)
