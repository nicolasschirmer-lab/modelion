import {test,expect} from '@playwright/test';
test('modeling console generates tables, dictionary and downloadable SQL',async({page})=>{
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Mon modèle de données'})).toBeVisible();
 await expect(page.getByText('Modèle cohérent',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'MLD / MPD'}).click();
 await expect(page.getByRole('heading',{name:'Tables dérivées (MLD / MPD)'})).toBeVisible();
 await expect(page.getByRole('cell',{name:'souscription_id',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Dictionnaire',exact:true}).click();
 await expect(page.getByRole('cell',{name:'client.id',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'SQL PostgreSQL',exact:true}).click();
 await expect(page.locator('pre')).toContainText('FOREIGN KEY ("souscription_id")');
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Télécharger SQL'}).click();
 const download=await downloadPromise;
 expect(download.suggestedFilename()).toBe('modelion.sql');
});
test('editing changes the generated schema and invalid fields block export',async({page})=>{
 await page.goto('/');
 await page.getByRole('textbox',{name:'Nom de l’entité'}).first().fill('entreprise');
 await page.getByRole('button',{name:'SQL PostgreSQL',exact:true}).click();
 await expect(page.locator('pre')).toContainText('CREATE TABLE "entreprise"');
 await page.getByRole('button',{name:'MCD',exact:true}).click();
 await page.getByRole('textbox',{name:'Nom de l’entité'}).first().fill('bad name');
 await expect(page.getByRole('alert')).toBeVisible();
 await expect(page.getByRole('button',{name:'Exporter JSON'})).toBeDisabled();
 await page.getByRole('button',{name:'SQL PostgreSQL',exact:true}).click();
 await expect(page.getByText('Aucun SQL généré tant que le modèle contient des anomalies.')).toBeVisible();
});
test('mobile layout keeps editor and tabs within the viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'Mon modèle de données'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
 await page.getByRole('button',{name:'Ajouter une entité'}).click();
 await expect(page.getByRole('textbox',{name:'Nom de l’entité'})).toHaveCount(3);
});
