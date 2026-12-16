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
/* Original SSB-style mixed reasoning mocks: general aptitude concepts, not recalled board papers. */
function mixedReasoning(p,k){
 const id=2000+p*40+k, n=p, a=2+n, b=3+n, q=(stem,correct,wrong,why,topic)=>question(stem,correct,wrong,why,topic,id);
 const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZ', letter=i=>abc[(i+260)%26], code=(w,s)=>[...w].map(c=>letter(abc.indexOf(c)+s)).join('');
 const names=['Asha','Ravi','Meera','Kabir','Tara','Nitin','Isha','Sameer'];
 const words=['PLANT','BRICK','STEAM','CLOUD','RIVER','MANGO','CHAIR','GLOBE'];
 const roots=['3, 8, 15, 24, 35','2, 6, 12, 20, 30','4, 9, 16, 25, 36','7, 14, 28, 56, 112','3, 12, 48, 192, 768','81, 27, 9, 3, 1','2, 3, 5, 8, 13','1, 4, 10, 22, 46'];
 const rootans=[48,42,49,224,3072,'1/3',21,94], rootwrong=[[46,47,50],[40,44,48],[42,45,64],[168,210,232],[1536,2304,3080],['0','1/2','1/9'],[18,20,23],[88,92,96]];
 const rootwhy=['The differences are 5, 7, 9, 11, then 13.','Terms are 1×2, 2×3, 3×4, and so on.','Squares of successive integers starting with 2.','Multiply by 2 each time.','Multiply by 4 each time.','Divide by 3 each time.','Each term is the sum of the previous two.','Double the preceding term and add 2.'];
 const arrows=['↑','↗','→','↘','↓','↙','←','↖'], shapes=['○','△','□','◇','☆','⬡','◯','▱'], filled=['●','▲','■','◆','★','⬢','◉','▰'];
 if(k===0)return q('Find the missing term: '+roots[n]+', ?',rootans[n],rootwrong[n],rootwhy[n],'Number series');
 if(k===1){let x=a+1, y=b+1, vals=[x,x*2,x*2+y,(x*2+y)*2,(x*2+y)*2+y],ans=vals[4]*2;return q('Complete the number series: '+vals.join(', ')+', ?',ans,[ans-y,ans+2,ans+y],'Operations alternate ×2 and +'+y+'.','Alternating series')}
 if(k===2){let w=words[n],s=1+n%3,example=['DUST','FROG','MELT','FISH','ROAD','WIND','BELL','CORN'][n];return q('If '+example+' is written as '+code(example,s)+', how is '+w+' written in the same code?',code(w,s),[code(w,s+1),code(w,-s),code(w,s+2)],'Each letter moves '+s+' place(s) forward.','Coding-decoding')}
 if(k===3){let w=words[n],ans=w.split('').reverse().join(''),bad=[w,w.slice(1)+w[0],w[0]+ans.slice(1),ans.slice(1)+ans[0],w.slice(0,-1).split('').reverse().join('')+w.slice(-1)].filter((v,i,L)=>v!==ans&&L.indexOf(v)===i).slice(0,3);return q('In a code, GARDEN becomes NEDRAG. How will '+w+' be written?',ans,bad,'Reverse the order of letters.','Letter coding')}
 if(k===4){let x=1+n%4,arr=[letter(n),letter(n+x),letter(n+2*x+1),letter(n+3*x+3)],ans=letter(n+4*x+6);return q('Which letter completes the series (continue from A after Z)? '+arr.join(', ')+', ?',ans,[letter(n+4*x+5),letter(n+4*x+7),letter(n+4*x+4)],'Successive gaps increase by one: '+[x,x+1,x+2,x+3].join(', ')+'.','Alphabet series')}
 if(k===5){const data=[
 ['Bird : Nest :: Bee : ?','Hive',['Web','Stable','Den'],'A nest shelters a bird; a hive shelters bees.'],
 ['Foot : Shoe :: Hand : ?','Glove',['Sleeve','Cap','Sock'],'Each item is worn on that body part.'],
 ['Thermometer : Temperature :: Barometer : ?','Pressure',['Distance','Time','Humidity'],'Each measures the stated quantity.'],
 ['Book : Author :: Painting : ?','Artist',['Editor','Reader','Sculpture'],'A work and its creator.'],
 ['Seed : Plant :: Egg : ?','Bird',['Nest','Feather','Shell'],'Each may develop into the indicated living thing.'],
 ['Island : Ocean :: Oasis : ?','Desert',['River','Forest','Mountain'],'Each is surrounded by the stated environment.'],
 ['Inch : Length :: Litre : ?','Volume',['Speed','Mass','Area'],'Each unit measures the indicated quantity.'],
 ['Sapling : Tree :: Calf : ?','Cow',['Goat','Horse','Sheep'],'A young organism and its mature form.']];let d=data[n];return q(d[0],d[1],d[2],d[3],'Analogy')}
 if(k===6){const d=[
 ['Copper','Iron','Aluminium','Wood','Wood is not a metal.'],['Triangle','Square','Pentagon','Sphere','Sphere is three-dimensional; the others are plane figures.'],['Mercury','Venus','Mars','Moon','The Moon is a natural satellite; the others are planets.'],['Oxygen','Nitrogen','Helium','Water','Water is a compound; the others are elements.'],['January','March','May','June','June has 30 days; the others have 31.'],['Rose','Lotus','Jasmine','Mango','Mango is generally classified as a fruit tree; the others as flowering garden/aquatic plants.'],['Kilometre','Metre','Centimetre','Kilogram','Kilogram is a unit of mass, not length.'],['Violin','Sitar','Guitar','Flute','Flute is a wind instrument; the others have strings.']][n];return q('Find the odd one out: '+d.slice(0,4).join(', ')+'.',d[3],d.slice(0,3),d[4],'Classification')}
 if(k===7){let x=12+n*3,y=5+n,ans=x+y-1;return q(names[n]+' is '+x+'th from the left and '+y+'th from the right in a row. How many people are in the row?',ans,[ans-1,ans+1,ans+2],'Add both ranks and subtract one to avoid counting the same person twice.','Ranking')}
 if(k===8){let x=3+n,y=4+2*n;return q(names[n]+' walks '+x+' km east, '+y+' km north, then '+x+' km west. In which direction is the starting point from the final position?','South',['North','East','West'],'East and west movements cancel; the final point is directly north.','Direction sense')}
 if(k===9){let x=3+n,y=4+n,ans=x+y;return q('A person faces north, turns right, then turns left, then turns through 180°. After walking '+x+' m and another '+y+' m in this final direction, how far south have they moved during those two walks?',ans,[x,y,ans-1],'The final direction is south; add the two distances.','Direction and distance')}
 if(k===10){const d=[
 ['A is B’s mother. B is C’s brother. How is A related to C?','Mother',['Sister','Aunt','Grandmother'],'B and C are siblings; A is their mother.'],
 ['R is S’s father. S is T’s mother. How is R related to T?','Maternal grandfather',['Father','Uncle','Brother'],'R is the father of T’s mother.'],
 ['P is Q’s sister. Q is R’s father. How is P related to R?','Paternal aunt',['Mother','Grandmother','Sister'],'P is the sister of R’s father.'],
 ['M is N’s son. N is O’s daughter. How is M related to O?','Grandson',['Son','Brother','Father'],'M is a male grandchild of O.'],
 ['K is L’s sister. L is M’s daughter. How is K related to M?','Daughter',['Mother','Aunt','Granddaughter'],'K and L are sisters and daughters of M.'],
 ['D is E’s brother. E is F’s mother. How is D related to F?','Maternal uncle',['Father','Grandfather','Cousin'],'D is the brother of F’s mother.'],
 ['U is V’s father. V is W’s brother. How is U related to W?','Father',['Son','Uncle','Grandfather'],'V and W are siblings and U is their father.'],
 ['J is K’s daughter. K is L’s son. How is J related to L?','Granddaughter',['Daughter','Sister','Niece'],'J is a grandchild of L.']][n];return q(d[0],d[1],d[2],d[3],'Blood relations')}
 if(k===11){const triples=[['roses','flowers','plants'],['sparrows','birds','animals'],['squares','rectangles','quadrilaterals'],['carrots','vegetables','foods'],['rivers','waterways','geographical features'],['novels','books','publications'],['maples','trees','plants'],['pencils','stationery items','objects']];let [x,y,z]=triples[n];return q('All '+x+' are '+y+'. All '+y+' are '+z+'. Which conclusion necessarily follows?','All '+x+' are '+z,['All '+z+' are '+x,'No '+x+' are '+z,'All '+z+' are '+y],'The first class is contained inside the second, which is contained inside the third.','Syllogism')}
 if(k===12){let x=2+n, y=3*x,z=5*x;return q('The ages of two students are in the ratio 3:5. If their total age is '+(y+z)+' years, what is the younger age?',y,[y-x,y+x,z],'There are eight ratio parts; the younger age is three parts.','Ratio and age')}
 if(k===13){let cost=100+20*n,ans=cost*3/4;return q('An article marked ₹'+cost+' is sold at a discount of 25%. What is its selling price?',ans,[cost/4,cost-20,cost+25].filter((v,i,L)=>v!==ans&&L.indexOf(v)===i).concat([ans+7,ans-7]).slice(0,3),'Selling price is 75% of marked price.','Percentage')}
 if(k===14){let x=18+3*n,y=4+n%3,ans=x*y;return q('A cyclist covers '+x+' km in one hour at a constant speed. How far in '+y+' hours?',ans,[ans+x,ans-y,x+y],'Distance equals speed multiplied by time.','Speed and distance')}
 if(k===15){let x=6+n,y=9+n,ans=x*y/(x+y),f=(a,b)=>{let g=(x,y)=>y?g(y,x%y):x,d=g(a,b);return a/d+'/'+b/d};return q('A can finish a task in '+x+' days; B can finish it in '+y+' days. Working at constant rates together, how many days will they take?',f(x*y,x+y),[String(x+y),String(x),String(y)],'Add daily rates 1/'+x+' and 1/'+y+'; invert the result.','Work and time')}
 if(k===16){let y=5+n,x=y*(6+n),ans=x/y;return q('The average of '+y+' numbers is '+(x/y+5)+'. If each number is increased by 3, what is their new average?',ans+8,[ans+5,ans+3,ans+11],'Adding the same number to every observation increases the mean by that number.','Average')}
 if(k===17){let a1=16+2*n,b1=24+3*n;return q('Find the greatest common divisor of '+a1+' and '+b1+'.',8+n,[4+n,16+2*n,24+3*n],'The numbers are 2 and 3 times '+(8+n)+'.','Divisibility')}
 if(k===18){let w=words[n],sorted=[...w].sort().join('');return q('Arrange the letters of '+w+' in alphabetical order.',sorted,[w,sorted.split('').reverse().join(''),sorted.slice(1)+sorted[0]],'Order the letters from A to Z.','Alphabetical order')}
 if(k===19){let x=3+n,v=2+x,ans=x*v+v;return q('If a * b means a × b + b, evaluate '+x+' * '+v+'.',ans,[x*v,x+v,x*v+x],'Multiply the numbers and add the second number.','Mathematical operators')}
 // Non-verbal: actual symbol transformations, matrices, arrangements and spatial reasoning.
 const gridDiagram=(x,y)=>'┌'+Array(x).fill('───').join('┬')+'┐\n'+Array(y).fill('│'+Array(x).fill('   ').join('│')+'│').join('\n├'+Array(x).fill('───').join('┼')+'┤\n')+'\n└'+Array(x).fill('───').join('┴')+'┘';
 const A=arrows[n], B=arrows[(n+2)%8], C=arrows[(n+4)%8], D=arrows[(n+6)%8], S=shapes[n],F=filled[n],T=shapes[(n+2)%8],U=filled[(n+2)%8];
 if(k===20){return q('Complete the figure series:\n'+[A,B,C,D,'?'].join('    '),A,[B,C,D],'The arrow rotates 90° clockwise at each step.','Figure rotation')}
 if(k===21){let w=arrows[(n+1)%8];return q('Complete the figure sequence:\n'+S+A+'    '+F+w+'    '+S+B+'    '+F+arrows[(n+3)%8]+'    ?',S+C,[F+C,S+B,F+B],'The outline and filled shapes alternate while the arrow advances by 45°.','Figure series')}
 if(k===22){return q('Figure analogy: '+S+' → '+F+'  ::  '+T+' → ?',U,[T,S,F],'The outline shape becomes filled, preserving its shape.','Figure analogy')}
 if(k===23){let a1=arrows[n],a2=arrows[(n+1)%8],a3=arrows[(n+3)%8],A1=arrows[(8-n)%8],A2=arrows[(7-n+8)%8],A3=arrows[(5-n+8)%8],s=a1+a2+a3;return q('A vertical mirror is placed to the RIGHT of this sequence. Choose its mirror image:\n'+s,A3+A2+A1,[A1+A2+A3,a3+a2+a1,a1+a2+a3].filter((v,i,L)=>v!==A3+A2+A1&&L.indexOf(v)===i).concat([A3+A2+a1,A3+A1+A2,A1+A3+A2]).filter((v,i,L)=>v!==A3+A2+A1&&L.indexOf(v)===i).slice(0,3),'A vertical mirror reverses left and right, including the order and the direction of arrows.','Mirror image')}
 if(k===24){let row=[A,arrows[(n+1)%8],B],flip=i=>arrows[(4-i+8)%8],ans=row.map(x=>flip(arrows.indexOf(x))).join(' ');let wrong=[row.join(' '),row.slice().reverse().join(' '),row.map(x=>arrows[(8-arrows.indexOf(x))%8]).join(' ')].filter((v,i,L)=>v!==ans&&L.indexOf(v)===i);wrong.push(arrows[(n+4)%8]+' '+arrows[(n+3)%8]+' '+arrows[(n+2)%8]);return q('Choose the water image (reflection about a horizontal line):\n'+row.join(' '),ans,[...new Set(wrong)].filter(x=>x!==ans).slice(0,3),'A horizontal reflection swaps up and down and retains the left-to-right order.','Water image')}
 if(k===25){let x=2+n%4,y=3+Math.floor(n/4),ans=0;for(let k=1;k<=Math.min(x,y);k++)ans+=(x-k+1)*(y-k+1);let grid=gridDiagram(x,y);return q('How many axis-aligned squares of all sizes are in an '+x+' by '+y+' square grid?\n'+grid,ans,[x*y,ans+1,ans+x],'Count 1×1, 2×2, and larger squares separately.','Counting squares')}
 if(k===26){let x=3+n%4,y=2+Math.floor(n/4),ans=x*(x+1)*y*(y+1)/4,grid=gridDiagram(x,y);return q('How many axis-aligned rectangles (including squares) are in this '+x+' by '+y+' grid?\n'+grid,ans,[x*y,ans-x,ans+y],'Choose two of '+(x+1)+' vertical and two of '+(y+1)+' horizontal grid lines.','Counting rectangles')}
 if(k===27){let x=3+n%4,y=2+Math.floor(n/4),z=2+(n%2),ans=x*y*z;return q('A solid cuboid is made of unit cubes: '+x+' across, '+y+' deep and '+z+' high. How many unit cubes does it contain?',ans,[x*y+x*z+y*z,ans+x,ans-y].filter((v,i,L)=>v!==ans&&L.indexOf(v)===i).concat([ans+1,ans+7]).slice(0,3),'Volume in cubic units = length × width × height.','Cube counting')}
 if(k===28){let x=3+n,ans=8;return q('A '+x+' × '+x+' × '+x+' cube is painted on all six faces and cut into unit cubes. How many small cubes have exactly three painted faces?',ans,[6,12,4],'Only the eight corner cubes have three painted faces.','Painted cubes')}
 if(k===29){let x=3+n,ans=12*(x-2);return q('A cube of side '+x+' unit lengths is painted on all faces and divided into unit cubes. How many have exactly two painted faces?',ans,[8,6*(x-2)**2,ans+4].filter((v,i,L)=>v!==ans&&L.indexOf(v)===i).concat([ans+1,ans+2]).slice(0,3),'There are 12 edges, each with '+(x-2)+' non-corner cubes.','Painted cubes')}
 if(k===30){let vals=shuffle([1,2,3,4,5,6],901+n),[x,y,z,w,u,v]=vals;return q('The following net is folded into a cube. Which face is opposite '+x+'?\n    '+z+'\n'+w+'   '+x+'   '+u+'   '+y+'\n    '+v,y,[z,w,u],'In this four-face strip, faces two positions apart become opposite.','Cube net')}
 if(k===31){let vals=shuffle(['A','B','C','D','E','F'],181+n),[x,y,z,w,u,v]=vals;return q('A cube has the following net. Which face is opposite '+z+'?\n    '+z+'\n'+w+'   '+x+'   '+u+'   '+y+'\n    '+v,v,[x,w,u],'The upper and lower flaps of this net become opposite faces.','Cube net')}
 if(k===32){let x=1+n%4,y=1+Math.floor(n/4),ans=(x+y)*2;let row1='●'.repeat(x),row2='●'.repeat(y);return q('Complete the visual matrix. Use the same rule in every row.\n'+row1+'   '+row2+'   '+('●'.repeat(x+y))+'\n'+row1+row1+'   '+row2+row2+'   ?', '●'.repeat(ans),['●'.repeat(ans-1),'●'.repeat(ans+1),'●'.repeat(ans-2)],'Combine the dots in the first two cells to obtain the third.','Figure matrix')}
 if(k===33){let a1=arrows[(n+1)%8],a2=arrows[(n+3)%8],a3=arrows[(n+5)%8],ans=arrows[(n+7)%8];return q('Complete the matrix:\n'+A+'   '+B+'   '+C+'\n'+a1+'   '+a2+'   '+a3+'\n'+B+'   '+C+'   ?',D,[ans,A,C],'Each row turns the arrow 90° clockwise at each step.','Figure matrix')}
 if(k===34){let pos=n%4,dot=n<4?'●':'▲',cols=[dot+'○','○'+dot],top=pos<2?cols[pos%2]:'○○',bot=pos>=2?cols[pos%2]:'○○';let r=x=>x.split('').reverse().join('');return q('Choose the pattern after a 180° rotation of this square:\n'+top+'\n'+bot,r(bot)+' / '+r(top),[top+' / '+bot,r(top)+' / '+r(bot),bot+' / '+top],'A half-turn swaps both rows and columns.','Spatial rotation')}
 if(k===35){let pos=n%4,z=n<4?'▲':'■',cells=Array(4).fill('·');cells[pos]=z;let pat=(a)=>a.slice(0,2).join(' ')+' / '+a.slice(2).join(' '),rot=(arr)=>[arr[2],arr[0],arr[3],arr[1]];let R=rot(cells),R2=rot(R),R3=rot(R2);return q('Which option shows the figure after a 90° clockwise rotation?\n'+cells.slice(0,2).join(' ')+'\n'+cells.slice(2).join(' '),pat(R),[pat(cells),pat(R2),pat(R3)],'Rotate the whole square one quarter-turn clockwise.','Spatial rotation')}
 if(k===36){const folds=[
 ['A square sheet is folded once in half along its vertical centreline. One hole is made away from the fold and edges.',2,'The single fold creates two layers.'],
 ['A square sheet is folded once vertically and once horizontally. One hole is made away from the folded edges.',4,'Two perpendicular folds create four layers.'],
 ['A square sheet is folded in half vertically, again vertically, then horizontally. One hole is made away from all folds.',8,'Three successive half-folds create eight layers.'],
 ['A rectangular sheet is folded once in half. Two separate holes are made away from the fold.',4,'Two holes on each of two layers.'],
 ['A square sheet is folded vertically and then horizontally. Two separate holes are made away from the folds.',8,'Two holes on each of four layers.'],
 ['A rectangular sheet is folded twice to produce four congruent layers. Three separate holes are made away from folded edges.',12,'Three holes on each of four layers.'],
 ['A square sheet is folded once along a diagonal. Three separate holes are made away from the diagonal.',6,'Three holes on each of two layers.'],
 ['A sheet is folded three times, each time in half, so the folded sheet has eight layers. Two holes are made away from folds.',16,'Two holes on each of eight layers.']
 ];let [stem,ans,why]=folds[n];return q(stem+' How many distinct holes appear when the sheet is completely unfolded?',ans,[ans-1,ans+1,ans*2],why,'Paper folding')}
 if(k===37){let a1=shapes[n],b1=shapes[(n+1)%8],c1=shapes[(n+2)%8],d1=shapes[(n+3)%8];return q('Choose the missing group:\n'+a1+b1+c1+'    '+b1+c1+a1+'    '+c1+a1+b1+'    ?',a1+b1+c1,[a1+c1+b1,c1+b1+a1,b1+a1+c1],'The first shape moves to the end each time.','Figure arrangement')}
 if(k===38){let base=shapes[n],next=shapes[(n+1)%8],last=shapes[(n+2)%8];return q('Which option differs from the other three? Each displayed group uses '+base+', '+next+' and '+last+'.',base+last+next,[base+next+last,next+last+base,last+base+next],'Three options maintain the same cyclic order; the remaining one reverses it.','Figure classification')}
 if(k===39){let x=3+n%4,y=2+Math.floor(n/4),ans=2*(x+y);return q('A rectangular arrangement of '+x+' columns by '+y+' rows is outlined with unit-length edges. How many unit edges are on its outer boundary?',ans,[x*y,x+y,ans+2].filter((v,i,L)=>v!==ans&&L.indexOf(v)===i).concat([ans-1]).slice(0,3),'Add the four outside side lengths: 2 × (columns + rows).','Spatial reasoning')}
}
const mixedPapers=Array.from({length:8},(_,p)=>shuffle(Array.from({length:40},(_,k)=>mixedReasoning(p,k)),42000+p));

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
 oir:[...mixedPapers.map((q,i)=>pack('OIR Paper '+fmt(i+1)+' · Mixed reasoning',q,20*60)),...eighty(shuffle(OIR,41217),40).map((q,i)=>pack('Foundation Drill '+fmt(i+1)+(q.length<40?' · Short':''),q,q.length*30))],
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
 {id:'oir',title:'Officer Intelligence Rating',short:'OIR',stage:'Screening',desc:'Mixed verbal and non-verbal reasoning mocks, plus foundation drills.',icon:'01',type:'Objective'},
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
const lessonFor={oir:'Start with the mixed reasoning papers for varied verbal and non-verbal practice. These are independently authored SSB-style mocks, not verified past centre papers. Practice timing is 20 minutes for 40 questions; actual timings may vary. Review the explanations after the test.',ppdt:'Review what was actually visible, the main character, coherent action, plausible outcome and narration. No official assessment or prediction.',tat:'Keep the story consistent with visible cues; assess clarity, plausibility and constructive action.',wat:'Use natural, concise responses; do not memorise model sentences or force an artificial positive response.',srt:'Review realistic actions, responsibility, safety and whether the response addresses the situation.',sd:'Use specific examples and balanced self-reflection.',gd:'Consider the lead points, evidence, listening and respectful disagreement.',gpe:'Check priorities, roles, time estimates and practical constraints.',lecturette:'Review definition, balanced arguments, examples and a clear conclusion.',teamwork:'Reflect on cooperation, initiative and inclusion.',ciq:'Answer truthfully with examples; do not memorise scripted answers.',gk:'Compare your response against the reference and revise unclear topics.'};
