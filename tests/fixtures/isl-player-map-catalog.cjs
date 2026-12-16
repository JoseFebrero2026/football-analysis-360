/* Historical selector/aggregation scenarios use the reviewed 10 December
 * catalog. The referenced spatial files remain the real, unchanged evidence.
 * Publication tests must read data/verified/isl-player-map-catalog.json instead.
 */
const fs=require("node:fs"),path=require("node:path");
const catalogPath="tests/fixtures/isl-player-map-catalog-2026-12-10.json";
const catalogBytes=fs.readFileSync(path.resolve(__dirname,"../..",catalogPath));
const catalog=JSON.parse(catalogBytes.toString("utf8"));

function frozenPlayerMapCatalogSetup(){
 return `(${function(snapshot){
  const original=window.fetch.bind(window);
  window.__frozenPlayerMapCatalog={updatedAt:snapshot.updatedAt,matches:snapshot.matches.length};
  window.fetch=(input,init)=>{
   const url=new URL(typeof input==="string"?input:input.url||String(input),location.href);
   if(url.origin===location.origin&&url.pathname.endsWith("/data/verified/isl-player-map-catalog.json"))
    return Promise.resolve(new Response(JSON.stringify(snapshot),{status:200,headers:{"Content-Type":"application/json"}}));
   return original(input,init);
  };
 }.toString()})(${JSON.stringify(catalog)});\n`;
}

module.exports={catalogPath,catalogBytes,catalog,frozenPlayerMapCatalogSetup};
