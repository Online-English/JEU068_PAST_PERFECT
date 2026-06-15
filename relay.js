// relay.js
const questionsData = { "affirmative": [], "negative": [], "interrogative": [], "short": [] };

const baseVerbs = [
    { base: "play", v3: "played", obj: "video games", ruleType: "reg" },
    { base: "watch", v3: "the logs", obj: "the logs", ruleType: "reg" },
    { base: "go", v3: "gone", obj: "to the mainframe", ruleType: "irreg" },
    { base: "study", v3: "studied", obj: "the source code", ruleType: "reg" },
    { base: "speak", v3: "spoken", obj: "to the AI", ruleType: "irreg" },
    { base: "read", v3: "read", obj: "the encrypted file", ruleType: "irreg" },
    { base: "see", v3: "seen", obj: "the system anomaly", ruleType: "irreg" },
    { base: "live", v3: "lived", obj: "in Sector 7", ruleType: "reg" },
    { base: "drive", v3: "driven", obj: "the cargo truck", ruleType: "irreg" },
    { base: "run", v3: "run", obj: "the diagnostic", ruleType: "irreg" },
    { base: "eat", v3: "eaten", obj: "the nutrient bar", ruleType: "irreg" },
    { base: "write", v3: "written", obj: "the script", ruleType: "irreg" },
    { base: "sing", v3: "sung", obj: "the core anthem", ruleType: "irreg" },
    { base: "teach", v3: "taught", obj: "the cyber units", ruleType: "irreg" },
    { base: "buy", v3: "bought", obj: "new firewall chips", ruleType: "irreg" },
    { base: "paint", v3: "painted", obj: "the hull armor", ruleType: "reg" }
];

const subjects = ["I", "You", "He", "She", "It", "We", "They", "Tom", "Sarah", "The hacker", "The drones"];

function getV3Explanation(v) {
    return v.ruleType === "reg" ? "Verbe régulier ➔ ajoutez simplement la terminaison '-ed' à la base." : `Verbe irrégulier ➔ utilisez la forme spécifique de la 3ème colonne (V3) -> '${v.v3}'.`;
}

// 1. AFFIRMATIF (150 Qs)
for (let i = 0; i < 150; i++) {
    let sub = subjects[i % subjects.length]; let v = baseVerbs[i % baseVerbs.length];
    questionsData.affirmative.push({ text: `${sub} ... (${v.base}) ${v.obj} before the system crash.`, answer: `had ${v.v3}`, rule: `Past Perfect affirmatif ➔ Auxiliaire invariable 'had' + participe passé. ${getV3Explanation(v)}` });
}

// 2. NÉGATIF (150 Qs)
for (let i = 0; i < 150; i++) {
    let sub = subjects[i % subjects.length]; let v = baseVerbs[i % baseVerbs.length];
    questionsData.negative.push({ text: `${sub} ... (not / ${v.base}) ${v.obj} by 2025.`, answer: `hadn't ${v.v3}`, rule: `Past Perfect négatif contracté ➔ utilisez l'auxiliaire invariable 'hadn't' (had not) + participe passé.` });
}

// 3. INTERROGATIF (150 Qs)
for (let i = 0; i < 150; i++) {
    let sub = subjects[i % subjects.length]; let v = baseVerbs[i % baseVerbs.length];
    let subText = sub === "I" ? "I" : sub.toLowerCase();
    questionsData.interrogative.push({ text: `... ${subText} (${v.base}) ${v.obj} before the breach?`, answer: `Had ${subText} ${v.v3}`, rule: "Forme interrogative ➔ structure inversée absolue : l'auxiliaire 'Had' se place devant le sujet." });
}

// 4. RÉPONSES BRÈVES (150 Qs)
for (let i = 0; i < 150; i++) {
    let sub = subjects[i % subjects.length].toLowerCase();
    if (sub === "the hacker" || sub === "tom") sub = "he";
    if (sub === "sarah") sub = "she";
    if (sub === "the drones") sub = "they";
    let v = baseVerbs[i % baseVerbs.length];
    
    if (i % 2 === 0) {
        questionsData.short.push({ text: `Had ${sub} ${v.v3} ${v.obj}? Yes, ${sub} ...`, answer: "had", rule: "Réponse brève affirmative ➔ reprenez l'auxiliaire invariable 'had' (sans répéter le verbe V3 !)." });
    } else {
        questionsData.short.push({ text: `Had ${sub} ${v.v3} ${v.obj}? No, ${sub} ...`, answer: "hadn't", rule: "Réponse brève négative ➔ reprenez l'auxiliaire invariable contracté 'hadn't' (sans le verbe V3 !)." });
    }
}