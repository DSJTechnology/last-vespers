const fs=require('node:fs')
module.exports=function guide(dest){
 const doc=fs.readFileSync('Guide.md','utf8').replace(/\r/g,'')
 const html=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`(.+?)`/g,'<code>$1</code>')
 const mark=n=>'<i style="background-position:'+(n%4)*100/3+'% '+Math.floor(n/4)*100/3+'%"></i>'
 const contents=[]
 let table=0,heading=0,text=''
 for(const l of doc.split('\n')){
  if(l.startsWith('|')){
   if(l.startsWith('| ---'))continue
   const cells=l.split('|').slice(1,-1).map(c=>c.trim())
   const newTable=!table
   if(newTable){table=cells.length;text+='<div class="table"><table>'}
   if(!newTable&&table===5)cells[1]=mark(Number(cells[0])-1)+html(cells[1])
   let tag=newTable?'th':'td'
   text+='<tr>'+cells.map((s,i)=>'<'+tag+'>'+(i===1&&table===5&&!newTable?s:html(s))+'</'+tag+'>').join('')+'</tr>'
   continue
  }
  if(table){text+='</table></div>';table=0}
  if(l.startsWith('### ')){
   const name=html(l.slice(4)),id='sect'+(++heading)
   contents.push('<a href="#'+id+'">'+name+'</a>')
   text+='<h2 id="'+id+'">'+name+'</h2>'
  }else if(l.trim()&&!l.startsWith('#'))text+='<p>'+html(l)+'</p>'
 }
 const css=`
 @font-face{font-family:Title;src:url("resources/app/title.woff2")}
 @font-face{font-family:Hall;src:url("resources/app/text.woff2")}
 @font-face{font-family:Hall;src:url("resources/app/bold.woff2");font-weight:700}
 *{box-sizing:border-box}body{background:#0a1721;color:#e4e6e5;margin:auto;font:20px/1.45 Hall,Georgia,serif}
 main{margin:auto;max-width:990px;padding:36px 6% 80px}header{text-align:center;background:radial-gradient(ellipse at 50% 12%,#204856,#122535 70%);padding:52px 20px 0;border-bottom:1px solid #906743}
 header img{width:74px}h1,h2{font:64px/1.05 Title,Georgia,serif;margin:8px 0 18px;color:#ffe3ad}h2{font-size:40px;scroll-margin:25px;margin-top:50px}
 small,th{letter-spacing:.14em;color:#ffcd87;text-transform:uppercase;font-size:14px;font-weight:700}p{margin:0 0 20px}
 nav{display:flex;flex-wrap:wrap;gap:8px 22px;justify-content:center;margin:38px 0 19px}a{color:#a9e5dc;text-decoration:none;font-weight:bold;font-size:18px}
 a:hover{text-decoration:underline}b{color:#ffdfaa}.table{overflow:auto}table{width:100%;font-size:18px;border-collapse:collapse;text-align:left}
 tr{border-bottom:1px solid #31505a}tr:nth-child(even){background:#102434}td,th{padding:10px 14px}td:first-child{color:#ffe3ad;font-weight:700;width:28%}
 table:has(i) td:first-child{width:44px}td:has(i){font-weight:bold;white-space:nowrap;color:#b6e6d6}i{background:url("resources/app/assets/spells.png");background-size:400% 400%;display:inline-block;width:38px;height:38px;margin-right:13px;border:1px solid #cc9e66;border-radius:6px;vertical-align:middle}code{font-size:15px}table{margin-bottom:22px}
 footer{margin-top:50px;display:flex;justify-content:space-between} @media(min-width:1200px){main{padding-inline:48px}} @media print{body,header,tr:nth-child(even){background:white}body *{color:black!important}h2,table{break-inside:avoid}nav{display:none}}
 `
 fs.writeFileSync(dest+'/Field Guide.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Last Vespers · Field Guide</title><style>'+css+'</style><header id="top"><img alt="" src="resources/app/assets/vespers.ico"><h1>Last Vespers</h1><small>XI &nbsp; ◆ &nbsp; The Names Under Brass</small><nav>'+contents.join('')+'</nav></header><main>'+text+'<footer><a href="#top">↑ &nbsp; Back to the top</a><a href="Credits.md">Credits</a></footer></main></html>')
}
