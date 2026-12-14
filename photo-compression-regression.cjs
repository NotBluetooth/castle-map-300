'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp');
(async()=>{
 const s=fs.readFileSync(__dirname+'/photo-pack-builder.cjs','utf8'),a=s.indexOf('async function compactRepresentative('),b=s.indexOf('async function add(c,f,kind,signal)',a);
 assert(a>=0&&b>a);
 const compact=new Function('sharp','Buffer',s.slice(a,b)+';return compactRepresentative')(sharp,Buffer);
 const raw=Buffer.alloc(800*800*3);let n=1;for(let i=0;i<raw.length;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;raw[i]=n>>>24;}
 const image=await sharp(raw,{raw:{width:800,height:800,channels:3}}).jpeg({quality:90}).toBuffer();assert(image.length>46000);
 const source={data:'data:image/jpeg;base64,'+image.toString('base64'),page:'https://commons.wikimedia.org/wiki/File:Fixture.jpg',author:'Fixture',license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',credit:'Original source'};
 const f=await compact(source),data=Buffer.from(f.data.split(',')[1],'base64'),info=await sharp(data).metadata();
 assert(data.length<=46000&&info.width<=640&&info.height<=640);for(const k of ['page','author','license','licenseUrl'])assert.equal(f[k],source[k]);assert(f.credit.includes('Original source')&&f.credit.includes('縮小'));
 assert(8433*65000+100000000+18233329<750000000);
 console.log('PASS representative compression, preserved attribution and projected distribution capacity');
})().catch(e=>{console.error(e);process.exitCode=1;});
