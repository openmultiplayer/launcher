import {
  closestCenter,
  DndContext,
  DragEndEvent,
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
import { MutableRefObject } from "react";
import { usePersistentServers } from "../../../states/servers";
import { getServerEndpoint, ListType } from "../../../utils/types";
import { Browser } from "../useBrowser";
import List from "./List";
import ServerItem from "./Item";

export default function BrowserList({
  rows,
  selectedIndex,
  select,
  canReorder,
  scrollAnchor,
}: Browser & {
  scrollAnchor: MutableRefObject<
    { listType: ListType; endpoint: string } | undefined
  >;
}) {
  const { favorites, reorderFavorites } = usePersistentServers();
  const pointer = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  });
  const keyboard = useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  });
  const sensors = useSensors(pointer, keyboard);
  const ids = rows.map(getServerEndpoint);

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
              isSelected={selectedIndex === index}
              isDraggable={canReorder}
              onSelect={select}
            />
          )}
        />
      </SortableContext>
    </DndContext>
  );
}
