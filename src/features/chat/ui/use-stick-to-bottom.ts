import { useEffect, useRef } from "react";

// 'content' is whatever should trigger a scroll. We will pass 'messages'
export function useStickToBottom(content: unknown) {
  // A handle to the real scrollable <div>, like a ScrollController in Flutter.
  // It is null until React puts the <div> on the page
  const ref = useRef<HTMLDivElement>(null);

  // "Should i follow new text?" Starts as true.
  // A ref, not state: changing it must NOT redraw the UI.
  const following = useRef(true);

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

    // scrollHeight: full content height
    // scrollTop:    how far we have scrolled down
    // clientHeight: height of the visible area
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;

    // Within 40 px of the bottom: follow. Further up: stop following
    following.current = distanceFromBottom <= 40;
  }

  return { ref, onScroll };
}
