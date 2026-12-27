// Reviewed ISL appearances, not global aliases. See #206 comments 8116364518 and 8122109852.
// H/A refers to the official home/away side.
// Keep the raw provider ID, shirt and spelling on every matched appearance.
const links=[
 ['1499',12,'p_03LY76','9902','Manuel Antonio Molina Valero','194639A69 194647H13'],
 ['505',7,'p_34ACin','233494','Ramon de Andrade Souza','194635A56'],
 ['498',5,'p_07tPvf','226375','Brahmacharimayum Sumit Sharma','194636A126 194644A85 194653A36'],
 ['1499',25,'p_4MFaPA','176200','K Lalrinfela','194639A18 194647H36 194658A61 194673H13 194679H11'],
 ['504',26,'p_0UlXqE','193323','Saikhom Thoiba Singh','194638H6 194657A4 194672H22 194678H3 194683A5'],
 ['505',17,'p_1Ahgpj','184832','Lalriathpuia Chawngthu','194635A40 194642A64 194650A19 194653H23 194661H43 194671H10 194678A3'],
 ['505',3,'p_3zllpI','156103','Pachuau Laldinpuia','194635A10 194642A30 194650A50 194653H67 194661H45'],
 ['3234',19,'p_1feaEb','198450','Lamgoulen Gou Hangshing','194634A55 194640H74 194655A46 194662A7 194681A42'],
 ['1499',93,'p_4Y33Tn','186153','Mahmoud Eid','194639A33'],
 ['1499',93,'p_2exh3X','186153','Mahmoud Eid','194647H26 194658A49 194673H40 194679H26']
];
export function mapIdentityForAppearance(doc,club,side,player){
 if(doc.competition!=='IND_1_super-league'||doc.season!=='2026/27'||!['home','away'].includes(side))return null;
 const appearance=doc.isl_match_id+(side==='home'?'H':'A')+player.actions;
 const match=links.find(([team,shirt,id,,,list])=>team===club&&shirt===player.shirt_number&&
  id===player.pitchapi_player_id&&list.split(' ').includes(appearance));
 if(!match)return null;
 return {islId:match[3],name:match[4],candidate:match[3]==='226375',matchId:doc.isl_match_id,
  providerId:player.pitchapi_player_id,providerName:player.name,shirt:player.shirt_number,side};
}
