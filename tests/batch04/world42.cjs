// Explicit pre-character preset for deterministic Studio interaction witnesses.
const preset=structuredClone(require('../rdensity01/world.json'));
for(const layer of [preset,preset.water,preset.regionPlan,preset.wild])layer.seed=42;
Object.assign(preset.regionPlan,{buildingSeed:42,parcelSeed:42,streetSeed:42});
module.exports={name:'world42.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(preset))};
