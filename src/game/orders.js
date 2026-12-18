import { INGREDIENTS, levelParams } from '../config.js';
const randomInt=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;
export function generateOrder(level=1){
 const [min,max]=levelParams(level).order;
 const order=Object.fromEntries(INGREDIENTS.map(({id})=>[id,0]));
 const total=randomInt(min,max);
 for(let i=0;i<total;i++) order[INGREDIENTS[Math.floor(Math.random()*INGREDIENTS.length)].id]++;
 if(!order.falafel){ // every pita has falafel; swap one item instead of enlarging the order
  const others=INGREDIENTS.filter(({id})=>order[id]>0);
  order[others[Math.floor(Math.random()*others.length)].id]--; order.falafel=1;
 }
 return order;
}
export function orderIsExact(pita,order){return INGREDIENTS.every(({id})=>(pita?.[id]??0)===(order?.[id]??0));}
export function makeEmptyPita(){return Object.fromEntries(INGREDIENTS.map(({id})=>[id,0]));}
