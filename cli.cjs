#!/usr/bin/env node
'use strict';
const {execFileSync}=require('node:child_process');
const {writeFileSync}=require('node:fs');
const Metro=require('./dist/map.js');
const [name,output='metro.svg',theme='Paper']=process.argv.slice(2);
if(!name||!Object.hasOwn(Metro.palettes,theme)){
  console.error('Usage: node cli.cjs "owner/repo" [output.svg] [Paper|Night|Blueprint]');
  process.exit(2);
}
const names=execFileSync('git',['ls-files','--cached','--full-name','-z'],{encoding:'utf8',maxBuffer:128*1024*1024}).split('\0').filter(Boolean);
const groups=Metro.plan(names);
writeFileSync(output,Metro.render(name,groups,theme)+'\n');
console.log('Wrote '+output+' from '+names.length+' tracked paths');
