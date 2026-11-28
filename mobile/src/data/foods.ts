// Sample food database ported from the prototype. Values are per serving and approximate.
// The real app adds USDA FoodData Central (generic foods) and Open Food Facts (packaged products).
import type { Food } from '@/lib/types';

type Base = Omit<Food, 'sug' | 'sat' | 'sod' | 'chol' | 'va' | 'vc' | 'vd' | 'b12' | 'ca' | 'fe' | 'pot'>;

const BASE: Base[] = [
 {id:'egg',name:'Egg, large',serving:'1 egg',cal:72,p:6.3,c:.4,f:4.8,fib:0,k:['egg','eggs']},
 {id:'banana',name:'Banana, medium',serving:'1 banana',cal:105,p:1.3,c:27,f:.4,fib:3.1,k:['banana','bananas']},
 {id:'apple',name:'Apple, medium',serving:'1 apple',cal:95,p:.5,c:25,f:.3,fib:4.4,k:['apple','apples']},
 {id:'pb',name:'Peanut butter',serving:'1 tbsp',cal:95,p:3.5,c:3.5,f:8,fib:.9,k:['peanut butter','pb']},
 {id:'toast',name:'Whole wheat toast',serving:'1 slice',cal:80,p:4,c:14,f:1,fib:2,k:['toast','bread','slice of bread']},
 {id:'coffee',name:'Coffee, brewed',serving:'8 fl oz',cal:2,p:.3,c:0,f:0,fib:0,k:['coffee']},
 {id:'latte',name:'Latte, 2% milk',serving:'12 fl oz',cal:150,p:10,c:15,f:6,fib:0,k:['latte']},
 {id:'avocado',name:'Avocado',serving:'1 avocado',cal:240,p:3,c:12.8,f:22,fib:10,k:['avocado','avocados']},
 {id:'sweetpotato',name:'Sweet potato, baked',serving:'1 medium',cal:103,p:2.3,c:24,f:.2,fib:3.8,k:['sweet potato','sweet potatoes']},
 {id:'chicken',name:'Chicken breast, grilled',serving:'4 oz',cal:187,p:35,c:0,f:4,fib:0,k:['chicken','chicken breast']},
 {id:'caesar',name:'Caesar salad with chicken',serving:'1 bowl',cal:450,p:32,c:18,f:28,fib:4,k:['caesar','caesar salad']},
 {id:'yogurt',name:'Greek yogurt, plain nonfat',serving:'170 g',cal:100,p:17,c:6,f:.7,fib:0,k:['greek yogurt','yogurt']},
 {id:'oatmeal',name:'Oatmeal, cooked',serving:'1 cup',cal:166,p:6,c:28,f:3.6,fib:4,k:['oatmeal','oats','porridge']},
 {id:'blueberries',name:'Blueberries',serving:'1 cup',cal:84,p:1.1,c:21,f:.5,fib:3.6,k:['blueberries','berries']},
 {id:'rice',name:'Brown rice, cooked',serving:'1 cup',cal:216,p:5,c:45,f:1.8,fib:3.5,k:['rice','brown rice']},
 {id:'salmon',name:'Salmon, baked',serving:'4 oz',cal:233,p:25,c:0,f:14,fib:0,k:['salmon']},
 {id:'broccoli',name:'Broccoli, steamed',serving:'1 cup',cal:55,p:3.7,c:11,f:.6,fib:5.1,k:['broccoli']},
 {id:'almonds',name:'Almonds',serving:'1 oz',cal:164,p:6,c:6,f:14,fib:3.5,k:['almonds','nuts']},
 {id:'milk',name:'Milk, 2%',serving:'1 cup',cal:122,p:8,c:12,f:4.8,fib:0,k:['milk']},
 {id:'cheddar',name:'Cheddar cheese',serving:'1 slice',cal:113,p:7,c:.4,f:9.3,fib:0,k:['cheese','cheddar']},
 {id:'turkeysand',name:'Turkey sandwich',serving:'1 sandwich',cal:360,p:24,c:38,f:12,fib:4,k:['turkey sandwich','sandwich']},
 {id:'pizza',name:'Cheese pizza',serving:'1 slice',cal:285,p:12,c:36,f:10,fib:2.5,k:['pizza']},
 {id:'pasta',name:'Pasta with marinara',serving:'1 cup',cal:250,p:8,c:46,f:4,fib:4,k:['pasta','spaghetti']},
 {id:'orange',name:'Orange, medium',serving:'1 orange',cal:62,p:1.2,c:15,f:.2,fib:3.1,k:['orange','oranges']},
 {id:'shake',name:'Protein shake',serving:'1 scoop',cal:120,p:24,c:3,f:1.5,fib:1,k:['protein shake','shake','protein']},
 {id:'quinoa',name:'Quinoa, cooked',serving:'1 cup',cal:222,p:8,c:39,f:3.6,fib:5,k:['quinoa']},
 {id:'beans',name:'Black beans',serving:'1/2 cup',cal:114,p:7.6,c:20,f:.5,fib:7.5,k:['beans','black beans']},
 {id:'oil',name:'Olive oil',serving:'1 tbsp',cal:119,p:0,c:0,f:13.5,fib:0,k:['olive oil','oil']},
 {id:'chocolate',name:'Dark chocolate',serving:'1 oz',cal:170,p:2.2,c:13,f:12,fib:3.1,k:['chocolate','dark chocolate']},
 {id:'hummus',name:'Hummus',serving:'2 tbsp',cal:70,p:2,c:4,f:5,fib:1.5,k:['hummus']},
 {id:'carrots',name:'Baby carrots',serving:'1 cup',cal:50,p:.9,c:12,f:.2,fib:4.2,k:['carrots','carrot']},
 {id:'cookie',name:'Chocolate chip cookie',serving:'1 cookie',cal:78,p:.9,c:10,f:4,fib:.3,k:['cookie','cookies']},
 {id:'tacos',name:'Chicken taco',serving:'1 taco',cal:210,p:14,c:20,f:8,fib:2,k:['taco','tacos']},
 {id:'burrito',name:'Bean & rice burrito',serving:'1 burrito',cal:520,p:18,c:78,f:14,fib:11,k:['burrito']},
 {id:'stirfry',name:'Tofu vegetable stir-fry',serving:'1.5 cups',cal:310,p:18,c:22,f:17,fib:5,k:['stir fry','stir-fry','tofu']},
 {id:'whitebread',name:'White bread',serving:'1 slice',cal:75,p:2.6,c:14,f:1,fib:.7,k:['white bread']},
 {id:'sourdough',name:'Sourdough bread',serving:'1 slice',cal:120,p:4.5,c:23,f:.8,fib:1,k:['sourdough']},
 {id:'multigrain',name:'Multigrain bread',serving:'1 slice',cal:100,p:5,c:17,f:1.5,fib:3,k:['multigrain bread','multigrain']},
 {id:'pbcrunchy',name:'Crunchy peanut butter',serving:'1 tbsp',cal:95,p:3.8,c:3.4,f:8.1,fib:1.3,k:['crunchy peanut butter']},
 {id:'pbnatural',name:'Natural peanut butter',serving:'1 tbsp',cal:100,p:4,c:3,f:8.5,fib:1,k:['natural peanut butter']},
 {id:'strawjam',name:'Strawberry jam',serving:'1 tbsp',cal:50,p:0,c:13,f:0,fib:.2,k:['strawberry jam','jam']},
 {id:'grapejelly',name:'Grape jelly',serving:'1 tbsp',cal:50,p:0,c:13,f:0,fib:.2,k:['grape jelly','jelly']},
 {id:'granola',name:'Oat honey granola bar',serving:'1 bar',cal:95,p:1.5,c:14.5,f:3.5,fib:1,k:['granola bar','granola'],barcode:'012345678912',pkg:true},
 {id:'cola',name:'Cola, can',serving:'12 fl oz',cal:140,p:0,c:39,f:0,fib:0,k:['cola','soda','coke'],barcode:'004900000044',pkg:true},
 {id:'vyogurt',name:'Vanilla Greek yogurt cup',serving:'1 cup (150 g)',cal:120,p:12,c:14,f:2,fib:0,k:['vanilla yogurt'],barcode:'070000123456',pkg:true},
];

