import { useEffect, type RefObject } from "react";
import { useBoardNavigation } from "@/hooks/use-board-navigation";
import type { Event } from "@/lib/events";
import { BoardViewport } from "./board-viewport";

type Props = {
  events: Event[];
  newPosterIds: ReadonlySet<string>;
  now: number;
  onSelect: (event: Event) => void;
  onAdd: () => void;
  isLoading: boolean;
  loadError: boolean;
  onRetry: () => void;
  resetBoard: RefObject<() => void>;
  onReady: (ready: boolean) => void;
};

export function NavigableBoard({ resetBoard, onReady, ...props }: Props) {
  const navigation = useBoardNavigation((id) => {
    const event = props.events.find((item) => item.id === id);
    if (event) props.onSelect(event);
  }, props.events, props.isLoading, props.loadError);
  resetBoard.current = navigation.resetView;
  useEffect(() => onReady(navigation.ready), [navigation.ready, onReady]);
  return <BoardViewport {...props} navigation={navigation} />;
}
