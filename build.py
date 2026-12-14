"""Generate HTML locally with Python, Playwright and Chromium."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
import shutil,re,os
root=Path(__file__).resolve().parent
os.chdir(root)
home=Path('index.html')
template=Path('product.html').read_text()
base='https://umar161.github.io/fiapit/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 p=b.new_page(viewport={'width':1440,'height':900})
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def serve(r):
  name=urlparse(r.request.url).path.removeprefix(urlparse(base).path) or 'index.html'
  if name in pages:r.fulfill(body=pages[name],content_type='text/html; charset=utf-8')
  elif Path(name).is_file() and root in Path(name).resolve().parents:r.fulfill(path=name)
  else:r.abort()
 pages={}
 p.route('**/*',serve)
 p.goto(base)
 ids=p.evaluate('FIAPIT.products.map(x=>x.id)')
 assert len(set(ids))==len(ids) and all(re.fullmatch('[a-z0-9-]+',i) for i in ids)
 assert not set(ids).intersection({'index','privacy','product','404'})
 assert not errors,errors
 grid=p.locator('#catalogGrid').inner_html()
 html=home.read_text()
 start=html.index('id="catalogGrid">')+len('id="catalogGrid">')
 end=html.index('<noscript>',start)
 pages['index.html']=html[:start]+grid+'</div>\n'+html[end:]
 for slug in ids:
  name=slug+'.html'
  pages[name]=template.replace('data-page="product"',f'data-page="product" data-id="{slug}"').replace('</head>',f'<link rel="canonical" href="{base+name}"></head>')
  p.goto(base+name)
  assert not errors,errors
  assert p.locator('#pName').inner_text()!='Товар'
  p.evaluate("""() => {document.querySelector('#orderPickerChannels').replaceChildren();document.querySelector('#pThumbs').replaceChildren()}""")
  pages[name]=p.content()
 for name,page in pages.items():Path(name).write_text(page)
 urls=['','privacy.html']+[i+'.html' for i in ids]
 Path('sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{base+url}</loc></url>\n' for url in urls)+'</urlset>\n')
 print('Готово:',len(ids),'товаров')