/** [serving weight g, sugars g, saturated fat g, sodium mg, cholesterol mg] */
const LABEL: Record<string, [number, number, number, number, number]> = {egg:[50,.2,1.6,71,186],banana:[118,14,.1,1,0],apple:[182,19,.1,2,0],pb:[16,1.5,1.6,70,0],toast:[28,1.6,.2,132,0],
 coffee:[237,0,0,5,0],latte:[355,14,3.5,140,25],avocado:[150,1,3.2,11,0],sweetpotato:[114,7.4,.1,41,0],chicken:[113,0,1.1,84,96],
 caesar:[300,4,6,1100,85],yogurt:[170,5.5,.2,61,9],oatmeal:[234,.6,.7,9,0],blueberries:[148,15,0,1,0],rice:[195,.7,.4,10,0],
 salmon:[113,0,2.5,69,71],broccoli:[156,2.2,.1,64,0],almonds:[28,1.2,1.1,0,0],milk:[244,12,3.1,115,20],cheddar:[28,.1,5.3,174,28],
 turkeysand:[220,6,3,1150,45],pizza:[107,3.8,4.8,640,18],pasta:[250,8,.6,520,0],orange:[131,12,0,0,0],shake:[32,1,.5,150,30],
 quinoa:[185,1.6,.4,13,0],beans:[86,.3,.1,1,0],oil:[14,0,1.9,0,0],chocolate:[28,6.8,6.9,6,1],hummus:[30,.1,.7,115,0],
 carrots:[128,6,0,100,0],cookie:[16,5.5,1.3,50,4],tacos:[100,2,3,420,35],burrito:[300,3,5,1100,10],stirfry:[330,9,2.5,780,0],
 whitebread:[25,1.4,.2,130,0],sourdough:[50,1,.2,260,0],multigrain:[38,2.5,.3,160,0],pbcrunchy:[16,1.4,1.6,70,0],pbnatural:[16,1,1.3,2,0],
 strawjam:[20,10,0,6,0],grapejelly:[20,10,0,5,0],granola:[24,5.5,.5,90,0],cola:[368,39,0,45,0],vyogurt:[150,11,1.3,55,10]};

