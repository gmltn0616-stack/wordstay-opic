const sentences={
 apple:'I took a bite of the crisp red ___ and threw away the core.',
 pear:'The green fruit with a narrow top and a wide bottom was a ripe ___.',
 banana:'I peeled a yellow ___ and sliced it over my cereal.',
 grape:'A single purple ___ rolled off the bunch onto the floor.',
 orange:'I squeezed an ___ to make fresh citrus juice.',
 dog:'My ___ barked when the doorbell rang.',
 cat:'My ___ curled up on my lap and purred.',
 airport:'We arrived at the ___ two hours before our flight.',
 book:'I borrowed a ___ from the library and read the first chapter.',
 happy:'The good news made me so ___ that I smiled all day.',
 run:'I like to ___ five miles before breakfast.',
 improve:'Regular practice can ___ your speaking skills.',
 challenge:'Climbing that steep mountain was a real ___.',
 convenient:'Having a station right outside my home is incredibly ___.',
 slippery:'Watch your step because the wet floor is ___.',
 leftovers:'I packed the ___ from dinner for lunch the next day.',
 starving:'I skipped breakfast and lunch, so I was ___ by dinner.',
 cozy:'A warm blanket and a crackling fire made the cabin feel ___.',
 'well-organized':'Every file has a label, so my desk stays ___.',
 'eco-friendly':'I carry a reusable bag as an ___ alternative to plastic.',
 'user-friendly':'Even beginners can navigate this ___ app without help.',
 'tech-savvy':'My ___ sister can fix almost any computer problem.',
 'sold out':'We could not buy tickets because the concert was ___.',
 'take out the recycling':'The bins are full of bottles, so I need to ___ before collection day.',
 'do the laundry':'I am out of clean clothes, so I have to ___ tonight.',
 'mop the floor':'After I spilled juice on the tiles, I had to ___.',
 'take a class':'I want to ___ at the community college to learn pottery.',
 'take a city tour':'We only had a day to see the sights, so we decided to ___.',
 'book a flight':'I need to ___ before airfares go up again.',
 'wind down and relax':'After a stressful shift, I take a warm bath to ___.',
 'live in a residential area':'I prefer to ___ away from noisy factories and offices.',
 'live in a rural area':'I want to ___ surrounded by farms and open fields.',
 'take out the garbage':'The trash can smells awful, so could you ___?',
 'get enough sleep':'I go to bed at ten to ___ before my early shift.',
 'put on some music':'It was too quiet, so I decided to ___ and dance.',
 'have a lot in common':'We share the same hobbies and tastes, so we ___.',
 'get a loan':'I went to the bank to ___ for my new apartment.',
 'keep in touch with':'I use video calls to ___ friends who live abroad.',
 'ask for directions':'We got lost downtown and had to ___ at a gas station.',
 'on a regular basis':'I exercise three times a week, so I work out ___.',
 'as soon as':'Please call me ___ you arrive at the airport.',
 'lie down':'I felt dizzy and needed to ___ on the couch.',
 'in fact':'I thought the shop was closed, but ___ it was still open.',
 'in advance':'The restaurant is popular, so reserve a table well ___.',
 'hang out with my neighbors':'I love our block parties because I get to ___.',
 'take a break':'You have worked for hours without stopping, so you should ___.',
 'reschedule':'I have a conflict on Tuesday, so can we ___ our appointment?',
 'sunrise':'We got up before dawn to watch the ___ in the east.',
 'sunset':'The western sky turned orange at ___.',
 'selfie':'I turned the camera toward myself and took a ___.',
 'hashtag':'I put a # before the keyword to make a ___.',
 'fridge':'Put the milk back in the ___ to keep it cold.',
 'microwave':'I reheated my lunch in the ___ in just 30 seconds.',
 'humidifier':'The air was so dry that I switched on the ___.',
 'snorkeling':'We wore masks and breathing tubes to go ___ above the reef.',
 'windsurfing':'I learned to balance on a board with a sail while ___.',
 'peninsula':'A piece of land surrounded by water on three sides is a ___.',
 'coastline':'Our boat followed the rocky ___ where the cliffs met the sea.',
 'renovate':'We hired a contractor to ___ our aging kitchen.',
 'install':'Follow the setup instructions to ___ the software.',
 'reinstall':'I deleted the broken app and had to ___ it.',
 'replace':'My phone battery no longer holds a charge, so I need to ___ it.',
 'rearrange':'We decided to ___ the furniture to make room for a piano.',
 'regularly':'She trains ___, every Monday and Thursday.',
 'automatically':'The doors open ___ when the sensor detects movement.',
 'separately':'We wanted individual bills, so we asked to pay ___.',
 'polite':'Saying please and thank you is a simple way to be ___.',
 'comfortable':'The soft cushions made the chair very ___.',
 'tight':'I could barely button these jeans because they were too ___.',
 'celebrate':'We threw a party to ___ her graduation.',
 'prevent':'Washing your hands can help ___ the spread of germs.',
 'defrost':'I took the meat out of the freezer to ___ it before cooking.',
 'unpack':'After the trip I opened my suitcase to ___ my clothes.'
};
const verbs=new Set(('be live have enjoy get hang pack do vacuum take look compare write keep become go sing help remind move listen set check find turn talk make chat feel bring provide grab spend order run bond break drink taste eat serve ask put work avoid stay try play lose walk book visit buy come plan cheer watch catch read prepare leave give post send exchange pay learn dress wear fall use rent clean call dust mop separate remember end redo remodel expand wind need want protect prefer sit pick ride meet drive save change travel relax visit share cut stop spend start finish choose add follow pass attend make see join exercise rearrange notice strengthen recommend build top compare raise watch cook pack lend carry collect return wash open close throw search browse spread reach tell decide wait invite celebrate skip focus concentrate enjoy pay gain order suffer study reschedule install take drink bring sign waste recycle search charge drop receive download experience surf spend sit shop save stand care hit go put run stay deal reduce provide visit waste remove send prevent fix wear sleep').split(' '));
const contexts=[
 [/laundry|clothes|wash|iron|whites/,'With a pile of dirty clothes in the basket, I need to '],
 [/furniture|sofa|wallpaper|kitchen|light bulb|floor|housework/,'While fixing up my home, I decided to '],
 [/garbage|trash|recycl|waste/,'To keep our neighborhood clean, we should '],
 [/flight|airport|plane|passport|luggage|hotel|accommodation|suitcase/,'Before my next trip abroad, I need to '],
 [/beach|ocean|coast|sea |sand|surf/,'On our seaside vacation, I hope to '],
 [/movie|theater|film|cinema/,'As a film lover, I often '],
 [/music|song|concert|band|guitar/,'When I listen to my favorite band, I often '],
 [/coffee|café|cafe|latte/,'At the café near my office, I usually '],
 [/exercise|gym|muscle|weight|health|work out|diet|jog|stretch/,'To stay in shape, I try to '],
 [/food|restaurant|meal|dinner|lunch|breakfast|dish/,'When I am hungry, I usually '],
 [/account|bank|loan|cash|credit|money|bill/,'To manage my finances, I need to '],
 [/phone|message|video|internet|online|app |social media|web/,'With my smartphone, I can '],
 [/friend|family|neighbor|parent/,'Whenever I have free time, I like to '],
 [/bus |train|subway|traffic|car |drive/,'When commuting to work, I usually '],
 [/shop|price|discount|store|purchase/,'When shopping downtown, I like to '],
 [/school|class|homework|study/,'After school, I usually ']
];
const clean=w=>w.replace(/^\s*\d+[.)]?\s+/,'').replace(/\s+/g,' ').trim().replace(/one[’']s\b/gi,'my').replace(/conneted/gi,'connected').replace(/vuglar/gi,'vulgar').replace(/Vegetaian/i,'vegetarian').replace(/\[([^\]]+)\]/g,(_,x)=>_.length===w.length?x.split('/')[0]:'').trim();
function example(a,base){
 const k=a.toLowerCase(),first=k.split(' ')[0];
 if(Object.hasOwn(sentences,k))return sentences[k];
 if(base.has(k))return base.get(k);
 if(verbs.has(first)&&a.includes(' ')){
   let lead=contexts.find(([pattern])=>pattern.test(k))?.[1]||'Sometimes I ';
   if(first==='be')lead='I never expected to ';
   let tail=/\b(to|with|for|of|about|from|by|in|on|at|into|over|like|as|up to|out of)$/.test(k)?' my new job':'';
   if(/^(keep in touch|hang out|get along|spend time|talk|chat|meet) with$/.test(k))tail=' my friends';
   if(!tail&&k.split(' ').length>=3 && !contexts.some(([pattern])=>pattern.test(k)))return lead+'___'+a.slice(a.indexOf(' '))+'.';
   if(!tail)return lead+'___'+a.slice(a.indexOf(' '))+'.';
   if(tail&&k.split(' ').length>=3)return lead+'___'+a.slice(a.indexOf(' '))+tail+'.';
 }
 if(/^(in|on|at|after|before|during|for|with|from|to|as|by|over|under|near|around|without|through) /.test(k)&&k.split(' ').length>=3)
   return 'We met ___'+a.slice(a.indexOf(' '))+'.';
 if(/^(a|an|the|my|our|some|many|different|various|several|all|one of) /.test(k)&&!/\b(of|to|with|for|in)$/.test(k))
   return 'We talked about '+a.slice(0,a.lastIndexOf(' '))+' ___ yesterday.';
 return '';
}
export function makeBank(deck,original=[],examples=[]){
 const base=new Map(original.map(q=>[q.a.toLowerCase(),q.s]));
 const bank=[];
 for(const [index,entry] of deck.entries.entries()){
   if(examples.length){const pair=examples[index];if(pair)bank.push({id:bank.length,custom:true,topic:deck.title,w:clean(entry.word),m:entry.meaning,ko:pair[2],s:pair[0],a:pair[1],opts:[pair[1]]});continue;}
   const w=clean(entry.word);
   if(!/^[A-Za-z]/.test(w)||/[가-힣_]|-$/.test(w)||/^(the|when|whenever|a|an)$/i.test(w))continue;
   if(entry.example){
     bank.push({id:bank.length,custom:true,topic:deck.title,w,m:entry.meaning,ko:entry.ko,s:entry.example,a:w,opts:[w]});
     continue;
   }
   let s=example(w,base),a=w;
   if(s && !Object.hasOwn(sentences,w.toLowerCase())&&!base.has(w.toLowerCase())){
     a=s.includes('___'+w.slice(w.indexOf(' '))+'.')||s.includes('___'+w.slice(w.indexOf(' '))+' my')?w.split(' ')[0]:w.split(' ').at(-1);
   }
   if(!s){
     const parts=w.split(' ');
     const target=parts.reduce((x,y)=>x.length>=y.length?x:y);
     a=target;
     const label=w.replace(target,'___');
     s='The phrase on my study card reads “'+label+'.”';
     if(parts.length===1)s='The word on the sign starts with “'+a[0].toUpperCase()+'” and ends with “'+a.at(-1).toLowerCase()+'.” It says “___.”';
   }
   bank.push({id:bank.length,custom:true,topic:deck.title,w,m:entry.meaning,s,a,opts:[a]});
 }
 const pool=[...new Set(bank.map(q=>q.a))];
 const groups=new Map();
 const kind=v=>verbs.has(v.toLowerCase().split(' ')[0])?'verb':v.includes(' ')?'phrase':'word';
 for(const v of pool){const key=kind(v);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(v)}
 for(const q of bank){
   const start=Math.floor(Math.random()*Math.max(1,pool.length));
   const add=v=>{
     if(v&&q.opts.length<4&&!q.opts.some(x=>x.toLowerCase()===v.toLowerCase())&&
       !(q.s.startsWith('The word on')&&v[0].toLowerCase()===q.a[0].toLowerCase()&&v.at(-1).toLowerCase()===q.a.at(-1).toLowerCase()))q.opts.push(v);
   };
   const group=groups.get(kind(q.a));
   for(let i=0;i<12&&q.opts.length<4;i++)add(group[Math.floor(Math.random()*group.length)]);
   for(let i=0;i<pool.length&&q.opts.length<4;i++)add(pool[(start+i)%pool.length]);
   for(const v of ['garden','travel','winter','carefully','blue'])add(v);
 }
 return bank;
}