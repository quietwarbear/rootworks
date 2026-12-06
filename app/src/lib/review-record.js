export const blank=()=>({slug:'',title:'',body:'',summary:'',botanicalName:'',otherNames:[],sources:[],safetySources:[],safety:{toxicity:'',interactions:'',pregnancy:''},regions:[],lineage:[],credits:[],latitude:34,longitude:-85,reviewNotes:'',checks:[],status:'draft'});
export function clean(record){const {revision,updatedAt,updatedBy,...data}=record;return {...blank(),...data};}
