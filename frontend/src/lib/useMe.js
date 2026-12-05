import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import { API } from "@/lib/api";

export function useMe() {
  const { isSignedIn, getToken } = useAuth();
  const [me, setMe] = useState(null);
  useEffect(() => {
    if (!isSignedIn) return setMe(null);
    (async () => {
      try {
        const r = await axios.get(`${API}/me`, { headers: { Authorization: `Bearer ${await getToken()}` } });
        setMe(r.data);
      } catch {
        setMe({ role: "member" });
      }
    })();
  }, [isSignedIn, getToken]);
  return me;
}

export function useAuthedAxios() {
  const { getToken } = useAuth();
  return async (method, path, data) =>
    axios({ method, url: `${API}${path}`, data, headers: { Authorization: `Bearer ${await getToken()}` } });
}
