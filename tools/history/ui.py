import os
O='stroke="#000" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"'
def o(w=6): return O.format(w=w)
P={}
# ---- currency / pickups (viewBox 0 0 100 100) ----
P['sap']=f'''<path d="M50 8 C62 30 80 46 80 64 A30 30 0 0 1 20 64 C20 46 38 30 50 8Z" fill="#f9b44c" {o(7)}/>
<path d="M50 14 C60 32 74 46 74 63 A24 24 0 0 1 50 88 C64 80 66 62 60 48 C56 38 52 28 50 14Z" fill="#fbcf6a"/>
<path d="M50 8 C62 30 80 46 80 64 A30 30 0 0 1 20 64 C20 46 38 30 50 8Z" fill="none" {o(7)}/>
<path d="M34 60 Q34 72 42 78" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'''
P['acorn']=f'''<path d="M26 46 H74 V60 Q74 90 50 94 Q26 90 26 60Z" fill="#f9ca81" {o(7)}/>
<path d="M52 47 H74 V60 Q74 86 54 93 Q66 80 64 60Z" fill="#fbeb7f"/>
<path d="M26 46 H74 V60 Q74 90 50 94 Q26 90 26 60Z" fill="none" {o(7)}/>
<path d="M18 46 Q18 22 50 22 Q82 22 82 46 Q82 50 78 50 H22 Q18 50 18 46Z" fill="#b37764" {o(7)}/>
<path d="M50 22 V10" {o(7)}/><path d="M34 34 h4 M48 30 h4 M62 34 h4" {o(5)}/>'''
P['coin']=f'''<circle cx="50" cy="50" r="38" fill="#f9ca81" {o(7)}/><path d="M50 12 A38 38 0 0 1 50 88 A30 38 0 0 0 50 12Z" fill="#fbeb7f"/>
<circle cx="50" cy="50" r="38" fill="none" {o(7)}/><path d="M50 30 C58 40 64 46 64 55 A14 14 0 0 1 36 55 C36 46 42 40 50 30Z" fill="#f9b44c" {o(6)}/>'''
P['leaf']=f'''<path d="M18 82 Q14 24 82 18 Q86 76 18 82Z" fill="#9cda82" {o(7)}/><path d="M50 22 Q84 20 82 22 Q86 70 30 80 Q72 60 50 22Z" fill="#ace094"/>
<path d="M18 82 Q14 24 82 18 Q86 76 18 82Z" fill="none" {o(7)}/><path d="M22 78 L62 38" {o(6)}/>'''
# ---- tools ----
P['can']=f'''<path d="M70 44 L92 26" {o(12)}/><path d="M70 44 L92 26" stroke="#5bc3ea" stroke-width="5" stroke-linecap="round"/>
<path d="M86 18 l12 12" {o(8)}/>
<path d="M22 40 H70 V80 Q70 88 62 88 H30 Q22 88 22 80Z" fill="#5bc3ea" {o(7)}/><path d="M48 41 H69 V80 Q69 87 62 87 H50Z" fill="#8fd6f2"/>
<path d="M22 40 H70 V80 Q70 88 62 88 H30 Q22 88 22 80Z" fill="none" {o(7)}/>
<path d="M30 40 Q30 18 46 18 Q62 18 62 40" fill="none" {o(7)}/><path d="M22 56 H70" {o(6)}/>'''
P['spray']=f'''<path d="M30 36 H62 V86 Q62 92 56 92 H36 Q30 92 30 86Z" fill="#ffa1ac" {o(7)}/><path d="M47 37 H61 V86 Q61 91 56 91 H48Z" fill="#ffc2ca"/>
<path d="M30 36 H62 V86 Q62 92 56 92 H36 Q30 92 30 86Z" fill="none" {o(7)}/>
<rect x="38" y="20" width="16" height="16" fill="#efedff" {o(6)}/><path d="M38 22 H18 V14 H54" fill="#efedff" {o(6)}/>
<path d="M36 56 H56 M36 68 H50" {o(5)}/><circle cx="10" cy="10" r="3" fill="#000"/><circle cx="6" cy="20" r="3" fill="#000"/>'''
P['mallet']=f'''<path d="M30 88 L62 40" {o(14)}/><path d="M30 88 L62 40" stroke="#e4996d" stroke-width="7" stroke-linecap="round"/>
<g transform="rotate(34 66 32)"><rect x="40" y="16" width="52" height="32" rx="8" fill="#b37764" {o(7)}/><path d="M68 17 H84 Q91 17 91 24 V40 Q91 47 84 47 H68Z" fill="#cf9080"/><rect x="40" y="16" width="52" height="32" rx="8" fill="none" {o(7)}/></g>'''
# ---- pest: aphid/caterpillar ----
P['caterpillar']=''.join(f'<circle cx="{x}" cy="62" r="16" fill="{c}" {o(6)}/>' for x,c in ((26,'#c9e86a'),(48,'#b7dc55'),(70,'#c9e86a')))+f'''
<circle cx="78" cy="44" r="20" fill="#b7dc55" {o(6)}/><path d="M80 25 A20 20 0 0 1 96 50 Q88 34 80 25Z" fill="#d4ef87"/><circle cx="78" cy="44" r="20" fill="none" {o(6)}/>
<path d="M70 24 L64 10 M86 24 L92 10" {o(5)}/><path d="M68 34 L76 38 M90 34 L82 38" {o(4)}/>
<circle cx="74" cy="44" r="2.6" fill="#000"/><circle cx="86" cy="44" r="2.6" fill="#000"/><path d="M74 54 Q80 50 86 54" {o(4)} fill="none"/>
<path d="M22 78 v4 M44 78 v4 M66 78 v4" {o(5)}/>'''
for k,v in P.items():
  open(f'out/ui/{k}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">{v}</svg>\n')

