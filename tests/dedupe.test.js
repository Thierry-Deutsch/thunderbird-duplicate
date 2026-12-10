const D=require(require("path").join(__dirname,"..","dedupe.js"));const a=require("assert");
const r=D.dedupeFields({to:["Jane <A@x.org>","b@x.org","a@X.org"],cc:["B@x.org","c@x.org",{type:"contact",id:"1"}],bcc:["c@x.org","d@x.org"]});
a.deepStrictEqual(r.fields.to,["Jane <A@x.org>","b@x.org"]);a.deepStrictEqual(r.fields.cc,["c@x.org",{type:"contact",id:"1"}]);a.deepStrictEqual(r.fields.bcc,["d@x.org"]);a.strictEqual(r.removed,3);
console.log("ok");

const c=(n,e)=>({properties:{DisplayName:n,PrimaryEmail:e,SecondEmail:"zz@x.org"}});
const g=D.duplicateGroups([c("A","Jean@X.org"),c("B"," jean@x.ORG "),c("C","other@x.org"),c("D","")],D.primaryEmail);
a.strictEqual(g.length,1);a.strictEqual(g[0][1].length,2);console.log("ok2");

a.strictEqual(D.cleanEmail("\u200Bmailto:Jean@X.org\u00A0"),"jean@x.org");console.log("ok3");