/** [vitamin A mcg RAE, vitamin C mg, vitamin D mcg, vitamin B12 mcg, calcium mg, iron mg, potassium mg] */
const VIT: Record<string, [number, number, number, number, number, number, number]> = {egg:[80,0,1.1,.45,28,.9,69],banana:[4,10,0,0,6,.3,422],apple:[5,8.4,0,0,11,.2,195],pb:[0,0,0,0,7,.3,90],toast:[0,0,0,0,30,.8,70],
 coffee:[0,0,0,0,5,0,116],latte:[110,0,2.5,1.2,380,.1,470],avocado:[10,15,0,0,18,.8,728],sweetpotato:[1100,22,0,0,43,.8,542],
 chicken:[10,0,.1,.4,17,1.2,290],caesar:[300,10,.2,.5,150,2,500],yogurt:[0,0,0,1.3,190,.1,240],oatmeal:[0,0,0,0,21,2.1,164],
 blueberries:[4.4,14,0,0,9,.4,114],rice:[0,0,0,0,20,.8,154],salmon:[15,0,14,3.5,17,.4,430],broccoli:[120,101,0,0,62,1,457],
 almonds:[0,0,0,0,76,1,208],milk:[135,0,2.9,1.3,293,0,342],cheddar:[75,0,.2,.2,200,.2,21],turkeysand:[20,2,.2,.6,120,2.5,380],
 pizza:[70,1,.2,.5,200,2.6,180],pasta:[40,8,0,0,40,2.5,380],orange:[14,70,0,0,52,.1,237],shake:[0,0,1,1,150,1,160],
 quinoa:[1.8,0,0,0,31,2.8,318],beans:[0,0,0,0,23,1.8,305],oil:[0,0,0,0,0,.1,0],chocolate:[1,0,0,0,20,3.4,203],hummus:[0,0,0,0,11,.7,70],
 carrots:[880,3.8,0,0,41,1.1,300],cookie:[10,0,0,0,5,.4,30],tacos:[30,3,.1,.3,60,1.3,230],burrito:[40,4,0,0,140,4.5,650],
 stirfry:[300,40,0,0,350,3.5,600],whitebread:[0,0,0,0,40,.9,30],sourdough:[0,0,0,0,20,1.5,60],multigrain:[0,0,0,0,40,1,80],
 pbcrunchy:[0,0,0,0,7,.3,105],pbnatural:[0,0,0,0,8,.3,105],strawjam:[0,1.8,0,0,4,.1,15],grapejelly:[0,.2,0,0,1,0,11],
 granola:[0,0,0,0,15,.7,70],cola:[0,0,0,0,7,.1,4],vyogurt:[0,0,0,.8,150,0,200]};

export const BUILTIN_FOODS: Food[] = BASE.map((b) => {
  const [g, sug, sat, sod, chol] = LABEL[b.id] ?? [undefined, 0, 0, 0, 0];
  const [va, vc, vd, b12, ca, fe, pot] = VIT[b.id] ?? [0, 0, 0, 0, 0, 0, 0];
  return { ...b, g, sug, sat, sod, chol, va, vc, vd, b12, ca, fe, pot };
});
