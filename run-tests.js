const E=require('./engine.js');
const r=E.selfTest();let ok=0;
for(const t of r){console.log((t.pass?'PASS':'FAIL')+'  '+t.name+'\n      '+t.note);if(t.pass)ok++}
console.log(`\n${ok} of ${r.length} passed`);
process.exit(ok===r.length?0:1);
