import { GAME_CONFIG, INGREDIENTS } from '../config.js';
import { makeEmptyPita, generateOrder } from './orders.js';
export function createGameState(){
 const activeOrder=generateOrder(1);
 return {phase:'start',score:0,queue:[],
  trays:INGREDIENTS.map(({id})=>({id,stockUnits:10})), pita:null,activeOrder,
  remainingCounts:{...activeOrder},workerOpen:false,served:0,refillTimer:0,slowTimer:0,elapsed:0,
  gameOver:false,offenderId:null,jailTimer:0,
  tapeAnchorScore:0,tapePlaying:false,tapePlayTimer:0,radioAwayTimer:0,
  cat:null,catTimer:GAME_CONFIG.catFirstDelay,catSeen:false,catShooed:false,doubleNext:false,practice:false,noLose:false,crying:false,attentionTimer:0,
  toolsBroken:false,shift:null, // a running service shift, see shifts.js
  stats:{pitas:0,fed:{},doubles:0,perfect:0,extras:0,shooed:0,saved:0,bigBites:0,cries:0,pounds:0,emptied:false,peak:0,comforted:0,supplied:0,doublePoints:0,bossFast:0,spatula:0}};
}
export function resetPita(state){state.pita=null;}
export function startPita(state){if(state.pita)return false;state.pita=makeEmptyPita();return true;}
