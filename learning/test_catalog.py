"""Isolated Chrome checks for the draft catalog. No remote requests."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parent.parent
class Silent(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
server=ThreadingHTTPServer(("127.0.0.1",0),partial(Silent,directory=ROOT))
Thread(target=server.serve_forever,daemon=True).start()
BASE=f"http://127.0.0.1:{server.server_port}/learning/"
CAPTURE=os.environ.get("CATALOG_SCREENSHOTS")=="1"
OUT=Path(os.environ.get("CATALOG_EVIDENCE_DIR",str(ROOT/"evidence")))
if CAPTURE:OUT.mkdir(parents=True,exist_ok=True)
def capture(target,name):
    if CAPTURE:target.screenshot(path=str(OUT/name))
count=0
def check(label,ok):
    global count
    if not ok: raise AssertionError(label)
    count+=1;print("PASS",label,flush=True)
def ids(page):
    return page.locator("#catalog-grid [data-module-id]").evaluate_all("xs=>xs.map(x=>x.dataset.moduleId)")
def guide(page,index):
    page.locator("#audience button").nth(index).click()
def filter_(page,level="all",status="all"):
    page.locator("#catalog-level").select_option(level)
    page.locator("#catalog-status").select_option(status)
def load(page,url):
    page.goto(url,wait_until="load")
    page.locator("#catalog-grid [data-module-id], #catalog-summary").first.wait_for()
with sync_playwright() as pw:
    exe=os.environ.get("CHROME_EXECUTABLE") or os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE")
    browser=pw.chromium.launch(headless=True,**({"executable_path":exe} if exe else {}))
    context=browser.new_context(viewport={"width":1200,"height":900})
    page=context.new_page();page.set_default_timeout(8000)
    errors=[];remote=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    def route(r):
        if r.request.url.startswith(BASE.removesuffix("learning/")):r.continue_()
        else:remote.append(r.request.url);r.abort()
    context.route("**/*",route)
    load(page,BASE)
    check("nine stable module IDs in registry order", ids(page)==["foundations","tiny-model","analytics","project-builder","safe-backup","sensor-data","image-evaluation","adaptive-sampling","compare-experiments"])
    check("summary distinguishes available and future", "9 available now · 0 coming later" in page.locator("#catalog-summary").inner_text())
    check("compare promoted with real launch and no phantom future cards", page.locator('[data-module-id="compare-experiments"] a.module-launch').get_attribute("href")=="compare-experiments/" and page.locator(".module-card.future").count()==0)
    check("available launch paths exactly existing labs", page.locator("#catalog-grid a.module-launch").evaluate_all("xs=>xs.map(x=>x.getAttribute('href'))")==["learning-hub/","tiny-ai/","analytics-playground/","project-builder/","backup-restore/","sensor-data/","image-model-evaluation/","adaptive-sampling/","compare-experiments/"])
    check("estimated times explicit for both original and promoted module", "5–40 min (estimate)" in page.locator('[data-module-id="foundations"]').inner_text() and "8–15 min (estimate)" in page.locator('[data-module-id="compare-experiments"]').inner_text())
    check("suggested prerequisite not gate", "Suggested first: Explore AI" in page.locator('[data-module-id="tiny-model"]').inner_text() and page.locator('[data-module-id="tiny-model"] a').is_enabled())
    check("audience guide still starts with six audience buttons", page.locator("#audience button").count()==6)
    check("default Students selected", "Students" in page.locator('#audience button[aria-pressed="true"]').inner_text())
    page.locator("#catalog-guide").focus();page.keyboard.press("Enter")
    check("keyboard activates recommendation filter", page.locator("#catalog-guide").get_attribute("aria-pressed")=="true")
    check("student recommendations match tags", ids(page)==["foundations","tiny-model","project-builder","safe-backup","sensor-data","image-evaluation","adaptive-sampling","compare-experiments"])
    guide(page,0);check("younger audience updates active filter",ids(page)==["foundations","tiny-model","image-evaluation"])
    guide(page,1);check("older audience recommends foundations",ids(page)==["foundations","safe-backup"])
    guide(page,3);check("creator recommendation includes analytics, backup and image evaluation",ids(page)==["foundations","analytics","project-builder","safe-backup","image-evaluation","adaptive-sampling","compare-experiments"])
    guide(page,4);check("business recommendation includes analytics",ids(page)==["foundations","analytics","project-builder","safe-backup"])
    guide(page,5);check("builder recommendation includes all nine",len(ids(page))==9)
    page.locator("#catalog-all").click();filter_(page,level="beginner")
    check("beginner filter",ids(page)==["foundations","safe-backup"])
    filter_(page,level="intermediate");check("intermediate filter",ids(page)==["tiny-model","analytics","sensor-data","image-evaluation","adaptive-sampling"])
    filter_(page,level="advanced");check("advanced filter",ids(page)==["project-builder","compare-experiments"])
    filter_(page,status="available");check("availability filter",ids(page)==["foundations","tiny-model","analytics","project-builder","safe-backup","sensor-data","image-evaluation","adaptive-sampling","compare-experiments"])
    filter_(page,status="coming-later");check("future filter correctly has no planned rows",ids(page)==[] and page.locator("#catalog-empty").is_visible())
    filter_(page,level="beginner",status="coming-later")
    check("conflicting filters create readable empty state",ids(page)==[] and page.locator("#catalog-empty").is_visible())
    page.locator("#catalog-reset").click();check("reset restores all and focus",len(ids(page))==9 and page.evaluate("document.activeElement.id")=="catalog-all")
    page.locator("#catalog-pathway summary").focus();page.keyboard.press("Enter")
    check("keyboard expands pathway",page.locator("#catalog-pathway").get_attribute("open") is not None)
    check("pathway shows all three stages",page.locator("#pathway-stages .path-stage").count()==3)
    check("pathway shows nine actual launches, no future placeholder","Coming later" not in page.locator("#pathway-stages").inner_text() and page.locator("#pathway-stages a").count()==9)
    page.locator("#catalog-guide").click();guide(page,1)
    check("pathway obeys guide selection",page.locator("#pathway-stages a").count()==2 and "No matching module yet" in page.locator("#pathway-stages").inner_text())
    page.locator("#catalog-all").click();page.locator("#catalog-pathway summary").click()
    check("pathway collapses without navigation",page.locator("#catalog-pathway").get_attribute("open") is None)
    page.locator('[data-module-id="foundations"] details summary').click()
    check("card details reveal intended audiences","Students" in page.locator('[data-module-id="foundations"] details').inner_text())
    guide(page,3)
    # Verify every launch in an isolated, local browser against the exact runtime pages.
    for path,title in [
      ("learning-hub/","Try it Lab"),
      ("tiny-ai/","Train an AI"),
      ("analytics-playground/","Analytics"),("project-builder/","AI workflow"),("backup-restore/","Backup & Restore"),("sensor-data/","Collect reliable sensor data"),("image-model-evaluation/","Image model evaluation"),("adaptive-sampling/","Adaptive sampling"),("compare-experiments/","Compare two experiments")]:
        target=context.new_page();target.set_default_timeout(5000);target.on("pageerror",lambda e:errors.append(str(e)))
        response=target.goto(BASE+path,wait_until="load")
        check("available path resolves: "+path,response.status==200 and title.lower() in target.title().lower())
        target.close()
    check("creator route links remain scenario-specific","?scenario=creator#prompting" in page.locator("#steps a").first.get_attribute("href"))
    guide(page,4);check("business route links remain scenario-specific","?scenario=business#prompting" in page.locator("#steps a").nth(1).get_attribute("href"))
    guide(page,3);page.locator("#largeText").click()
    check("large text preference visible",page.locator("#largeText").get_attribute("aria-pressed")=="true")
    with page.expect_navigation(wait_until="load"):
        page.locator('[data-module-id="tiny-model"] a.module-launch').click()
    check("catalog opens actual tiny model","tiny-ai/" in page.url and page.locator("#train").count()==1)
    check("shared larger text persists in real lab",page.locator("body").evaluate("x=>x.classList.contains('large')") and page.locator("#labLargeText").get_attribute("aria-pressed")=="true")
    with page.expect_navigation(wait_until="load"):
        page.locator('header a').first.click()
    check("return preserves Creators and font", "Creators" in page.locator('#audience button[aria-pressed="true"]').inner_text() and page.locator("#largeText").get_attribute("aria-pressed")=="true")
    page.locator(".catalog-jump").click()
    check("hero catalog jump focuses the library",page.evaluate("location.hash")=="#module-library")
    check("creator guide now offers a fourth project step",page.locator("#steps a").count()==4 and "project-builder/?scenario=creator"==page.locator("#steps a").last.get_attribute("href"))
    with page.expect_navigation(wait_until="load"):
        page.locator("#steps a").last.click()
    check("creator workflow opens in creator case",page.locator('[data-project="creator"]').get_attribute("aria-pressed")=="true")
    check("project builder shares larger text",page.locator("#labLargeText").get_attribute("aria-pressed")=="true")
    check("workflow cannot run before connections",page.locator("#run").is_disabled())
    for n in range(4):
        page.locator(f'[data-node="{n}"]').focus();page.keyboard.press("Enter")
    check("desktop keyboard connects all three workflow links",page.locator(".connector.linked").count()==3 and page.locator("#run").is_enabled())
    page.locator("#run").click();check("simulated creator claim blocked","Needs revision" in page.locator("#run-state").inner_text())
    page.locator("#repair").click();check("creator repair uses evidence","Verified" in page.locator("#run-state").inner_text() and page.locator("[data-claim=forecast]").count()==0)
    page.locator("[data-process=rule]").click();page.locator("#run").click()
    check("actual creator rule computes 300", "300" in page.locator("[data-claim=delta] .claim-value").inner_text())
    with page.expect_navigation(wait_until="load"):
        page.locator('header a').first.click()
    check("project return preserves creator and font", "Creators" in page.locator('#audience button[aria-pressed="true"]').inner_text() and page.locator("#largeText").get_attribute("aria-pressed")=="true")
    # New backup module: use actual catalog launch, Web Crypto digest, and route return.
    check("backup is available with no prerequisite gate",page.locator('[data-module-id="safe-backup"] a.module-launch').get_attribute("href")=="backup-restore/" and "No prior experience needed" in page.locator('[data-module-id="safe-backup"]').inner_text())
    with page.expect_navigation(wait_until="load"):
        page.locator('[data-module-id="safe-backup"] a.module-launch').click()
    check("desktop catalog opens backup lab and shares large text","backup-restore/" in page.url and page.locator("#labLargeText").get_attribute("aria-pressed")=="true")
    page.locator("#hard").click();page.locator("#intact").click()
    page.wait_for_function("document.querySelector('#status').textContent.startsWith('PASS:')")
    intact=page.locator("#hashReturn").inner_text();bytecount=page.locator("#returnedSize").inner_text()
    page.locator("#tamper").click()
    page.wait_for_function("document.querySelector('#status').textContent.startsWith('FAIL:')")
    check("desktop same-size tamper fails actual SHA-256",page.locator("#returnedSize").inner_text()==bytecount and page.locator("#hashReturn").inner_text()!=intact and page.locator("#path-compare").get_attribute("data-state")=="bad")
    with page.expect_navigation(wait_until="load"):
        page.locator("header a").first.click()
    check("desktop backup return preserves creator guide and larger text","Creators" in page.locator('#audience button[aria-pressed="true"]').inner_text() and page.locator("#largeText").get_attribute("aria-pressed")=="true")
    # Stronger mobile tests use touch emulation and actual catalog interactions.
    mobile=browser.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile.route("**/*",route);m=mobile.new_page();m.set_default_timeout(8000);m.on("pageerror",lambda e:errors.append(str(e)))
    load(m,BASE);guide(m,3);m.locator("#catalog-guide").tap()
    check("390px touch creator filter",ids(m)==["foundations","analytics","project-builder","safe-backup","image-evaluation","adaptive-sampling","compare-experiments"])
    m.locator("#catalog-pathway summary").tap()
    check("390px touch expands pathway",m.locator("#catalog-pathway").get_attribute("open") is not None)
    for width in (320,390):
        m.set_viewport_size({"width":width,"height":844})
        check(f"{width}px normal text no horizontal overflow",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        if m.locator("#largeText").get_attribute("aria-pressed")!="true":m.locator("#largeText").tap()
        check(f"{width}px larger text no horizontal overflow",m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        m.locator("#largeText").tap()
    m.set_viewport_size({"width":390,"height":844})
    m.locator("#catalog-pathway summary").tap()
    m.locator("#catalog-controls").scroll_into_view_if_needed();capture(m,"catalog-mobile-filters.png")
    m.locator('[data-module-id="analytics"]').scroll_into_view_if_needed();capture(m,"catalog-mobile-card.png")
    m.locator("#catalog-pathway summary").tap();m.locator("#catalog-pathway").scroll_into_view_if_needed();capture(m,"catalog-mobile-pathway.png")
    guide(m,4);m.locator("#largeText").tap()
    check("mobile business guide has fourth workflow link",m.locator("#steps a").count()==4 and m.locator("#steps a").last.get_attribute("href")=="project-builder/?scenario=business")
    with m.expect_navigation(wait_until="load"):
        m.locator("#steps a").last.tap()
    check("390px project opens chosen business case",m.locator('[data-project="business"]').get_attribute("aria-pressed")=="true")
    check("390px project maintains larger text",m.locator("#labLargeText").get_attribute("aria-pressed")=="true" and m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    for n in range(4):m.locator(f'[data-node="{n}"]').tap()
    m.locator('[data-process="rule"]').tap();m.locator("#run").tap()
    check("390px real business threshold returns Yes", "Verified" in m.locator("#run-state").inner_text() and "Yes" in m.locator("[data-claim=restock] .claim-value").inner_text())
    m.locator("#normal").tap();m.locator("#run").tap()
    check("390px clean fixture correctly returns No", "No" in m.locator("[data-claim=restock] .claim-value").inner_text())
    m.locator("#result").scroll_into_view_if_needed();capture(m,"project-mobile-integrated.png")
    with m.expect_navigation(wait_until="load"):m.locator("header a").first.tap()
    check("mobile return preserves business guide and font", "Small business" in m.locator('#audience button[aria-pressed="true"]').inner_text() and m.locator("#largeText").get_attribute("aria-pressed")=="true")
    check("mobile business optional backup does not add a core step",m.locator("#steps a").count()==4 and m.locator("#optional-backup a").get_attribute("href")=="backup-restore/")
    with m.expect_navigation(wait_until="load"):
        m.locator("#optional-backup a").tap()
    check("390px touch optional backup opens and shares large text","backup-restore/" in m.url and m.locator("#labLargeText").get_attribute("aria-pressed")=="true" and m.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    m.locator("#hard").tap();m.locator("#intact").tap()
    m.wait_for_function("document.querySelector('#status').textContent.startsWith('PASS:')")
    original_hash=m.locator("#hashReturn").inner_text();bytecount=m.locator("#returnedSize").inner_text()
    m.locator("#tamper").tap()
    m.wait_for_function("document.querySelector('#status').textContent.startsWith('FAIL:')")
    check("390px touch same-size tamper rejected",m.locator("#returnedSize").inner_text()==bytecount and m.locator("#hashReturn").inner_text()!=original_hash)
    with m.expect_navigation(wait_until="load"):
        m.locator("header a").first.tap()
    check("390px backup return preserves business guide and larger text","Small business" in m.locator('#audience button[aria-pressed="true"]').inner_text() and m.locator("#largeText").get_attribute("aria-pressed")=="true")
    page.locator("#largeText").click();page.locator("#catalog-all").click()
    if page.locator("#catalog-pathway").get_attribute("open") is None:page.locator("#catalog-pathway summary").click()
    capture(page.locator("#module-library"),"catalog-desktop.png")
    # Independent fixtures show the UI grows from registry data and fails closed on invalid data.
    source=(ROOT/"learning"/"module-registry.js").read_text()
    fixture=browser.new_context(viewport={"width":1200,"height":900})
    fixture.route("**/*",route)
    fixture.route(BASE+"module-registry.js",lambda r:r.fulfill(status=200,content_type="text/javascript",body=source+";window.AICatalog={...window.AICatalog,modules:[...window.AICatalog.modules,{...window.AICatalog.modules[8],id:'fixture-future',title:'Additional planned module',path:null,status:'coming-later',minutes:null,action:null}]};"))
    f=fixture.new_page();f.set_default_timeout(5000);load(f,BASE)
    check("valid new registry row appears without renderer edits", "fixture-future" in ids(f) and len(ids(f))==10 and f.locator('[data-module-id="fixture-future"] a').count()==0)
    f.locator("#catalog-status").select_option("coming-later")
    check("future fixture remains nonclickable and filterable",ids(f)==["fixture-future"] and f.locator('[data-module-id="fixture-future"] a').count()==0 and "Time to be confirmed" in f.locator('[data-module-id="fixture-future"]').inner_text())
    f.locator("#catalog-pathway summary").click()
    check("future fixture pathway labels planned without link","Additional planned module · Coming later" in f.locator("#pathway-stages").inner_text() and f.locator("#pathway-stages a").count()==0)
    fixture.close()
    corrupt=browser.new_context(viewport={"width":1200,"height":900})
    corrupt.route("**/*",route)
    corrupt.route(BASE+"module-registry.js",lambda r:r.fulfill(status=200,content_type="text/javascript",body=source+";window.AICatalog={...window.AICatalog,modules:[...window.AICatalog.modules,window.AICatalog.modules[0]]};"))
    f=corrupt.new_page();f.set_default_timeout(5000);load(f,BASE)
    check("duplicate registry ID fails closed and keeps guide working","could not load" in f.locator("#catalog-summary").inner_text() and ids(f)==[] and f.locator("#audience button").count()==6)
    corrupt.close()
    target=context.new_page();target.goto(BASE+"project-builder/?scenario=not-a-project",wait_until="load")
    check("unknown project scenario falls back to student",target.locator('[data-project="student"]').get_attribute("aria-pressed")=="true")
    target.close()
    check("zero unintended outbound requests",remote==[])
    check("zero JavaScript errors",errors==[])
    browser.close()
server.shutdown()
print(f"{count} real Chrome checks passed",flush=True)
