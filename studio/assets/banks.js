/* Seeded, reproducible original reasoning items and practice paper structure. */
const seeded = s => ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const shuffle = (arr,seed) => {let a=arr.slice(),r=seeded(seed);for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt = n => String(n).padStart(2,'0');
function question(stem,correct,wrong,explanation,topic,id){
 const options=shuffle([...new Set([String(correct),...wrong.map(String)])],id+1181);
 if(options.length!==4)throw new Error('Invalid options '+id);
 return {stem,options,correct:options.indexOf(String(correct)),explanation,topic,id:'oir-'+id};
}
function makeReasoning(i){
 const a=4+(i%31),b=2+(Math.floor(i/31)%17),c=3+(i%9), variant=i%12, n=1+Math.floor(i/12);
 switch(variant){
 case 0:{let seq=Array.from({length:5},(_,j)=>a+b*j);let ans=a+b*5;return question('Find the next number: '+seq.join(', ')+', ?',ans,[ans-b,ans+b,ans+1], 'Each number increases by '+b+'.','Number series',i)}
 case 1:{let x=n+7,y=x+c,ans=(x+y)*3;return question('Three identical boxes contain '+x+' red and '+y+' blue counters each. How many counters in all?',ans,[ans+3,ans-3,ans+1],'Add the two counts in one box, then multiply by 3.','Arithmetic',i)}
 case 2:{const first=1+(n%6),step=2+(a%3),letters=Array.from({length:4},(_,j)=>String.fromCharCode(65+first+j*step)),ans=String.fromCharCode(65+first+4*step);return question('Complete the letter series: '+letters.join(', ')+', ?',ans,[String.fromCharCode(ans.charCodeAt(0)-1),String.fromCharCode(ans.charCodeAt(0)+1),String.fromCharCode(ans.charCodeAt(0)-step)],'Move forward '+step+' positions each time.','Letter series',i)}
 case 3:{let total=40+n,position=3+c,ans=total-position+1;return question('In a row of '+total+' students, R is '+position+'th from the front. What is R’s position from the back?',ans,[ans-1,ans+1,ans+2],'Total − front position + 1.','Ranking',i)}
 case 4:{let x=10+n,y=5+c,ans=x+y;return question('A walker goes '+x+' m north, then '+y+' m north, then '+(y+2)+' m east. How far north of the starting point are they?',ans,[ans-1,ans+1,ans+2],'North displacement is the sum of northward distances.','Directions',i)}
 case 5:{let x=n+10,ans=x*4;return question('Find the missing number: '+x+' : '+ans+' :: '+(x+2)+' : ?',ans+8,[ans+6,ans+4,ans+10],'The second number is four times the first.','Analogy',i)}
 case 6:{let d=2+(n%7),start=1+(n%9),seq=Array.from({length:5},(_,j)=>start+d*j+j*j),ans=start+5*d+25;return question('Complete the pattern: '+seq.join(', ')+', ?',ans,[ans-2,ans+2,ans+3],'The differences increase by two each step.','Number series',i)}
 case 7:{let val=n+3,ans=val*val;return question('If the operation ◇ is defined as x ◇ y = x² + y, find '+val+' ◇ '+(c+1)+'.',ans+c+1,[ans+c,ans+c+2,val+c+1],'Square the first number and add the second.','Logical operation',i)}
 case 8:{let x=n+14,ans=x+c+7;return question('A collection has '+x+' notebooks. '+c+' more are added, then seven more arrive. What is the new total?',ans,[ans-7,ans+7,ans-1],'Add all three quantities.','Arithmetic',i)}
 case 9:{let signs=['●','▲','■','◆','○','□'],base=n%6,s=Array.from({length:6},(_,j)=>signs[(base+j)%6]);let p=1+n%4,seq=Array.from({length:p+6},(_,j)=>s[j%6]).join(' ');let ans=s[(p+6)%6];return question('Repeat the six-symbol cycle. Which symbol comes next? '+seq+' ?',ans,[s[(p+1)%6],s[(p+2)%6],s[(p+3)%6]],'The sequence repeats every six symbols.','Figure pattern',i)}
 case 10:{let x=n+8,y=c+2,ans=x*y;return question('A rectangle contains '+x+' columns and '+y+' rows of equal squares. How many squares of one unit are there?',ans,[ans+x,ans-y,ans+1],'Rows × columns.','Spatial reasoning',i)}
 case 11:{let start=70+n*3,step=c+2,seq=Array.from({length:4},(_,j)=>start-step*j);let ans=start-step*4;return question('Find the missing term: '+seq.join(', ')+', ?',ans,[ans-1,ans+1,ans-step],'Subtract '+step+' each time.','Number series',i)}
 }
}
function richerReasoning(i){
 let n=i+1,v=i%8,a=3+(Math.floor(i/8)%22),b=2+(i%7),id=960+i;
 switch(v){
 case 0:{let x=10+5*n,y=5+(n%10),ans=x*y/5;return question('A team of '+x+' students can sort '+y+' cartons each in a session. If cartons are instead shared equally among five groups, how many per group?',ans,[ans-1,ans+1,ans+2],'Multiply to get all cartons, then divide by five.','Work and quantity',id)}
 case 1:{let base=5*a,percent=20,ans=base/5;return question('What is '+percent+'% of '+base+'?',ans,[ans+2,ans-2,ans+1],'20% is one fifth.','Percentage',id)}
 case 2:{let names=['MIRA','NAVE','PARK','RING','SAND','GLOW','HILL','RAIN','BIRD','WAVE','LAMP','KITE','FORK','BOOK','LEAF','ROAD','STAR','MINT','GATE','DOVE','TREE','FISH','SHIP','DESK','PLUM'];let word=names[Math.floor(i/8)%names.length],shift=1+(Math.floor(i/200)%3),code=(s,k)=>[...s].map(ch=>String.fromCharCode(65+(ch.charCodeAt(0)-65+k+26)%26)).join(''),ans=code(word,shift);return question('In a code, each letter is moved '+shift+' position(s) forward, wrapping after Z. Encode '+word+'.',ans,[code(word,shift+1),code(word,-shift),code(word,shift+2)],'Move every letter forward by the stated number.','Coding-decoding',id)}
 case 3:{let x=3+a,y=2*a,ans=x+y;return question('Two adjacent sides of a rectangle are '+x+' cm and '+y+' cm. What is its perimeter?',2*ans,[ans,2*x+y,2*ans+2],'Perimeter = twice the sum of adjacent sides.','Geometry',id)}
 case 4:{let h=1+a%11,m=5*(a%12),minutes=25+5*(n%5),end=(h*60+m+minutes)%(12*60),f=z=>Math.floor((z+720)%720/60)||12,fmtTime=z=>f(z)+':'+String((z+720)%60).padStart(2,'0');return question('A clock reads '+h+':'+String(m).padStart(2,'0')+'. What will it show '+minutes+' minutes later?',fmtTime(end),[fmtTime(end+5),fmtTime(end-5),fmtTime(end+10)],'Add the minutes and carry into the next hour if required.','Time reasoning',id)}
 case 5:{let x=a*3,y=b*3,ans=x+y;return question('A bag has red and blue counters in the ratio '+a+':'+b+'. There are '+x+' red counters. How many counters are in the bag?',ans,[ans+3,ans-3,x+b],'Each ratio unit represents three counters.','Ratio',id)}
 case 6:{let x=a+5,ans=4*x;return question('Choose the odd one out: among the options, three are successive multiples of '+x+'. Which is NOT a multiple?',ans+1,[x,2*x,3*x],'The first three multiples divide exactly by '+x+'.','Classification',id)}
 case 7:{let x=2+a,y=7+a,ans=y-x;return question('On a number line, A is at '+(-x)+' and B is at '+y+'. What is the distance between A and B?',x+y,[ans,x+y-1,x+y+1],'Subtract the smaller coordinate from the larger.','Number line',id)}
 }
}
const allReasoning=[...Array.from({length:960},(_,i)=>makeReasoning(i)),...Array.from({length:160},(_,i)=>richerReasoning(i))];
const uniqueBy=(arr,fn)=>{let seen=new Set();return arr.filter(x=>{let k=fn(x);if(seen.has(k))return false;seen.add(k);return true})};
const OIR=uniqueBy(allReasoning,q=>q.stem);
const eighty = (arr,n)=>Array.from({length:Math.ceil(arr.length/n)},(_,i)=>arr.slice(i*n,(i+1)*n));
const pack=(name,questions,seconds,mode='total')=>({name,questions,seconds,mode});
const simple=(text)=>({stem:text});
const PIC_COUNT=13;
const pics=Array.from({length:PIC_COUNT},(_,i)=>({stem:'Picture '+fmt(i+1),image:'assets/pictures/p'+fmt(i+1)+'.jpg'}));
const tatPics=Array.from({length:11},(_,i)=>({stem:'TAT Picture '+fmt(i+1),image:'assets/pictures/t'+fmt(i+1)+'.jpg'}));
const paperSets={
 oir:eighty(shuffle(OIR,41217),40).map((q,i)=>pack('OIR Paper '+fmt(i+1)+(q.length<40?' · Short':''),q,q.length*30)),
 ppdt:pics.map((p,i)=>pack('Picture '+fmt(i+1),[p],0,'ppdt')),
 tat:[pack('TAT Picture Set 01',[...tatPics,{stem:'Blank picture',blank:true}],0,'tat')],
 wat:eighty(shuffle(window.WORD_POOL,51007),60).map((q,i)=>pack('WAT Paper '+fmt(i+1)+(q.length<60?' · Short':''),q.map(simple),15,'per')),
 srt:([...eighty(shuffle(SITUATIONS.slice(0,120),693),60),...eighty(shuffle(SITUATIONS.slice(120),927),60)]).filter(a=>a.length>0).map((q,i)=>pack('SRT Paper '+fmt(i+1)+(q.length<60?' · Short':''),q.map(simple),q.length*30)),
 sd:[pack('Self-description',SD.map(simple),15*60)],
 gd:DISCUSSIONS.map((q,i)=>pack('Discussion '+fmt(i+1)+' · '+q[0],[{stem:q[0],detail:'Consider: '+q.slice(1).join(' · ')}],10*60)),
 lecturette:eighty(TOPICS,4).map((q,i)=>pack('Topic card '+fmt(i+1),q.map(simple),0,'speech')),
 gpe:GPE.map((g,i)=>pack('Planning Exercise '+fmt(i+1)+' · '+g.title,[{stem:g.scenario,detail:g.constraints,map:g.places,title:g.title}],10*60)),
 teamwork:TEAMWORK.map((q,i)=>pack('Teamwork '+fmt(i+1),[simple(q)],5*60)),
 ciq:CIQS.map((q,i)=>pack('CIQ '+fmt(i+1),q.map(simple),8*60)),
 gk:eighty(GK,12).map((q,i)=>pack('Knowledge '+fmt(i+1),q.map(x=>({stem:x[0],reference:x[1]})),12*60))
};
const MODULES=[
 {id:'oir',title:'Officer Intelligence Rating',short:'OIR',stage:'Screening',desc:'Timed reasoning papers with scoring and explanations.',icon:'01',type:'Objective'},
 {id:'ppdt',title:'Picture Perception & Discussion',short:'PPDT',stage:'Screening',desc:'Observe, note character details, write and narrate.',icon:'02',type:'Picture'},
 {id:'tat',title:'Thematic Apperception Test',short:'TAT',stage:'Psychology',desc:'Timed picture observation and story writing.',icon:'03',type:'Picture'},
 {id:'wat',title:'Word Association Test',short:'WAT',stage:'Psychology',desc:'Unique word cues; up to 60 per paper at 15 seconds each.',icon:'04',type:'Writing'},
 {id:'srt',title:'Situation Reaction Test',short:'SRT',stage:'Psychology',desc:'Up to 60 original situations per paper with a shared timer.',icon:'05',type:'Writing'},
 {id:'sd',title:'Self-description',short:'SD',stage:'Psychology',desc:'Five perspectives for honest self-reflection.',icon:'06',type:'Writing'},
 {id:'gd',title:'Group discussion',short:'GD',stage:'GTO',desc:'Discuss a prompt with three perspectives.',icon:'07',type:'Speaking'},
 {id:'gpe',title:'Group Planning Exercise',short:'GPE',stage:'GTO',desc:'Civilian planning scenarios, maps and constraints.',icon:'08',type:'Planning'},
 {id:'lecturette',title:'Lecturette',short:'Lecturette',stage:'GTO',desc:'Choose a topic; prepare and speak for 3 minutes each.',icon:'09',type:'Speaking'},
 {id:'teamwork',title:'Group teamwork',short:'Teamwork',stage:'GTO',desc:'Practice coordination, communication and responsibility.',icon:'10',type:'Speaking'},
 {id:'ciq',title:'Personal interview',short:'CIQ',stage:'Interview',desc:'Continuous interview question sets and reflection.',icon:'11',type:'Interview'},
 {id:'gk',title:'General knowledge',short:'GK',stage:'Knowledge',desc:'Civics, geography, science and international awareness.',icon:'12',type:'Knowledge'}
];
const lessonFor={oir:'Check the explanation for each incorrect answer. Identify the reasoning technique, rather than memorising an option.',ppdt:'Review what was actually visible, the main character, coherent action, plausible outcome and narration. No official assessment or prediction.',tat:'Keep the story consistent with visible cues; assess clarity, plausibility and constructive action.',wat:'Use natural, concise responses; do not memorise model sentences or force an artificial positive response.',srt:'Review realistic actions, responsibility, safety and whether the response addresses the situation.',sd:'Use specific examples and balanced self-reflection.',gd:'Consider the lead points, evidence, listening and respectful disagreement.',gpe:'Check priorities, roles, time estimates and practical constraints.',lecturette:'Review definition, balanced arguments, examples and a clear conclusion.',teamwork:'Reflect on cooperation, initiative and inclusion.',ciq:'Answer truthfully with examples; do not memorise scripted answers.',gk:'Compare your response against the reference and revise unclear topics.'};
