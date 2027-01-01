import {test,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

test('diagram supports dragging, keyboard movement, renaming and cardinality sync',async({page})=>{
 await page.setViewportSize({width:1280,height:900});await page.goto('/');
 await page.getByRole('button',{name:'Diagramme',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Diagramme MCD'})).toBeVisible();
 const node=page.locator('[data-entity="client"]'),handle=page.getByRole('button',{name:'Déplacer client',exact:true});
 const edge=page.locator('[data-relation="souscription"] path');
 const initialPath=await edge.getAttribute('d');
 const initialX=Number(await node.getAttribute('data-x')),initialY=Number(await node.getAttribute('data-y'));
 const box=(await handle.boundingBox())!;
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 await page.mouse.move(box.x+box.width/2+68,box.y+box.height/2+55,{steps:5});await page.mouse.up();
 await expect(node).toHaveAttribute('data-x',String(initialX+68));
 await expect(node).toHaveAttribute('data-y',String(initialY+55));
 expect(await edge.getAttribute('d')).not.toBe(initialPath);
 await handle.focus();await handle.press('Shift+ArrowDown');
 await expect(node).toHaveAttribute('data-y',String(initialY+95));
 // Editing the diagram renames the domain entity and preserves its current position.
 await page.getByRole('textbox',{name:'Nom de l’entité'}).fill('entreprise');
 const renamed=page.locator('[data-entity="entreprise"]');
 await expect(renamed).toHaveAttribute('data-x',String(initialX+68));
 await page.getByRole('button',{name:'Modifier association souscription'}).click();
 await page.getByLabel('Cardinalité du diagramme',{exact:true}).selectOption('1:1');
 await expect(page.locator('[data-relation="souscription"]')).toContainText('1:1');
 await page.getByRole('button',{name:'SQL PostgreSQL',exact:true}).click();
 await expect(page.locator('pre')).toContainText('REFERENCES "entreprise"');
 await expect(page.locator('pre')).toContainText('uuid NOT NULL UNIQUE');
 await page.getByRole('button',{name:'Diagramme',exact:true}).click();
 await expect(renamed).toHaveAttribute('data-y',String(initialY+95));
 await page.getByRole('button',{name:'Réorganiser',exact:true}).click();
 await expect(renamed).toHaveAttribute('data-x',String(initialX));
 await mkdir('test-results/visual',{recursive:true});await page.screenshot({path:'test-results/visual/diagram-desktop.png',fullPage:true});
});

test('graphical creation updates MCD and mobile stays within viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/');
 await page.getByRole('button',{name:'Diagramme',exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await page.getByRole('button',{name:'+ Entité',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Nom de l’entité'})).toHaveValue('entite_1');
 await page.getByRole('textbox',{name:'Nom de l’entité'}).fill('agence');
 await page.getByRole('button',{name:'+ Association',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Nom de l’association'})).toHaveValue('association_1');
 await page.getByRole('combobox',{name:'Cible',exact:true}).selectOption('agence');
 await expect(page.getByRole('combobox',{name:'Cible',exact:true})).toHaveValue('agence');
 await page.getByLabel('Cardinalité du diagramme',{exact:true}).selectOption('N:N');
 await page.getByRole('button',{name:'Réduire le zoom'}).click();
 await expect(page.getByRole('button',{name:'Réinitialiser le zoom'})).toContainText('80 %');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await mkdir('test-results/visual',{recursive:true});await page.screenshot({path:'test-results/visual/diagram-mobile.png',fullPage:true});
 await page.getByRole('button',{name:'MCD',exact:true}).click();
 await expect(page.getByRole('textbox',{name:'Nom de l’entité'})).toHaveCount(3);
 await expect(page.getByLabel('Cible de association_1')).toHaveValue('agence');
 await expect(page.getByLabel('Cardinalité de association_1')).toHaveValue('N:N');
 await page.getByRole('button',{name:'SQL PostgreSQL',exact:true}).click();
 await expect(page.locator('pre')).toContainText('CREATE TABLE "association_1"');
 await expect(page.locator('pre')).toContainText('REFERENCES "agence"');
});

test('MOD-010 reflexive relation and mandatory participation synchronize with SQL',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Diagramme',exact:true}).click();
 await page.getByRole('button',{name:'Modifier association souscription'}).click();
 await page.getByRole('combobox',{name:'Cible',exact:true}).selectOption('client');
 await page.getByLabel('Cardinalité du diagramme',{exact:true}).selectOption('N:N');
 await page.getByLabel('Participation source obligatoire (hors SQL initial)',{exact:true}).check();
 const edge=page.locator('[data-relation="souscription"]');
 await expect(edge.locator('path')).toHaveAttribute('d',/ C /);
 await expect(edge).toContainText('1..N');
 await page.getByRole('button',{name:'SQL PostgreSQL',exact:true}).click();
 await expect(page.locator('pre')).toContainText('"source_id"');
 await expect(page.locator('pre')).toContainText('"target_id"');
 await expect(page.getByRole('alert').filter({hasText:'participation source obligatoire'})).toBeVisible();
});
