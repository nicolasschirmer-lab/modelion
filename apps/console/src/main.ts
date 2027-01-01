import { Component, computed, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {compileModel, validateModel, sampleModel, DATA_TYPES, RELATION_KINDS, ModelValidationError} from '../../../src/model';
import type {ConceptualModel,DataType,RelationKind} from '../../../src/model';
import {renameEntity as renameModelEntity,removeEntity as removeModelEntity} from '../../../src/editor';
import {reconcileLayout,moveNode} from '../../../src/diagram';
import type {Point} from '../../../src/diagram';
import {DiagramComponent} from './diagram.component';

type Tab='model'|'diagram'|'relational'|'dictionary'|'sql';
@Component({
 selector:'modelion-root',
 standalone:true,
 imports:[DiagramComponent],
 template:`
  <header class="topbar"><div class="brand">MODELION<span>Modélisation de données</span></div><div class="actions">
   <label class="button secondary import">Importer JSON<input type="file" accept=".json,application/json" (change)="importModel($event)"></label>
   <button class="secondary" (click)="exportJson()" [disabled]="!result().compiled">Exporter JSON</button>
  </div></header>
  <main>
   <div class="heading"><div><h1>Mon modèle de données</h1><p>Modèle conceptuel, tables relationnelles et script PostgreSQL.</p></div>
    @if(result().compiled){<span class="status ok">Modèle cohérent</span>}@else{<span class="status bad">{{ result().issues.length }} anomalie(s)</span>}
   </div>
   @if(message()){<p role="status" class="notice">{{ message() }}</p>}
   <div class="metrics"><div><strong>{{model().entities.length}}</strong><span>Entités</span></div><div><strong>{{model().associations.length}}</strong><span>Associations</span></div><div><strong>{{result().compiled?.tables?.length ?? '—'}}</strong><span>Tables dérivées</span></div></div>
   <nav class="tabs" aria-label="Vues du modèle">
    @for(item of tabs;track item.id){<button [class.selected]="tab()===item.id" [attr.aria-pressed]="tab()===item.id" (click)="tab.set(item.id)">{{item.label}}</button>}
   </nav>
   @if(result().issues.length){<section class="error" role="alert"><h2>Corrections nécessaires</h2><ul>@for(issue of result().issues;track $index){<li><strong>{{issue.path}}</strong> — {{issue.message}}</li>}</ul></section>}
   @switch(tab()){
    @case('model'){
     <section class="section"><div class="section-title"><h2>Entités et attributs</h2><button class="primary" (click)="addEntity()">+ Ajouter une entité</button></div>
      <div class="entities">
       @for(entity of model().entities;track $index;let i=$index){
        <article class="panel">
         <div class="entity-title"><label>Nom de l’entité<input data-entity-field [value]="entity.name" (input)="renameEntity(i,$event)" autocomplete="off"></label><button class="danger" (click)="removeEntity(i)" [attr.aria-label]="'Supprimer entité '+entity.name">Supprimer</button></div>
         <div class="attribute-grid labels"><span>Attribut</span><span>Type</span><span>Oblig.</span><span>Clé</span><span></span></div>
         @for(attribute of entity.attributes;track $index;let j=$index){
          <div class="attribute-grid">
           <input [value]="attribute.name" (input)="setAttribute(i,j,'name',value($event))" [attr.aria-label]="'Nom attribut '+(j+1)+' de '+entity.name">
           <select [value]="attribute.type" (change)="setAttribute(i,j,'type',value($event))" [attr.aria-label]="'Type attribut '+attribute.name">@for(type of types;track type){<option [value]="type" [selected]="type===attribute.type">{{type}}</option>}</select>
           <input type="checkbox" [checked]="attribute.required" [disabled]="attribute.primary" (change)="setAttribute(i,j,'required',checked($event))" [attr.aria-label]="'Obligatoire '+attribute.name">
           <input type="checkbox" [checked]="attribute.primary" (change)="setPrimary(i,j,checked($event))" [attr.aria-label]="'Clé primaire '+attribute.name">
           <button class="icon-button" (click)="removeAttribute(i,j)" [attr.aria-label]="'Supprimer attribut '+attribute.name">×</button>
          </div>
         }
         <button class="text-button" (click)="addAttribute(i)">+ Ajouter un attribut</button>
        </article>
       }@empty{<p class="empty">Ajoutez une première entité pour démarrer.</p>}
      </div>
     </section>
     <section class="section"><div class="section-title"><h2>Associations</h2><button class="primary" (click)="addAssociation()" [disabled]="model().entities.length<1">+ Ajouter une association</button></div>
      @for(relation of model().associations;track $index;let i=$index){
       <article class="panel relation"><label>Nom<input [attr.aria-label]="'Nom de l’association '+(i+1)" [value]="relation.name" (input)="setRelation(i,'name',value($event))"></label>
        <label>Source<select [attr.aria-label]="'Source de '+relation.name" [value]="relation.source" (change)="setRelation(i,'source',value($event))">@for(entity of model().entities;track $index){<option [value]="entity.name" [selected]="entity.name===relation.source">{{entity.name}}</option>}</select></label>
        <label>Cardinalité<select [attr.aria-label]="'Cardinalité de '+relation.name" [value]="relation.kind" (change)="setRelation(i,'kind',value($event))">@for(kind of kinds;track kind){<option [value]="kind" [selected]="kind===relation.kind">{{kind}}</option>}</select></label>
        <label>Cible<select [attr.aria-label]="'Cible de '+relation.name" [value]="relation.target" (change)="setRelation(i,'target',value($event))">@for(entity of model().entities;track $index){<option [value]="entity.name" [selected]="entity.name===relation.target">{{entity.name}}</option>}</select></label>
        <label class="check"><input type="checkbox" [checked]="relation.optional" [disabled]="relation.kind==='N:N'" (change)="setRelation(i,'optional',checked($event))"> Source facultative pour la cible</label>
        <label class="check"><input type="checkbox" [checked]="relation.sourceRequired===true" (change)="setRelation(i,'sourceRequired',checked($event))"> Participation source obligatoire (contrôle hors SQL initial)</label>
        <button class="danger" (click)="removeRelation(i)">Supprimer</button>
       </article>
      }@empty{<p class="empty">Aucune association définie.</p>}
      <p class="hint">Pour 1:N et 1:1, la clé étrangère est portée par la cible. Une association N:N génère une table de jointure.</p>
     </section>
    }
    @case('diagram'){
     <modelion-diagram [model]="model()" [layout]="layout()" (positionChange)="moveEntity($event.name,$event.point)" (resetLayout)="organizeDiagram()" (addEntity)="addEntity()" (addRelation)="addAssociation()" (rename)="renameEntity($event.index,$event.event)" (editForm)="editEntityForm($event)" (removeEntity)="removeEntity($event)" (removeRelation)="removeRelation($event)" (relationChange)="setRelation($event.index,$event.key,$event.value)"/>
    }
    @case('relational'){
     @if(result().compiled;as compiled){<section class="section"><h2>Tables dérivées (MLD / MPD)</h2><div class="entities">@for(table of compiled.tables;track table.name){<article class="panel"><h3>{{table.name}}</h3><div class="table-wrap"><table><thead><tr><th>Colonne</th><th>Type SQL</th><th>Clés</th></tr></thead><tbody>
     @for(column of table.columns;track column.name){<tr><td>{{column.name}}</td><td>{{column.sqlType}}</td><td>@if(column.primary){<span class="chip">PK</span>} @if(column.reference){<span class="chip">FK</span>} @if(column.unique){<span class="chip">UQ</span>}</td></tr>}
     </tbody></table></div></article>}</div><h2>Clés étrangères</h2><ul class="relations-list">@for(fk of compiled.foreignKeys;track $index){<li>{{fk.table}}.{{fk.column}} → {{fk.targetTable}}.{{fk.targetColumn}}</li>}</ul></section>}@else{<p class="empty">Corrigez le modèle pour générer les tables.</p>}
    }
    @case('dictionary'){
     @if(result().compiled;as compiled){<section class="section"><h2>Dictionnaire de données</h2><div class="panel table-wrap"><table><thead><tr><th>Table</th><th>Colonne</th><th>Type</th><th>Obligatoire</th><th>Clé / référence</th><th>Provenance</th></tr></thead><tbody>@for(c of compiled.dictionary;track $index){<tr><td>{{c.table}}</td><td>{{c.name}}</td><td>{{c.sqlType}}</td><td>{{c.required?'Oui':'Non'}}</td><td>{{c.primary?'PK ':''}}{{c.unique?'UQ ':''}}{{c.reference?c.reference.table+'.'+c.reference.column:(!c.primary&&!c.unique?'—':'')}}</td><td>{{c.reference?'Association : '+c.origin:'Attribut MCD'}}</td></tr>}</tbody></table></div></section>}@else{<p class="empty">Corrigez le modèle pour générer le dictionnaire.</p>}
    }
    @case('sql'){
     @if(result().compiled;as compiled){<section class="section"><div class="section-title"><h2>SQL PostgreSQL</h2><button class="primary" (click)="exportSql()">Télécharger SQL</button></div><p class="hint">Script de création initiale : aucune exécution automatique, suppression ou migration de données existantes.</p>@for(warning of compiled.participationWarnings ?? [];track warning){<p role="alert">{{warning}}</p>}<pre>{{compiled.sql}}</pre></section>}@else{<p class="empty">Aucun SQL généré tant que le modèle contient des anomalies.</p>}
    }
   }
  </main>
 `,
 styles:[`
  :host{display:block;min-height:100vh;background:#f5f7fb;color:#1c293c;font-size:15px;line-height:1.45}
  .topbar{background:#152741;color:#fff;padding:1rem max(1.25rem,calc((100vw - 76rem)/2));display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
  .brand{font-weight:760;letter-spacing:.1em;font-size:1.15rem}.brand span{display:block;font-weight:400;font-size:.8rem;color:#c7d6e8;letter-spacing:0}
  main{max-width:76rem;margin:auto;padding:2rem 1.25rem 3rem}
  h1{font-size:clamp(1.65rem,3vw,2.1rem);margin:0;line-height:1.2}h2{font-size:1.1rem;margin:0}h3{font-size:1.05rem;margin:.1rem 0 1rem}
  .heading,.section-title,.entity-title{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}.heading p{color:#53667b;margin:.5rem 0 0}.status{border-radius:1rem;padding:.4rem .8rem;font-weight:650;white-space:nowrap}.ok{background:#e2f5e9;color:#135b36}.bad{background:#fde8e8;color:#8e2020}
  .metrics{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem;margin:1.5rem 0}.metrics div{background:#fff;border:1px solid #dfe5ec;padding:1rem;border-radius:.65rem;display:flex;align-items:center;gap:.8rem}.metrics strong{font-size:1.7rem;color:#23486d}.metrics span{color:#53667b}
  .tabs{display:flex;gap:.2rem;border-bottom:1px solid #d4dce6;overflow-x:auto;margin:1rem 0 1.5rem}.tabs button{border:0;background:transparent;white-space:nowrap;color:#526477;border-bottom:3px solid transparent;border-radius:0;padding:.75rem .9rem}.tabs .selected{color:#153e69;border-color:#153e69;font-weight:700}
  .section{margin-top:1.8rem}.section-title{margin-bottom:1rem}.entities{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,32rem),1fr));gap:1rem;margin-top:1rem}
  .panel{border:1px solid #dce3eb;border-radius:.7rem;background:#fff;padding:1.15rem;min-width:0}.entity-title{align-items:flex-end;margin-bottom:1rem}.entity-title label{flex:1}
  label{display:flex;flex-direction:column;gap:.3rem;font-size:.83rem;font-weight:650;color:#485b6e}
  input:not([type=checkbox]),select{min-width:0;width:100%;box-sizing:border-box;font:inherit;background:#fff;color:#1c293c;border:1px solid #bdc9d6;border-radius:.35rem;padding:.5rem;min-height:40px}
  input[type=checkbox]{width:19px;height:19px;accent-color:#1d527e;justify-self:center}
  .attribute-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) 44px 40px 32px;align-items:center;gap:.4rem;margin-bottom:.5rem}.labels{color:#526477;font-size:.78rem;text-align:center}.labels span:first-child,.labels span:nth-child(2){text-align:left}
  button,.button{font:inherit;font-weight:600;cursor:pointer;min-height:40px;padding:.5rem .85rem;border-radius:.4rem;border:1px solid transparent;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}.primary{background:#1b4770;color:#fff}.secondary{background:transparent;color:inherit;border-color:#9bb0c6}.danger{color:#a12727;background:transparent;border-color:#edd0d0;font-size:.85rem}.text-button{background:transparent;color:#225681;border:0;padding:.4rem 0}.icon-button{border:0;background:transparent;color:#a12727;font-size:1.2rem;padding:.2rem}
  button:disabled,.button:disabled{opacity:.5;cursor:not-allowed}button:focus-visible,input:focus-visible,select:focus-visible,.import:focus-within{outline:3px solid #4683b9;outline-offset:2px}.actions{display:flex;gap:.6rem;flex-wrap:wrap}.import{position:relative;cursor:pointer}.import input{position:absolute;width:1px;height:1px;opacity:0}
  .relation{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.9rem;align-items:end;margin:.7rem 0}.check{flex-direction:row;align-items:center;grid-column:span 3}.check input{flex-shrink:0}.hint,.empty{color:#54677b;font-size:.9rem}.error{background:#fef0ef;border:1px solid #e6a19e;border-radius:.55rem;color:#861e1e;padding:1rem;margin-bottom:1rem}.error li{overflow-wrap:anywhere}.notice{padding:.75rem;background:#e8f0fa;border-radius:.4rem}
  .table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:.9rem}th,td{text-align:left;padding:.65rem;border-bottom:1px solid #e4e9f0;white-space:nowrap}th{color:#4b6176;background:#f5f7fa}.chip{font-size:.75rem;font-weight:650;color:#184c73;background:#e3edf8;padding:.15rem .35rem;border-radius:.25rem}.relations-list{padding-left:1.4rem;overflow-wrap:anywhere}pre{background:#12243a;color:#e5edf7;overflow:auto;padding:1.1rem;border-radius:.6rem;font-size:.88rem;line-height:1.6}
  @media(max-width:600px){main{padding:1.25rem .75rem}.metrics{gap:.4rem}.metrics div{padding:.65rem;flex-direction:column;align-items:flex-start;gap:.1rem}.metrics span{font-size:.78rem}.panel{padding:.75rem}.relation{grid-template-columns:1fr 1fr}.check{grid-column:span 2}.attribute-grid{gap:.2rem;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 35px 32px 26px}.labels{font-size:.7rem}.attribute-grid input:not([type=checkbox]),.attribute-grid select{padding:.35rem;font-size:.8rem}}
 `]
})
class AppComponent {
 readonly model=signal<ConceptualModel>(sampleModel());
 readonly layout=signal(reconcileLayout(this.model()));
 readonly tab=signal<Tab>('model');
 readonly message=signal('');
 private editSequence=0;
 private replaceModel(model:ConceptualModel,rename?:{from:string,to:string},reset=false){this.editSequence++;this.layout.set(reconcileLayout(model,reset?new Map():this.layout(),rename));this.model.set(model);this.message.set('');}
 readonly types=DATA_TYPES;
 readonly kinds=RELATION_KINDS;
 readonly tabs:{id:Tab,label:string}[]=[{id:'model',label:'MCD'},{id:'diagram',label:'Diagramme'},{id:'relational',label:'MLD / MPD'},{id:'dictionary',label:'Dictionnaire'},{id:'sql',label:'SQL PostgreSQL'}];
 readonly result=computed(()=>{
   try{return{compiled:compileModel(this.model()),issues:[]};}
   catch(e){return{compiled:null,issues:e instanceof ModelValidationError?e.issues:[{path:'model',message:'Erreur de compilation du modèle.'}]};}
 });
 value(e:Event){return (e.target as HTMLInputElement|HTMLSelectElement).value;}
 checked(e:Event){return (e.target as HTMLInputElement).checked;}
 private change(fn:(m:ConceptualModel)=>void){const m=structuredClone(this.model());fn(m);this.replaceModel(m);}
 private unique(base:string,names:string[]){let i=1;while(names.includes(base+'_'+i))i++;return base+'_'+i;}
 moveEntity(name:string,point:Point){this.layout.set(moveNode(this.layout(),name,point));}
 organizeDiagram(){this.layout.set(reconcileLayout(this.model()));}
 editEntityForm(index:number){this.tab.set('model');requestAnimationFrame(()=>{const input=document.querySelectorAll<HTMLInputElement>('input[data-entity-field]')[index];input?.focus();input?.scrollIntoView({block:'center',behavior:'smooth'});});}
 addEntity(){this.change(m=>m.entities.push({name:this.unique('entite',m.entities.map(e=>e.name)),attributes:[{name:'id',type:'uuid',required:true,primary:true}]}));}
 renameEntity(i:number,event:Event){const input=event.target as HTMLInputElement;try{const old=this.model().entities[i].name;this.replaceModel(renameModelEntity(this.model(),i,input.value),{from:old,to:input.value});}catch(e){input.value=this.model().entities[i].name;this.message.set(e instanceof Error?e.message:'Renommage refusé.');}}
 removeEntity(i:number){const r=removeModelEntity(this.model(),i);this.replaceModel(r.model);this.message.set('Entité supprimée'+(r.removedAssociations?' avec '+r.removedAssociations+' association(s) liée(s).':'.'));}
 addAttribute(i:number){this.change(m=>{const e=m.entities[i];e.attributes.push({name:this.unique('champ',e.attributes.map(a=>a.name)),type:'text',required:false,primary:false});});}
 removeAttribute(i:number,j:number){this.change(m=>m.entities[i].attributes.splice(j,1));}
 setAttribute(i:number,j:number,key:'name'|'type'|'required',v:string|boolean){this.change(m=>{const a=m.entities[i].attributes[j];if(key==='name')a.name=String(v);else if(key==='type')a.type=v as DataType;else a.required=Boolean(v);});}
 setPrimary(i:number,j:number,checked:boolean){this.change(m=>{const attrs=m.entities[i].attributes;attrs[j].primary=checked;if(checked)attrs[j].required=true;});}
 addAssociation(){this.change(m=>{if(m.entities.length<1)return;m.associations.push({name:this.unique('association',m.associations.map(r=>r.name)),source:m.entities[0].name,target:(m.entities[1]??m.entities[0]).name,kind:'1:N',optional:false});});}
 removeRelation(i:number){this.change(m=>m.associations.splice(i,1));}
 setRelation(i:number,key:'name'|'source'|'target'|'kind'|'optional'|'sourceRequired',v:string|boolean){this.change(m=>{const r=m.associations[i];if(key==='sourceRequired')r.sourceRequired=Boolean(v);else if(key==='optional')r.optional=Boolean(v);else if(key==='kind'){r.kind=v as RelationKind;if(r.kind==='N:N')r.optional=false;}else r[key]=String(v);});}
 async importModel(e:Event){
   const input=e.target as HTMLInputElement,file=input.files?.[0];if(!file)return;
   input.value='';const sequence=++this.editSequence;this.message.set('Import en cours…');
   if(file.size>1024*1024){this.message.set('Import refusé : fichier supérieur à 1 Mio. Le modèle a été conservé.');return;}
   try{
    const model=validateModel(JSON.parse(await file.text()));compileModel(model);
    if(sequence!==this.editSequence)return;
    this.replaceModel(model,undefined,true);this.tab.set('model');this.message.set('Modèle importé.');
   }catch(error){
    if(sequence!==this.editSequence)return;
    this.message.set(error instanceof ModelValidationError?'Import refusé : '+error.issues[0]?.message+' Le modèle a été conservé.':'Import refusé : JSON invalide. Le modèle a été conservé.');
   }
 }
 private download(name:string,content:string,type:string){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 exportJson(){if(this.result().compiled)this.download('modelion.json',JSON.stringify(this.model(),null,2)+'\n','application/json');}
 exportSql(){const r=this.result().compiled;if(r)this.download('modelion.sql',r.sql,'text/plain');}
}
bootstrapApplication(AppComponent).catch(console.error);
