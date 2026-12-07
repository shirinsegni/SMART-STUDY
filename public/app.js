(()=>{
'use strict';
// ==PURE-START==
const LANGS={fr:{tag:'fr-FR',name:'Français'},ar:{tag:'ar-SA',name:'العربية'},en:{tag:'en-US',name:'English'}};
const W=s=>new Set(s.split(/\s+/));
const STOP={
  fr:W('le la les un une des de du dans en et est sont ce cet cette ces il elle ils elles on nous vous je tu que qui quoi dont où ou mais donc or ni car pour par sur sous avec sans entre vers chez au aux se sa son ses leur leurs mon ma mes ton ta tes notre nos votre vos ne pas plus très aussi comme si alors ainsi cela ça celui celle ceux être avoir fait faire peut peuvent été était sera ont a à y lui eux tout tous toute toutes même autre autres chaque plusieurs quand lorsque puis après avant pendant depuis cette ceci être sont étaient serait avait avaient fois peu moins bien'),
  en:W('the a an and or but if of to in on at by for with from as is are was were be been being it its this that these those he she they them we you i his her their our your not no do does did have has had will would can could may might must shall should into over under about than then so such also which who whom what when where while there here more most other some any each every both only very just up out'),
  ar:W('في من على إلى عن مع هذا هذه ذلك تلك التي الذي الذين هو هي هم هن أن إن كان كانت يكون تكون ما لا لم لن قد كل بعد قبل بين أو و ثم حتى عند عندما لكن كما أي إذا هناك هنا وقد وهو وهي به بها له لها فيه فيها منها منه عليه عليها إلا غير بعض')
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const tokenize=s=>(String(s).toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]);
const clip=(s,n)=>{if(s.length<=n)return s;const c=s.slice(0,n);const k=c.lastIndexOf(' ');return (k>n*.6?c.slice(0,k):c).replace(/[\s,;:]+$/,'')+'…'};
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function fmtTime(s){s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60,p=n=>String(n).padStart(2,'0');return h?`${h}:${p(m)}:${p(x)}`:`${m}:${p(x)}`}
function fmtSize(b,lang){const u=lang==='en'?['B','KB','MB','GB']:['o','Ko','Mo','Go'];if(b<1024)return b+' '+u[0];if(b<1048576)return (b/1024).toFixed(b<10240?1:0)+' '+u[1];if(b<1073741824)return (b/1048576).toFixed(b<10485760?1:0)+' '+u[2];return (b/1073741824).toFixed(1)+' '+u[3]}
function detectLang(text){
  const s=(text||'').slice(0,4000);
  const ar=(s.match(/[\u0600-\u06FF]/g)||[]).length, la=(s.match(/[A-Za-zÀ-ÿ]/g)||[]).length;
  if(ar>=10&&ar>0.3*(ar+la))return 'ar';
  let f=(s.match(/[éèêàâçùûôîï]/g)||[]).length*.3,e=0;
  for(const t of tokenize(s)){if(STOP.fr.has(t))f++;if(STOP.en.has(t))e++}
  return e>f?'en':'fr';
}
function parseClock(str){const m=String(str).trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/);if(!m)return null;return (+(m[1]||0))*3600+(+m[2])*60+(+m[3])+(m[4]?+('0.'+m[4]):0)}
function splitSentences(text){return String(text).replace(/[ \t]+/g,' ').split(/\n+/).flatMap(p=>p.trim()?p.trim().split(/(?<=[.!?؟…])\s+/u):[]).map(s=>s.trim()).filter(Boolean)}
function groupSentences(text,minLen){
  const groups=[];let cur='';
  for(const s of splitSentences(text)){cur=cur?cur+' '+s:s;if(cur.length>=minLen){groups.push(cur);cur=''}}
  if(cur){if(groups.length&&cur.length<80)groups[groups.length-1]+=' '+cur;else groups.push(cur)}
  return groups;
}
function chunkPlain(text,duration){
  const groups=groupSentences(text,240);
  const words=g=>g.split(/\s+/).length,total=groups.reduce((a,g)=>a+words(g),0)||1;
  const dur=duration>0?duration:Math.round(total/2.4);
  let acc=0;return groups.map(g=>{const seg={t:Math.round(acc/total*dur),text:g};acc+=words(g);return seg});
}
function mergeCues(cues){
  cues=cues.slice().sort((a,b)=>a.t-b.t);const out=[];
  for(const c of cues){const last=out[out.length-1];if(last&&last.text.length<200&&c.t-last.t<30)last.text+=' '+c.text;else out.push({t:c.t,text:c.text})}
  return out;
}
function parseTranscript(raw,duration){
  raw=(raw||'').replace(/\r/g,'').replace(/^\uFEFF/,'').trim();
  if(!raw)return {segments:[],approx:false};
  let cues=[];
  if(/-->/.test(raw)){
    for(const block of raw.split(/\n{2,}/)){
      const lines=block.split('\n'),k=lines.findIndex(l=>l.includes('-->'));if(k<0)continue;
      const t=parseClock(lines[k].split('-->')[0].trim().split(/\s+/)[0]);if(t==null)continue;
      const text=lines.slice(k+1).join(' ').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
      if(text)cues.push({t,text});
    }
    if(cues.length)return {segments:mergeCues(cues),approx:false};
  }
  const lineRe=/^\s*[\[(]?((?:\d+:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?)[\])]?\s*[-–—:]?\s*(.*)$/;
  const lines=raw.split('\n');let stamped=0;for(const l of lines)if(lineRe.test(l))stamped++;
  if(stamped>=2){
    for(const l of lines){
      const m=l.match(lineRe);
      if(m){const t=parseClock(m[1]);if(t!=null){cues.push({t,text:m[2].trim()});continue}}
      if(cues.length&&l.trim())cues[cues.length-1].text+=' '+l.trim();
    }
    cues=cues.filter(c=>c.text);
    if(cues.length)return {segments:mergeCues(cues),approx:false};
  }
  return {segments:chunkPlain(raw,duration),approx:true};
}
function topTerms(segs,lang,n){
  const stop=STOP[lang]||STOP.fr,tf=new Map(),df=new Map(),surf=new Map();
  segs.forEach(sg=>{
    const seen=new Set();
    for(const w of (String(sg.text).match(/[\p{L}\p{M}\p{N}]+/gu)||[])){
      const l=w.toLowerCase();
      if(stop.has(l)||l.length<5||/^\d+$/.test(l))continue;
      tf.set(l,(tf.get(l)||0)+1);seen.add(l);
      if(!surf.has(l)||w===w.toUpperCase())surf.set(l,w);
    }
    seen.forEach(l=>df.set(l,(df.get(l)||0)+1));
  });
  const ns=Math.max(1,segs.length),out=[];
  const ranked=[...tf.keys()].sort((a,b)=>tf.get(b)*Math.log(1+ns/df.get(b))-tf.get(a)*Math.log(1+ns/df.get(a)));
  for(const l of ranked){
    if(out.length>=n)break;
    if(out.some(o=>o.slice(0,5)===l.slice(0,5)))continue;
    out.push(l);
  }
  return out.map(l=>surf.get(l)===surf.get(l).toUpperCase()&&surf.get(l).length>1?surf.get(l):l);
}
function genLocal(segs,lang,title){
  const stop=STOP[lang]||STOP.fr,isAr=lang==='ar';
  const rawTok=s=>String(s).match(/[\p{L}\p{M}\p{N}]+/gu)||[];
  const cap1=w=>w.charAt(0).toUpperCase()+w.slice(1);
  const lowFirst=s=>/^\p{Lu}\p{Ll}/u.test(s)?s.charAt(0).toLowerCase()+s.slice(1):s;
  const isAcr=w=>w.length>=2&&w.length<=7&&w===w.toUpperCase()&&/\p{Lu}/u.test(w);
  const NUM=W('un une deux trois quatre cinq six sept huit neuf dix onze douze quinze vingt cent mille one two three four five six seven eight nine ten twelve twenty hundred thousand');
  const okTerm=w=>!stop.has(w.toLowerCase())&&!NUM.has(w.toLowerCase())&&(isAcr(w)||/\d/.test(w)||w.length>=4);
  const DET={fr:W('le la les un une des du de d l au aux ce cet cette ces son sa ses leur leurs mon ma mes notre nos votre vos chaque'),en:W('the a an this these those its their our your my his her each every'),ar:new Set()}[lang]||new Set();
  const FEM=lang==='fr'?W('la une cette sa ma ta'):new Set(),MAS=lang==='fr'?W('le un ce cet son mon ton'):new Set();
  const VERBS={
    fr:W('est sont était étaient sera a ont permet permettent consiste consistent signifie signifient désigne désignent définit définissent garantit garantissent assure assurent fournit fournissent donne donnent choisit choisissent organise organisent transporte transportent gère gèrent relie relient découpe découpent utilise utilisent contient contiennent produit produisent forme forment représente représentent décrit décrivent sert servent peut peuvent doit doivent vérifie vérifient envoie envoient reçoit reçoivent crée créent stocke stockent protège protègent convertit convertissent calcule calculent traite traitent contrôle contrôlent transmet transmettent offre offrent reste restent vise visent comprend comprennent regroupe regroupent associe associent identifie identifient accepte acceptent diffuse diffusent exécute exécutent détermine déterminent compose composent possède possèdent réalise réalisent facilite facilitent exige exigent apporte apportent répond répondent sépare séparent divise divisent affiche affichent indique indiquent réduit réduisent augmente augmentent détecte détectent corrige corrigent'),
    en:W('is are was were has have allows allow ensures ensure provides provide uses use contains contain produces produce forms form represents represent describes describe defines define converts convert stores store protects protect handles handle sends send receives receive creates create controls control transmits transmit offers offer includes include consists consist helps help requires require makes make takes take gives give keeps keep splits split connects connect runs run measures measure shows show reduces reduce increases increase detects detect')
  }[lang];
  const isPlural=v=>lang==='fr'?/(ent|ont)$/.test(v):!/s$/.test(v);
  const anaph={fr:/^(il|elle|ils|elles|cela|ça|ceci|ce|cet|cette|ces|celui|celle|ceux|mais|donc|or|car|ainsi|alors|puis|aussi)(?=[\s,'’])/i,en:/^(it|they|this|that|these|those|he|she|but|so|thus|also|then|however|therefore)(?=[\s,])/i}[lang];
  const defCue={fr:/\b(est|sont|appelée?s?|désigne|permet|consiste|signifie|garantit|assure|fournit|choisit|organise|transporte|gère|relie|découpe)\b/i,en:/\b(is|are|called|means|refers|defined|allows|ensures|provides|consists)\b/i,ar:/(هو|هي|يعني|تسمى|يسمى|يعرف|تعرف|يتيح)/}[lang];
  /* sentences and term statistics */
  const all=[];
  segs.forEach((sg,si)=>splitSentences(sg.text).forEach((s,k)=>all.push({s,si,k,ws:rawTok(s)})));
  const tf=new Map(),df=new Map(),st=new Map(),segTerms=segs.map(()=>new Set());
  for(const o of all)o.ws.forEach((w,i)=>{
    if(!okTerm(w))return;
    const l=w.toLowerCase(),prev=i?o.ws[i-1].toLowerCase():'';
    tf.set(l,(tf.get(l)||0)+1);segTerms[o.si].add(l);
    let m=st.get(l);if(!m){m={n:0,acr:0,cap:0,det:0,f:0,m:0};st.set(l,m)}
    m.n++;
    if(isAcr(w))m.acr++;else if(i>0&&/^\p{Lu}/u.test(w))m.cap++;
    if(DET.has(prev)||(isAr&&l.startsWith('ال')))m.det++;
    if(FEM.has(prev))m.f++;else if(MAS.has(prev))m.m++;
  });
  segTerms.forEach(set=>set.forEach(l=>df.set(l,(df.get(l)||0)+1)));
  const nseg=Math.max(1,segs.length);
  const kw=l=>Math.log(1+nseg/(df.get(l)||1))*(1+Math.log(tf.get(l)||1));
  const feat=l=>{const m=st.get(l);if(!m)return 'other';if(m.acr>m.n/2)return 'acr';if(m.cap>0&&m.cap>=m.n/2)return 'cap';if(/\d/.test(l))return 'num';return m.det>=m.n/2?'noun':'other'};
  const gender=l=>{const m=st.get(l);return !m||m.f===m.m?'':m.f>m.m?'f':'m'};
  const form=l=>{const f=feat(l);return f==='acr'?l.toUpperCase():f==='cap'?cap1(l):l};
  /* study sheet: score sentences */
  const scored=all.map((o,idx)=>{
    const uniq=[...new Set(o.ws.filter(okTerm).map(w=>w.toLowerCase()))],n=o.ws.length;
    let sc=uniq.reduce((a,l)=>a+kw(l),0)/Math.sqrt(n||1);
    if(n<7)sc*=.3;else if(n>38)sc*=.5;
    if(o.k===0)sc*=1.15;
    if(defCue&&defCue.test(o.s))sc*=1.2;
    if(anaph&&anaph.test(o.s))sc*=.5;
    return {...o,idx,sc,n,uniq};
  }).filter(o=>o.n>=5);
  if(!scored.length)return {title,points:[],quiz:[]};
  const fit=scored.filter(o=>o.s.length<=260),base=fit.length>=3?fit:scored;
  const want=Math.min(base.length,Math.max(4,Math.min(8,Math.round(segs.length*1.2))));
  const cap=Math.max(2,Math.ceil(want/Math.max(1,segs.length))),per=new Map(),picked=[];
  const sim=(a,b)=>{const A=new Set(a.uniq);let c=0;for(const x of b.uniq)if(A.has(x))c++;return c/Math.max(1,Math.min(a.uniq.length,b.uniq.length))};
  const bySeg=new Map();for(const o of base)if(!bySeg.has(o.si)||o.sc>bySeg.get(o.si).sc)bySeg.set(o.si,o);
  const first=[...bySeg.values()].sort((a,b)=>b.sc-a.sc);
  for(const o of [...first,...[...base].sort((a,b)=>b.sc-a.sc).filter(o=>!first.includes(o))]){
    if(picked.length>=want)break;
    if((per.get(o.si)||0)>=cap)continue;
    if(picked.some(p=>sim(p,o)>.6))continue;
    per.set(o.si,(per.get(o.si)||0)+1);picked.push(o);
  }
  picked.sort((a,b)=>a.idx-b.idx);
  const points=picked.map(o=>({text:clip(o.s,260),seg:o.si}));

  /* quiz: real questions, never "complete the sentence" */
  const cands=[...picked,...scored.filter(o=>!picked.includes(o)).sort((a,b)=>b.sc-a.sc)].filter(o=>o.s.length<=230);
  const TF={fr:['Vrai','Faux'],en:['True','False'],ar:['صحيح','خطأ']}[lang]||['True','False'];
  const TFQ={fr:'Vrai ou faux ?',en:'True or false?',ar:'صحيح أم خطأ؟'}[lang]||'True or false?';
  const SAYS={fr:['Vrai.','Faux. Selon le cours :'],en:['True.','False. According to the course:'],ar:['صحيح.','خطأ. حسب الدرس:']}[lang]||['True.','False.'];
  const STEM={
    fr:s=>`Selon le cours, laquelle de ces affirmations sur « ${lowFirst(s)} » est correcte ?`,
    en:s=>`According to the course, which of these statements about “${lowFirst(s)}” is correct?`,
    ar:s=>`حسب الدرس، أي العبارات التالية عن «${s}» صحيحة؟`
  }[lang];
  /* 1. sentences that split into "subject + verb + rest" */
  const tokPos=s=>{const out=[],re=/[\p{L}\p{M}\p{N}]+/gu;let m;while((m=re.exec(s)))out.push({w:m[0],i:m.index});return out};
  function splitSP(o){
    if(!VERBS)return null;
    const tp=tokPos(o.s);
    if(tp.length<6)return null;
    const f=tp[0].w;
    if(!(DET.has(f.toLowerCase())||(okTerm(f)&&!(anaph&&anaph.test(o.s)))))return null;
    for(let k=1;k<Math.min(tp.length-3,8);k++){
      const w=tp[k].w.toLowerCase();
      if(!VERBS.has(w))continue;
      const subj=o.s.slice(0,tp[k].i).trim(),rest=o.s.slice(tp[k].i).trim();
      if(subj.length>60||/[,;:(]/.test(subj)||rest.length>175)return null;
      return {subj,rest,verb:w,verbRaw:tp[k].w,after:o.s.slice(tp[k].i+tp[k].w.length),plural:isPlural(w),o,subjToks:new Set(rawTok(subj).map(x=>x.toLowerCase()).filter(x=>okTerm(x)))};
    }
    return null;
  }
  const sps=[],seenSubj=new Set();
  for(const o of cands){const sp=splitSP(o);if(sp&&!seenSubj.has(sp.subj.toLowerCase())){seenSubj.add(sp.subj.toLowerCase());sps.push(sp)}}
  const wrongRests=sp=>{
    const ok=x=>x!==sp&&x.plural===sp.plural&&x.verb!==sp.verb&&sim(x.o,sp.o)<.5&&![...sp.subjToks].some(t=>x.rest.toLowerCase().includes(t));
    const other=shuffle(sps.filter(x=>ok(x)&&x.o.si!==sp.o.si)),same=shuffle(sps.filter(x=>ok(x)&&x.o.si===sp.o.si));
    return [...other,...same];
  };
  /* a false statement made by negating a true one ("Le protocole TCP ne garantit pas ...") */
  const negate=sp=>{
    const v=sp.verbRaw,lv=v.toLowerCase();
    if(lang==='fr')return `${sp.subj} ${/^[aeiouyhàâéèêëîïôöûùœ]/i.test(v)?"n'":'ne '}${v} pas${sp.after}`;
    if(lang==='en'){
      if(['is','are','was','were'].includes(lv))return `${sp.subj} ${v} not${sp.after}`;
      if(lv==='has')return `${sp.subj} does not have${sp.after}`;
      if(lv==='have')return `${sp.subj} do not have${sp.after}`;
      return sp.plural?`${sp.subj} do not ${v}${sp.after}`:`${sp.subj} does not ${v.replace(/s$/,'')}${sp.after}`;
    }
    return null;
  };
  const questions=[],usedSP=new Set();
  /* 1. "which statement about X is correct?": one true sentence + the same subject with other functions of the course */
  if(STEM){
    for(const sp of sps){
      if(questions.length>=4)break;
      const d=wrongRests(sp).slice(0,3);
      if(d.length<3)continue;
      const right=sp.o.s,opts=shuffle([right,...d.map(x=>sp.subj+' '+x.rest)]);
      questions.push({seg:sp.o.si,idx:sp.o.idx,q:STEM(sp.subj),options:opts,answer:opts.indexOf(right),explain:right});
      usedSP.add(sp);
    }
  }
  /* 2. true / false from the same sentences: the sentence itself, or a false version (negation / another function) */
  let wantTrue=Math.random()<.5;
  const tfFrom=(statement,isTrue,original,seg,idx)=>{
    questions.push({seg,idx,q:TFQ+'\n'+statement,options:[TF[0],TF[1]],answer:isTrue?0:1,explain:(isTrue?SAYS[0]:SAYS[1])+' '+original});
  };
  let tfCount=0;
  for(const sp of [...sps.filter(x=>!usedSP.has(x)),...sps.filter(x=>usedSP.has(x))]){
    if(questions.length>=8||tfCount>=5)break;
    if(wantTrue){tfFrom(sp.o.s,true,sp.o.s,sp.o.si,sp.o.idx)}
    else{
      const d=wrongRests(sp)[0],neg=negate(sp);
      const fals=d&&(!neg||Math.random()<.5)?sp.subj+' '+d.rest:neg;
      if(!fals)continue;
      tfFrom(fals,false,sp.o.s,sp.o.si,sp.o.idx);
    }
    tfCount++;wantTrue=!wantTrue;
  }
  /* 3. other sentences: the sentence as it is, or with an acronym / number swapped for a sibling (TCP <-> UDP) */
  const usedKeys=new Set(),perSeg=new Map(),spSent=new Set(sps.map(x=>x.o)),termList=[...tf.keys()];
  for(const o of cands){
    if(questions.length>=7)break;
    if(spSent.has(o)||(perSeg.get(o.si)||0)>=2)continue;
    if(wantTrue){tfFrom(o.s,true,o.s,o.si,o.idx);wantTrue=false;perSeg.set(o.si,(perSeg.get(o.si)||0)+1);continue}
    const keys=o.uniq.filter(l=>!usedKeys.has(l)&&(feat(l)==='acr'||feat(l)==='num')).sort((a,b)=>kw(b)-kw(a)).slice(0,2);
    for(const key of keys){
      const re=new RegExp('(?<![\\p{L}\\p{N}])'+escRe(key)+'(?![\\p{L}\\p{N}])','giu');
      if(!re.test(o.s))continue;
      const kf=feat(key),inSent=new Set(o.uniq);
      const ds=termList.filter(l=>l!==key&&!inSent.has(l)&&feat(l)===kf);
      if(!ds.length)continue;
      const rep=form(shuffle(ds.slice().sort((a,b)=>kw(b)-kw(a)).slice(0,4))[0]);
      tfFrom(o.s.replace(new RegExp(re.source,'giu'),rep),false,o.s,o.si,o.idx);
      usedKeys.add(key);perSeg.set(o.si,(perSeg.get(o.si)||0)+1);wantTrue=true;break;
    }
  }
  questions.sort((a,b)=>a.idx-b.idx);
  const quiz=questions.slice(0,8).map(({q,options,answer,explain,seg})=>({q,options,answer,explain,seg}));
  /* short heading for every point (used as scene title in the explanatory video) */
  const fw=(x,n)=>x.split(/\s+/).slice(0,n).join(' ').replace(/[.,;:!?]+$/,'');
  const bestTerm=o=>{const c=o.uniq.filter(l=>feat(l)!=='other'&&(feat(l)!=='noun'||l.length>=5)).sort((a,b)=>kw(b)-kw(a))[0];return c?cap1(form(c)):null};
  picked.forEach((o,i)=>{const sp=splitSP(o);points[i].h=cap1(sp?sp.subj:(bestTerm(o)||fw(o.s,3)))});
  return {title,points,quiz};
}
function normalizeAI(obj,n){
  if(!obj||typeof obj!=='object')return null;
  const ok=i=>Number.isInteger(i)&&i>=0&&i<n;
  const points=(Array.isArray(obj.points)?obj.points:[]).filter(p=>p&&typeof p.text==='string'&&p.text.trim()&&ok(p.seg)).map(p=>({text:clip(p.text.trim(),240),seg:p.seg}));
  const quiz=(Array.isArray(obj.quiz)?obj.quiz:[]).filter(q=>q&&typeof q.q==='string'&&Array.isArray(q.options)&&q.options.length>=2&&q.options.every(o=>typeof o==='string'&&o.trim())&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length&&ok(q.seg)).map(q=>({q:q.q.trim(),options:q.options.map(o=>o.trim()),answer:q.answer,explain:String(q.explain||'').trim(),seg:q.seg}));
  if(points.length<3||quiz.length<3)return null;
  return {title:typeof obj.title==='string'&&obj.title.trim()?obj.title.trim():null,points,quiz};
}
// ==PURE-END==

/* ---------- i18n ---------- */
const D={
fr:{
 slogan:'Un cours. Tous les formats. Pour chaque étudiant.',
 sub:'Déposez une vidéo, un audio, un PDF, une image ou un texte. Vous obtenez le texte avec les minutes, une fiche, une voix et un quiz, même avec un internet lent.',
 nav_home:'Accueil',nav_courses:'Mes cours',nav_quiz:'Quiz',nav_profile:'Profil',
 import_btn:'Importer un cours',try_sample:'Essayer avec un cours d’exemple',drop_big:'Importer un cours',drop_hint:'Déposez un fichier ici ou touchez pour le choisir',
 t_video:'Vidéo',t_audio:'Audio',t_pdf:'PDF',t_image:'Image',t_text:'Texte',
 h_subjects:'Matières',h_recent:'Derniers cours',empty_home:'Votre bibliothèque est vide. Importez un cours pour créer votre première fiche.',
 n_courses:'{n} cours',all_subjects:'Toutes les matières',search:'Rechercher un cours',no_courses:'Aucun cours ici pour le moment.',
 imp_title:'Importer un cours',s1:'Importer',s2:'Analyser',s3:'Transformer',s4:'Réviser',s5:'S’évaluer',
 f_subject:'Matière',f_newsubj:'Nouvelle matière…',f_subjname:'Nom de la matière',f_title:'Titre du cours',f_lang:'Langue du cours',f_auto:'Détection automatique',
 file_pick:'Choisir un fichier',file_hint:'Vidéo, audio, PDF, image ou texte · {max} maximum',change_file:'Changer de fichier',
 or_paste:'Ou collez le texte du cours',paste_ph:'Collez ici le texte du cours…',
 d_format:'Format',d_size:'Taille',d_duration:'Durée',d_pages:'Pages',d_lang:'Langue',
 tr_title:'Texte du cours avec les minutes',tr_help:'Le texte d’un audio ou d’une vidéo s’ajoute ici : ouvrez un fichier .srt, .vtt ou .txt, ou collez des lignes du type « 12:40 texte du passage ». Sans minutes, elles sont réparties sur la durée.',tr_open:'Ouvrir un fichier de sous-titres',tr_ph:'0:00 Introduction du cours…\n2:15 Premier chapitre…',
 img_help:'Le texte de l’image est lu automatiquement. Si la lecture automatique ne marche pas, tapez ou collez le texte ici.',
 create:'Créer le cours',creating:'Création du cours',
 p_import:'Fichier enregistré',p_analyse:'Contenu analysé',p_transform:'Texte du cours prêt',p_revise:'Fiche de révision prête',p_eval:'Quiz prêt',
 p_import_r:'Enregistrement du fichier',p_analyse_r:'Analyse du contenu',p_transform_r:'Lecture du texte',p_revise_r:'Création de la fiche (jusqu’à une minute)',p_eval_r:'Création du quiz',
 err_big:'Fichier trop gros : {max} maximum.',err_text:'Il manque le texte du cours. Ajoutez-le ci-dessus.',err_file:'Ajoutez un fichier ou collez un texte.',err_subj:'Donnez un nom à la matière.',err_type:'Ce format n’est pas pris en charge. Choisissez une vidéo, un audio, un PDF, une image ou un texte.',err_pdf:'Le PDF n’a pas pu être lu ici. Collez son texte dans la zone prévue.',err_ocr:'Le texte de l’image n’a pas pu être lu. Tapez-le ou collez-le dans la zone prévue.',err_gen:'La fiche n’a pas pu être créée.',err_generic:'Une erreur est survenue : {m}',
 compressed:'Image allégée : {a} → {b}',
 back:'Mes cours',tab_text:'Texte',tab_sheet:'Fiche',tab_audio:'Audio',tab_quiz:'Quiz',
 pack:'Pack léger',regen:'Refaire la fiche',del:'Supprimer',del_q:'Supprimer ce cours et ses résultats ?',cancel:'Annuler',confirm:'Supprimer',
 no_media:'Le fichier d’origine n’est pas conservé. Le texte reste lié aux minutes : touchez un passage pour le repérer.',
 approx:'Minutes estimées : le texte n’avait pas d’horodatage.',
 sheet_none:'Pas encore de fiche pour ce cours.',make_sheet:'Créer la fiche',
 eng_ai:'Fiche et quiz créés avec Claude.',eng_local:'Fiche et quiz créés avec la méthode simple (sans IA). Activez l’IA dans le profil pour de meilleurs résultats.',
 sheet_empty:'Ce texte est trop court pour faire une fiche.',
 audio_title:'Écouter la fiche',audio_play:'Écouter',audio_pause:'Pause',audio_resume:'Reprendre',audio_stop:'Arrêter',audio_speed:'Vitesse',audio_point:'Point {i} sur {n}',audio_ready:'Prêt à lire',
 no_voice:'Aucune voix {lang} trouvée sur cet appareil. Le texte de la fiche reste lisible.',no_tts:'La lecture à voix haute n’est pas disponible dans ce navigateur.',
 q_none:'Pas encore de quiz pour ce cours.',q_count:'{n} questions',q_best:'Meilleure note : {s}',q_start:'Commencer le quiz',q_n:'Question {i} sur {n}',q_next:'Suivant',q_finish:'Voir le résultat',
 q_res:'Résultat',q_perfect:'Sans faute. Bravo !',q_good:'Presque prêt. Revoyez les passages ci-dessous, puis refaites le quiz.',q_low:'Pas encore prêt. Revoyez la fiche et la vidéo, puis refaites le quiz.',
 q_ok:'Bonne réponse',q_bad:'Réponse incorrecte',q_yours:'Votre réponse : {a}',q_right:'Bonne réponse : {a}',q_review:'Revoir dans le cours ({r})',q_retry:'Refaire le quiz',q_wrongs:'Refaire les questions ratées',q_last:'Dernière note : {s}',
 ql_title:'Quiz',ql_empty:'Aucun quiz pour le moment. Importez un cours pour en créer un.',q_open:'Ouvrir',
 pack_busy:'Préparation du pack…',pack_done:'Pack prêt : {a} → {b} (−{p} %). Il s’ouvre sans internet.',pack_done0:'Pack prêt ({b}). Il s’ouvre sans internet.',pack_no:'Le téléchargement n’est pas disponible ici.',pack_declined:'Téléchargement annulé.',
 pk_sheet:'Fiche',pk_quiz:'Quiz',pk_text:'Texte',pk_listen:'Écouter la fiche',pk_stop:'Arrêter',pk_start:'Commencer',pk_next:'Suivant',pk_result:'Résultat',pk_review:'À revoir',pk_retry:'Refaire',pk_q:'Question {i} sur {n}',pk_ok:'Juste',pk_bad:'Faux',pk_right:'Bonne réponse',
 pr_title:'Profil',pr_lang:'Langue de l’interface',pr_theme:'Apparence',th_auto:'Auto',th_light:'Clair',th_dark:'Sombre',pr_size:'Taille du texte',pr_ai:'Créer les fiches et les quiz avec Claude',pr_ai_help:'Désactivé, une méthode simple sans IA est utilisée.',pr_rate:'Vitesse de la voix',pr_stats:'Mon activité',pr_privacy:'Vos cours sont enregistrés dans votre compte. Personne d’autre ne les voit.',pr_wipe:'Effacer toutes mes données',pr_wipe_q:'Effacer tous les cours, matières et résultats de votre compte ?',wiped:'Données effacées.',
 st_courses:'Cours',st_quizzes:'Quiz passés',st_subjects:'Matières',
 created:'Cours créé.',not_found:'Ce cours est introuvable.',page:'page',image:'image',
 ai_off:'L’IA n’est pas disponible : fiche créée avec la méthode simple.',
 sample_title:'Réseaux : le modèle OSI',sample_subj:'Informatique',
 auth_login:'Se connecter',auth_register:'Créer un compte',auth_name:'Nom',auth_email:'E-mail',auth_pass:'Mot de passe (8 caractères minimum)',auth_to_reg:'Pas de compte ? Créez-en un',auth_to_login:'Déjà un compte ? Connectez-vous',auth_logout:'Se déconnecter',auth_sub:'Retrouvez vos cours, fiches et quiz sur tous vos appareils.',
 err_auth_bad:'E-mail ou mot de passe incorrect.',err_auth_taken:'Cet e-mail est déjà utilisé.',err_auth_input:'Vérifiez le nom, l’e-mail et le mot de passe (8 caractères minimum).',err_rate:'Trop de tentatives. Réessayez dans quelques minutes.',err_net:'Le serveur ne répond pas. Vérifiez qu’il est lancé.',err_upload:'Le fichier n’a pas pu être envoyé. Le texte du cours est enregistré.',err_server:'Erreur du serveur. Réessayez.',
 pr_account:'Compte',ai_missing:'Aucune clé Claude n’est configurée sur le serveur : la méthode simple est utilisée.',
 tab_video:'Vidéo',vid_making:'Création de la vidéo explicative…',vid_play:'Lecture',vid_pause:'Pause',vid_resume:'Reprendre',vid_replay:'Rejouer',vid_prev:'Scène précédente',vid_next:'Scène suivante',vid_full:'Plein écran',vid_redo:'Refaire la vidéo',
 vid_intro:'Dans cette vidéo, nous allons voir : {title}.',vid_terms:'Les notions clés sont : {terms}.',vid_recap:'À retenir',vid_outro:'Voilà l’essentiel du cours. Revoyez les passages liés à chaque scène, puis passez le quiz pour vérifier que vous êtes prêt pour le devoir.',
 vid_ai:'Vidéo écrite avec Claude à partir du cours.',vid_local:'Vidéo créée automatiquement à partir de la fiche (méthode simple). Avec une clé Claude, les explications sont bien meilleures.',vid_scene:'Scène {i} sur {n}',vid_silent:'La voix n’est pas disponible dans ce navigateur : la vidéo défile avec des sous-titres.',
 q_ready:'Vous semblez prêt pour le devoir. Bravo !'
},
en:{
 slogan:'One course. Every format. For every student.',
 sub:'Drop a video, audio file, PDF, image or text. You get the text with timestamps, a study sheet, a voice and a quiz, even on slow internet.',
 nav_home:'Home',nav_courses:'My courses',nav_quiz:'Quiz',nav_profile:'Profile',
 import_btn:'Import a course',try_sample:'Try a sample course',drop_big:'Import a course',drop_hint:'Drop a file here or tap to choose one',
 t_video:'Video',t_audio:'Audio',t_pdf:'PDF',t_image:'Image',t_text:'Text',
 h_subjects:'Subjects',h_recent:'Latest courses',empty_home:'Your library is empty. Import a course to create your first study sheet.',
 n_courses:'{n} courses',all_subjects:'All subjects',search:'Search courses',no_courses:'No courses here yet.',
 imp_title:'Import a course',s1:'Import',s2:'Analyse',s3:'Transform',s4:'Revise',s5:'Test yourself',
 f_subject:'Subject',f_newsubj:'New subject…',f_subjname:'Subject name',f_title:'Course title',f_lang:'Course language',f_auto:'Detect automatically',
 file_pick:'Choose a file',file_hint:'Video, audio, PDF, image or text · {max} maximum',change_file:'Change file',
 or_paste:'Or paste the course text',paste_ph:'Paste the course text here…',
 d_format:'Format',d_size:'Size',d_duration:'Length',d_pages:'Pages',d_lang:'Language',
 tr_title:'Course text with timestamps',tr_help:'The text of an audio or video goes here: open a .srt, .vtt or .txt file, or paste lines like “12:40 text of the passage”. Without timestamps, lines are spread over the length.',tr_open:'Open a subtitle file',tr_ph:'0:00 Course introduction…\n2:15 First chapter…',
 img_help:'The text in the image is read automatically. If automatic reading fails, type or paste the text here.',
 create:'Create course',creating:'Creating your course',
 p_import:'File saved',p_analyse:'Content analysed',p_transform:'Course text ready',p_revise:'Study sheet ready',p_eval:'Quiz ready',
 p_import_r:'Saving the file',p_analyse_r:'Analysing the content',p_transform_r:'Reading the text',p_revise_r:'Creating the study sheet (up to a minute)',p_eval_r:'Creating the quiz',
 err_big:'File too large: {max} maximum.',err_text:'The course text is missing. Add it above.',err_file:'Add a file or paste some text.',err_subj:'Give the subject a name.',err_type:'This format is not supported. Choose a video, audio, PDF, image or text file.',err_pdf:'The PDF could not be read here. Paste its text in the box above.',err_ocr:'The text in the image could not be read. Type or paste it in the box above.',err_gen:'The study sheet could not be created.',err_generic:'Something went wrong: {m}',
 compressed:'Image reduced: {a} → {b}',
 back:'My courses',tab_text:'Text',tab_sheet:'Sheet',tab_audio:'Audio',tab_quiz:'Quiz',
 pack:'Light pack',regen:'Redo the sheet',del:'Delete',del_q:'Delete this course and its results?',cancel:'Cancel',confirm:'Delete',
 no_media:'The original file is not kept. The text stays linked to the timestamps: tap a passage to mark it.',
 approx:'Estimated timestamps: the text had none.',
 sheet_none:'No study sheet for this course yet.',make_sheet:'Create the sheet',
 eng_ai:'Sheet and quiz created with Claude.',eng_local:'Sheet and quiz created with the simple method (no AI). Turn on AI in your profile for better results.',
 sheet_empty:'This text is too short for a study sheet.',
 audio_title:'Listen to the sheet',audio_play:'Listen',audio_pause:'Pause',audio_resume:'Resume',audio_stop:'Stop',audio_speed:'Speed',audio_point:'Point {i} of {n}',audio_ready:'Ready to play',
 no_voice:'No {lang} voice found on this device. The sheet text is still readable.',no_tts:'Reading aloud is not available in this browser.',
 q_none:'No quiz for this course yet.',q_count:'{n} questions',q_best:'Best score: {s}',q_start:'Start the quiz',q_n:'Question {i} of {n}',q_next:'Next',q_finish:'See the result',
 q_res:'Result',q_perfect:'Perfect score. Well done!',q_good:'Almost ready. Review the passages below, then retake the quiz.',q_low:'Not ready yet. Review the sheet and the video, then retake the quiz.',
 q_ok:'Correct',q_bad:'Incorrect',q_yours:'Your answer: {a}',q_right:'Correct answer: {a}',q_review:'Review in the course ({r})',q_retry:'Retake the quiz',q_wrongs:'Retry the missed questions',q_last:'Last score: {s}',
 ql_title:'Quiz',ql_empty:'No quiz yet. Import a course to create one.',q_open:'Open',
 pack_busy:'Preparing the pack…',pack_done:'Pack ready: {a} → {b} (−{p}%). It opens without internet.',pack_done0:'Pack ready ({b}). It opens without internet.',pack_no:'Downloads are not available here.',pack_declined:'Download cancelled.',
 pk_sheet:'Sheet',pk_quiz:'Quiz',pk_text:'Text',pk_listen:'Listen to the sheet',pk_stop:'Stop',pk_start:'Start',pk_next:'Next',pk_result:'Result',pk_review:'To review',pk_retry:'Retry',pk_q:'Question {i} of {n}',pk_ok:'Correct',pk_bad:'Wrong',pk_right:'Correct answer',
 pr_title:'Profile',pr_lang:'Interface language',pr_theme:'Appearance',th_auto:'Auto',th_light:'Light',th_dark:'Dark',pr_size:'Text size',pr_ai:'Create sheets and quizzes with Claude',pr_ai_help:'When off, a simple method without AI is used.',pr_rate:'Voice speed',pr_stats:'My activity',pr_privacy:'Your courses are saved in your account. Nobody else can see them.',pr_wipe:'Erase all my data',pr_wipe_q:'Erase all courses, subjects and results in your account?',wiped:'Data erased.',
 st_courses:'Courses',st_quizzes:'Quizzes taken',st_subjects:'Subjects',
 created:'Course created.',not_found:'This course could not be found.',page:'page',image:'image',
 ai_off:'AI is not available: the sheet was created with the simple method.',
 sample_title:'Networks: the OSI model',sample_subj:'Computer science',
 auth_login:'Log in',auth_register:'Create an account',auth_name:'Name',auth_email:'Email',auth_pass:'Password (8 characters minimum)',auth_to_reg:'No account? Create one',auth_to_login:'Already have an account? Log in',auth_logout:'Log out',auth_sub:'Find your courses, sheets and quizzes on all your devices.',
 err_auth_bad:'Wrong email or password.',err_auth_taken:'This email is already used.',err_auth_input:'Check the name, the email and the password (8 characters minimum).',err_rate:'Too many attempts. Try again in a few minutes.',err_net:'The server is not answering. Check that it is running.',err_upload:'The file could not be uploaded. The course text is saved.',err_server:'Server error. Try again.',
 pr_account:'Account',ai_missing:'No Claude key is set on the server: the simple method is used.',
 tab_video:'Video',vid_making:'Creating the explanatory video…',vid_play:'Play',vid_pause:'Pause',vid_resume:'Resume',vid_replay:'Replay',vid_prev:'Previous scene',vid_next:'Next scene',vid_full:'Full screen',vid_redo:'Redo the video',
 vid_intro:'In this video we will look at: {title}.',vid_terms:'The key ideas are: {terms}.',vid_recap:'To remember',vid_outro:'That is the essence of the course. Review the passages linked to each scene, then take the quiz to check that you are ready for the assignment.',
 vid_ai:'Video script written with Claude from the course.',vid_local:'Video created automatically from the sheet (simple method). With a Claude key the explanations are much better.',vid_scene:'Scene {i} of {n}',vid_silent:'Voice is not available in this browser: the video plays with subtitles.',
 q_ready:'You look ready for the assignment. Well done!'
},
ar:{
 slogan:'درس واحد. كل الصيغ. لكل طالب.',
 sub:'ضع فيديو أو ملفًا صوتيًا أو PDF أو صورة أو نصًا. تحصل على النص مع الدقائق وبطاقة مراجعة وصوت واختبار، حتى مع إنترنت بطيء.',
 nav_home:'الرئيسية',nav_courses:'دروسي',nav_quiz:'الاختبار',nav_profile:'الملف الشخصي',
 import_btn:'استيراد درس',try_sample:'جرّب درسًا تجريبيًا',drop_big:'استيراد درس',drop_hint:'أفلت ملفًا هنا أو المس لاختياره',
 t_video:'فيديو',t_audio:'صوت',t_pdf:'PDF',t_image:'صورة',t_text:'نص',
 h_subjects:'المواد',h_recent:'آخر الدروس',empty_home:'مكتبتك فارغة. استورد درسًا لإنشاء أول بطاقة مراجعة.',
 n_courses:'{n} دروس',all_subjects:'كل المواد',search:'ابحث عن درس',no_courses:'لا توجد دروس هنا حاليًا.',
 imp_title:'استيراد درس',s1:'استيراد',s2:'تحليل',s3:'تحويل',s4:'مراجعة',s5:'اختبار',
 f_subject:'المادة',f_newsubj:'مادة جديدة…',f_subjname:'اسم المادة',f_title:'عنوان الدرس',f_lang:'لغة الدرس',f_auto:'كشف تلقائي',
 file_pick:'اختر ملفًا',file_hint:'فيديو أو صوت أو PDF أو صورة أو نص · الحد الأقصى {max}',change_file:'تغيير الملف',
 or_paste:'أو الصق نص الدرس',paste_ph:'الصق نص الدرس هنا…',
 d_format:'الصيغة',d_size:'الحجم',d_duration:'المدة',d_pages:'الصفحات',d_lang:'اللغة',
 tr_title:'نص الدرس مع الدقائق',tr_help:'يُضاف هنا نص الصوت أو الفيديو: افتح ملف .srt أو .vtt أو .txt، أو الصق أسطرًا مثل «12:40 نص المقطع». بدون دقائق تُوزَّع الأسطر على مدة الملف.',tr_open:'فتح ملف ترجمة',tr_ph:'0:00 مقدمة الدرس…\n2:15 الفصل الأول…',
 img_help:'تتم قراءة نص الصورة تلقائيًا. إذا فشلت القراءة التلقائية فاكتب النص أو الصقه هنا.',
 create:'إنشاء الدرس',creating:'جارٍ إنشاء الدرس',
 p_import:'تم حفظ الملف',p_analyse:'تم تحليل المحتوى',p_transform:'نص الدرس جاهز',p_revise:'بطاقة المراجعة جاهزة',p_eval:'الاختبار جاهز',
 p_import_r:'حفظ الملف',p_analyse_r:'تحليل المحتوى',p_transform_r:'قراءة النص',p_revise_r:'إنشاء بطاقة المراجعة (حتى دقيقة)',p_eval_r:'إنشاء الاختبار',
 err_big:'الملف كبير جدًا: الحد الأقصى {max}.',err_text:'نص الدرس ناقص. أضفه أعلاه.',err_file:'أضف ملفًا أو الصق نصًا.',err_subj:'أعطِ المادة اسمًا.',err_type:'هذه الصيغة غير مدعومة. اختر فيديو أو صوتًا أو PDF أو صورة أو نصًا.',err_pdf:'تعذّرت قراءة ملف PDF هنا. الصق نصه في الخانة أعلاه.',err_ocr:'تعذّرت قراءة نص الصورة. اكتبه أو الصقه في الخانة أعلاه.',err_gen:'تعذّر إنشاء البطاقة.',err_generic:'حدث خطأ: {m}',
 compressed:'تم تخفيف الصورة: {a} ← {b}',
 back:'دروسي',tab_text:'النص',tab_sheet:'البطاقة',tab_audio:'الصوت',tab_quiz:'الاختبار',
 pack:'الحزمة الخفيفة',regen:'إعادة البطاقة',del:'حذف',del_q:'حذف هذا الدرس ونتائجه؟',cancel:'إلغاء',confirm:'حذف',
 no_media:'لا يتم الاحتفاظ بالملف الأصلي. يبقى النص مرتبطًا بالدقائق: المس مقطعًا لتحديده.',
 approx:'دقائق تقديرية: النص لم يكن يحتوي على توقيت.',
 sheet_none:'لا توجد بطاقة لهذا الدرس بعد.',make_sheet:'إنشاء البطاقة',
 eng_ai:'تم إنشاء البطاقة والاختبار بواسطة Claude.',eng_local:'تم إنشاء البطاقة والاختبار بالطريقة البسيطة (بدون ذكاء اصطناعي). فعّل الذكاء الاصطناعي في الملف الشخصي لنتائج أفضل.',
 sheet_empty:'هذا النص قصير جدًا لإنشاء بطاقة.',
 audio_title:'استمع إلى البطاقة',audio_play:'استمع',audio_pause:'إيقاف مؤقت',audio_resume:'متابعة',audio_stop:'إيقاف',audio_speed:'السرعة',audio_point:'النقطة {i} من {n}',audio_ready:'جاهز للقراءة',
 no_voice:'لا يوجد صوت {lang} على هذا الجهاز. يبقى نص البطاقة مقروءًا.',no_tts:'القراءة بصوت عالٍ غير متاحة في هذا المتصفح.',
 q_none:'لا يوجد اختبار لهذا الدرس بعد.',q_count:'{n} أسئلة',q_best:'أفضل نتيجة: {s}',q_start:'ابدأ الاختبار',q_n:'السؤال {i} من {n}',q_next:'التالي',q_finish:'عرض النتيجة',
 q_res:'النتيجة',q_perfect:'بلا أخطاء. أحسنت!',q_good:'قريب من الجاهزية. راجع المقاطع أدناه ثم أعد الاختبار.',q_low:'لست جاهزًا بعد. راجع البطاقة والفيديو ثم أعد الاختبار.',
 q_ok:'إجابة صحيحة',q_bad:'إجابة خاطئة',q_yours:'إجابتك: {a}',q_right:'الإجابة الصحيحة: {a}',q_review:'راجع في الدرس ({r})',q_retry:'إعادة الاختبار',q_wrongs:'إعادة الأسئلة الخاطئة',q_last:'آخر نتيجة: {s}',
 ql_title:'الاختبار',ql_empty:'لا يوجد اختبار بعد. استورد درسًا لإنشاء واحد.',q_open:'فتح',
 pack_busy:'جارٍ تحضير الحزمة…',pack_done:'الحزمة جاهزة: {a} ← {b} (−{p}%). تعمل بدون إنترنت.',pack_done0:'الحزمة جاهزة ({b}). تعمل بدون إنترنت.',pack_no:'التنزيل غير متاح هنا.',pack_declined:'تم إلغاء التنزيل.',
 pk_sheet:'البطاقة',pk_quiz:'الاختبار',pk_text:'النص',pk_listen:'استمع إلى البطاقة',pk_stop:'إيقاف',pk_start:'ابدأ',pk_next:'التالي',pk_result:'النتيجة',pk_review:'للمراجعة',pk_retry:'إعادة',pk_q:'السؤال {i} من {n}',pk_ok:'صحيح',pk_bad:'خطأ',pk_right:'الإجابة الصحيحة',
 pr_title:'الملف الشخصي',pr_lang:'لغة الواجهة',pr_theme:'المظهر',th_auto:'تلقائي',th_light:'فاتح',th_dark:'داكن',pr_size:'حجم النص',pr_ai:'إنشاء البطاقات والاختبارات بواسطة Claude',pr_ai_help:'عند الإيقاف تُستخدم طريقة بسيطة بدون ذكاء اصطناعي.',pr_rate:'سرعة الصوت',pr_stats:'نشاطي',pr_privacy:'تُحفظ دروسك في حسابك. لا أحد غيرك يراها.',pr_wipe:'مسح كل بياناتي',pr_wipe_q:'مسح كل الدروس والمواد والنتائج من حسابك؟',wiped:'تم مسح البيانات.',
 st_courses:'الدروس',st_quizzes:'الاختبارات المنجزة',st_subjects:'المواد',
 created:'تم إنشاء الدرس.',not_found:'تعذّر العثور على هذا الدرس.',page:'صفحة',image:'صورة',
 ai_off:'الذكاء الاصطناعي غير متاح: تم إنشاء البطاقة بالطريقة البسيطة.',
 sample_title:'الشبكات: نموذج OSI',sample_subj:'الإعلامية',
 auth_login:'تسجيل الدخول',auth_register:'إنشاء حساب',auth_name:'الاسم',auth_email:'البريد الإلكتروني',auth_pass:'كلمة المرور (8 أحرف على الأقل)',auth_to_reg:'ليس لديك حساب؟ أنشئ واحدًا',auth_to_login:'لديك حساب؟ سجّل الدخول',auth_logout:'تسجيل الخروج',auth_sub:'اعثر على دروسك وبطاقاتك واختباراتك على كل أجهزتك.',
 err_auth_bad:'البريد الإلكتروني أو كلمة المرور غير صحيحة.',err_auth_taken:'هذا البريد الإلكتروني مستخدم بالفعل.',err_auth_input:'تحقق من الاسم والبريد الإلكتروني وكلمة المرور (8 أحرف على الأقل).',err_rate:'محاولات كثيرة. أعد المحاولة بعد دقائق.',err_net:'الخادم لا يستجيب. تأكد من تشغيله.',err_upload:'تعذّر رفع الملف. تم حفظ نص الدرس.',err_server:'خطأ في الخادم. أعد المحاولة.',
 pr_account:'الحساب',ai_missing:'لا يوجد مفتاح Claude على الخادم: تُستخدم الطريقة البسيطة.',
 tab_video:'الفيديو',vid_making:'جارٍ إنشاء الفيديو التوضيحي…',vid_play:'تشغيل',vid_pause:'إيقاف مؤقت',vid_resume:'متابعة',vid_replay:'إعادة التشغيل',vid_prev:'المشهد السابق',vid_next:'المشهد التالي',vid_full:'ملء الشاشة',vid_redo:'إعادة الفيديو',
 vid_intro:'في هذا الفيديو سنتعرف على: {title}.',vid_terms:'أهم الأفكار هي: {terms}.',vid_recap:'للتذكر',vid_outro:'هذا هو جوهر الدرس. راجع المقاطع المرتبطة بكل مشهد، ثم أجرِ الاختبار للتأكد من أنك جاهز للواجب.',
 vid_ai:'نص الفيديو كُتب بواسطة Claude من الدرس.',vid_local:'تم إنشاء الفيديو تلقائيًا من البطاقة (طريقة بسيطة). مع مفتاح Claude تكون الشروحات أفضل بكثير.',vid_scene:'المشهد {i} من {n}',vid_silent:'الصوت غير متاح في هذا المتصفح: يُعرض الفيديو مع ترجمة نصية.',
 q_ready:'يبدو أنك جاهز للواجب. أحسنت!'
}};
const MAX_BYTES=150*1024*1024;
const SAMPLE=`0:00 Un réseau informatique relie plusieurs machines pour qu'elles échangent des données. Pour que des équipements de marques différentes se comprennent, on utilise des règles communes appelées protocoles.
1:10 Le modèle OSI découpe la communication en sept couches. Chaque couche a un rôle précis et ne parle qu'aux couches voisines, ce qui rend le réseau plus simple à concevoir et à dépanner.
2:35 La couche physique transporte les bits sur le support : câble, fibre optique ou ondes radio. La couche liaison de données organise ces bits en trames et gère les adresses MAC entre deux machines voisines.
4:05 La couche réseau choisit le chemin des paquets entre des réseaux différents. Le protocole IP donne une adresse à chaque machine et les routeurs utilisent ces adresses pour acheminer les paquets.
5:40 La couche transport assure la communication entre deux applications. Le protocole TCP garantit que les données arrivent complètes et dans l'ordre, alors que le protocole UDP est plus rapide mais ne garantit rien.
7:20 Les trois dernières couches sont la session, la présentation et l'application. L'application fournit les services que l'utilisateur voit, comme le web avec HTTP ou le courrier électronique avec SMTP.
8:45 En pratique, le modèle TCP/IP à quatre couches est le plus utilisé sur Internet. Le modèle OSI reste surtout un outil pédagogique pour comprendre le rôle de chaque couche.`;

/* ---------- state & storage ---------- */
const S={user:null,aiAvailable:false,courses:[],subjects:[],settings:{lang:'fr',theme:'auto',size:100,ai:true,rate:1},filter:'',query:'',draft:null,cur:null,quiz:null,busy:false};
const mem={ls:{}};
const t=(k,v)=>{let s=(D[S.settings.lang]||D.fr)[k]??D.fr[k]??k;if(v)for(const x in v)s=s.replace('{'+x+'}',v[x]);return s};
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return mem.ls[k]??null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){mem.ls[k]=v}}
/* every call to the server goes through here (cookie session, JSON errors) */
async function api(path,opt={}){
  const o={method:opt.method||'GET',credentials:'same-origin',headers:{...(opt.headers||{})}};
  if(opt.json!==undefined){o.headers['content-type']='application/json';o.body=JSON.stringify(opt.json)}
  else if(opt.body!==undefined)o.body=opt.body;
  let r;
  try{r=await fetch('/api'+path,o)}catch(e){const er=new Error(t('err_net'));er.code='network';throw er}
  let data=null;
  if((r.headers.get('content-type')||'').includes('json'))data=await r.json().catch(()=>null);
  if(r.status===401&&S.user&&!opt.noAuthRedirect){S.user=null;S.courses=[];S.subjects=[];showAuth('login')}
  if(!r.ok){const er=new Error((data&&data.error)||'http_'+r.status);er.code=(data&&data.error)||'http';er.status=r.status;throw er}
  return data;
}
const FALLBACK_TYPE={video:'video/mp4',audio:'audio/mpeg',pdf:'application/pdf',image:'image/jpeg'};
const store={
  put(n,o){
    if(n==='subjects')return api('/subjects/'+o.id,{method:'PUT',json:o});
    if(n==='courses')return api('/courses/'+o.id,{method:'PUT',json:o});
    if(n==='blobs'){
      const ok=o.blob.type&&/^(video|audio)\/|^image\/(jpeg|png|webp|gif|bmp)$|^application\/pdf$/.test(o.blob.type);
      return api('/courses/'+o.id+'/file',{method:'PUT',body:o.blob,headers:{'content-type':ok?o.blob.type:(FALLBACK_TYPE[o.kind]||'application/octet-stream')}});
    }
    return Promise.resolve();
  },
  del(n,id){return n==='courses'?api('/courses/'+id,{method:'DELETE'}):Promise.resolve()},
  clear(){return api('/data',{method:'DELETE'})}
};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const COLORS=['#2F6F9F','#8A5CB8','#C0602E','#2E8B57','#B0426A','#8C7A1B'];

/* ---------- icons ---------- */
const IC={
 home:'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
 books:'<path d="M4 4h5v16H4z"/><path d="M11 4h5v16h-5z"/><path d="M18 6l3 1-4 13-3-1"/>',
 quiz:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
 upload:'<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
 play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
 pause:'<path d="M8 4v16M16 4v16" stroke-width="3.2"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor"/>',
 video:'<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
 audio:'<path d="M4 9v6M8 6v12M12 3v18M16 7v10M20 10v4"/>',
 pdf:'<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M9 14h6M9 17h6"/>',
 image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/>',
 text:'<path d="M5 5h14M5 10h14M5 15h9"/>',
 download:'<path d="M12 4v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/>',
 trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 back:'<path d="M15 5l-7 7 7 7"/>',
 refresh:'<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 4v7h-7"/>',
 check:'<path d="M5 12l5 5 9-10"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>'
};
const ico=n=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;
const typeIco={video:'video',audio:'audio',pdf:'pdf',image:'image',text:'text'};
const BRAND=`<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="8" fill="#0B1316" stroke="#FFD54A" stroke-width="1.5"/><rect x="7" y="19" width="4" height="8" rx="1" fill="#FFD54A"/><rect x="13" y="12" width="4" height="15" rx="1" fill="#FFD54A"/><rect x="19" y="15" width="4" height="12" rx="1" fill="#FFD54A"/><rect x="25" y="8" width="3" height="19" rx="1" fill="#FFD54A" opacity=".5"/></svg>`;

/* ---------- helpers ---------- */
const isAV=c=>c.kind==='video'||c.kind==='audio';
function refLabel(c,sg){if(!sg)return '';if(isAV(c))return fmtTime(sg.t);if(c.kind==='pdf')return t('page')+' '+sg.p;if(c.kind==='image')return t('image');return '§ '+sg.p}
const subjectOf=id=>S.subjects.find(s=>s.id===id);
const bestScore=c=>{const r=c.results||[];if(!r.length)return null;return Math.max(...r.map(x=>x.score/x.total))};
const pct=x=>Math.round(x*100)+' %';
function toast(msg,ms=3600){const el=$('#toast');el.innerHTML='<span></span>';el.firstChild.textContent=msg;clearTimeout(toast.h);toast.h=setTimeout(()=>{el.innerHTML=''},ms)}
function ask(msg,ok){return new Promise(res=>{const o=document.createElement('div');o.className='ovl';o.innerHTML=`<div class="dlg" role="alertdialog" aria-modal="true"><p>${esc(msg)}</p><div class="row"><button class="btn ghost" data-v="0">${esc(t('cancel'))}</button><button class="btn danger" data-v="1">${esc(ok)}</button></div></div>`;o.addEventListener('click',e=>{const b=e.target.closest('button');if(b){o.remove();res(b.dataset.v==='1')}else if(e.target===o){o.remove();res(false)}});document.body.appendChild(o);$('button[data-v="0"]',o).focus()})}
function applySettings(){
  const r=document.documentElement,L=S.settings.lang;
  r.lang=L;r.dir=L==='ar'?'rtl':'ltr';
  if(S.settings.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',S.settings.theme);
  r.style.fontSize=S.settings.size+'%';
}
function saveSettings(){lsSet('ssm.settings',JSON.stringify(S.settings));if(S.user)api('/me/settings',{method:'PUT',json:S.settings}).catch(()=>{})}
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- shell & routing ---------- */
const NAV=[['home','home','nav_home'],['courses','books','nav_courses'],['quiz','quiz','nav_quiz'],['profile','user','nav_profile']];
function renderShell(){
  $('#app').innerHTML=`<div class="shell"><aside class="side"><div class="side-inner"><a class="brand" href="#home">${BRAND}<span>SMART<br>STUDY MEDIA</span></a><nav class="nav" aria-label="Navigation">${NAV.map(([h,i,k])=>`<a class="nl" href="#${h}" data-nav="${h}">${ico(i)}<span>${esc(t(k))}</span></a>`).join('')}</nav><a class="btn hl" href="#import">${ico('upload')}${esc(t('import_btn'))}</a><div class="userbox"><b>${esc(S.user?S.user.name:'')}</b><button class="btn ghost sm" data-act="logout">${esc(t('auth_logout'))}</button></div></div></aside><main id="main" tabindex="-1"></main><nav class="bottom" aria-label="Navigation">${NAV.map(([h,i,k])=>`<a href="#${h}" data-nav="${h}">${ico(i)}<span>${esc(t(k))}</span></a>`).join('')}</nav></div>`;
}
function setNav(h){const cur=h.startsWith('course-')?'courses':(h==='import'?'home':h);$$('[data-nav]').forEach(a=>{if(a.dataset.nav===cur)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
function mount(html){const m=$('#main');m.innerHTML=`<div class="page">${html}</div>`;window.scrollTo(0,0)}
function leaveCourse(){
  stopSpeech();stopVideo();VID.i=0;VID.ended=false;
  if(S.cur){if(S.cur.url)URL.revokeObjectURL(S.cur.url);if(S.cur.pdf){try{S.cur.pdf.destroy()}catch(e){}}S.cur=null}
  S.quiz=null;
}
function route(){
  if(!S.user)return;
  const h=location.hash.slice(1)||'home';
  leaveCourse();
  setNav(h);
  if(h.startsWith('course-'))return showCourse(h.slice(7));
  const f={courses:viewCourses,quiz:viewQuizList,profile:viewProfile,import:viewImport}[h];
  (f||viewHome)();
}
function go(h){if(location.hash==='#'+h)route();else location.hash=h}

/* ---------- views: home / courses / quiz list / profile ---------- */
function courseRow(c){
  const sj=subjectOf(c.subjectId),b=bestScore(c);
  return `<a class="crow" href="#course-${c.id}"><span class="t">${ico(typeIco[c.kind])}</span><span class="b"><b>${esc(c.title)}</b><small>${sj?`<span class="dot" style="--c:${sj.color}"></span>${esc(sj.name)} · `:''}${esc(t('t_'+c.kind))}${isAV(c)&&c.duration?' · '+fmtTime(c.duration):''}${c.kind==='pdf'?' · '+c.pages+' p.':''}</small></span>${c.fiche&&c.fiche.points.length?`<span class="tag">${esc(t('tab_sheet'))}</span>`:''}${b!=null?`<span class="tag ok">${pct(b)}</span>`:''}</a>`;
}
function viewHome(){
  const recent=[...S.courses].sort((a,b)=>b.created-a.created).slice(0,5);
  const counts=id=>S.courses.filter(c=>c.subjectId===id).length;
  mount(`<section class="hero"><div><h1>${esc(t('slogan'))}</h1><p class="sub">${esc(t('sub'))}</p></div>
  <div class="drop" id="homedrop" role="button" tabindex="0" aria-label="${esc(t('import_btn'))}">${ico('upload').replace('class="ico"','class="ico" style="width:2.2rem;height:2.2rem"')}<span class="big">${esc(t('drop_big'))}</span><span class="muted">${esc(t('drop_hint'))}</span><span class="chips">${['video','audio','pdf','image','text'].map(k=>`<span class="chip">${ico(typeIco[k])}${esc(t('t_'+k))}</span>`).join('')}</span></div></section>
  <div class="row"><button class="btn ghost sm" data-act="sample">${esc(t('try_sample'))}</button></div>
  ${S.subjects.length?`<section class="sect"><h2>${esc(t('h_subjects'))}</h2><div class="grid">${S.subjects.map(s=>`<a class="subj" style="--c:${s.color}" href="#courses" data-act="filter" data-id="${s.id}"><b>${esc(s.name)}</b><span class="muted">${esc(t('n_courses',{n:counts(s.id)}))}</span></a>`).join('')}</div></section>`:''}
  <section class="sect"><h2>${esc(t('h_recent'))}</h2>${recent.length?`<div class="list">${recent.map(courseRow).join('')}</div>`:`<div class="empty">${esc(t('empty_home'))}</div>`}</section>`);
  const d=$('#homedrop');
  const open=()=>go('import');
  d.addEventListener('click',open);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
  ['dragenter','dragover'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.add('over')}));
  ['dragleave','drop'].forEach(ev=>d.addEventListener(ev,e=>{e.preventDefault();d.classList.remove('over')}));
  d.addEventListener('drop',e=>{const f=e.dataTransfer?.files?.[0];if(f){S.draft=newDraft();location.hash='import';setTimeout(()=>onFile(f),0)}});
}
function viewCourses(){
  const q=S.query.toLowerCase();
  const list=S.courses.filter(c=>(!S.filter||c.subjectId===S.filter)&&(!q||c.title.toLowerCase().includes(q))).sort((a,b)=>b.created-a.created);
  mount(`<h1>${esc(t('nav_courses'))}</h1><div class="bar" style="margin-top:1rem"><input type="text" id="q" placeholder="${esc(t('search'))}" value="${esc(S.query)}" aria-label="${esc(t('search'))}"><select id="sf" aria-label="${esc(t('f_subject'))}"><option value="">${esc(t('all_subjects'))}</option>${S.subjects.map(s=>`<option value="${s.id}"${s.id===S.filter?' selected':''}>${esc(s.name)}</option>`).join('')}</select><a class="btn" href="#import">${ico('upload')}${esc(t('import_btn'))}</a></div><div class="list" id="clist">${list.length?list.map(courseRow).join(''):`<div class="empty">${esc(t('no_courses'))}</div>`}</div>`);
  $('#q').addEventListener('input',e=>{S.query=e.target.value;const qq=S.query.toLowerCase();const l=S.courses.filter(c=>(!S.filter||c.subjectId===S.filter)&&(!qq||c.title.toLowerCase().includes(qq))).sort((a,b)=>b.created-a.created);$('#clist').innerHTML=l.length?l.map(courseRow).join(''):`<div class="empty">${esc(t('no_courses'))}</div>`});
  $('#sf').addEventListener('change',e=>{S.filter=e.target.value;viewCourses()});
}
function viewQuizList(){
  const list=S.courses.filter(c=>c.quiz&&c.quiz.length);
  mount(`<h1>${esc(t('ql_title'))}</h1><div class="list" style="margin-top:1.2rem">${list.length?list.map(c=>{const sj=subjectOf(c.subjectId),b=bestScore(c);return `<a class="crow" href="#course-${c.id}" data-act="openquiz" data-id="${c.id}"><span class="t">${ico('quiz')}</span><span class="b"><b>${esc(c.title)}</b><small>${sj?`<span class="dot" style="--c:${sj.color}"></span>${esc(sj.name)} · `:''}${esc(t('q_count',{n:c.quiz.length}))}</small></span>${b!=null?`<span class="tag ok">${pct(b)}</span>`:''}<span class="btn sm">${esc(t('q_open'))}</span></a>`}).join(''):`<div class="empty">${esc(t('ql_empty'))}</div>`}</div>`);
}
function viewProfile(){
  const st=S.settings,quizzes=S.courses.reduce((a,c)=>a+(c.results||[]).length,0);
  const seg=(key,opts)=>`<div class="seg-ctl" role="group">${opts.map(([v,l])=>`<button data-act="set" data-key="${key}" data-val="${v}" aria-pressed="${String(st[key])===String(v)}">${esc(l)}</button>`).join('')}</div>`;
  mount(`<h1>${esc(t('pr_title'))}</h1><div class="form" style="margin-top:1.4rem">
   <div class="card"><div class="row" style="justify-content:space-between"><span><b>${esc(t('pr_account'))}</b><br><span class="note">${esc(S.user.name)} · ${esc(S.user.email)}</span></span><button class="btn ghost sm" data-act="logout">${esc(t('auth_logout'))}</button></div></div>
   <div class="card"><div class="row" style="justify-content:space-between"><b>${esc(t('pr_lang'))}</b>${seg('lang',[['fr','Français'],['ar','العربية'],['en','English']])}</div></div>
   <div class="card"><div class="row" style="justify-content:space-between"><b>${esc(t('pr_theme'))}</b>${seg('theme',[['auto',t('th_auto')],['light',t('th_light')],['dark',t('th_dark')]])}</div></div>
   <div class="card"><div class="row" style="justify-content:space-between"><b>${esc(t('pr_size'))}</b>${seg('size',[[100,'A'],[115,'A+'],[130,'A++']])}</div></div>
   <div class="card"><label class="row" style="justify-content:space-between;gap:1rem"><span><b>${esc(t('pr_ai'))}</b><br><span class="note">${esc(S.aiAvailable?t('pr_ai_help'):t('ai_missing'))}</span></span><input type="checkbox" id="aiToggle" style="width:1.4rem;height:1.4rem" ${st.ai?'checked':''} ${S.aiAvailable?'':'disabled'}></label></div>
   <div class="card"><label class="row" style="justify-content:space-between"><b>${esc(t('pr_rate'))}</b><select id="rateSel" style="max-width:140px">${[.8,1,1.2,1.4].map(r=>`<option value="${r}"${st.rate===r?' selected':''}>${r}×</option>`).join('')}</select></label></div>
   <div class="card"><b>${esc(t('pr_stats'))}</b><div class="info" style="margin-top:.7rem"><div><small>${esc(t('st_courses'))}</small><b>${S.courses.length}</b></div><div><small>${esc(t('st_subjects'))}</small><b>${S.subjects.length}</b></div><div><small>${esc(t('st_quizzes'))}</small><b>${quizzes}</b></div></div></div>
   <p class="note">${esc(t('pr_privacy'))}</p>
   <div><button class="btn ghost danger" data-act="wipe">${ico('trash')}${esc(t('pr_wipe'))}</button></div></div>`);
  $('#aiToggle').addEventListener('change',e=>{S.settings.ai=e.target.checked;saveSettings()});
  $('#rateSel').addEventListener('change',e=>{S.settings.rate=+e.target.value;saveSettings()});
}

/* ---------- import ---------- */
function newDraft(){return {kind:null,file:null,size:0,duration:0,pages:0,title:'',subjectId:S.subjects[0]?.id||'__new',newSubject:'',lang:'auto',text:'',transcript:'',detected:null}}
function kindOf(f){const n=(f.name||'').toLowerCase(),m=f.type||'';if(m.startsWith('video/')||/\.(mp4|webm|mov|mkv|m4v)$/.test(n))return 'video';if(m.startsWith('audio/')||/\.(mp3|wav|m4a|ogg|opus|aac|flac)$/.test(n))return 'audio';if(m==='application/pdf'||n.endsWith('.pdf'))return 'pdf';if(m.startsWith('image/')||/\.(png|jpe?g|webp|gif|bmp)$/.test(n))return 'image';if(m.startsWith('text/')||/\.(txt|md)$/.test(n))return 'text';return null}
function stepsHtml(cur){return `<ol class="steps" aria-label="${esc(t('imp_title'))}">${['s1','s2','s3','s4','s5'].map((k,i)=>`<li class="${i<cur?'done':i===cur?'cur':''}"${i===cur?' aria-current="step"':''}>${esc(t(k))}</li>`).join('')}</ol>`}
function viewImport(){
  if(!S.draft)S.draft=newDraft();
  const d=S.draft;
  const detected=d.kind?`<div class="info" id="detinfo"><div><small>${esc(t('d_format'))}</small>${esc(t('t_'+d.kind))}</div>${d.file?`<div><small>${esc(t('d_size'))}</small>${esc(fmtSize(d.size,S.settings.lang))}</div>`:''}${isAV(d)&&d.duration?`<div><small>${esc(t('d_duration'))}</small>${fmtTime(d.duration)}</div>`:''}${d.kind==='pdf'&&d.pages?`<div><small>${esc(t('d_pages'))}</small>${d.pages}</div>`:''}${d.detected?`<div><small>${esc(t('d_lang'))}</small>${esc(LANGS[d.detected].name)}</div>`:''}</div>`:'';
  mount(`<h1>${esc(t('imp_title'))}</h1><div style="margin-top:1rem">${stepsHtml(d.kind?1:0)}</div>
  <div class="form" id="impform">
   <div class="two"><label class="f">${esc(t('f_subject'))}<select id="isub">${S.subjects.map(s=>`<option value="${s.id}"${d.subjectId===s.id?' selected':''}>${esc(s.name)}</option>`).join('')}<option value="__new"${d.subjectId==='__new'?' selected':''}>${esc(t('f_newsubj'))}</option></select></label>
   <label class="f" id="newsubjwrap"${d.subjectId==='__new'?'':' hidden'}>${esc(t('f_subjname'))}<input type="text" id="inewsub" value="${esc(d.newSubject)}"></label></div>
   <label class="f">${esc(t('f_title'))}<input type="text" id="ititle" value="${esc(d.title)}"></label>
   <div><label class="filebox" id="fbox" for="ifile">${ico('upload')}<span><b>${esc(d.file?d.file.name:t('file_pick'))}</b><br><span class="note">${esc(d.file?t('change_file'):t('file_hint',{max:fmtSize(MAX_BYTES,S.settings.lang)}))}</span></span></label><input type="file" id="ifile" class="sr" accept="video/*,audio/*,application/pdf,image/*,.txt,.md,.srt,.vtt"></div>
   ${detected}
   ${d.kind&&isAV(d)?`<div class="f"><b>${esc(t('tr_title'))}</b><p class="note">${esc(t('tr_help'))}</p><div><label class="btn ghost sm" for="itrfile">${esc(t('tr_open'))}</label><input type="file" id="itrfile" class="sr" accept=".srt,.vtt,.txt,text/*"></div><textarea id="itr" placeholder="${esc(t('tr_ph'))}">${esc(d.transcript)}</textarea></div>`:''}
   ${d.kind==='image'?`<div class="f"><p class="note">${esc(t('img_help'))}</p><textarea id="itext" placeholder="${esc(t('paste_ph'))}">${esc(d.text)}</textarea></div>`:''}
   ${d.kind==='pdf'?`<label class="f">${esc(t('or_paste'))}<textarea id="itext" placeholder="${esc(t('paste_ph'))}">${esc(d.text)}</textarea></label>`:''}
   ${!d.kind||d.kind==='text'?`<label class="f">${esc(t('or_paste'))}<textarea id="itext" placeholder="${esc(t('paste_ph'))}">${esc(d.text)}</textarea></label>`:''}
   <label class="f" style="max-width:260px">${esc(t('f_lang'))}<select id="ilang"><option value="auto"${d.lang==='auto'?' selected':''}>${esc(t('f_auto'))}</option>${Object.entries(LANGS).map(([k,v])=>`<option value="${k}"${d.lang===k?' selected':''}>${v.name}</option>`).join('')}</select></label>
   <div id="imperr" class="note" role="alert" style="color:var(--bad)"></div>
   <div><button class="btn" id="icreate">${esc(t('create'))}</button></div></div>`);
  const sync=()=>{
    d.subjectId=$('#isub').value;d.newSubject=$('#inewsub')?.value||'';d.title=$('#ititle').value;d.lang=$('#ilang').value;
    if($('#itext'))d.text=$('#itext').value;if($('#itr'))d.transcript=$('#itr').value;
  };
  $('#isub').addEventListener('change',()=>{sync();$('#newsubjwrap').hidden=d.subjectId!=='__new'});
  ['#inewsub','#ititle','#itext','#itr'].forEach(s=>$(s)?.addEventListener('input',sync));
  $('#ilang').addEventListener('change',sync);
  $('#ifile').addEventListener('change',e=>{sync();if(e.target.files[0])onFile(e.target.files[0])});
  $('#itrfile')?.addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;$('#itr').value=await f.text();sync()});
  const fb=$('#fbox');['dragenter','dragover'].forEach(ev=>fb.addEventListener(ev,e=>{e.preventDefault();fb.classList.add('over')}));['dragleave','drop'].forEach(ev=>fb.addEventListener(ev,e=>{e.preventDefault();fb.classList.remove('over')}));
  fb.addEventListener('drop',e=>{const f=e.dataTransfer?.files?.[0];if(f){sync();onFile(f)}});
  $('#icreate').addEventListener('click',()=>{sync();createCourse()});
}
function mediaDuration(file){return new Promise(res=>{const el=document.createElement(file.type.startsWith('video')?'video':'audio'),u=URL.createObjectURL(file);let done=false;const fin=v=>{if(done)return;done=true;URL.revokeObjectURL(u);res(v)};el.preload='metadata';el.onloadedmetadata=()=>fin(isFinite(el.duration)?el.duration:0);el.onerror=()=>fin(0);setTimeout(()=>fin(0),5000);el.src=u})}
let pdfLibP=null;
function loadPdfJs(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(pdfLibP)return pdfLibP;
  const base='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  pdfLibP=new Promise((res,rej)=>{const s=document.createElement('script');s.src=base+'pdf.min.js';s.onload=()=>{const w=document.createElement('script');w.src=base+'pdf.worker.min.js';w.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js';res(window.pdfjsLib)};w.onerror=()=>rej(new Error('pdf.js'));document.head.appendChild(w)};s.onerror=()=>rej(new Error('pdf.js'));document.head.appendChild(s)});
  pdfLibP.catch(()=>{pdfLibP=null});
  return pdfLibP;
}
async function onFile(f){
  const d=S.draft||(S.draft=newDraft());
  const isSub=/\.(srt|vtt)$/i.test(f.name),k=isSub?'audio':kindOf(f);
  if(!k){toast(t('err_type'));return}
  if(f.size>MAX_BYTES){toast(t('err_big',{max:fmtSize(MAX_BYTES,S.settings.lang)}));return}
  d.kind=k;d.file=f;d.size=f.size;d.duration=0;d.pages=0;d.detected=null;
  if(!d.title)d.title=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ');
  if(isSub){d.file=null;d.transcript=await f.text();d.size=0}
  else if(k==='text'){d.text=await f.text();d.file=null;d.detected=detectLang(d.text)}
  else if(isAV(d))d.duration=await mediaDuration(f);
  else if(k==='pdf'){try{const lib=await loadPdfJs();const doc=await lib.getDocument({data:await f.arrayBuffer()}).promise;d.pages=doc.numPages;doc.destroy()}catch(e){d.pages=0}}
  if(location.hash==='#import')viewImport();
}

