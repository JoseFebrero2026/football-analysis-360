/* FA360 — pruebas de tema visual del equipo.
 * Se verifica el recurso local y que la identidad nunca se asigne a otro club.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const script=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-club-theme.js"),"utf8");
const store=new Map();
const mark={children:[],textContent:"",replaceChildren(){this.children=[];this.textContent=""},append(v){this.children.push(v)}};
const info={textContent:""};
const properties=new Map();
const attrs={};
const doc={
 documentElement:{style:{setProperty:(name,value)=>properties.set(name,value)}},
 body:{classList:{toggle:(name,on)=>attrs[name]=on},setAttribute:(name,value)=>attrs[name]=value},
 getElementById:id=>id==="clubWatermark"?mark:id==="clubThemeSource"?info:null,
 createElement:()=>({src:"",alt:"",setAttribute(){},addEventListener(){},decoding:"",draggable:true})
};
const window={document:doc};vm.runInNewContext(script,{window},{filename:"fa360-club-theme.js"});
const theme=window.FA360ClubTheme;
test("FC GOA aplica recurso local y colores del club",()=>{
 const r=theme.apply("IND_1_super-league","FC GOA");
 assert.equal(r.applied,true);
 assert.equal(mark.children.length,1);
 assert.ok(mark.children[0].src.startsWith("data:image/png;base64,"));
 assert.equal(properties.get("--club-primary"),"#1C2453");
 assert.equal(properties.get("--club-accent"),"#F47B2C");
 assert.equal(attrs["data-club-theme"],"fc-goa");
});
test("No atribuir el escudo FC Goa a otros equipos, ni a otra competición",()=>{
 const r=theme.apply("ESP_1_la-liga","FC GOA");
 assert.equal(r.applied,false);
 assert.equal(mark.children.length,0);
 assert.equal(mark.textContent,"FC GOA");
 assert.equal(properties.get("--club-primary"),"#061747");
 assert.equal(attrs["data-club-theme"],"neutral");
 theme.apply("IND_1_super-league","Mumbai City FC");
 assert.equal(mark.children.length,1);
 assert.equal(mark.children[0].src,"./assets/isl-crests/Mumbai_City_FC.svg");
 assert.notEqual(mark.children[0].src,theme.identify("IND_1_super-league","FC GOA").crest);
});
test("No construir nombres ni identidades fuera del catálogo validado",()=>{
 assert.equal(theme.identify("IND_1_super-league","FC GOA").name,"FC Goa");
 assert.equal(theme.identify("IND_1_super-league","Mumbai City FC").name,"Mumbai City FC");
 assert.equal(theme.identify("IND_1_super-league","Club inexistente"),null);
 assert.equal(theme.identify("ESP_1_la-liga","FC GOA"),null);
});
test("La demo carga el tema en todos los módulos y el campograma usa 3 carriles",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 const spatial=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-spatial-lab.js"),"utf8");
 assert.match(html,/fa360-club-theme\.js/);
 assert.match(html,/FA360ClubTheme\?\.apply/);
 assert.match(html,/clubThemeSource/);
 assert.match(spatial,/FA360ClubTheme\.apply/);
 assert.match(html,/fa360-three-lane-pitch\.js\?v=[a-z0-9-]+/);
});
