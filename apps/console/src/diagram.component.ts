import {Component,computed,input,output,signal} from '@angular/core';
import type {ConceptualModel,Entity,Association} from '../../../src/model';
import {RELATION_KINDS} from '../../../src/model';
import {diagramEdges,diagramSize,NODE_HEIGHT,NODE_WIDTH} from '../../../src/diagram';
import type {Layout,Point} from '../../../src/diagram';

@Component({
 selector:'modelion-diagram',standalone:true,
 template:`
 <section class="diagram">
  <div class="toolbar">
   <div><h2>Diagramme MCD</h2><p>Déplacez les entités, puis sélectionnez une entité ou une association pour la modifier.</p></div>
   <div class="tools">
    <button class="primary" (click)="createEntity()">+ Entité</button>
    <button class="secondary" [disabled]="model().entities.length<1" (click)="createRelation()">+ Association</button>
    <button class="secondary" (click)="resetLayout.emit()">Réorganiser</button>
    <div class="zoom" aria-label="Zoom du diagramme">
     <button (click)="changeZoom(-.2)" [disabled]="zoom()<=.6" aria-label="Réduire le zoom">−</button>
     <button (click)="zoom.set(1)" aria-label="Réinitialiser le zoom">{{zoomPercent()}} %</button>
     <button (click)="changeZoom(.2)" [disabled]="zoom()>=1.4" aria-label="Augmenter le zoom">+</button>
    </div>
   </div>
  </div>
  <div class="workshop">
   <div class="viewport" #viewport tabindex="0" role="region" aria-label="Zone de diagramme défilable">
    <div class="scaled" [style.width.px]="size().width*zoom()" [style.height.px]="size().height*zoom()">
     <div class="canvas" [style.width.px]="size().width" [style.height.px]="size().height" [style.transform]="'scale('+zoom()+')'">
      <svg class="connections" [attr.width]="size().width" [attr.height]="size().height" aria-hidden="true">
       @for(edge of edges();track edge.index){
        <g [class.active-edge]="selectedRelation()===edge.index" [attr.data-relation]="edge.name">
         <path [attr.d]="edge.path" fill="none" />
         <text [attr.x]="edge.sourceLabel.x" [attr.y]="edge.sourceLabel.y-8">{{edge.sourceCardinality}}</text>
         <text [attr.x]="edge.targetLabel.x" [attr.y]="edge.targetLabel.y-8">{{edge.targetCardinality}}</text>
         <text class="edge-name" [attr.x]="edge.label.x" [attr.y]="edge.label.y+17">{{edge.name}} · {{edge.kind}}</text>
        </g>
       }
      </svg>
      @for(entity of model().entities;track $index;let i=$index){
       @if(layout().get(entity.name);as pos){
        <article class="node" [class.selected]="selectedEntity()===i" [attr.data-entity]="entity.name" [attr.data-x]="pos.x" [attr.data-y]="pos.y" [style.left.px]="pos.x" [style.top.px]="pos.y" [style.width.px]="nodeWidth" [style.height.px]="nodeHeight">
         <button class="node-handle" [attr.aria-label]="'Déplacer '+entity.name" [attr.aria-pressed]="selectedEntity()===i" (click)="selectEntity(i)" (pointerdown)="startDrag($event,i,viewport)" (pointermove)="drag($event,viewport)" (pointerup)="stopDrag($event)" (pointercancel)="stopDrag($event)" (lostpointercapture)="stopDrag($event)" (keydown)="moveWithKeys($event,i)">
          <span class="node-icon" aria-hidden="true">▦</span><strong [title]="entity.name">{{entity.name}}</strong><span class="grip" aria-hidden="true">⠿</span>
         </button>
         <div class="node-body" (click)="selectEntity(i)">
          @for(a of entity.attributes.slice(0,3);track $index){
           <div class="field"><span class="key" [class.primary-key]="a.primary">{{a.primary?'PK':a.required?'Req':'·'}}</span><span class="attr" [title]="a.name">{{a.name}}</span><span class="type">{{a.type}}</span></div>
          }
          @if(entity.attributes.length>3){<div class="more">+ {{entity.attributes.length-3}} attribut(s)</div>}
         </div>
        </article>
       }
      } @empty{<p class="blank">Ajoutez une entité pour démarrer le diagramme.</p>}
     </div>
    </div>
   </div>
   <aside class="inspector">
    <h3>Propriétés</h3>
    @if(activeEntity();as active){
     <label>Nom de l’entité<input [value]="active.name" (input)="rename.emit({index:selectedEntity()!,event:$event})" autocomplete="off"></label>
     <p class="subtle">{{active.attributes.length}} attribut(s) · {{associationCount(active.name)}} association(s)</p>
     <button class="secondary wide" (click)="editForm.emit(selectedEntity()!)">Modifier les attributs</button>
     <button class="danger wide" (click)="removeEntity.emit(selectedEntity()!);selectedEntity.set(null)">Supprimer cette entité</button>
    }
    @if(activeRelation();as relation){
     <label>Nom de l’association<input [value]="relation.name" (input)="relationChange.emit({index:selectedRelation()!,key:'name',value:val($event)})"></label>
     <label>Source<select aria-label="Source" [value]="relation.source" (change)="relationChange.emit({index:selectedRelation()!,key:'source',value:val($event)})">@for(e of model().entities;track $index){<option [value]="e.name" [selected]="e.name===relation.source">{{e.name}}</option>}</select></label>
     <label>Cardinalité du diagramme<select aria-label="Cardinalité du diagramme" [value]="relation.kind" (change)="relationChange.emit({index:selectedRelation()!,key:'kind',value:val($event)})">@for(kind of kinds;track kind){<option [value]="kind" [selected]="kind===relation.kind">{{kind}}</option>}</select></label>
     <label>Cible<select aria-label="Cible" [value]="relation.target" (change)="relationChange.emit({index:selectedRelation()!,key:'target',value:val($event)})">@for(e of model().entities;track $index){<option [value]="e.name" [selected]="e.name===relation.target">{{e.name}}</option>}</select></label>
     <label class="check"><input type="checkbox" [checked]="relation.optional" [disabled]="relation.kind==='N:N'" (change)="relationChange.emit({index:selectedRelation()!,key:'optional',value:checked($event)})">Source facultative pour la cible</label>
     <label class="check"><input type="checkbox" [checked]="relation.sourceRequired===true" (change)="relationChange.emit({index:selectedRelation()!,key:'sourceRequired',value:checked($event)})">Participation source obligatoire (hors SQL initial)</label>
     <button class="danger wide" (click)="removeRelation.emit(selectedRelation()!);selectedRelation.set(null)">Supprimer l’association</button>
    }
    @if(!activeEntity()&&!activeRelation()){<p class="subtle">Sélectionnez un élément du diagramme.</p>}
    <div class="relation-list">
     <h3>Associations</h3>
     @for(r of model().associations;track $index;let i=$index){
      <button class="relation-item" [class.chosen]="selectedRelation()===i" [attr.aria-label]="'Modifier association '+r.name" [attr.aria-pressed]="selectedRelation()===i" (click)="selectRelation(i)">
       <strong>{{r.name}}</strong><span>{{r.source}} · {{r.kind}} · {{r.target}}</span>
      </button>
     }@empty{<p class="subtle">Aucune association.</p>}
    </div>
   </aside>
  </div>
  <p class="help">Clavier : flèches sur une entité pour la déplacer, Maj + flèche pour un déplacement plus grand. Les cardinalités indiquent le nombre d’occurrences à chaque extrémité.</p>
 </section>`,
 styles:[`
 :host{display:block;min-width:0}.diagram{min-width:0}.toolbar{display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;flex-wrap:wrap;margin-bottom:1rem}h2,h3{margin:0;color:#1b324c}h2{font-size:1.13rem}h3{font-size:1rem}.toolbar p,.subtle,.help{font-size:.85rem;color:#526477;margin:.35rem 0}.tools{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}
 button{font:inherit;font-weight:600;cursor:pointer;border:1px solid #c9d6e4;border-radius:.42rem;background:white;color:#214869;padding:.5rem .65rem;min-height:40px}button:hover:not(:disabled){background:#e8f1fa}button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,input:focus-visible,select:focus-visible,.viewport:focus-visible{outline:3px solid #4986b9;outline-offset:2px}.primary{background:#1b4770;color:#fff;border-color:#1b4770}.primary:hover:not(:disabled){background:#245d8e}.danger{color:#982525;border-color:#efd3d3}.zoom{display:flex;gap:2px}.zoom button{font-size:.85rem;padding:.3rem .55rem}
 .workshop{display:grid;grid-template-columns:minmax(0,1fr) minmax(205px,245px);gap:.8rem;min-width:0}.viewport{height:470px;border:1px solid #cfdae6;border-radius:.7rem;overflow:auto;background-color:#f8fafc;position:relative;overscroll-behavior:contain}.scaled{position:relative;overflow:hidden}.canvas{transform-origin:top left;position:absolute;inset:0;background-image:radial-gradient(#d3deea 1px,transparent 1px);background-size:20px 20px}.connections{position:absolute;inset:0;pointer-events:none;overflow:visible}.connections path{stroke:#7391b1;stroke-width:2}.connections text{font:600 12px system-ui;fill:#375d82;text-anchor:middle;paint-order:stroke;stroke:#f8fafc;stroke-width:5px;stroke-linejoin:round}.connections .edge-name{font-size:11px;fill:#294f72}.connections .active-edge path{stroke:#17629d;stroke-width:3}.connections .active-edge text{fill:#123d61;font-weight:800}
 .node{position:absolute;box-sizing:border-box;border:1px solid #b8cbdc;border-radius:.55rem;background:white;box-shadow:0 3px 8px #18334c12;overflow:hidden}.node.selected{border:2px solid #226398;box-shadow:0 0 0 3px #22639820}.node-handle{width:100%;height:43px;min-height:43px;border:none;border-bottom:1px solid #d5e0eb;border-radius:0;background:#eaf1f8;padding:.5rem .65rem;display:flex;align-items:center;gap:.55rem;text-align:left;touch-action:none;cursor:grab}.node-handle:active{cursor:grabbing}.node-handle strong{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.92rem}.node-icon{font-size:1rem;color:#245a82}.grip{color:#7890a6;font-size:1.1rem}.node-body{padding:.35rem .65rem;cursor:pointer}.field{display:grid;grid-template-columns:29px minmax(0,1fr) auto;gap:.25rem;align-items:center;min-height:26px;font-size:.77rem;border-bottom:1px solid #edf1f5}.key{color:#65798a;font-size:.68rem}.primary-key{font-weight:750;color:#205d8b}.attr{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#21374d}.type{font-size:.68rem;color:#6b7c8d}.more{font-size:.7rem;color:#617588;margin-top:.35rem}.blank{padding:1rem;color:#53677b}
 .inspector{min-width:0;border:1px solid #dce5ed;border-radius:.7rem;background:white;padding:.9rem;align-self:start;max-height:470px;overflow:auto}.inspector h3{margin-bottom:.75rem}.inspector label{display:flex;flex-direction:column;gap:.3rem;font-size:.78rem;font-weight:650;color:#485b6e;margin:.6rem 0}.inspector input:not([type=checkbox]),.inspector select{box-sizing:border-box;width:100%;min-width:0;font:inherit;min-height:40px;padding:.45rem;border:1px solid #becbd8;border-radius:.35rem;background:#fff;color:#20374c}.inspector .check{flex-direction:row;align-items:center}.check input{width:18px;height:18px;flex-shrink:0;accent-color:#1b4770}.wide{width:100%;margin-top:.45rem}.relation-list{border-top:1px solid #e4e9ef;margin-top:1rem;padding-top:.8rem}.relation-item{display:flex;flex-direction:column;gap:.15rem;text-align:left;width:100%;min-width:0;margin-bottom:.4rem;font-size:.78rem;background:#f7fafc}.relation-item strong,.relation-item span{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.relation-item span{font-size:.69rem;color:#546a7f}.relation-item.chosen{border-color:#276999;background:#e6f0fa}.help{margin-top:.75rem}
 @media(max-width:850px){.workshop{grid-template-columns:minmax(0,1fr)}.viewport{height:420px}.inspector{max-height:none}.toolbar{gap:.65rem}}
 @media(max-width:480px){.toolbar p{font-size:.8rem}.tools{gap:.3rem}.tools button{font-size:.8rem;padding:.4rem .5rem}.viewport{height:380px}}
 `]
})
export class DiagramComponent{
 readonly model=input.required<ConceptualModel>();readonly layout=input.required<Layout>();
 readonly positionChange=output<{name:string,point:Point}>();readonly resetLayout=output<void>();readonly addEntity=output<void>();readonly addRelation=output<void>();
 readonly rename=output<{index:number,event:Event}>();readonly editForm=output<number>();readonly removeEntity=output<number>();readonly removeRelation=output<number>();
 readonly relationChange=output<{index:number,key:'name'|'source'|'target'|'kind'|'optional'|'sourceRequired',value:string|boolean}>();
 readonly selectedEntity=signal<number|null>(null);readonly selectedRelation=signal<number|null>(null);
 readonly activeEntity=computed(()=>this.selectedEntity()===null?null:this.model().entities[this.selectedEntity()!]??null);
 readonly activeRelation=computed(()=>this.selectedRelation()===null?null:this.model().associations[this.selectedRelation()!]??null);
 readonly zoom=signal(1);readonly zoomPercent=computed(()=>Math.round(this.zoom()*100));readonly nodeWidth=NODE_WIDTH;readonly nodeHeight=NODE_HEIGHT;readonly kinds=RELATION_KINDS;
 readonly size=computed(()=>diagramSize(this.layout()));readonly edges=computed(()=>diagramEdges(this.model(),this.layout()));
 private dragging:{name:string,id:number,x:number,y:number,left:number,top:number,pos:Point}|null=null;
 createEntity(){const i=this.model().entities.length;this.addEntity.emit();this.selectEntity(i);}
 createRelation(){const i=this.model().associations.length;this.addRelation.emit();this.selectRelation(i);}
 selectEntity(i:number){this.selectedEntity.set(i);this.selectedRelation.set(null);}
 selectRelation(i:number){this.selectedRelation.set(i);this.selectedEntity.set(null);}
 associationCount(name:string){return this.model().associations.filter(r=>r.source===name||r.target===name).length;}
 val(e:Event){return (e.target as HTMLInputElement|HTMLSelectElement).value;}checked(e:Event){return (e.target as HTMLInputElement).checked;}
 changeZoom(delta:number){this.zoom.set(Math.min(1.4,Math.max(.6,Math.round((this.zoom()+delta)*10)/10)));this.dragging=null;}
 startDrag(event:PointerEvent,index:number,viewport:HTMLElement){
  if(event.button!==0||this.dragging)return;
  const name=this.model().entities[index]?.name,pos=name!==undefined?this.layout().get(name):undefined;if(name===undefined||!pos)return;
  this.selectEntity(index);
  const handle=event.currentTarget as HTMLElement;handle.setPointerCapture(event.pointerId);
  this.dragging={name,id:event.pointerId,x:event.clientX,y:event.clientY,left:viewport.scrollLeft,top:viewport.scrollTop,pos:{...pos}};
 }
 drag(event:PointerEvent,viewport:HTMLElement){
  const d=this.dragging;if(!d||event.pointerId!==d.id)return;
  const scale=this.zoom();
  this.positionChange.emit({name:d.name,point:{x:d.pos.x+(event.clientX-d.x+viewport.scrollLeft-d.left)/scale,y:d.pos.y+(event.clientY-d.y+viewport.scrollTop-d.top)/scale}});
 }
 stopDrag(event:PointerEvent){if(this.dragging?.id===event.pointerId)this.dragging=null;}
 moveWithKeys(event:KeyboardEvent,index:number){
  const offsets:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const delta=offsets[event.key];if(!delta)return;
  const name=this.model().entities[index]?.name,pos=name!==undefined?this.layout().get(name):undefined;if(name===undefined||!pos)return;
  event.preventDefault();this.selectEntity(index);const step=event.shiftKey?40:10;
  this.positionChange.emit({name,point:{x:pos.x+delta[0]*step,y:pos.y+delta[1]*step}});
 }
}