/* ---------- AI / generation ---------- */
async function aiGenerate(c){
  const per=Math.max(250,Math.min(900,Math.floor(55000/Math.max(1,c.segments.length))));
  const passages=c.segments.map(s=>({ref:refLabel(c,s),text:clip(s.text,per)}));
  const r=await api('/ai/study',{method:'POST',json:{title:c.title,lang:c.lang,passages}});
  return normalizeAI(r,c.segments.length);
}
async function generateStudy(c){
  if(S.settings.ai&&S.aiAvailable){
    try{const r=await aiGenerate(c);if(r)return {fiche:{title:r.title||c.title,points:r.points},quiz:r.quiz,engine:'ai'}}
    catch(e){if(e&&e.code==='network')throw e}
    toast(t('ai_off'));
  }
  const r=genLocal(c.segments,c.lang,c.title);
  return {fiche:{title:r.title,points:r.points},quiz:r.quiz,engine:'local'};
}
async function ocrBlob(blob){
  if(!S.aiAvailable)return '';
  try{
    const small=await shrinkImage(blob,1600,.82);
    const r=await api('/ai/ocr',{method:'POST',body:small,headers:{'content-type':/^image\/(jpeg|png|webp|gif)$/.test(small.type)?small.type:'image/jpeg'}});
    return ((r&&r.text)||'').trim();
  }catch(e){return ''}
}
function loadImage(blob){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);res(im)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
async function shrinkImage(blob,max,q){
  const im=await loadImage(blob),r=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));
  const cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*r);cv.height=Math.round(im.naturalHeight*r);
  cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
  return new Promise(res=>cv.toBlob(b=>res(b||blob),'image/jpeg',q));
}
async function pdfSegments(file,onOcr){
  const lib=await loadPdfJs(),doc=await lib.getDocument({data:await file.arrayBuffer()}).promise,segs=[];let ocrLeft=8;
  for(let p=1;p<=doc.numPages;p++){
    const page=await doc.getPage(p),tc=await page.getTextContent();
    let txt=tc.items.map(i=>i.str+(i.hasEOL?'\n':' ')).join('').replace(/[ \t]+/g,' ').replace(/ ?\n ?/g,'\n').trim();
    if(txt.length<25&&ocrLeft>0){
      ocrLeft--;
      const vp=page.getViewport({scale:1.5}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
      await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
      const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.75));
      txt=await ocrBlob(b);
    }
    if(txt)for(const g of groupSentences(txt,420))segs.push({p,text:g});
  }
  const pages=doc.numPages;doc.destroy();
  return {segs,pages};
}
function progressHtml(cur,err){
  const rows=[['p_import','p_import_r'],['p_analyse','p_analyse_r'],['p_transform','p_transform_r'],['p_revise','p_revise_r'],['p_eval','p_eval_r']];
  return `<h1>${esc(t('creating'))}</h1><div style="margin-top:1rem">${stepsHtml(Math.min(cur,4))}</div><ul class="prog" id="prog">${rows.map(([d,r],i)=>`<li class="${err===i?'err':i<cur?'ok':i===cur?'run':''}"><span class="s">${i<cur?'✓':i+1}</span><span>${esc(t(i<cur?d:r))}</span></li>`).join('')}</ul><div id="progerr" role="alert" style="margin-top:1rem;color:var(--bad)"></div>`;
}
async function createCourse(){
  const d=S.draft,err=m=>{$('#imperr').textContent=m};
  if(S.busy)return;
  if(d.subjectId==='__new'&&!d.newSubject.trim())return err(t('err_subj'));
  if(!d.file&&!(d.text||'').trim()&&!(d.transcript||'').trim())return err(t('err_file'));
  S.busy=true;
  let step=0;
  const show=(s,e)=>{step=s;mount(progressHtml(s,e))};
  try{
    show(0);
    let subjectId=d.subjectId;
    if(subjectId==='__new'){
      const name=d.newSubject.trim();let sj=S.subjects.find(x=>x.name.toLowerCase()===name.toLowerCase());
      if(!sj){sj={id:uid(),name,color:COLORS[S.subjects.length%COLORS.length]};S.subjects.push(sj);await store.put('subjects',sj)}
      subjectId=sj.id;
    }
    let kind=d.kind||'text',blob=null,size=d.size||0,info=null;
    if(d.file){
      blob=d.file;
      if(kind==='image'){try{const b=await shrinkImage(d.file,1600,.82);if(b.size<d.file.size){info=t('compressed',{a:fmtSize(d.file.size,S.settings.lang),b:fmtSize(b.size,S.settings.lang)});blob=b}}catch(e){}}
    }
    show(1);
    let segs=[],approx=false,pages=d.pages||0,duration=d.duration||0;
    show(2);
    if(isAV({kind})){
      const tr=(d.transcript||'').trim();if(!tr){S.busy=false;mount('');viewImport();$('#imperr').textContent=t('err_text');return}
      const r=parseTranscript(tr,duration);segs=r.segments;approx=r.approx;
      if(!duration)duration=segs.length?segs[segs.length-1].t+45:0;
    }else if(kind==='pdf'){
      try{const r=await pdfSegments(d.file);segs=r.segs;pages=r.pages||pages}catch(e){segs=[]}
      if(!segs.length){const tx=(d.text||'').trim();if(tx)segs=groupSentences(tx,420).map(g=>({p:1,text:g}));else{S.busy=false;viewImport();$('#imperr').textContent=t('err_pdf');return}}
    }else if(kind==='image'){
      let tx=(d.text||'').trim();if(!tx)tx=await ocrBlob(blob||d.file);
      if(!tx){S.busy=false;viewImport();$('#imperr').textContent=t('err_ocr');return}
      segs=groupSentences(tx,300).map(g=>({p:1,text:g}));
    }else{
      const tx=(d.text||'').trim();if(!tx){S.busy=false;viewImport();$('#imperr').textContent=t('err_text');return}
      segs=groupSentences(tx,420).map((g,i)=>({p:i+1,text:g}));
    }
    if(!segs.length){S.busy=false;viewImport();$('#imperr').textContent=t('err_text');return}
    const lang=d.lang==='auto'?detectLang(segs.map(s=>s.text).join(' ')):d.lang;
    const c={id:uid(),title:(d.title||'').trim()||t('nav_courses'),subjectId,kind,lang,size,storedSize:blob?blob.size:0,duration,pages:kind==='pdf'?pages:0,segments:segs,approx,hasBlob:!!blob,fiche:null,quiz:null,video:null,engine:null,results:[],created:Date.now(),compressInfo:info};
    show(3);
    const g=await generateStudy(c);
    c.fiche=g.fiche;c.quiz=g.quiz;c.engine=g.engine;
    show(4);
    await store.put('courses',c);
    let upFail=false;
    if(blob){try{await store.put('blobs',{id:c.id,blob,kind})}catch(e){c.hasBlob=false;upFail=true}}
    S.courses.push(c);
    S.draft=null;S.busy=false;
    toast(upFail?t('err_upload'):(info?t('created')+' '+info:t('created')),upFail?6000:3600);
    go('course-'+c.id);
  }catch(e){
    S.busy=false;
    const m=$('#progerr');if(m)m.textContent=t('err_generic',{m:e&&e.message||String(e)});
    else toast(t('err_generic',{m:e&&e.message||String(e)}));
  }
}

