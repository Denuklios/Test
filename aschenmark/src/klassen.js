// Die fünf Klassen. m = Schadensfaktor, bolt = Geschossfarbe, at = Fläche am Ziel, aoe = Fläche um dich
const trank={i:'🧪',n:'Heiltrank',cost:0,cd:2,potion:1,lv:1};
export const KLASSEN={
 krieger:{n:'Krieger',i:'⚔️',t:'Nahkampf, sehr zäh, hält viel aus.',fig:'ritter',hp:1.3,dmg:1,anim:'1H_Melee_Attack_Slice_Diagonal',skills:[
  {i:'⚔️',n:'Hieb',cost:0,cd:1.1,rng:3.2,m:1},{i:'💥',n:'Wuchtschlag',cost:25,cd:5,rng:3.2,m:2.6},{i:'🌪️',n:'Wirbelsturm',cost:35,cd:8,aoe:5,m:1.9},
  {i:'🛡️',n:'Schildwall',cost:30,cd:14,shield:.45},{i:'📣',n:'Kampfschrei (betäubt)',cost:35,cd:16,aoe:7,m:.6,stun:3}]},
 jaeger:{n:'Jäger',i:'🏹',t:'Schießt aus der Ferne, flink, Gift und Pfeilhagel.',fig:'jaeger',ohren:0xf0b48c,hp:1,dmg:1,anim:'2H_Ranged_Shoot',skills:[
  {i:'🏹',n:'Schuss',cost:0,cd:1.2,rng:20,m:.95,bolt:0xf0e0a0},{i:'🎯',n:'Gezielter Schuss',cost:30,cd:6,rng:24,m:2.8,bolt:0xffffff},{i:'🌧️',n:'Pfeilhagel',cost:40,cd:9,rng:20,at:5,m:1.6,bolt:0xf0e0a0},
  {i:'☠️',n:'Giftpfeil',cost:20,cd:5,rng:20,m:.5,dot:.55,bolt:0x70e030},{i:'🩹',n:'Verschnaufen',cost:30,cd:14,heal:.35}]},
 magier:{n:'Magier',i:'🔥',t:'Feuer und Frost, viel Schaden, wenig Leben.',fig:'magier',ohren:0xf0b48c,hp:.85,dmg:1.15,anim:'Spellcast_Shoot',skills:[
  {i:'🔥',n:'Feuerball',cost:6,cd:1.6,rng:20,m:1.2,bolt:0xff6a10},{i:'❄️',n:'Frostlanze (friert ein)',cost:22,cd:6,rng:20,m:1.7,stun:2.5,bolt:0x70d0ff},{i:'☄️',n:'Feuerregen',cost:40,cd:10,rng:20,at:6,m:2,bolt:0xff3000},
  {i:'🧊',n:'Frostnova',cost:30,cd:12,aoe:7,m:.8,stun:3},{i:'💠',n:'Eisschild',cost:30,cd:16,shield:.5}]},
 hexer:{n:'Hexer',i:'💀',t:'Flüche, Schattenmagie, stiehlt Leben.',fig:'hexer',tint:[.75,.35,1.1],ohren:0xf0b48c,hp:1,dmg:1.05,anim:'Spellcast_Shoot',skills:[
  {i:'🟣',n:'Düsterpfeil',cost:6,cd:1.6,rng:20,m:1.1,bolt:0xa040ff},{i:'🦠',n:'Moderfluch',cost:18,cd:4,rng:20,m:.3,dot:.8,bolt:0x40c030},{i:'🩸',n:'Seelenraub',cost:25,cd:6,rng:18,m:1.5,drain:.9,bolt:0xff2060},
  {i:'🌋',n:'Unterweltflammen',cost:40,cd:10,aoe:7,m:2},{i:'🔮',n:'Seelenschild',cost:30,cd:16,shield:.4}]},
 priester:{n:'Priester',i:'✨',t:'Heiliges Licht, heilt und schützt sich.',fig:'magier',gold:1,hide:['Mage_Hat'],ohren:0xf0b48c,hp:1,dmg:1,anim:'Spellcast_Shoot',skills:[
  {i:'✨',n:'Heiliger Blitz',cost:5,cd:1.5,rng:20,m:1.05,bolt:0xfff0a0},{i:'💚',n:'Heilung',cost:30,cd:5,heal:.45},{i:'🕯️',n:'Reuezauber',cost:18,cd:4,rng:20,m:.3,dot:.75,bolt:0xd060ff},
  {i:'🛡️',n:'Segenshülle',cost:25,cd:10,shield:.5},{i:'🌟',n:'Lichtnova (heilt)',cost:40,cd:12,aoe:8,m:1.6,heal:.25}]}};
for(const k of Object.values(KLASSEN)){k.skills.forEach(s=>s.lv=1);k.skills.push({...trank})}
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const h=location.hash.slice(1);
export const klasse=KLASSEN[h]?h:KLASSEN[get('aschenmark-klasse')]?get('aschenmark-klasse'):'krieger';
export const SLOT=klasse=='krieger'?'aschenmark1':'aschenmark-'+klasse;
export function waehle(k){try{localStorage.setItem('aschenmark-klasse',k)}catch{}location.hash=k;location.reload()}
