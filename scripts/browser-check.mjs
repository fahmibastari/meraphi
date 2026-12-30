import assert from'node:assert/strict';import{writeFileSync}from'node:fs';import{resolve,join}from'node:path';import{chromium,expect}from'@playwright/test';import{pathFor,copy}from'../src/lib/content.js';import{routes}from'../src/lib/routes.js';import{detailPages}from'../src/lib/pages.js';import{portfolio}from'../src/lib/projects.js';
const root=resolve(import.meta.dirname,'..'),base=process.env.PREVIEW_URL||'http://127.0.0.1:4180',checks=[],errors=[],result={checkedOn:new Date().toISOString().slice(0,10),published:false};const check=(id,ok)=>{assert.ok(ok,id);checks.push(id);};
const browser=await chromium.launch({channel:'chrome'});try{const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});return p;};
 await Promise.all([360,768,1440].map(async width=>{const layout=await browser.newContext({viewport:{width,height:900}}),page=watch(await layout.newPage());for(const locale of['en','id'])for(const route of routes){const path=pathFor(locale,route),r=await page.goto(base+path);check('http-'+width+'-'+path,r.status()===200);await expect(page.locator('main h1')).toHaveCount(1);await page.evaluate(async()=>{await document.fonts.ready;for(const img of document.images){img.loading='eager';await img.decode().catch(e=>{throw Error(e.message+' '+location.pathname+' '+(img.currentSrc||img.src)+' '+img.complete+' '+img.naturalWidth);});}});check('lang-'+width+'-'+path,await page.locator('html').getAttribute('lang')===locale);const overflow=await page.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('h1,h2,p,nav,form,section,footer')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>el.className||el.tagName).slice(0,6)}));check('layout-'+width+'-'+path,overflow.width<=overflow.viewport+1||(()=>{throw Error('Overflow '+width+' '+path+' '+JSON.stringify(overflow));})());check('images-'+width+'-'+path,await page.locator('img').evaluateAll(imgs=>imgs.every(i=>i.naturalWidth>0)));}console.log('Checked layouts at '+width+'px.');await layout.close();}));
 await page.goto(base+'/work/');await expect(page.locator('.work-card')).toHaveCount(portfolio.length);await page.getByRole('button',{name:'Products',exact:true}).click();await expect(page.locator('.work-card')).toHaveCount(2);check('product-filter',JSON.stringify((await page.locator('.work-card h2').allTextContents()).sort())===JSON.stringify(['PHERA','SPORTA']));await page.getByRole('button',{name:'Experiments',exact:true}).click();await expect(page.locator('.work-card')).toHaveCount(2);check('experiment-filter',true);await page.getByRole('button',{name:'All work',exact:true}).click();await expect(page.locator('.work-card')).toHaveCount(portfolio.length);
 await page.getByRole('button',{name:'Websites',exact:true}).click();
 const sinarSakti=page.locator('.work-card[href="/work/sinar-sakti-sampoerna/"]');
 await expect(sinarSakti).toBeVisible();
 await sinarSakti.click();
 await expect(page.locator('.project-facts')).toContainText('Website concept');
 await page.locator('.language-switch a[lang="id"]').click();
 await expect(page).toHaveURL(base+'/id/work/sinar-sakti-sampoerna/');
 await expect(page.locator('.project-facts')).toContainText('Konsep website');
 await expect(page.locator('.gallery-trigger')).toHaveCount(3);
 check('sinar-sakti-website-concept',true);
 await page.goto(base+'/work/flamboys/');await page.locator('.language-switch a[lang="id"]').click();await expect(page).toHaveURL(base+'/id/work/flamboys/');check('language-preserves-case-route',await page.locator('html').getAttribute('lang')==='id');await expect(page.locator('main')).toContainText('Kontribusi');await page.locator('.language-switch a[lang="en"]').click();await expect(page).toHaveURL(base+'/work/flamboys/');check('language-switch-back',true);
 await page.locator('.gallery-trigger').first().click();await expect(page.locator('dialog')).toBeVisible();await page.keyboard.press('ArrowRight');await expect(page.locator('.lightbox-tools')).toContainText('2');await page.getByRole('button',{name:'Previous image',exact:true}).click();await expect(page.locator('.lightbox-tools')).toContainText('1');await page.keyboard.press('Escape');await expect(page.locator('dialog')).not.toBeVisible();check('gallery-keyboard-and-close',true);
 for(const locale of ['en','id']){
  const t=copy[locale];
  await page.goto(base+pathFor(locale,'studio'));
  await expect(page.getByRole('heading',{name:'Fahmi Bastari',exact:true})).toBeVisible();
  await expect(page.getByRole('img',{name:t.studioPhotoAlt,exact:true})).toHaveAttribute('src','/images/founder.webp');
  await expect(page.locator('footer a[href="mailto:contactmeraphi@gmail.com"]')).toBeVisible();
  await page.goto(base+pathFor(locale,'contact'));
  await expect(page.locator('.contact-aside a[href="mailto:contactmeraphi@gmail.com"]')).toBeVisible();
  await page.goto(base+pathFor(locale,'privacy'));
  await expect(page.locator('main')).toContainText('contactmeraphi@gmail.com');
  for(const [id, url] of [['sinar-sakti-sampoerna','https://konsep-ptsss.vercel.app/'],['gjls-concept','https://gjls-concept.vercel.app/']]){
   await page.goto(base+pathFor(locale,'work/'+id));
   await expect(page.getByRole('link',{name:t.conceptVisit,exact:true})).toHaveAttribute('href',url);
  }
  check('founder-email-and-concept-links-'+locale,true);
 }
 for(const locale of ['en','id']){
  await page.goto(base+pathFor(locale,'products'));
  await expect(page.locator('.product-overview-card')).toHaveCount(2);
  await expect(page.locator('#sporta a[href="https://pakai-sporta.vercel.app/"]')).toBeVisible();
  await expect(page.locator('#phera a[href="https://phera-whitelabel.vercel.app"]')).toHaveCount(1);
  await expect(page.locator('.product-chapter')).toHaveCount(2);
  await expect(page.locator('#sporta .lane li')).toHaveCount(4);
  await expect(page.locator('#phera .stack li')).toHaveCount(5);
  await page.goto(base+pathFor(locale,''));
  await expect(page.locator('.film-lead img')).toHaveAttribute('src','/images/phera/cover-cashier-'+locale+'.webp');
  await expect(page.locator('.film-pair img')).toHaveAttribute('src','/images/work/sporta-cover.webp');
  await page.goto(base+pathFor(locale,'work/sporta'));
  await expect(page.locator('.gallery-trigger')).toHaveCount(4);
  await page.goto(base+pathFor(locale,'work/trigon'));
  await expect(page.locator('.gallery-trigger')).toHaveCount(5);
  await expect(page.getByRole('link',{name:copy[locale].conceptVisit,exact:true})).toHaveAttribute('href','https://trigon-konsep.vercel.app/');
  check('sporta-trigon-and-two-products-'+locale,true);
 }
 const outgoing=[],received=[];let answer=503;await page.route('**/api/enquiry/',route=>{received.push(route.request().postDataJSON());return route.fulfill({status:answer,json:answer===201?{ok:true,created:true}:{error:{code:'unavailable'}}});});page.on('request',req=>{if((req.method()==='POST'&&!req.url().endsWith('/api/enquiry/'))||!req.url().startsWith(base))outgoing.push({method:req.method(),url:req.url().split('?')[0]});});
 for(const locale of['en','id']){const t=copy[locale];answer=503;received.length=0;await page.goto(base+pathFor(locale,'contact'));await page.getByRole('button',{name:t.formSubmit,exact:true}).click();await expect(page.locator('#brief-area')).toHaveValue('');check('required-form-'+locale,await page.locator('#brief-name').evaluate(el=>!el.validity.valid));await page.getByLabel(t.formName,{exact:true}).fill('Ayu <example>');await page.getByLabel(t.formEmail,{exact:true}).fill('ayu@example.test');await page.getByLabel(t.formBusiness,{exact:true}).fill('Kedai Uji');await page.getByLabel(t.formService,{exact:true}).selectOption(t.formOptions[1]);await page.getByLabel(t.formDetails,{exact:true}).fill(locale==='id'?'Catat pesanan dan status pekerjaan.':'Track orders and work status.');await page.getByLabel(t.formBudget,{exact:true}).fill('Rp3–5 juta');await page.getByRole('button',{name:t.formSubmit,exact:true}).click();await expect(page.locator('.message-preview')).toBeVisible();const text=await page.locator('.message-preview pre').innerText();check('preview-locale-'+locale,text.includes(t.briefTitle)&&text.includes('Ayu <example>')&&text.includes('Kedai Uji'));const href=await page.getByRole('link',{name:t.formOpen,exact:true}).getAttribute('href'),url=new URL(href);check('email-draft-'+locale,url.protocol==='mailto:'&&url.pathname==='contactmeraphi@gmail.com'&&url.searchParams.get('subject')===t.briefTitle&&url.searchParams.get('body')===text.replace(/\n/g,'\r\n'));check('no-html-injection-'+locale,await page.locator('.message-preview example').count()===0);await page.getByRole('button',{name:t.formEdit,exact:true}).click();await expect(page.locator('.message-preview')).toHaveCount(0);check('edit-keeps-input-'+locale,await page.locator('#brief-name').inputValue()==='Ayu <example>');await page.getByRole('button',{name:t.formSubmit,exact:true}).click();await expect(page.locator('.message-preview')).toBeVisible();answer=201;await page.getByRole('button',{name:t.formSubmit,exact:true}).click();await expect(page.getByRole('heading',{name:t.formSentTitle})).toBeFocused();check('sent-'+locale,(await page.locator('.message-sent').innerText()).includes('ayu@example.test'));check('retry-keeps-id-'+locale,received.length===3&&new Set(received.map(r=>r.requestId)).size===1&&received[2].area===1&&received[2].locale===locale&&received[2].website==='');await page.getByRole('button',{name:t.formAgain,exact:true}).click();await expect(page.locator('#brief-name')).toHaveValue('');await page.locator('.faq-section summary').first().click();check('faq-'+locale,await page.locator('.faq-section details').first().getAttribute('open')!==null);}
 check('contact-only-to-own-server',outgoing.length===0);await page.reload();await expect(page.locator('#brief-name')).toHaveValue('');check('brief-not-persisted',true);
 // Detail pages: language switch keeps the page, and the contact button carries the service into the form.
 await page.setViewportSize({width:1440,height:1000});
 for(const key of Object.keys(detailPages)){const p=detailPages[key];
  await page.goto(base+pathFor('en',key));await page.locator('.language-switch a[lang="id"]').click();await expect(page).toHaveURL(base+pathFor('id',key));
  await expect(page.locator('.detail-masthead h1')).toHaveText(p.id.h1);
  if(p.type==='product')await expect(page.locator('.detail-masthead .button')).toHaveAttribute('href',p.url);
  await page.locator('.contact-strip .button').click();await expect(page.locator('#brief-area')).toHaveValue(copy.id.formOptions[p.area]);await expect(page.locator('#brief-details')).toHaveValue(new RegExp('^'+copy.id.formInterest+': '+p.id.name));
  check('detail-to-contact-'+key,true);}
 await page.goto(base+'/services/website-development/');await page.locator('.faq-section summary').first().click();await expect(page.locator('.faq-section details').first()).toHaveAttribute('open','');check('detail-faq-opens',true);
 await page.goto(base+'/id/');await page.locator('.services-home .service-row h3 a').first().click();await expect(page).toHaveURL(base+pathFor('id','services/website'));check('home-service-link',true);
 await page.setViewportSize({width:390,height:844});await page.goto(base+'/id/');await page.getByRole('button',{name:'Menu',exact:false}).click();await expect(page.locator('#primary-navigation')).toBeVisible();await page.getByRole('link',{name:'Layanan',exact:true}).first().click();await expect(page).toHaveURL(base+'/id/services/');check('mobile-menu-navigation',true);await page.getByRole('button',{name:'Menu',exact:false}).click();await page.getByRole('button',{name:'Tutup',exact:false}).click();await expect(page.locator('#primary-navigation')).not.toBeVisible();check('mobile-menu-close',true);
 await page.emulateMedia({reducedMotion:'reduce'});check('reduced-motion',await page.locator('html').evaluate(el=>getComputedStyle(el).scrollBehavior)==='auto');
 const notFound=await page.goto(base+'/page-that-is-not-here/');check('branded-404',notFound.status()===404&&(await page.locator('h1').innerText()).includes('ISN’T HERE'));
 // A real HTTP 404 is intentional; it appears in the browser console as a failed document request.
 // 404: the missing-page checks. 503: the contact endpoint stand-in, once per language and send.
 const unexpectedErrors=errors.filter(e=>!e.includes('404 (Not Found)')&&!e.includes('503 (Service Unavailable)'));check('no-unexpected-browser-errors',unexpectedErrors.length===0);result.browserErrors=unexpectedErrors;result.status='PASS';
}catch(e){result.status='FAIL';result.error=e.message;process.exitCode=1;}finally{await browser.close();result.checks=checks.length;result.checkedRoutes=routes.length*2;writeFileSync(join(root,'internal/evidence/browser-check.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));}