/* ---------- course page ---------- */
async function showCourse(id){
  const c=S.courses.find(x=>x.id===id);
  if(!c){mount(`<a class="back" href="#courses">${ico('back')}${esc(t('back'))}</a><div class="empty">${esc(t('not_found'))}</div>`);return}
  S.cur={c,tab:S.pendingQuiz?'quiz':'text',active:-1,url:c.hasBlob?'/api/courses/'+encodeURIComponent(id)+'/file':null,pdf:null,page:1,blob:null};
  const sj=subjectOf(c.subjectId);
  const metaBits=[sj?`<span><span class="dot" style="--c:${sj.color}"></span>${esc(sj.name)}</span>`:'',`<span>${esc(t('t_'+c.kind))}</span>`,isAV(c)&&c.duration?`<span>${fmtTime(c.duration)}</span>`:'',c.kind==='pdf'?`<span>${c.pages} p.</span>`:'',`<span>${esc(LANGS[c.lang].name)}</span>`,c.size?`<span>${esc(fmtSize(c.size,S.settings.lang))}</span>`:''].join('');
  mount(`<a class="back" href="#courses">${ico('back')}${esc(t('back'))}</a><div class="cgrid">
   <section class="viewer"><div class="vhead"><h1>${esc(c.title)}</h1><div class="meta">${metaBits}</div></div>
    <div class="vstick"><div id="vmedia"></div><div id="tlwrap"></div></div>
    <div class="vtools"><button class="btn ghost sm" data-act="pack">${ico('download')}${esc(t('pack'))}</button><button class="btn ghost sm" data-act="regen">${ico('refresh')}${esc(t('regen'))}</button><button class="btn ghost sm danger" data-act="delete">${ico('trash')}${esc(t('del'))}</button></div><p class="note" id="packnote" style="margin-top:.6rem" aria-live="polite"></p></section>
   <section><div class="tabs" role="tablist">${[['text','tab_text'],['sheet','tab_sheet'],['video','tab_video'],['audio','tab_audio'],['quiz','tab_quiz']].map(([k,l])=>`<button role="tab" data-act="tab" data-tab="${k}" aria-selected="${k===(S.pendingQuiz?'quiz':'text')}">${esc(t(l))}</button>`).join('')}</div><div id="tabpanel" role="tabpanel"></div></section></div>`);
  S.pendingQuiz=false;
  buildViewer(c);buildTimeline(c);renderTab();
}
function buildViewer(c){
  const box=$('#vmedia'),cur=S.cur;
  if(isAV(c)){
    if(cur.url){
      box.innerHTML=c.kind==='video'?`<video id="media" class="media" controls playsinline preload="metadata" src="${cur.url}"></video>`:`<div class="audio-card"><audio id="media" class="media" controls preload="metadata" src="${cur.url}" style="width:100%"></audio></div>`;
      const m=$('#media');
      m.addEventListener('timeupdate',()=>{const i=segAt(c,m.currentTime);moveHead(m.currentTime);if(i!==cur.active)setActive(i,!m.paused)});
      m.addEventListener('seeked',()=>{const i=segAt(c,m.currentTime);moveHead(m.currentTime);setActive(i,false)});
    }else box.innerHTML=`<div class="nomedia">${esc(t('no_media'))}</div>`;
  }else if(c.kind==='pdf'){
    box.innerHTML=cur.url?`<div class="pdfbox"><canvas id="pdfc" aria-label="PDF"></canvas><div class="pdfnav"><button class="btn ghost sm" data-act="pdfprev" aria-label="‹">${ico('left')}</button><span id="pdflab" class="ref"></span><button class="btn ghost sm" data-act="pdfnext" aria-label="›">${ico('right')}</button></div></div>`:`<div class="nomedia">${esc(t('no_media'))}</div>`;
    if(cur.url)loadPdfJs().then(async lib=>{const doc=await lib.getDocument({url:cur.url,withCredentials:true}).promise;if(S.cur!==cur){doc.destroy();return}cur.pdf=doc;showPage(cur.page)}).catch(()=>{if(S.cur===cur)box.innerHTML=`<div class="nomedia">${esc(t('err_pdf'))}</div>`});
  }else if(c.kind==='image'){
    box.innerHTML=cur.url?`<div class="imgbox"><img src="${cur.url}" alt="${esc(c.title)}"></div>`:'';
  }
}
let renderTok=0;
async function showPage(n){
  const cur=S.cur;if(!cur||!cur.pdf)return;
  n=Math.min(Math.max(1,n),cur.pdf.numPages);cur.page=n;
  $('#pdflab')&&($('#pdflab').textContent=t('page')+' '+n+' / '+cur.pdf.numPages);
  moveHead(n-1);
  const tok=++renderTok;
  try{
    const page=await cur.pdf.getPage(n),cv=$('#pdfc');if(!cv||tok!==renderTok)return;
    const w=Math.min(cv.parentElement.clientWidth||600,900),v0=page.getViewport({scale:1}),sc=(w/v0.width)*(window.devicePixelRatio||1),vp=page.getViewport({scale:sc});
    cv.width=vp.width;cv.height=vp.height;
    await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
  }catch(e){}
}
function tlTotal(c){if(c.kind==='pdf')return c.pages||1;const last=c.segments.length?c.segments[c.segments.length-1].t:0;return Math.max(c.duration||0,last+30)}
const segPos=(c,sg)=>c.kind==='pdf'?(sg.p-1)/tlTotal(c)*100:sg.t/tlTotal(c)*100;
function segAt(c,time){let k=0;for(let i=0;i<c.segments.length;i++){if(c.segments[i].t<=time+.25)k=i;else break}return k}
function buildTimeline(c){
  const w=$('#tlwrap');
  if(!(isAV(c)||c.kind==='pdf')){w.innerHTML='';return}
  const pts=(c.fiche?c.fiche.points:[]);
  w.innerHTML=`<div class="tl" id="tl" role="slider" tabindex="0" aria-label="${esc(isAV(c)?t('d_duration'):t('d_pages'))}">${c.segments.map(s=>`<i class="tl-t" style="left:${segPos(c,s)}%"></i>`).join('')}${pts.map(p=>`<button class="tl-hl" style="left:${segPos(c,c.segments[p.seg])+(c.kind==='pdf'?50/tlTotal(c):0)}%" data-act="jump" data-seg="${p.seg}" aria-label="${esc(p.text)} (${esc(refLabel(c,c.segments[p.seg]))})" title="${esc(refLabel(c,c.segments[p.seg]))}"></button>`).join('')}<i class="tl-head" id="tlhead" style="left:0"></i></div><div class="tl-lab"><span>${isAV(c)?'0:00':'1'}</span><span>${isAV(c)?fmtTime(tlTotal(c)):tlTotal(c)}</span></div>`;
  const tl=$('#tl');
  const seek=e=>{
    if(e.target.closest('.tl-hl'))return;
    const r=tl.getBoundingClientRect(),x=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
    if(isAV(c))seekMedia(x*tlTotal(c),false);else showPage(Math.floor(x*tlTotal(c))+1);
  };
  tl.addEventListener('click',seek);
  tl.addEventListener('keydown',e=>{
    const m=$('#media');
    if(isAV(c)&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();seekMedia(Math.max(0,(m?m.currentTime:S.cur.vt||0)+(e.key==='ArrowRight'?5:-5)),false)}
    if(c.kind==='pdf'&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){e.preventDefault();showPage(S.cur.page+(e.key==='ArrowRight'?1:-1))}
  });
}
function moveHead(v){const h=$('#tlhead');if(!h||!S.cur)return;const c=S.cur.c;S.cur.vt=v;h.style.left=Math.min(100,v/tlTotal(c)*100)+'%'}
function seekMedia(time,play){
  const m=$('#media');S.cur.vt=time;moveHead(time);
  if(m){
    const go=()=>{try{m.currentTime=time}catch(e){}};
    if(m.readyState>=1)go();else m.addEventListener('loadedmetadata',go,{once:true});
    if(play)m.play().catch(()=>{});
  }else setActive(segAt(S.cur.c,time),true);
}
function setActive(i,scroll){
  const cur=S.cur;if(!cur)return;cur.active=i;
  $$('.seg.on').forEach(e=>e.classList.remove('on'));
  const el=$(`.seg[data-i="${i}"]`);
  if(el){el.classList.add('on');if(scroll&&cur.tab==='text')el.scrollIntoView({block:'nearest',behavior:reduceMotion()?'auto':'smooth'})}
}
function jumpTo(i){
  const cur=S.cur,c=cur.c,sg=c.segments[i];if(!sg)return;
  if(cur.tab!=='text')setTab('text');
  setActive(i,false);
  if(isAV(c))seekMedia(sg.t,!!cur.url);
  else if(c.kind==='pdf')showPage(sg.p);
  const el=$(`.seg[data-i="${i}"]`);
  if(el){el.scrollIntoView({block:'center',behavior:reduceMotion()?'auto':'smooth'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}
}
function setTab(name){
  S.cur.tab=name;
  $$('[role=tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===name)));
  if(name!=='audio')stopSpeech();
  if(name!=='video')stopVideo();
  renderTab();
}
function renderTab(){
  const c=S.cur.c,p=$('#tabpanel');
  p.innerHTML=({text:tabText,sheet:tabSheet,video:tabVideo,audio:tabAudio,quiz:tabQuiz}[S.cur.tab])(c);
  if(S.cur.tab==='video'&&c.video){vidShow(VID.i,false);vidUi()}
  if(S.cur.tab==='text'&&S.cur.active>=0)setActive(S.cur.active,false);
}
const dirOf=c=>c.lang==='ar'?'rtl':'ltr';
function tabText(c){
  return `${c.approx?`<p class="note" style="margin-bottom:.6rem">${esc(t('approx'))}</p>`:''}<div class="seglist" lang="${c.lang}" dir="${dirOf(c)}">${c.segments.map((sg,i)=>`<button class="seg" data-act="jump" data-seg="${i}" data-i="${i}"><span class="ref">${esc(refLabel(c,sg))}</span><span class="tx">${esc(sg.text)}</span></button>`).join('')}</div>`;
}
function tabSheet(c){
  if(!c.fiche||!c.fiche.points.length)return `<div class="empty">${esc(c.fiche?t('sheet_empty'):t('sheet_none'))}</div><div class="row" style="margin-top:1rem;justify-content:center"><button class="btn" data-act="regen">${esc(t('make_sheet'))}</button></div>`;
  return `<h2 lang="${c.lang}" dir="${dirOf(c)}">${esc(c.fiche.title)}</h2><ol class="points" lang="${c.lang}" dir="${dirOf(c)}">${c.fiche.points.map(p=>`<li><button class="chip-ref" data-act="jump" data-seg="${p.seg}" title="${esc(t('q_review',{r:refLabel(c,c.segments[p.seg])}))}">${esc(refLabel(c,c.segments[p.seg]))}</button><span>${esc(p.text)}</span></li>`).join('')}</ol><p class="foot">${esc(c.engine==='ai'?t('eng_ai'):t('eng_local'))}</p>`;
}

/* ---------- speech ---------- */
const TTS={tok:0,playing:false,paused:false,i:0};
const hasTTS=()=>'speechSynthesis' in window&&'SpeechSynthesisUtterance' in window;
function voiceFor(lang){if(!hasTTS())return null;return speechSynthesis.getVoices().find(v=>v.lang.toLowerCase().startsWith(lang))||null}
function ttsUi(){
  const c=S.cur?.c;if(!c||S.cur.tab!=='audio')return;
  const n=c.fiche?c.fiche.points.length:0,b=$('#ttsbtn'),st=$('#ttsstat');
  if(b){b.innerHTML=ico(TTS.playing&&!TTS.paused?'pause':'play');b.setAttribute('aria-label',TTS.playing?(TTS.paused?t('audio_resume'):t('audio_pause')):t('audio_play'))}
  if(st)st.textContent=TTS.playing?t('audio_point',{i:TTS.i+1,n}):t('audio_ready');
  $$('.points li').forEach((li,k)=>li.classList.toggle('speaking',TTS.playing&&k===TTS.i));
  $('#ttsstop')&&($('#ttsstop').hidden=!TTS.playing);
}
function speakAt(i){
  const c=S.cur.c,pts=c.fiche.points;
  if(i>=pts.length){stopSpeech();return}
  const tok=++TTS.tok;TTS.i=i;TTS.playing=true;TTS.paused=false;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(pts[i].text);
  u.lang=LANGS[c.lang].tag;const v=voiceFor(c.lang);if(v)u.voice=v;u.rate=S.settings.rate;
  u.onend=()=>{if(tok!==TTS.tok||!TTS.playing)return;speakAt(i+1)};
  u.onerror=()=>{if(tok!==TTS.tok)return;stopSpeech()};
  ttsUi();
  speechSynthesis.speak(u);
}
function stopSpeech(){TTS.tok++;TTS.playing=false;TTS.paused=false;if(hasTTS())speechSynthesis.cancel();ttsUi()}
function ttsToggle(){
  const c=S.cur.c;if(!hasTTS()||!c.fiche?.points.length)return;
  if(!TTS.playing)return speakAt(0);
  if(TTS.paused){speechSynthesis.resume();TTS.paused=false}else{speechSynthesis.pause();TTS.paused=true}
  ttsUi();
}
function tabAudio(c){
  if(!c.fiche||!c.fiche.points.length)return `<div class="empty">${esc(t('sheet_none'))}</div>`;
  if(!hasTTS())return `<div class="empty">${esc(t('no_tts'))}</div>`;
  const noVoice=!voiceFor(c.lang)&&speechSynthesis.getVoices().length>0;
  return `<h2>${esc(t('audio_title'))}</h2>${noVoice?`<p class="note" style="margin-top:.6rem">${esc(t('no_voice',{lang:LANGS[c.lang].name}))}</p>`:''}
  <div class="player" style="margin-top:1rem"><button class="bigplay" id="ttsbtn" data-act="tts" aria-label="${esc(t('audio_play'))}">${ico('play')}</button><div style="flex:1;min-width:140px"><div id="ttsstat" aria-live="polite">${esc(t('audio_ready'))}</div><div class="row" style="margin-top:.4rem"><label class="row" style="gap:.5rem">${esc(t('audio_speed'))}<select id="ttsrate" style="width:auto;min-height:36px">${[.8,1,1.2,1.4].map(r=>`<option value="${r}"${S.settings.rate===r?' selected':''}>${r}×</option>`).join('')}</select></label><button class="btn ghost sm" id="ttsstop" data-act="ttsstop" hidden>${ico('stop')}${esc(t('audio_stop'))}</button></div></div></div>
  <ol class="points" lang="${c.lang}" dir="${dirOf(c)}">${c.fiche.points.map((p,k)=>`<li><button class="chip-ref" data-act="ttsfrom" data-i="${k}" aria-label="${esc(t('audio_play'))} ${k+1}">${ico('play')}</button><span>${esc(p.text)}</span></li>`).join('')}</ol>`;
}

/* ---------- explanatory video ---------- */
const VID={tok:0,playing:false,paused:false,speaking:false,ended:false,i:0,timers:[],building:null};
const capFirst=w=>w.charAt(0).toUpperCase()+w.slice(1);
const firstWords=(x,n)=>x.split(/\s+/).slice(0,n).join(' ').replace(/[.,;:!?]+$/,'');
function normalizeVideo(obj,n){
  if(!obj||typeof obj!=='object'||!Array.isArray(obj.scenes))return null;
  const sc=obj.scenes.map(x=>{
    if(!x||typeof x.title!=='string'||typeof x.say!=='string'||!x.title.trim()||!x.say.trim())return null;
    const bullets=(Array.isArray(x.bullets)?x.bullets:[]).filter(b=>typeof b==='string'&&b.trim()).slice(0,5).map(b=>clip(b.trim(),150));
    return {title:clip(x.title.trim(),100),bullets,say:clip(x.say.trim(),1200),seg:Number.isInteger(x.seg)&&x.seg>=0&&x.seg<n?x.seg:0};
  }).filter(Boolean).slice(0,14);
  if(sc.length<3)return null;
  return {title:typeof obj.title==='string'?obj.title.trim():'',scenes:sc};
}
function bulletsOf(text){
  const parts=text.replace(/[.!?؟]+$/,'').split(/\s*[;:]\s*|,\s+/).map(x=>x.trim()).filter(Boolean),out=[];
  for(const p of parts){if(out.length&&p.split(/\s+/).length<3)out[out.length-1]+=', '+p;else out.push(p)}
  return (out.length>1?out:[text.replace(/[.!?؟]+$/,'')]).slice(0,3).map(x=>clip(capFirst(x),120));
}
function genVideoLocal(c){
  const pts=(c.fiche&&c.fiche.points)||[],terms=topTerms(c.segments,c.lang,4);
  const head=p=>p.h||firstWords(p.text,3);
  const scenes=[{title:c.title,bullets:terms.map(capFirst),say:t('vid_intro',{title:c.title})+(terms.length?' '+t('vid_terms',{terms:terms.join(', ')}):''),seg:0}];
  pts.forEach(p=>scenes.push({title:head(p),bullets:bulletsOf(p.text),say:p.text,seg:p.seg}));
  scenes.push({title:t('vid_recap'),bullets:[...new Set(pts.map(head))].slice(0,5),say:t('vid_outro'),seg:pts.length?pts[pts.length-1].seg:0});
  return {title:c.title,scenes};
}
async function makeVideo(c){
  if(S.settings.ai&&S.aiAvailable){
    try{
      const per=Math.max(250,Math.min(900,Math.floor(55000/Math.max(1,c.segments.length))));
      const passages=c.segments.map(x=>({ref:refLabel(c,x),text:clip(x.text,per)}));
      const v=normalizeVideo(await api('/ai/video',{method:'POST',json:{title:c.title,lang:c.lang,passages}}),c.segments.length);
      if(v){v.engine='ai';return v}
    }catch(e){if(e&&e.code==='network')throw e}
    toast(t('ai_off'));
  }
  const v=genVideoLocal(c);v.engine='local';return v;
}
async function ensureVideo(c){
  if(c.video||VID.building===c.id)return;
  VID.building=c.id;
  try{
    c.video=await makeVideo(c);
    await api('/courses/'+c.id+'/video',{method:'PUT',json:{video:c.video}}).catch(()=>{});
  }finally{VID.building=null}
  if(S.cur&&S.cur.c===c&&S.cur.tab==='video')renderTab();
}
async function redoVideo(){
  const c=S.cur.c;stopVideo();VID.i=0;VID.ended=false;c.video=null;
  await api('/courses/'+c.id+'/video',{method:'PUT',json:{video:null}}).catch(()=>{});
  renderTab();
}
function tabVideo(c){
  if(!c.video){setTimeout(()=>ensureVideo(c),0);return `<div class="empty">${esc(t('vid_making'))}</div>`}
  const v=c.video,L=`lang="${c.lang}" dir="${dirOf(c)}"`;
  return `<div class="vstage" id="vstage" ${L}><div class="vn" id="vn"></div><div id="vscene"></div><div class="vcap" id="vcap" aria-live="polite"></div></div>
  <div class="vbar" aria-hidden="true"><i id="vbari" style="width:0%"></i></div>
  <div class="row vctl"><button class="btn" id="vplay" data-act="vplay"></button><button class="btn ghost sm" data-act="vprev" aria-label="${esc(t('vid_prev'))}">${ico('left')}</button><button class="btn ghost sm" data-act="vnext" aria-label="${esc(t('vid_next'))}">${ico('right')}</button><label class="row" style="gap:.5rem">${esc(t('audio_speed'))}<select id="vrate" style="width:auto;min-height:36px">${[.8,1,1.2,1.4].map(r=>`<option value="${r}"${S.settings.rate===r?' selected':''}>${r}×</option>`).join('')}</select></label><button class="btn ghost sm" data-act="vfull">${esc(t('vid_full'))}</button><button class="btn ghost sm" data-act="vredo">${ico('refresh')}${esc(t('vid_redo'))}</button></div>
  ${hasTTS()?'':`<p class="note" style="margin-top:.6rem">${esc(t('vid_silent'))}</p>`}
  <ol class="vlist" ${L}>${v.scenes.map((x,i)=>`<li><button class="vitem" data-act="vscene" data-i="${i}"><span class="ref">${i+1}</span><span>${esc(x.title)}</span></button></li>`).join('')}</ol>
  <p class="foot">${esc(v.engine==='ai'?t('vid_ai'):t('vid_local'))}</p>`;
}
function vidShow(i,reveal){
  const c=S.cur&&S.cur.c;if(!c||!c.video)return;
  const sc=c.video.scenes,host=$('#vscene');if(!host)return;
  i=Math.max(0,Math.min(sc.length-1,i));VID.i=i;
  const x=sc[i],seg=c.segments[x.seg];
  host.innerHTML=`<h3>${esc(x.title)}</h3><ul>${x.bullets.map(b=>`<li${reveal?'':' class="on"'}>${esc(b)}</li>`).join('')}</ul>${seg?`<button class="chip-ref vsrc" data-act="jump" data-seg="${x.seg}" title="${esc(t('q_review',{r:refLabel(c,seg)}))}">${esc(refLabel(c,seg))}</button>`:''}`;
  $('#vn').textContent=t('vid_scene',{i:i+1,n:sc.length});
  $('#vbari').style.width=((i+1)/sc.length*100)+'%';
  $('#vcap').textContent=x.say;
  $$('.vitem').forEach((bt,k)=>bt.classList.toggle('on',k===i));
}
function vidUi(){
  const b=$('#vplay');if(!b)return;
  const key=VID.playing&&!VID.paused?'vid_pause':VID.paused?'vid_resume':VID.ended?'vid_replay':'vid_play';
  b.innerHTML=ico(key==='vid_pause'?'pause':key==='vid_replay'?'refresh':'play')+esc(t(key));
}
function stopVideo(){
  VID.tok++;VID.playing=false;VID.paused=false;VID.speaking=false;
  VID.timers.forEach(clearTimeout);VID.timers=[];
  if(hasTTS())speechSynthesis.cancel();
  vidUi();
}
function vidPlay(i){
  const c=S.cur&&S.cur.c;if(!c||!c.video)return;
  const sc=c.video.scenes;
  VID.timers.forEach(clearTimeout);VID.timers=[];
  if(i>=sc.length){VID.tok++;VID.playing=false;VID.paused=false;VID.speaking=false;VID.ended=true;vidUi();return}
  const tok=++VID.tok;
  VID.playing=true;VID.paused=false;VID.ended=false;VID.speaking=false;
  vidShow(i,true);
  const x=sc[i],rate=S.settings.rate||1,dur=Math.max(3000,x.say.split(/\s+/).length/2.4*1000/rate);
  const reveal=k=>{if(tok!==VID.tok)return;const li=$$('#vscene li')[k];if(li)li.classList.add('on')};
  x.bullets.forEach((_,k)=>VID.timers.push(setTimeout(()=>reveal(k),500+k*Math.min(2500,dur*.6/Math.max(1,x.bullets.length)))));
  let advanced=false;
  const next=()=>{if(tok!==VID.tok||advanced)return;advanced=true;x.bullets.forEach((_,k)=>reveal(k));VID.timers.push(setTimeout(()=>{if(tok===VID.tok)vidPlay(i+1)},900))};
  const timed=()=>VID.timers.push(setTimeout(next,dur));
  if(hasTTS()&&speechSynthesis.getVoices().length){
    const parts=splitSentences(x.say);let pi=0;
    const speakNext=()=>{
      if(tok!==VID.tok)return;
      if(pi>=parts.length){VID.speaking=false;next();return}
      const u=new SpeechSynthesisUtterance(parts[pi++]);
      u.lang=LANGS[c.lang].tag;const vo=voiceFor(c.lang);if(vo)u.voice=vo;u.rate=rate;
      u.onstart=()=>{if(tok===VID.tok)VID.speaking=true};
      u.onend=()=>{if(tok===VID.tok)speakNext()};
      u.onerror=()=>{if(tok===VID.tok){VID.speaking=false;timed()}};
      speechSynthesis.speak(u);
    };
    speechSynthesis.cancel();speakNext();
    VID.timers.push(setTimeout(()=>{if(tok===VID.tok&&!VID.speaking&&!VID.paused&&!advanced){speechSynthesis.cancel();timed()}},3500));
  }else timed();
  vidUi();
}
function videoToggle(){
  const c=S.cur.c;if(!c.video)return;
  if(VID.playing&&!VID.paused){
    if(hasTTS()&&VID.speaking){speechSynthesis.pause();VID.paused=true;vidUi();return}
    const i=VID.i;stopVideo();VID.i=i;return;
  }
  if(VID.paused){speechSynthesis.resume();VID.paused=false;vidUi();return}
  vidPlay(VID.ended?0:VID.i);
}
function videoStep(d){
  const c=S.cur.c;if(!c.video)return;
  const i=Math.max(0,Math.min(c.video.scenes.length-1,VID.i+d)),was=VID.playing||VID.paused;
  stopVideo();VID.ended=false;
  if(was)vidPlay(i);else{vidShow(i,false);vidUi()}
}

/* ---------- quiz ---------- */
const LET={ar:['أ','ب','ج','د','هـ'],fr:['A','B','C','D','E'],en:['A','B','C','D','E']};
function tabQuiz(c){
  const q=c.quiz||[];
  if(!q.length)return `<div class="empty">${esc(t('q_none'))}</div>`;
  const Q=S.quiz&&S.quiz.cid===c.id?S.quiz:null;
  if(!Q){
    const b=bestScore(c),last=(c.results||[]).slice(-1)[0];
    return `<h2>${esc(t('tab_quiz'))}</h2><p class="muted" style="margin:.5rem 0 1rem">${esc(t('q_count',{n:q.length}))}${b!=null?' · '+esc(t('q_best',{s:pct(b)})):''}</p><div class="row"><button class="btn" data-act="qstart">${esc(t('q_start'))}</button>${last&&last.wrong.length?`<button class="btn ghost" data-act="qwrongs">${esc(t('q_wrongs'))}</button>`:''}</div>`;
  }
  if(Q.phase==='run'){
    const qi=Q.order[Q.i],item=q[qi],sel=Q.ans[qi],L=LET[S.settings.lang]||LET.fr;
    return `<div class="qprog" role="progressbar" aria-valuemin="0" aria-valuemax="${Q.order.length}" aria-valuenow="${Q.i+1}"><i style="width:${(Q.i+1)/Q.order.length*100}%"></i></div><p class="muted">${esc(t('q_n',{i:Q.i+1,n:Q.order.length}))}</p><p class="qtext" lang="${c.lang}" dir="${dirOf(c)}">${esc(item.q)}</p><div class="opts" lang="${c.lang}" dir="${dirOf(c)}">${item.options.map((o,k)=>`<button class="opt" data-act="qpick" data-k="${k}" aria-pressed="${sel===k}"><span class="l">${L[k]}</span><span>${esc(o)}</span></button>`).join('')}</div><div style="margin-top:1.2rem"><button class="btn" data-act="qnext"${sel==null?' disabled':''}>${esc(Q.i===Q.order.length-1?t('q_finish'):t('q_next'))}</button></div>`;
  }
  const score=Q.order.filter(i=>Q.ans[i]===q[i].answer).length,tot=Q.order.length,r=score/tot;
  return `<h2>${esc(t('q_res'))}</h2><div class="score"><b>${score} / ${tot}</b><span class="muted">${pct(r)}</span></div><p>${esc(r===1?t('q_perfect'):r>=.8?t('q_ready'):r>=.6?t('q_good'):t('q_low'))}</p>
  <div class="row" style="margin-top:1rem"><button class="btn" data-act="qstart">${esc(t('q_retry'))}</button>${score<tot?`<button class="btn ghost" data-act="qwrongs">${esc(t('q_wrongs'))}</button>`:''}</div>
  <div class="fb">${Q.order.map(i=>{const it=q[i],ok=Q.ans[i]===it.answer,ref=refLabel(c,c.segments[it.seg]);return `<div class="fbi ${ok?'ok':'bad'}" lang="${c.lang}" dir="${dirOf(c)}"><div class="q">${esc(it.q)}</div><div class="v ${ok?'ok':'bad'}">${ico(ok?'check':'x')}<b>${esc(ok?t('q_ok'):t('q_bad'))}</b></div>${ok?'':`<div style="margin-top:.3rem">${esc(t('q_yours',{a:it.options[Q.ans[i]]??'—'}))}</div>`}${ok?'':`<div style="margin-top:.3rem">${esc(t('q_right',{a:it.options[it.answer]}))}</div>`}${it.explain?`<div class="ex">${esc(it.explain)}</div>`:''}${ok?'':`<div style="margin-top:.6rem"><button class="btn hl sm" data-act="jump" data-seg="${it.seg}">${esc(t('q_review',{r:ref}))}</button></div>`}</div>`}).join('')}</div>`;
}
function startQuiz(onlyWrong){
  const c=S.cur.c,n=c.quiz.length;let order=[...Array(n).keys()];
  if(onlyWrong){const last=(c.results||[]).slice(-1)[0];if(last&&last.wrong.length)order=last.wrong.filter(i=>i<n)}
  S.quiz={cid:c.id,order:shuffle(order),i:0,ans:{},phase:'run'};
  setTab('quiz');
}
async function finishQuiz(){
  const c=S.cur.c,Q=S.quiz;
  const wrong=Q.order.filter(i=>Q.ans[i]!==c.quiz[i].answer);
  (c.results=c.results||[]).push({d:Date.now(),score:Q.order.length-wrong.length,total:Q.order.length,wrong});
  if(c.results.length>20)c.results.shift();
  await api('/courses/'+c.id+'/results',{method:'PUT',json:{results:c.results}}).catch(()=>{});
  Q.phase='done';renderTab();
  $('#tabpanel').scrollIntoView({block:'start',behavior:reduceMotion()?'auto':'smooth'});
}

/* ---------- pack léger ---------- */
const PACK_CSS=`:root{color-scheme:light dark;--bg:#F1F5F5;--s:#fff;--ink:#172125;--m:#566A6F;--l:#D3DEDF;--p:#1B6B68;--pi:#fff;--h:#FFD54A;--ok:#1E7B4B;--bad:#B0352D}@media(prefers-color-scheme:dark){:root{--bg:#0F1A1D;--s:#162428;--ink:#E8F0F0;--m:#9DB2B6;--l:#27393E;--p:#4FB8B2;--pi:#06201F;--ok:#5FD596;--bad:#FF8F85}}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 system-ui,'Segoe UI',Tahoma,sans-serif}main{max-width:720px;margin:auto;padding:1rem 1rem 3rem}h1{font-size:1.4rem;margin:.6rem 0}nav{display:flex;gap:.3rem;border-bottom:2px solid var(--l);margin:1rem 0;flex-wrap:wrap}nav button{border:0;background:none;color:var(--m);padding:.7rem 1rem;font:inherit;font-weight:700;border-bottom:3px solid transparent;margin-bottom:-2px}nav button[aria-selected=true]{color:var(--ink);border-color:var(--h)}.b{border:0;border-radius:9px;background:var(--p);color:var(--pi);padding:.7rem 1.1rem;font:inherit;font-weight:700;min-height:44px;cursor:pointer}.b.g{background:none;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--l)}.i{background:var(--s);border:1px solid var(--l);border-radius:12px;padding:.8rem 1rem;margin:.6rem 0}.i.sp{border-color:var(--h)}.r{display:inline-block;background:var(--h);color:#352B00;border-radius:99px;padding:0 .6rem;font-weight:700;margin-inline-end:.5rem;direction:ltr}.o{display:block;width:100%;text-align:start;background:var(--s);border:1.5px solid var(--l);border-radius:12px;padding:.8rem 1rem;margin:.5rem 0;font:inherit;color:inherit;cursor:pointer}.o[aria-pressed=true]{border-color:var(--p)}.ok{color:var(--ok)}.bad{color:var(--bad)}.q{white-space:pre-line;font-size:1.15rem;margin:.6rem 0}img{max-width:100%;border-radius:10px}`;
const PACK_JS=String.raw`
const $=s=>document.querySelector(s),T=D.T,E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const F=(s,v)=>{for(const k in v)s=s.replace('{'+k+'}',v[k]);return s};
let tab='sheet',Q=null,sp=-1,tok=0;
function stop(){tok++;sp=-1;try{speechSynthesis.cancel()}catch(e){}}
function say(i){stop();if(i>=D.fiche.length){render();return}const my=++tok;sp=i;const u=new SpeechSynthesisUtterance(D.fiche[i].x);u.lang=D.tag;const v=speechSynthesis.getVoices().find(x=>x.lang.toLowerCase().startsWith(D.lang));if(v)u.voice=v;u.onend=()=>{if(my===tok)say(i+1)};render();speechSynthesis.speak(u)}
function sheet(){const can='speechSynthesis' in window;return (D.img?'<img src="'+D.img+'" alt="">':'')+(can?'<p><button class="b" onclick="sp>=0?(stop(),render()):say(0)">'+E(sp>=0?T.stop:T.listen)+'</button></p>':'')+D.fiche.map((p,i)=>'<div class="i'+(i===sp?' sp':'')+'"><span class="r">'+E(p.r)+'</span>'+E(p.x)+'</div>').join('')}
function text(){return D.segs.map(s=>'<div class="i"><span class="r">'+E(s.r)+'</span>'+E(s.x)+'</div>').join('')}
function quiz(){if(!Q)return '<p><button class="b" onclick="Q={o:D.quiz.map((_,i)=>i),i:0,a:{},d:0};render()">'+E(T.start)+'</button></p>';
if(!Q.d){const i=Q.o[Q.i],it=D.quiz[i];return '<p>'+E(F(T.q,{i:Q.i+1,n:Q.o.length}))+'</p><div class="q">'+E(it.q)+'</div>'+it.options.map((o,k)=>'<button class="o" aria-pressed="'+(Q.a[i]===k)+'" onclick="Q.a['+i+']='+k+';render()">'+E(o)+'</button>').join('')+'<p><button class="b" '+(Q.a[i]==null?'disabled':'')+' onclick="Q.i<Q.o.length-1?Q.i++:Q.d=1;render()">'+E(Q.i<Q.o.length-1?T.next:T.result)+'</button></p>'}
const sc=Q.o.filter(i=>Q.a[i]===D.quiz[i].answer).length;return '<h1>'+sc+' / '+Q.o.length+'</h1>'+Q.o.map(i=>{const it=D.quiz[i],ok=Q.a[i]===it.answer;return '<div class="i"><div class="q">'+E(it.q)+'</div><b class="'+(ok?'ok':'bad')+'">'+E(ok?T.ok:T.bad)+'</b>'+(ok?'':'<div>'+E(T.right)+': '+E(it.options[it.answer])+'</div><div><span class="r">'+E(D.segs[it.seg]?D.segs[it.seg].r:'')+'</span>'+E(T.review)+'</div>')+'</div>'}).join('')+'<p><button class="b g" onclick="Q=null;render()">'+E(T.retry)+'</button></p>'}
function render(){const b={sheet,quiz,text}[tab]();$('#r').innerHTML='<main><h1>'+E(D.title)+'</h1><nav>'+['sheet','quiz','text'].map(k=>'<button aria-selected="'+(k===tab)+'" onclick="stop();tab=\''+k+'\';render()">'+E(T[k])+'</button>').join('')+'</nav>'+b+'</main>'}
render();`;
async function buildPack(c){
  const T={sheet:t('pk_sheet'),quiz:t('pk_quiz'),text:t('pk_text'),listen:t('pk_listen'),stop:t('pk_stop'),start:t('pk_start'),next:t('pk_next'),result:t('pk_result'),review:t('pk_review'),retry:t('pk_retry'),q:t('pk_q'),ok:t('pk_ok'),bad:t('pk_bad'),right:t('pk_right')};
  let img=null;
  if(c.kind==='image'&&c.hasBlob){try{const rb=await (await fetch('/api/courses/'+encodeURIComponent(c.id)+'/file',{credentials:'same-origin'})).blob();const b=await shrinkImage(rb,800,.6);img=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b)})}catch(e){}}
  const data={title:c.title,lang:c.lang,tag:LANGS[c.lang].tag,T,img,
    segs:c.segments.map(s=>({r:refLabel(c,s),x:s.text})),
    fiche:(c.fiche?c.fiche.points:[]).map(p=>({x:p.text,r:refLabel(c,c.segments[p.seg])})),
    quiz:(c.quiz||[]).map(q=>({q:q.q,options:q.options,answer:q.answer,seg:q.seg}))};
  const json=JSON.stringify(data).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  return `<!doctype html><html lang="${c.lang}" dir="${c.lang==='ar'?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(c.title)}</title><style>${PACK_CSS}</style></head><body><div id="r"></div><script>const D=${json};${PACK_JS}<\/script></body></html>`;
}
async function doPack(){
  const c=S.cur.c,note=$('#packnote');
  if(!c.fiche||!c.fiche.points.length){toast(t('sheet_none'));return}
  note.textContent=t('pack_busy');
  const html=await buildPack(c),blob=new Blob([html],{type:'text/html'});
  const slug=c.title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9\u0600-\u06FF]+/g,'-').replace(/^-|-$/g,'')||'cours';
  try{
    {const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=slug+'-pack-leger.html';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
    const orig=c.size||0;
    note.textContent=orig>blob.size?t('pack_done',{a:fmtSize(orig,S.settings.lang),b:fmtSize(blob.size,S.settings.lang),p:Math.round((1-blob.size/orig)*100)}):t('pack_done0',{b:fmtSize(blob.size,S.settings.lang)});
  }catch(e){note.textContent=e&&e.code==='declined'?t('pack_declined'):t('pack_no')}
}
async function regen(){
  const cur=S.cur,c=cur.c;
  $('#tabpanel').innerHTML=`<div class="empty">${esc(t('p_revise_r'))}…</div>`;
  const g=await generateStudy(c);
  if(S.cur!==cur)return;
  c.fiche=g.fiche;c.quiz=g.quiz;c.engine=g.engine;S.quiz=null;c.video=null;
  await store.put('courses',c);
  buildTimeline(c);renderTab();
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const a=b.dataset.act;
  switch(a){
    case 'jump':e.preventDefault();e.stopPropagation();jumpTo(+b.dataset.seg);break;
    case 'tab':setTab(b.dataset.tab);break;
    case 'filter':S.filter=b.dataset.id;break;
    case 'openquiz':S.pendingQuiz=true;break;
    case 'set':{const k=b.dataset.key;let v=b.dataset.val;if(k==='size')v=+v;S.settings[k]=v;saveSettings();applySettings();if(k==='lang'){renderShell();setNav('profile')}viewProfile();break}
    case 'logout':{try{await api('/auth/logout',{method:'POST'})}catch(e){}leaveCourse();S.user=null;S.courses=[];S.subjects=[];location.hash='';showAuth('login');break}
    case 'vplay':videoToggle();break;
    case 'vprev':videoStep(-1);break;
    case 'vnext':videoStep(1);break;
    case 'vscene':stopVideo();VID.ended=false;vidPlay(+b.dataset.i);break;
    case 'vfull':{const el=$('#vstage');if(el&&el.requestFullscreen)el.requestFullscreen().catch(()=>{});break}
    case 'vredo':await redoVideo();break;
    case 'wipe':if(await ask(t('pr_wipe_q'),t('confirm'))){await store.clear();S.courses=[];S.subjects=[];S.filter='';toast(t('wiped'));viewProfile()}break;
    case 'sample':{S.draft={...newDraft(),kind:'audio',transcript:SAMPLE,title:t('sample_title'),subjectId:'__new',newSubject:t('sample_subj'),lang:'fr'};await createCourse();break}
    case 'tts':ttsToggle();break;
    case 'ttsstop':stopSpeech();break;
    case 'ttsfrom':if(hasTTS())speakAt(+b.dataset.i);break;
    case 'qstart':startQuiz(false);break;
    case 'qwrongs':startQuiz(true);break;
    case 'qpick':S.quiz.ans[S.quiz.order[S.quiz.i]]=+b.dataset.k;renderTab();break;
    case 'qnext':if(S.quiz.i<S.quiz.order.length-1){S.quiz.i++;renderTab()}else await finishQuiz();break;
    case 'pdfprev':showPage(S.cur.page-1);break;
    case 'pdfnext':showPage(S.cur.page+1);break;
    case 'pack':await doPack();break;
    case 'regen':await regen();break;
    case 'delete':{const c=S.cur.c;if(await ask(t('del_q'),t('confirm'))){await store.del('courses',c.id);await store.del('blobs',c.id);S.courses=S.courses.filter(x=>x.id!==c.id);leaveCourse();go('courses')}break}
  }
});
document.addEventListener('change',e=>{if(e.target.id==='ttsrate'||e.target.id==='vrate'){S.settings.rate=+e.target.value;saveSettings()}});
if(hasTTS())speechSynthesis.addEventListener?.('voiceschanged',()=>{if(S.cur&&S.cur.tab==='audio'){const was=TTS.playing;if(!was)renderTab()}});
window.addEventListener('hashchange',route);
window.addEventListener('pagehide',()=>{if(hasTTS())speechSynthesis.cancel()});
window.addEventListener('unhandledrejection',e=>{e.preventDefault();const r=e.reason;toast(r&&r.code==='network'?t('err_net'):t('err_generic',{m:(r&&r.message)||String(r)}))});

