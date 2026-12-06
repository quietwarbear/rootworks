import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import RegionMap from '../components/RegionMap.jsx';
import { REVIEW_API, reviewRequest } from '../lib/review-api.js';
export default function MapPage(){
  const [data,setData]=useState({regions:[],plants:[],lineage:[]});
  const [error,setError]=useState('');
  const navigate=useNavigate();
  useEffect(()=>{if(!REVIEW_API)return;const controller=new AbortController();Promise.all(['regions','plants','lineage'].map(kind=>reviewRequest(`/public/${kind}`,{signal:controller.signal}))).then(([regions,plants,lineage])=>setData({regions,plants,lineage})).catch(e=>{if(e.name!=='AbortError')setError('The map could not load. Please refresh to try again.');});return()=>controller.abort();},[]);
  return <><h1>Places and lineage</h1>{error?<p role="alert">{error}</p>:<RegionMap {...data} onOpen={(kind,item)=>navigate(kind==='plants'?`/library/${item.slug}`:`/lineage#${item.slug}`)}/>}</>;
}
