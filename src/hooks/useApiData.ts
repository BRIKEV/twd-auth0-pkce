import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Auth from "./useAuth";
import { isSessionOver } from "@/lib/session";

/**
 * Loads data with the user's access token. When the session is over, it goes to
 * login and shows `expiredNotice` there.
 *
 * `load` must be a stable function, such as the ones in src/api.
 */
export function useApiData<T>(load: (token: string) => Promise<T>, expiredNotice: string) {
  const { getAccessTokenSilently } = Auth.useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<T | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let isStale = false;

    const run = async () => {
      try {
        const token = await getAccessTokenSilently();
        const loaded = await load(token);
        if (isStale) return;
        setData(loaded);
        setHasFailed(false);
      } catch (error) {
        if (isStale) return;
        if (isSessionOver(error)) {
          navigate("/login", { state: { notice: expiredNotice } });
        } else {
          setHasFailed(true);
        }
      }
    };
    void run();

    return () => {
      isStale = true;
    };
  }, [getAccessTokenSilently, navigate, load, expiredNotice, version]);

  return { data, hasFailed, reload: () => setVersion((current) => current + 1) };
}
