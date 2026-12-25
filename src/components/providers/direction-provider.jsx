"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Direction as RadixDirection } from "radix-ui";

const DirectionContext = createContext(null);

export function DirectionProvider({ dir, onDirChange, children }) {
  const [localDirection, setLocalDirection] = useState(dir || "ltr");
  const direction = dir ?? localDirection;
  const setDirection = useCallback(
    (nextDirection) => {
      if (onDirChange) onDirChange(nextDirection);
      else setLocalDirection(nextDirection);
    },
    [onDirChange],
  );

  useEffect(() => {
    const language = direction === "rtl" ? "fa" : "en";
    document.documentElement.dir = direction;
    document.documentElement.lang = language;
    document.documentElement.dataset.direction = direction;
  }, [direction]);

  const value = useMemo(
    () => ({
      dir: direction,
      lang: direction === "rtl" ? "fa" : "en",
      setDir: setDirection,
    }),
    [direction, setDirection],
  );

  return (
    <DirectionContext.Provider value={value}>
      <RadixDirection.Provider dir={direction}>
        <div dir={direction} lang={direction === "rtl" ? "fa" : "en"}>
          {children}
        </div>
      </RadixDirection.Provider>
    </DirectionContext.Provider>
  );
}

export function useDirection() {
  const context = useContext(DirectionContext);
  if (!context) {
    throw new Error("useDirection must be used within a DirectionProvider");
  }
  return context;
}
