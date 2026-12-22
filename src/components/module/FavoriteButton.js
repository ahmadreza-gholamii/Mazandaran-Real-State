"use client";

import { useState } from "react";
import { AiFillHeart, AiOutlineHeart } from "react-icons/ai";
import { useLanguage } from "@/i18n/LanguageContext";
import { useFavorites } from "@/components/module/FavoritesContext";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

function FavoriteButton({ profileId, className = "" }) {
  const { t } = useLanguage();
  const { favoriteIds, isReady, toggleFavorite } = useFavorites();
  const [errorKey, setErrorKey] = useState("");
  const [noticeKey, setNoticeKey] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const router = useRouter();
  const id = String(profileId);
  const isFavorite = favoriteIds.includes(id);

  const clickHandler = async () => {
    if (isSaving) return;
    setErrorKey("");
    setIsSaving(true);
    try {
      const message = await toggleFavorite(id, isFavorite);
      setErrorKey("");
      setNoticeKey(message);
      if (isFavorite) router.refresh();
    } catch (error) {
      setErrorKey(error.message);
      setNoticeKey("");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <span className="relative inline-flex">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t(isFavorite ? "favorites.remove" : "favorites.add")}
        aria-pressed={isFavorite}
        aria-busy={isSaving}
        disabled={isSaving || !isReady}
        onClick={clickHandler}
        className={`size-9 rounded-full bg-surface/95 text-xl shadow transition hover:scale-105 disabled:opacity-60 sm:size-10 ${
          isFavorite
            ? "border-red-500 text-red-500"
            : "border-current text-foreground"
        } ${className}`}
      >
        {isSaving ? (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : isFavorite ? (
          <AiFillHeart className="text-red-500" />
        ) : (
          <AiOutlineHeart />
        )}
      </Button>
      {errorKey && (
        <span
          className="absolute end-0 top-full z-20 mt-1 whitespace-nowrap rounded-lg bg-red-600 px-2 py-1 text-xs text-white"
          role="alert"
        >
          {t(errorKey)}
        </span>
      )}
      <span className="sr-only" aria-live="polite">
        {noticeKey ? t(noticeKey) : ""}
      </span>
    </span>
  );
}

export default FavoriteButton;
