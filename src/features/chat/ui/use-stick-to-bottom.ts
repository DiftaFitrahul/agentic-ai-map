import { useEffect, useRef } from "react";

type ScrollBox = { scrollTop: number; scrollHeight: number; clientHeight: number };

// Decides the "following" flag after a scroll. Pure, so it can be tested without a browser.
export function shouldFollow(lastTop: number, el: ScrollBox, following: boolean): boolean {
  const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
  // Our code only scrolls down, so any upward move is the user: stop at once.
  // distance < 1 means the browser pulled scrollTop back because content shrank (e.g. regenerate).
  if (el.scrollTop < lastTop && distanceFromBottom >= 1) return false;
  if (distanceFromBottom <= 40) return true;
  return following;
}

// 'content' is whatever should trigger a scroll. We will pass 'messages'
export function useStickToBottom(content: unknown) {
  // A handle to the real scrollable <div>, like a ScrollController in Flutter.
  // It is null until React puts the <div> on the page
  const ref = useRef<HTMLDivElement>(null);

  // "Should i follow new text?" Starts as true.
  // A ref, not state: changing it must NOT redraw the UI.
  const following = useRef(true);

  // Where scrollTop was at the last scroll event, to tell up from down.
  const lastTop = useRef(0);

  // Runs after render, each time 'content' changes (new text arrived).
  useEffect(() => {
    const el = ref.current;
    if (!el || !following.current) return; // user is reading above, leave them alone

    // scrollHeight = full height of the content, so this jumps to the bottom.
    // Flutter: controller.jumpTo(controller.position.maxScrollExtent)
    el.scrollTo({ top: el.scrollHeight });
  }, [content]);

  // Runs on every scroll, and updates our "following" flag.
  function onScroll() {
    const el = ref.current;
    if (!el) return;
    following.current = shouldFollow(lastTop.current, el, following.current);
    lastTop.current = el.scrollTop;
  }

  return { ref, onScroll };
}
