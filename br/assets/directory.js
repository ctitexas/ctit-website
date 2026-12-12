
"use strict";
const field=document.querySelector("#filter"),uf=document.querySelector("#uf"),items=[...document.querySelectorAll("#cities li")],count=document.querySelector("#count");
function find(){
 const q=field.value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-");
 let visible=0;
 for(const li of items){li.hidden=!(li.dataset.city.includes(q)&&(!uf.value||uf.value===li.dataset.uf));if(!li.hidden)visible++;}
 count.textContent=visible.toLocaleString("pt-BR")+(visible===1?" cidade":" cidades");
}
field.addEventListener("input",find);uf.addEventListener("change",find);
