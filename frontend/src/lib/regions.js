import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { API } from "@/lib/api";

const RegionsCtx = createContext({ regions: [], reload: () => {} });

export function RegionsProvider({ children }) {
  const [regions, setRegions] = useState([]);
  const reload = useCallback(() => axios.get(`${API}/regions`).then((r) => setRegions(r.data)).catch(() => {}), []);
  useEffect(() => { reload(); }, [reload]);
  return <RegionsCtx.Provider value={{ regions, reload }}>{children}</RegionsCtx.Provider>;
}

export const useRegions = () => useContext(RegionsCtx);

export function useRegionNames() {
  const { regions } = useRegions();
  return useMemo(() => Object.fromEntries(regions.map((r) => [r.id, r.short_name])), [regions]);
}
