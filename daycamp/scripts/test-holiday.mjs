// node --experimental-strip-types daycamp/scripts/test-holiday.mjs
import assert from "node:assert/strict";
import {suggest,fits} from "../src/lib/holiday.ts";
const a="2027-07-05",b="2027-07-16";
const base={start:a,end:"2027-07-09",hours:"08:00–17:00",min:6,max:12,price:300};
const second={...base,start:"2027-07-12",end:b};
assert.ok(fits(base,[7,11],"08:00","17:00"));
assert.ok(!fits(base,[7,13],"",""));
assert.ok(!fits({...base,years:[2017,2020]},[7,11],"",""));
assert.ok(!fits({...base,hours:null},[7],"08:00",""));
assert.ok(!fits(base,[7],"07:59",""));
assert.ok(!fits(base,[7],"","17:01"));
const rows=[{...base,end:b,price:700},base,second,{...base,price:280.05}];
const plan=suggest(rows,a,b,2,120000);
assert.equal(plan.days,10);
assert.equal(plan.cost,116010);
assert.deepEqual(plan.items,[rows[3],second]);
assert.equal(suggest(rows,a,b,2,56009).days,0);
assert.equal(suggest(rows,a,b,2,56010).days,5);
for(const change of [{price:null},{note:true},{half:true},{end:null},{end:"2027-07-17"}])
 assert.equal(suggest([{...base,...change}],a,b,2,Infinity).days,0);
assert.equal(suggest([{...base,end:b}],a,b,2,Infinity).days,10);
const night={...base,start:"2027-07-04",end:"2027-07-10",hours:null,overnight:true};
assert.ok(fits(night,[7,11],"07:00","19:00"));
assert.equal(suggest([night],night.start,b,2,Infinity,59999).days,0);
assert.equal(suggest([night,second],night.start,b,2,Infinity,60000).days,10);
assert.equal(suggest([{...base,end:a},{...base,start:"2027-07-06"}],a,b,2,Infinity,60000).days,4);