def btn(x,y,w,h,fill,hi,body=''):
  return f'''<g transform="translate({x} {y})"><rect x="0" y="8" width="{w}" height="{h}" rx="{h/2.6}" fill="#000"/>
<rect x="0" y="0" width="{w}" height="{h}" rx="{h/2.6}" fill="{fill}" {o(6)}/>
<path d="M{h/2.6} 8 H{w-h/2.6} Q{w-10} 8 {w-10} {h*0.42} H10 Q10 8 {h/2.6} 8Z" fill="{hi}" opacity=".9"/>
<rect x="0" y="0" width="{w}" height="{h}" rx="{h/2.6}" fill="none" {o(6)}/>{body}</g>'''
def icon(name,x,y,s): return f'<g transform="translate({x} {y}) scale({s/100})">{P[name]}</g>'
FONT='font-family="Fredoka, Baloo 2, DejaVu Sans, sans-serif" font-weight="700"'
def txt(x,y,t,size=34,anchor='start',fill='#fff'):
  a=f'x="{x}" y="{y}" {FONT} font-size="{size}" text-anchor="{anchor}"'
  return f'<text {a} fill="#000" stroke="#000" stroke-width="{size*0.24:.1f}" stroke-linejoin="round">{t}</text><text {a} fill="{fill}">{t}</text>'

# ---- background 1280x720 (softer outline: #2a2a2a, 4px) ----
B='stroke="#3a2f2a" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"'
def cloud(x,y,s):
  return f'''<g transform="translate({x} {y}) scale({s})"><path d="M0 40 Q0 20 22 20 Q28 0 52 4 Q70 -10 90 10 Q118 8 118 32 Q132 36 128 50 H8 Q0 50 0 40Z" fill="#ffffff" {B}/>
<path d="M10 48 H126 Q124 40 112 40 Q100 46 82 40 Q64 46 46 40 Q28 46 10 40Z" fill="#e3f1fb"/><path d="M0 40 Q0 20 22 20 Q28 0 52 4 Q70 -10 90 10 Q118 8 118 32 Q132 36 128 50 H8 Q0 50 0 40Z" fill="none" {B}/></g>'''
pebbles=''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*0.66:.1f}" fill="#d7aa8b" {B}/>' for x,y,r in ((120,640,9),(260,690,7),(420,655,11),(610,700,8),(780,648,7),(930,688,10),(1100,652,8),(1210,700,6),(340,610,6),(1020,612,6)))
dashes=''.join(f'<path d="M{x} {y} h{l}" {B}/>' for x,y,l in ((80,690,22),(200,660,16),(520,682,24),(700,640,14),(860,700,20),(1160,672,18),(1240,630,12)))
tufts=''.join(f'<path d="M{x} 586 l6 -22 l8 18 l8 -26 l8 26 l8 -16 l6 20" fill="#9cda82" {B}/>' for x in (60,330,690,980,1190))
BG=f'''<rect width="1280" height="720" fill="#d6f0fa"/>
<circle cx="1110" cy="110" r="58" fill="#fbeb7f" {B}/><path d="M1110 52 A58 58 0 0 1 1110 168 A44 58 0 0 0 1110 52Z" fill="#fff6b8"/><circle cx="1110" cy="110" r="58" fill="none" {B}/>
{cloud(70,130,1.0)}{cloud(520,50,0.8)}{cloud(830,150,0.9)}
<path d="M-10 470 Q160 340 360 420 Q520 330 700 410 Q900 320 1080 400 Q1200 360 1290 390 V720 H-10Z" fill="#c4e9b0" {B}/>
<path d="M-10 520 Q220 430 460 500 Q700 420 940 490 Q1120 440 1290 470 V720 H-10Z" fill="#a9df92" {B}/>
<path d="M-10 590 Q60 570 120 584 Q200 566 280 584 Q360 568 440 584 Q520 566 600 584 Q680 568 760 584 Q840 566 920 584 Q1000 568 1080 584 Q1160 566 1240 584 Q1270 578 1290 580 V720 H-10Z" fill="#9cda82" {B}/>
<path d="M-10 604 Q60 590 120 600 Q200 588 280 600 Q360 590 440 600 Q520 588 600 600 Q680 590 760 600 Q840 588 920 600 Q1000 590 1080 600 Q1160 588 1240 600 L1290 598 V720 H-10Z" fill="#b37764" {B}/>
<path d="M-10 612 Q120 604 280 610 Q460 602 640 610 L640 720 H-10Z" fill="#a16b5a"/>
<path d="M-10 604 Q60 590 120 600 Q200 588 280 600 Q360 590 440 600 Q520 588 600 600 Q680 590 760 600 Q840 588 920 600 Q1000 590 1080 600 Q1160 588 1240 600 L1290 598" fill="none" {B}/>
{tufts}{pebbles}{dashes}'''
GLASS=f'''<rect x="14" y="14" width="1252" height="692" rx="34" fill="none" stroke="#000" stroke-width="10"/>
<path d="M40 150 L140 50 M60 190 L180 70" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".65"/>
<path d="M1150 690 L1240 600" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".5"/>'''
open('out/ui/bg-meadow.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">{BG}{GLASS}</svg>\n')

