(()=>{
const tags={Possessive:'소유격',Pronoun:'대명사',Determiner:'한정사',Modal:'조동사',Auxiliary:'조동사',Copula:'be동사',Preposition:'전치사',Conjunction:'접속사',Adverb:'부사',Adjective:'형용사',Verb:'동사',Noun:'명사',Negative:'부정어',Value:'수사',QuestionWord:'의문사'};
const notes={한정사:'뒤 명사의 범위를 한정합니다.',소유격:'뒤 명사의 소유 관계를 나타냅니다.',전치사:'뒤 명사구와 함께 장소·시간·관계 등을 나타냅니다.',형용사:'대상이나 상태를 설명합니다.',접속사:'앞뒤 표현을 연결합니다.',부사:'동작이나 상태에 정보를 더합니다.',조동사:'뒤 동사에 가능성·의무·시제 등을 더합니다.',대명사:'사람이나 사물을 가리킵니다.',부정어:'뜻을 부정합니다.'};
const links={because:'이유',if:'조건',when:'시간',while:'동시 동작·대조',before:'시간',after:'시간',although:'양보',unless:'조건',so:'결과',but:'대조',and:'나열',that:'내용·관계',which:'관계',where:'장소',who:'관계'};
function grammar(q){
 const sentence=q.s.replace('___',()=>q.a);
 const rows=window.nlp(sentence).terms().json().map(o=>{
 const t=o.terms[0],word=o.text.trim(),k=word.toLowerCase().replace(/[.,!?“”"():;]/g,'');
 const pos=tags[Object.keys(tags).find(key=>t.tags.includes(key))]||'표현';
 return {word,k,pos,tags:t.tags,form:notes[pos]||'',role:''};
 }).filter(r=>r.k);
 const verb=r=>r&&['조동사','동사','be동사'].includes(r.pos);
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(r.k==='to'&&verb(rows[i+1])){r.pos='부정사 표지';r.form='to + 동사원형';}
  if(i&&rows[i-1].pos==='한정사'&&/ed$/.test(r.k)&&rows[i+1]?.pos==='명사'){r.pos='형용사';r.form='뒤의 명사를 꾸미는 분사';}
 }
 const chunks=[],clauses=[],verbs=[],groups=[];
 let start=0;
 for(let i=1;i<rows.length;i++){
   if((Object.hasOwn(links,rows[i].k)||/,$/.test(rows[i-1].word))&&rows.slice(start,i).some(verb)&&rows.slice(i+1).some(verb)){chunks.push(rows.slice(start,i));start=i}
 }
 chunks.push(rows.slice(start));
 for(const a of chunks){
  const txt=v=>v.map(r=>r.word).join(' ');
  let v=a.findIndex(verb),parts=[];
  const add=(code,role,list)=>{if(!list.length)return;parts.push({code:code+' · '+role,text:txt(list)});list.forEach(t=>t.role=role)};
  let begin=0,pattern=0;
  if(Object.hasOwn(links,a[0]?.k)&&a.length>1){add('L','연결어',a.slice(0,1));begin=1}
  const comma=a.findIndex(r=>/,$/.test(r.word));
  if(comma>=begin&&comma<v){add('M','앞부분 수식어',a.slice(begin,comma+1));begin=comma+1}
  if(v<0)add('—','표현',a.slice(begin));
  else{
    let end=v+1;
    while(end<a.length&&(verb(a[end])||a[end].k==='not'||(a[end].pos==='부사'&&verb(a[end+1]))))end++;
    add('S','주어',a.slice(begin,v));add('V','동사부',a.slice(v,end));
    const rest=a.slice(end),link=/^(be|am|is|are|was|were|seem|seems|become|becomes|feel|feels|look|looks|sound|sounds|stay|stays)$/.test(a[end-1].k);
    const mod=rest.findIndex(r=>r.pos==='전치사'||r.pos==='부사'&&rest.length===1);
    const core=mod<0?rest:rest.slice(0,mod);
    pattern=core.length?(link?2:3):1;
    if(core.length>1&&/^(gave|give|gives|send|sent|show|showed|teach|taught|tell|told|buy|bought)$/.test(a[end-1].k)&&core[0].pos==='대명사'){
      pattern=4;add('IO','간접목적어',core.slice(0,1));add('DO','직접목적어',core.slice(1));
    }else if(core.length>1&&/^(make|makes|made|keep|keeps|kept|find|found)$/.test(a[end-1].k)&&core.at(-1).pos==='형용사'){
      pattern=5;add('O','목적어',core.slice(0,-1));add('OC','목적격 보어',core.slice(-1));
    }else add(link?'C':'O',link?'보어':'목적어',core);
    if(mod>=0)add('M','수식어',rest.slice(mod));
    const main=a[end-1],word=txt(a.slice(v,end));
    const tense=main.tags.includes('PastTense')?'과거형':main.tags.includes('Gerund')?'진행형·동명사 형태':a[v].pos==='조동사'?'조동사가 이끄는 동사구':'현재형·기본형';
    verbs.push({word,lemma:window.nlp(main.word).verbs().toInfinitive().text()||word,traits:tense+' · '+['','주어의 동작이나 상태를 나타냅니다.','주어와 보어를 연결합니다.','동작의 대상이 뒤따릅니다.','받는 사람과 전달하는 대상이 이어집니다.','목적어 뒤에 그 상태를 나타내는 보어가 옵니다.'][pattern],patterns:[]});
  }
  clauses.push({label:'구조 추정 '+(clauses.length+1),pattern,parts,formula:parts.map(p=>p.code.split(' ')[0]).join(' + ')});
  if(chunks.length>1)groups.push({text:txt(a),kind:'clause',role:Object.hasOwn(links,a[0]?.k)?links[a[0].k]+' 관계':'문장의 한 절',linker:begin?a[0].word:''});
  for(let i=0;i<a.length;i++)if(['전치사','부정사 표지'].includes(a[i].pos)){
    let j=i+1;while(j<a.length&&!['전치사','접속사','부정사 표지'].includes(a[j].pos)&&!a[j-1].word.endsWith(','))j++;
    if(j>i+1)groups.push({text:txt(a.slice(i,j)),kind:'phrase',category:a[i].pos==='전치사'?'전치사구':'to부정사구',role:a[i].form,linker:a[i].word});
  }
 }
 if(!groups.length)groups.push({text:q.a,category:'학습 표현',role:q.m});
 return {tokens:rows,groups,verbs,clauses,translation:q.w+' · '+q.m};
}

let worker,release;
function recognize(samples,signal,report){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(Error('cancel'));
  clearTimeout(release);
  worker??=new Worker(new URL('./coach-assets/recognize.js',document.baseURI),{type:'module'});
  const stop=()=>{worker?.terminate();worker=null};
  const cancel=()=>done('cancel');
  const wait=setTimeout(()=>done('timeout'),180000);
  function done(err,text){
    signal.removeEventListener('abort',cancel);clearTimeout(wait);
    if(err){stop();reject(Error(err))}
    else{worker.onmessage=worker.onerror=null;release=setTimeout(stop,60000);resolve(text)}
  }
  signal.addEventListener('abort',cancel,{once:true});
  worker.onerror=()=>done('engine');
  worker.onmessage=({data})=>{
    if(data.progress!=null)report(data.file==='ready'?'녹음에서 영어 단어를 인식하고 있어요…':'음성 모델 준비 중 · '+(data.file.includes('encoder')?'인코더':'디코더')+' '+data.progress+'%');
    else done(data.error?'engine':null,data.text)
  };
  worker.postMessage(samples)
 })
}
function metrics(x){
 const points=[];
 for(let i=0;i+640<x.length;i+=320){
  let power=0;for(let j=i;j<i+640;j++)power+=x[j]*x[j];
  points.push({i,rms:Math.sqrt(power/640)});
 }
 const peak=Math.max(...points.map(p=>p.rms)), voiced=points.filter(p=>p.rms>Math.max(.002,.085*peak));
 if(voiced.length<8)throw Error('quiet');
 let pauses=0,previous=voiced[0].i;
 const hz=[];
 for(const {i} of voiced){
  if(i-previous>4800)pauses++;
  previous=i;
  let best=.55,f=0;
  for(let lag=45;lag<=210;lag++){
   let dot=0,s=0;
   for(let j=i;j<i+400;j+=2){dot+=x[j]*x[j+lag];s+=x[j]**2+x[j+lag]**2}
   const corr=2*dot/s;
   if(corr>best){best=corr;f=16000/lag}
  }
  if(f)hz.push(f)
 }
 const duration=(previous-voiced[0].i+640)/16000;
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 let intonation='음높이를 안정적으로 잡지 못했어요. 주변 소음을 줄이고 다시 읽어 보세요.';
 if(hz.length>12){
  const n=Math.min(12,Math.floor(hz.length/3)),delta=12*Math.log2(median(hz.slice(-n))/median(hz.slice(-2*n,-n)));
  intonation='마지막 부분의 음높이가 '+(delta>1.5?'올라갔어요.':delta< -1.5?'내려갔어요.':'비슷하게 유지됐어요.')+' 예문을 다시 듣고 강조하는 단어와 문장 끝을 비교해 보세요.';
 }
 return {intonation,rhythm:'읽은 구간 약 '+duration.toFixed(1)+'초 · 0.3초 이상 소리가 작아진 구간 '+pauses+'회. 의미가 이어지는 단어들은 한 호흡으로 읽어 보세요.'};
}
async function speech(samples,ref,signal,report){
 const acoustic=metrics(samples);
 const text=(await recognize(samples,signal,report)).trim();
 const words=s=>s.toLowerCase().replace(/[’']/g,'').match(/[a-z0-9]+/g)||[];
 const a=words(ref),b=words(text),d=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
 for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)d[i][j]=a[i]===b[j]?1+d[i+1][j+1]:Math.max(d[i+1][j],d[i][j+1]);
 const practice=[];
 for(let i=0,j=0;i<a.length;){
   if(a[i]===b[j]){i++;j++;continue}
   if(j<b.length&&d[i][j+1]>d[i+1][j]){j++;continue}
   if(practice.length<3)practice.push({target:a[i],observation:'인식 결과에서 이 단어가 다르게 들렸거나 빠졌어요.',tip:'앞뒤 단어와 묶어 읽어 보세요. “'+a.slice(Math.max(0,i-1),i+2).join(' ')+'”'});
   i++;
 }
 return {usable:!!text,summary:text?'인식된 영어 · '+text:'영어가 잘 들리지 않았어요. 마이크 가까이에서 다시 읽어 보세요.',pronunciation:'원문 '+a.length+'단어 중 '+d[0][0]+'단어가 순서대로 일치했어요. 단어 인식 결과는 발음 점수가 아니며, 숫자와 축약형이 다르게 표시될 수 있어요.',practice,...acoustic};
}
window.LocalCoach={grammar,speech};
})();
