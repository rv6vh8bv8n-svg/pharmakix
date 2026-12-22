const fs=require("fs");
eval(fs.readFileSync("app/bareme-internat.js","utf8").replace('"use strict";',""));
let ko=0;
const ok=(nom,eu,attendu)=>{const bon=Math.abs(eu-attendu)<1e-9;if(!bon)ko++;console.log((bon?"ok  ":"KO  ")+nom+" → "+eu+(bon?"":" (attendu "+attendu+")"));};
// clé A, C, E  →  indices 0, 2, 4
const cle=[0,2,4];
ok("QCM ACE coché ACE", noteInternat("qcm",cle,[0,2,4]), 2);
ok("QCM ACE coché AC (un oubli)", noteInternat("qcm",cle,[0,2]), 1);
ok("QCM ACE coché ABC (un oubli + un de trop)", noteInternat("qcm",cle,[0,1,2]), 0.4);
ok("QCM ACE coché B seule", noteInternat("qcm",cle,[1]), 0);
ok("QCM ACE blanc", noteInternat("qcm",cle,[]), 0);
ok("QCM à une seule bonne, blanc", noteInternat("qcm",[2],[]), 0);
ok("QCM à une seule bonne, juste", noteInternat("qcm",[2],[2]), 2);
ok("QCM à une seule bonne, une de trop", noteInternat("qcm",[2],[2,3]), 1);
ok("QRU juste", noteInternat("qru",[3],[3]), 2);
ok("QRU fausse", noteInternat("qru",[3],[1]), 0);
ok("QRU blanche", noteInternat("qru",[3],[]), 0);
ok("QCM 3 erreurs", noteInternat("qcm",cle,[1,3]), 0);
// copie de 60 questions : tout juste, puis deux blancs
const qs=Array.from({length:60},(_,i)=>({id:i,type:i<10?"qru":"qcm",bonnes:i<10?[0]:[0,2,4]}));
const toutes={}; qs.forEach(q=>toutes[q.id]=q.bonnes);
ok("copie parfaite", noterCopie(qs,toutes).points, 120);
const deuxBlancs={...toutes}; deuxBlancs[0]=[]; deuxBlancs[59]=[];
ok("copie avec deux blancs", noterCopie(qs,deuxBlancs).points, 116);
console.log("lettres :", lettresInternat([0,2,4]), "|", lettresInternat([1]), "|", lettresInternat([]));
console.log(ko?"\n"+ko+" test(s) en échec":"\nles 14 tests passent");
process.exit(ko?1:0);