# ---- HUD ----
HUD=(btn(36,30,230,62,'#7a4f3c','#8f604a',icon('sap',8,4,54)+txt(74,46,'1,240'))
 +btn(282,30,190,62,'#7a4f3c','#8f604a',icon('acorn',8,4,54)+txt(74,46,'36'))
 +f'''<g transform="translate(500 30)"><rect x="0" y="8" width="420" height="62" rx="24" fill="#000"/><rect x="0" y="0" width="420" height="62" rx="24" fill="#fff8e6" {o(6)}/>
 <rect x="62" y="18" width="340" height="26" rx="13" fill="#e6dccb" {o(5)}/><rect x="62" y="18" width="214" height="26" rx="13" fill="#9cda82" {o(5)}/><path d="M74 24 H262" stroke="#ace094" stroke-width="6" stroke-linecap="round"/>
 {icon('leaf',6,4,54)}{txt(232,40,'CANOPY 63%',20,'middle','#fff')}</g>'''
 +btn(1180,30,64,62,'#ffa1ac','#ffc2ca','<path d="M22 18 V44 M42 18 V44" stroke="#000" stroke-width="9" stroke-linecap="round"/>'))
slots=''
items=[('sprout','80'),('sapling','400'),('cactus_7160075','1.2k'),('tree_2880298','3k')]
for i,(n,p) in enumerate(items):
  x=290+i*150
  slots+=f'''<g transform="translate({x} 608)"><rect x="0" y="6" width="130" height="96" rx="22" fill="#000"/><rect x="0" y="0" width="130" height="96" rx="22" fill="#fff8e6" {o(6)}/>
  <image href="__IMG_{n}__" x="25" y="-34" width="80" height="80"/>
  <rect x="18" y="62" width="94" height="30" rx="15" fill="#7a4f3c" {o(5)}/>{icon('sap',22,62,30)}{txt(84,85,p,20,'middle')}</g>'''
TRAY=f'<rect x="250" y="590" width="780" height="130" rx="30" fill="#e8d3b3" {o(7)}/><rect x="250" y="590" width="780" height="20" rx="10" fill="#f3e3c8"/><rect x="250" y="590" width="780" height="130" rx="30" fill="none" {o(7)}/>'+slots
tools=''.join(btn(40+i*0,560-i*96,84,80,c,h,icon(n,6,0,74)) for i,(n,c,h) in enumerate((('can','#bfe9fb','#dcf4fd'),('spray','#ffe1e5','#fff0f2'),('mallet','#f3e3c8','#fbf2e3')))) 
open('out/ui/hud-mock.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">{HUD}{TRAY}{tools}</svg>\n')
