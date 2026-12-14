'use strict';
const fs=require('node:fs');
const regions={};
for(const z of [8,9]){const raw=fs.readFileSync('map-shoreline-z'+z+'.js','utf8'),rows=JSON.parse(raw.slice(raw.indexOf('={')+1,raw.lastIndexOf(';'))),step=z===9?8:4,groups={};for(const [k,v] of Object.entries(rows)){const [x,y]=k.split('/').map(Number),id=Math.floor(x/step)+'-'+Math.floor(y/step);(groups[id]||={})[k]=v;}regions[z]={};for(const [id,group] of Object.entries(groups).sort(([a],[b])=>a.localeCompare(b))){const name='shore-z'+z+'-'+id+'.js';regions[z][id]=name;fs.writeFileSync(name,"/* ODbL 1.0: OpenStreetMap contributors / Protomaps / Natural Earth; japan-compact-20261206-z13. */\nObject.assign((window.MAP_SHORELINE_TILES ||= {})["+z+"] ||= {}, "+JSON.stringify(group)+");\n(window.MAP_SHORELINE_REGION_LOADED ||= {})['"+z+"/"+id+"']=true;\n");}}
fs.writeFileSync('map-shoreline-regions.js','/* Generated regional shoreline index; sources and license unchanged. */\nwindow.MAP_SHORELINE_REGIONS='+JSON.stringify(regions)+';\n');
console.log('Regional shoreline scripts generated. Run build-release-manifest.cjs next.');
