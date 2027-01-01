import type {ConceptualModel} from './model.ts';

/** Keep references unambiguous during name edits, including invalid intermediate identifiers. */
export function renameEntity(model:ConceptualModel,index:number,name:string):ConceptualModel {
 const entity=model.entities[index];
 if(!entity)throw new Error('Entité inexistante.');
 if(model.entities.some((e,i)=>i!==index&&e.name===name)){
   throw new Error('Ce nom d’entité est déjà utilisé. Le modèle a été conservé.');
 }
 const next=structuredClone(model);
 next.entities[index].name=name;
 for(const relation of next.associations){
   if(relation.source===entity.name)relation.source=name;
   if(relation.target===entity.name)relation.target=name;
 }
 return next;
}
export function removeEntity(model:ConceptualModel,index:number):{model:ConceptualModel,removedAssociations:number} {
 if(!model.entities[index])throw new Error('Entité inexistante.');
 const next=structuredClone(model),[entity]=next.entities.splice(index,1);
 next.associations=next.associations.filter(r=>r.source!==entity.name&&r.target!==entity.name);
 return {model:next,removedAssociations:model.associations.length-next.associations.length};
}
