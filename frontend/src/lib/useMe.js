import { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import { API } from "@/lib/api";
import { useClerkReady } from "@/lib/theme";

const NO_AUTH = { isSignedIn: false, getToken: async () => null };

export function useMe() {
  const ready = useClerkReady();
  // `ready` never changes for a mounted tree, so the hook order is stable.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { isSignedIn, getToken } = ready ? useAuth() : NO_AUTH;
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
