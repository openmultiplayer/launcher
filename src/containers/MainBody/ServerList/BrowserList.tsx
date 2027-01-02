import {
  closestCenter,
  DndContext,
  DragEndEvent,
  KeyboardCode,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { MutableRefObject, memo, useMemo } from "react";
import { usePersistentServers } from "../../../states/servers";
import { getServerEndpoint, ListType } from "../../../utils/types";
import { Browser } from "../useBrowser";
import List from "./List";
import ServerItem from "./Item";

const pointerSensorOptions = { activationConstraint: { distance: 8 } };
const keyboardSensorOptions = {
  coordinateGetter: sortableKeyboardCoordinates,
  keyboardCodes: {
    start: [KeyboardCode.Space],
    cancel: [KeyboardCode.Esc],
    end: [KeyboardCode.Space, KeyboardCode.Tab],
  },
};

function BrowserList({
  rows,
  select,
  selectedIndex,
  canReorder,
  scrollAnchor,
}: Browser & {
  scrollAnchor: MutableRefObject<
    { listType: ListType; endpoint: string } | undefined
  >;
}) {
  const { favorites, reorderFavorites } = usePersistentServers();
  const pointer = useSensor(PointerSensor, pointerSensorOptions);
  const keyboard = useSensor(KeyboardSensor, keyboardSensorOptions);
  const sensors = useSensors(pointer, keyboard);
  const ids = useMemo(() => rows.map(getServerEndpoint), [rows]);

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (over) moveFavorite(String(active.id), String(over.id));
  }

  function moveFavorite(from: string, to: string) {
    if (!canReorder || from === to) return;
    const oldIndex = favorites.findIndex(
      (row) => getServerEndpoint(row) === from
    );
    const newIndex = favorites.findIndex(
      (row) => getServerEndpoint(row) === to
    );
    if (oldIndex >= 0 && newIndex >= 0) reorderFavorites(oldIndex, newIndex);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      modifiers={[({ transform }) => ({ ...transform, x: 0 })]}
    >
      <SortableContext
        items={ids}
        strategy={verticalListSortingStrategy}
        disabled={!canReorder}
      >
        <List
          data={rows}
          scrollAnchor={scrollAnchor}
          renderItem={(item, index) => (
            <ServerItem
              key={ids[index]}
              server={item}
              index={index}
              tabbable={
                selectedIndex === index || (selectedIndex < 0 && index === 0)
              }
              isDraggable={canReorder}
              onSelect={select}
            />
          )}
        />
      </SortableContext>
    </DndContext>
  );
}

export default memo(
  BrowserList,
  (previous, next) =>
    previous.rows === next.rows &&
    previous.select === next.select &&
    previous.selectedIndex === next.selectedIndex &&
    previous.canReorder === next.canReorder &&
    previous.scrollAnchor === next.scrollAnchor
);
