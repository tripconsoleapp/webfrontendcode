/**
 * One place for the four photos used by the bento grid on /trips/new —
 * swap src values here, not in the component. Each slot falls back to a
 * plain brand colour if src is ever cleared.
 */

export interface StartPhotoSlot {
  src: string | null;
  alt: string;
  fallbackClassName: string;
}

export const START_PHOTOS: Record<"scratch" | "chat" | "theme" | "destination", StartPhotoSlot> = {
  scratch: {
    src: "https://images.unsplash.com/photo-1658051161493-1d311c4c7b4d?auto=format&fit=crop&w=1200&q=80",
    alt: "Misty tea plantations in the Western Ghats",
    fallbackClassName: "bg-navy",
  },
  chat: {
    src: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
    alt: "Kerala backwaters houseboat",
    fallbackClassName: "bg-navy",
  },
  theme: {
    src: "https://images.unsplash.com/photo-1644773182204-f0bf03cae0cb?auto=format&fit=crop&w=800&q=80",
    alt: "South Indian temple architecture at dawn",
    fallbackClassName: "bg-mint",
  },
  destination: {
    src: "https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=800&q=80",
    alt: "Palm-lined Kerala beach with fishing boats",
    fallbackClassName: "bg-mint",
  },
};
