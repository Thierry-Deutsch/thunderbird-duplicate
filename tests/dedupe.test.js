const D=require(require("path").join(__dirname,"..","dedupe.js"));const a=require("assert");
const r=D.dedupeFields({to:["Jane <A@x.org>","b@x.org","a@X.org"],cc:["B@x.org","c@x.org",{type:"contact",id:"1"}],bcc:["c@x.org","d@x.org"]});
a.deepStrictEqual(r.fields.to,["Jane <A@x.org>","b@x.org"]);a.deepStrictEqual(r.fields.cc,["c@x.org",{type:"contact",id:"1"}]);a.deepStrictEqual(r.fields.bcc,["d@x.org"]);a.strictEqual(r.removed,3);
console.log("ok");
