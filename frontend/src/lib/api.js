import axios from "axios";
import { useEffect, useState } from "react";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const errorText = (e) => {
  const d = e?.response?.data?.detail;
  if (Array.isArray(d)) return d.map((x) => `${x.loc?.slice(1).join(".")}: ${x.msg}`).join("; ");
  return d || e?.message || "Something went wrong";
};

export function useFetch(path, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    axios
      .get(`${API}${path}`)
      .then((r) => live && setState({ data: r.data, loading: false, error: null }))
      .catch((e) => live && setState({ data: null, loading: false, error: errorText(e) }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, ...deps]);
  return state;
}

export const REGION_NAMES = {
  appalachia: "Afro-Appalachia",
  piedmont: "Piedmont & Chesapeake",
  lowcountry: "Lowcountry & Sea Islands",
  delta: "Delta & Black Belt",
  louisiana: "Creole Louisiana",
};
