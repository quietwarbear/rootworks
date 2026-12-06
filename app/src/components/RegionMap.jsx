import { useState } from 'react';
import states from '../data/map-states.json';
const point=([lng,lat])=>[(lng+98)*34,(41-lat)*42];
const path=geometry=>(geometry.type==='Polygon'?[geometry.coordinates]:geometry.coordinates).map(polygon=>polygon.map(ring=>ring.map((p,i)=>`${i?'L':'M'}${point(p).map(n=>n.toFixed(1)).join(',')}`).join(' ')+'Z').join(' ')).join(' ');
export default function RegionMap({regions=[], plants=[], lineage=[], onOpen, privateView=false}) {
  const [selected,setSelected]=useState('');
  const [tour,setTour]=useState(false);
  const region=regions.find(x=>x.slug===selected)||regions[0];
  const index=regions.indexOf(region);
  const choose=slug=>setSelected(slug);
  const relevantPlants=plants.filter(x=>x.regions?.includes(region?.slug));
  const relevantNotes=lineage.filter(x=>x.regions?.includes(region?.slug));
  return <section aria-label={privateView?'Private draft map':'Regional map'}>
    <p className="lede">Explore the places connected to the library. Markers indicate approximate regional reference points, not cultural boundaries or plant locations.</p>
    {privateView&&<p className="review-banner">Private preview — regional descriptions and associations are drafts until separately approved for publication.</p>}
    <div className="map-layout"><div>
      <svg className="region-map" viewBox="0 0 850 680" role="group" aria-label="Southeastern United States regional guide">
        <title>Regional guide with approximate reference points</title>
        <defs><clipPath id={privateView?'review-map-clip':'public-map-clip'}><rect width="850" height="680"/></clipPath></defs>
        <g clipPath={`url(#${privateView?'review-map-clip':'public-map-clip'})`}>
          {states.map(s=><path className="map-state" key={s.name} d={path(s.geometry)}/>)}
          <text x="620" y="470" className="map-water">Atlantic Ocean</text>
          {regions.map((r,i)=>{const [x,y]=point([r.longitude,r.latitude]);return <g key={r.slug} role="button" tabIndex={0} aria-label={`Explore ${r.title}`} aria-pressed={r.slug===region?.slug} onClick={()=>choose(r.slug)} onKeyDown={e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();choose(r.slug);}}} className={`map-marker ${r.slug===region?.slug?'selected':''}`}><circle cx={x} cy={y} r="19"/><text x={x} y={y+5} textAnchor="middle">{i+1}</text></g>;})}
        </g>
      </svg>
      <p className="fine">Base map: <a href="https://www.naturalearthdata.com/">Natural Earth</a>, public domain. Simplified state boundaries; regional points are editorial approximations.</p>
      <div className="region-list" aria-label="Choose a region">{regions.map((r,i)=><button key={r.slug} aria-pressed={r.slug===region?.slug} onClick={()=>choose(r.slug)}>{i+1}. {r.title}</button>)}</div>
    </div><div aria-live="polite">
      {region?<><h2>{region.title}</h2><p className="book-text">{region.body}</p>
        {privateView&&<button onClick={()=>onOpen('regions',region)}>Review this region</button>}
        <h3>Lineage notes ({relevantNotes.length})</h3>{relevantNotes.length?<ul>{relevantNotes.map(n=><li key={n.slug}><button className="link" onClick={()=>onOpen('lineage',n)}>{n.title}{privateView?` · ${n.status}`:''}</button></li>)}</ul>:<p>No {privateView?'linked':'published'} notes here yet.</p>}
        <h3>Plants ({relevantPlants.length})</h3>{relevantPlants.length?<ul>{relevantPlants.map(p=><li key={p.slug}><button className="link" onClick={()=>onOpen('plants',p)}>{p.title}{privateView?` · ${p.status}`:''}</button></li>)}</ul>:<p>No {privateView?'linked':'published'} plants here yet.</p>}
        {region.sources?.length>0&&<><h3>Region sources</h3><ul>{region.sources.map((s,i)=><li key={i}>{s}</li>)}</ul></>}
        {regions.length>1&&<div className="toolbar">{!tour?<button onClick={()=>{choose(regions[0].slug);setTour(true);}}>Start regional tour</button>:<><span>Stop {index+1} of {regions.length}</span><button disabled={index===0} onClick={()=>choose(regions[index-1].slug)}>Previous region</button>{index<regions.length-1?<button onClick={()=>choose(regions[index+1].slug)}>Next region</button>:<button onClick={()=>setTour(false)}>Finish tour</button>}</>}</div>}
      </>:<div className="empty"><h2>Regions are being reviewed</h2><p>The map will connect published regional notes and plants once their review is complete.</p></div>}
    </div></div>
  </section>;
}
