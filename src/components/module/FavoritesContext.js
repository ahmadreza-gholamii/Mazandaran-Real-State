"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useSession } from "next-auth/react";

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { data: session, status } = useSession();
  const email = session?.user?.email;
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [loadedEmail, setLoadedEmail] = useState(null);

  useEffect(() => {
    if (status !== "authenticated" || !email) return undefined;

    let active = true;
    fetch("/api/favorites")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "common.serverError");
        return result;
      })
      .then((result) => {
        if (active && Array.isArray(result.data)) setFavoriteIds(result.data);
      })
      .catch(() => {
        if (active) setFavoriteIds([]);
      })
      .finally(() => {
        if (active) setLoadedEmail(email);
      });

    return () => {
      active = false;
    };
  }, [email, status]);

  const toggleFavorite = useCallback(
    async (profileId, isFavorite) => {
      if (status !== "authenticated") {
        throw new Error("api.unauthenticated");
      }

      const response = await fetch(`/api/favorites/${profileId}`, {
        method: isFavorite ? "DELETE" : "POST",
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "common.serverError");
      }

      setFavoriteIds((current) =>
        isFavorite
          ? current.filter((id) => id !== profileId)
          : current.includes(profileId)
            ? current
            : [...current, profileId],
      );
      return result.message;
    },
    [status],
  );

  const value = useMemo(
    () => ({
      favoriteIds: status === "authenticated" ? favoriteIds : [],
      isReady:
        status !== "loading" &&
        (status !== "authenticated" || loadedEmail === email),
      toggleFavorite,
    }),
    [email, favoriteIds, loadedEmail, status, toggleFavorite],
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error("useFavorites must be used inside FavoritesProvider");
  }
  return context;
}
