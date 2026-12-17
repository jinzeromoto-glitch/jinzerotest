from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import json

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for width in (1440, 390):
        p = browser.new_page(viewport=dict(width=width,height=900), reduced_motion='reduce')
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(4000)
        p.goto(url)
        p.wait_for_selector('.grid a')
        assert p.evaluate('document.body.scrollWidth<=innerWidth')
        p.click('.painting')
        p.click('[data-zoom="1"]')
        p.keyboard.press('ArrowRight')
        p.keyboard.press('Escape')
        works = json.load(open('studio.json'))['works']
        assert p.locator('.grid a').count() == len(works)
        p.fill('input','HJ-22')
        assert p.locator('.grid a').get_attribute('href') == 'HJ-22/'
        assert p.locator('.grid b').inner_text() == '보리'
        assert not p.locator('#scale option[value="HJ-19"]').count()
        p.fill('input','balance')
        assert p.locator('.grid a').count()==1
        p.fill('input','')
        p.select_option('#year','2026')
        assert p.locator('.grid a').count()==18
        p.select_option('#medium','한지에 한국화물감')
        assert p.locator('.grid a').count()==11
        p.click('#compare')
        assert p.locator('figure img').count()==2
        p.click('.painting')
        p.click('#close')
        p.click('#theme')
        for lang in ['ja','en','ko']:
            p.select_option('#lang',lang)
            p.wait_for_function(f'document.documentElement.lang=="{lang}" && !!document.querySelector(".grid")')
            data = json.load(open('studio.json'))
            paragraphs = data['statement'] if lang == 'ko' else data['statementTranslations'][lang]
            assert p.get_attribute('#notes .text', 'lang') == lang
            assert p.locator('#notes h3').inner_text() == data['statementTitle'][lang]
            assert p.locator('#notes p').all_inner_texts() == paragraphs
            assert '현대산수연구' not in p.inner_text('#notes')
            estimate = {'ko':'F형 규격 추정','en':'F-format estimate','ja':'F規格による推定'}
            assert estimate[lang] in p.locator('.grid a[href="HJ-19/"]').inner_text()
            if p.is_visible('#menu'):
                p.click('#menu')
            p.click('nav a[href="./#projects"]')
            p.wait_for_url(url+'#projects')
            assert not p.locator('#projects a').count()
            assert 'PROJECT 001' not in p.inner_text('main')
            if p.is_visible('#menu'):
                p.click('#menu')
            p.click('nav a[href="./#cv"]')
            p.wait_for_url(url+'#cv')
            assert p.locator('#cv .cv-group').count() == 2
            assert p.locator('#cv .cv-records li').count() == 4
            assert p.locator('#cv a[href="HJ-20/"]').count() == 1
            assert p.locator('#cv h2').inner_text() == {'ko':'전시·수상','en':'Exhibitions & Awards','ja':'展覧会・受賞歴'}[lang]
            for record in data['cv']['exhibitions']:
                assert record['venue'][lang] in p.inner_text('#cv')
            assert data['cv']['awards'][0]['award'][lang] in p.inner_text('#cv')
            if p.is_visible('#menu'):
                p.click('#menu')
            p.click('nav a[href="./#contact"]')
            p.wait_for_url(url+'#contact')
            email = 'jinzero.moto@gmail.com'
            assert p.inner_text('#contact a') == email
            assert p.get_attribute('#contact a','href') == 'mailto:'+email
            assert p.evaluate('document.body.scrollWidth<=innerWidth && document.body.classList.contains("dark")')
        p.goto(url+'projects/001/')
        p.wait_for_url(url+'#projects')
        p.wait_for_selector('#projects')
        for w in works:
            p.goto(url+w['id']+'/')
            p.wait_for_selector('#pdf')
            p.wait_for_function('Array.from(document.images).every(i=>i.naturalWidth)')
            assert p.evaluate('document.body.scrollWidth<=innerWidth && document.body.classList.contains("dark")')
        assert p.pdf().startswith(b'%PDF')
        assert not errors, errors
        print(width,'OK')
    browser.close()
