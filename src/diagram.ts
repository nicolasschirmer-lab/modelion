import type {ConceptualModel, Association} from './model.ts';
export type Point={x:number,y:number};
export type Layout=ReadonlyMap<string,Point>;
export const NODE_WIDTH=240,NODE_HEIGHT=164;
const PAD=36,STEP_X=320,STEP_Y=220,COLS=3;
const MAX_X=8000,MAX_Y=12000;
const overlaps=(a:Point,b:Point)=>Math.abs(a.x-b.x)<NODE_WIDTH+48&&Math.abs(a.y-b.y)<NODE_HEIGHT+36;
export function boundedPoint(point:Point):Point {
 const clamp=(n:number,max:number)=>Number.isFinite(n)?Math.max(PAD,Math.min(max,Math.round(n))):PAD;
 return {x:clamp(point.x,MAX_X),y:clamp(point.y,MAX_Y)};
}
export function reconcileLayout(model:ConceptualModel,previous:Layout=new Map(),rename?:{from:string,to:string}):Map<string,Point>{
 const result=new Map<string,Point>();
 for(const e of model.entities){
  const existing=previous.get(rename?.to===e.name?rename.from:e.name);
  if(existing)result.set(e.name,boundedPoint(existing));
 }
 for(const e of model.entities){
  if(result.has(e.name))continue;
  // With 100 entities and a bounded grid, there is always room for the default placement.
  let index=0,point:Point;
  do{point={x:PAD+(index%COLS)*STEP_X,y:PAD+Math.floor(index/COLS)*STEP_Y};index++;}
  while([...result.values()].some(p=>overlaps(p,point)));
  result.set(e.name,point);
 }
 return result;
}
export function moveNode(layout:Layout,name:string,point:Point):Map<string,Point>{
 const result=new Map(layout);
 if(result.has(name))result.set(name,boundedPoint(point));
 return result;
}
export function diagramSize(layout:Layout):{width:number,height:number}{
 let width=780,height=410;
 for(const p of layout.values()){width=Math.max(width,p.x+NODE_WIDTH+PAD+120);height=Math.max(height,p.y+NODE_HEIGHT+PAD);}
 return{width,height};
}
export function cardinalities(r:Association):{source:string,target:string}{
 if(r.kind==='N:N')return {source:'0..N',target:r.sourceRequired?'1..N':'0..N'};
 return{source:r.optional?'0..1':'1..1',target:(r.sourceRequired?'1':'0')+(r.kind==='1:1'?'..1':'..N')};
}
type Edge={index:number,name:string,kind:string,source:string,target:string,path:string,sourceLabel:Point,targetLabel:Point,label:Point,sourceCardinality:string,targetCardinality:string};
const center=(p:Point)=>({x:p.x+NODE_WIDTH/2,y:p.y+NODE_HEIGHT/2});
function boundary(a:Point,b:Point):Point{
 const dx=b.x-a.x,dy=b.y-a.y;
 if(dx===0&&dy===0)return{x:a.x+NODE_WIDTH/2,y:a.y};
 const t=1/Math.max(Math.abs(dx)/(NODE_WIDTH/2),Math.abs(dy)/(NODE_HEIGHT/2));
 return{x:a.x+dx*t,y:a.y+dy*t};
}
function quadratic(a:Point,b:Point,c:Point,t:number):Point{
 const u=1-t;return{x:u*u*a.x+2*u*t*b.x+t*t*c.x,y:u*u*a.y+2*u*t*b.y+t*t*c.y};
}
export function diagramEdges(model:ConceptualModel,layout:Layout):Edge[]{
 const groups=new Map<string,number[]>();
 const key=(a:string,b:string)=>JSON.stringify([a,b].sort());
 for(const [index,r] of model.associations.entries()){const k=key(r.source,r.target);groups.set(k,[...(groups.get(k)??[]),index]);}
 const edges:Edge[]=[];
 for(const [index,r] of model.associations.entries()){
  const a=layout.get(r.source),b=layout.get(r.target);if(!a||!b)continue;
  if(r.source===r.target){
   const x=a.x+NODE_WIDTH,y=a.y,rank=groups.get(key(r.source,r.target))!.indexOf(index),reach=55+rank*18;
   const cards=cardinalities(r);
   edges.push({index,name:r.name,kind:r.kind,source:r.source,target:r.target,path:`M ${x} ${y+35} C ${x+reach} ${y+35} ${x+reach} ${y+125} ${x} ${y+125}`,sourceLabel:{x:x+15,y:y+35},targetLabel:{x:x+15,y:y+125},label:{x:x+reach*.75,y:y+80},sourceCardinality:cards.source,targetCardinality:cards.target});continue;
  }
  const ca=center(a),cb=center(b),start=boundary(ca,cb),end=boundary(cb,ca);
  const group=groups.get(key(r.source,r.target))!,dir=r.source<r.target?1:-1;
  const dx=cb.x-ca.x,dy=cb.y-ca.y,len=Math.hypot(dx,dy)||1;
  const offset=(group.indexOf(index)-(group.length-1)/2)*44*dir;
  const control={x:(start.x+end.x)/2-dy/len*offset,y:(start.y+end.y)/2+dx/len*offset};
  const cards=cardinalities(r);
  edges.push({index,name:r.name,kind:r.kind,source:r.source,target:r.target,path:`M ${start.x} ${start.y} Q ${control.x} ${control.y} ${end.x} ${end.y}`,sourceLabel:quadratic(start,control,end,.18),targetLabel:quadratic(start,control,end,.82),label:quadratic(start,control,end,.5),sourceCardinality:cards.source,targetCardinality:cards.target});
 }
 return edges;
}