/* ---------- auth & boot ---------- */
function authMsg(e){
  const m={bad_credentials:'err_auth_bad',email_taken:'err_auth_taken',invalid_input:'err_auth_input',rate_limited:'err_rate',network:'err_net'}[e&&e.code];
  return t(m||'err_server');
}
function showAuth(mode='login'){
  const reg=mode==='register';
  $('#app').innerHTML=`<main class="authwrap"><form class="card auth" id="authform" novalidate>
   <div class="bl">${BRAND}<span>SMART STUDY MEDIA</span></div>
   <div class="seg-ctl" role="group" style="justify-self:start">${[['fr','Français'],['ar','العربية'],['en','English']].map(([v,l])=>`<button type="button" data-authlang="${v}" aria-pressed="${S.settings.lang===v}">${esc(l)}</button>`).join('')}</div>
   <h1>${esc(t(reg?'auth_register':'auth_login'))}</h1>
   <p class="muted">${esc(t('auth_sub'))}</p>
   ${reg?`<label class="f">${esc(t('auth_name'))}<input type="text" id="aname" autocomplete="name" maxlength="60"></label>`:''}
   <label class="f">${esc(t('auth_email'))}<input type="email" id="aemail" autocomplete="email" maxlength="120"></label>
   <label class="f">${esc(t('auth_pass'))}<input type="password" id="apass" autocomplete="${reg?'new-password':'current-password'}" maxlength="128"></label>
   <div id="autherr" class="note" role="alert" style="color:var(--bad);min-height:1.3em"></div>
   <button class="btn" type="submit" id="authgo">${esc(t(reg?'auth_register':'auth_login'))}</button>
   <button class="btn ghost" type="button" id="authswitch">${esc(t(reg?'auth_to_login':'auth_to_reg'))}</button></form></main>`;
  $$('[data-authlang]').forEach(b=>b.addEventListener('click',()=>{S.settings.lang=b.dataset.authlang;applySettings();saveSettings();showAuth(mode)}));
  $('#authswitch').addEventListener('click',()=>showAuth(reg?'login':'register'));
  $('#authform').addEventListener('submit',async e=>{
    e.preventDefault();
    const err=$('#autherr'),btn=$('#authgo');err.textContent='';btn.disabled=true;
    try{
      const body={email:$('#aemail').value.trim(),password:$('#apass').value};
      if(reg)body.name=$('#aname').value.trim();
      await enter(await api(reg?'/auth/register':'/auth/login',{method:'POST',json:body}));
    }catch(er){err.textContent=authMsg(er);btn.disabled=false}
  });
  const first=$('#aname')||$('#aemail');if(first)first.focus();
}
async function enter(me){
  S.user=me.user;S.aiAvailable=!!me.ai;
  const sv=me.user.settings||{};
  for(const k of ['lang','theme','size','ai','rate'])if(sv[k]!==undefined)S.settings[k]=sv[k];
  if(!(S.settings.lang in D))S.settings.lang='fr';
  applySettings();
  const lib=await api('/library');
  S.courses=lib.courses;S.subjects=lib.subjects.sort((a,b)=>a.name.localeCompare(b.name));
  S.filter='';S.query='';S.draft=null;S.quiz=null;
  if(!Object.keys(sv).length)saveSettings();
  renderShell();route();
}
(async function boot(){
  try{const s=JSON.parse(lsGet('ssm.settings')||'null');if(s)Object.assign(S.settings,s)}catch(e){}
  if(!(S.settings.lang in D))S.settings.lang='fr';
  applySettings();
  try{await enter(await api('/me'))}
  catch(e){showAuth('login');if(e.status!==401){const er=$('#autherr');if(er)er.textContent=authMsg(e)}}
})();
})();
