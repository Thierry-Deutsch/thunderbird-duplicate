const D=require(require("path").join(__dirname,"..","dedupe.js"));const a=require("assert");
const r=D.dedupeFields({to:["Jane <A@x.org>","b@x.org","a@X.org"],cc:["B@x.org","c@x.org",{type:"contact",id:"1"}],bcc:["c@x.org","d@x.org"]});
a.deepStrictEqual(r.fields.to,["Jane <A@x.org>","b@x.org"]);a.deepStrictEqual(r.fields.cc,["c@x.org",{type:"contact",id:"1"}]);a.deepStrictEqual(r.fields.bcc,["d@x.org"]);a.strictEqual(r.removed,3);
console.log("ok");

const c=(n,e)=>({properties:{DisplayName:n,PrimaryEmail:e,SecondEmail:"zz@x.org"}});
const g=D.duplicateGroups([c("A","Jean@X.org"),c("B"," jean@x.ORG "),c("C","other@x.org"),c("D","")],D.primaryEmail);
a.strictEqual(g.length,1);a.strictEqual(g[0][1].length,2);console.log("ok2");

a.strictEqual(D.cleanEmail("\u200Bmailto:Jean@X.org\u00A0"),"jean@x.org");console.log("ok3");

const v=(fn,e)=>({id:fn,vCard:`BEGIN:VCARD\r\nVERSION:4.0\r\nFN:${fn}\r\nEMAIL;PREF=2:second@x.org\r\nEMAIL;PREF=1:\r\n ${e}\r\nEND:VCARD`});
a.strictEqual(D.rawPrimaryEmail(v("A","Jean@X.org")),"Jean@X.org");
a.strictEqual(D.displayName(v("A","j@x.org")),"A");
const g2=D.duplicateGroups([v("A","Jean@X.org"),v("B","jean@x.org"),v("C","o@x.org")],D.primaryEmail);
a.strictEqual(g2.length,1);console.log("ok4");
const w={vCard:"BEGIN:VCARD\nitem1.EMAIL;TYPE=work:W@x.org\nEND:VCARD"};a.strictEqual(D.primaryEmail(w),"w@x.org");console.log("ok5");
