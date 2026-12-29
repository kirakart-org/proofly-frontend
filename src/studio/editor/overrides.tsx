import { useState, type ReactNode } from "react";
import { ActionBar, Drawer, useGetPuck, type Overrides } from "@puckeditor/core";
import { ArrowDown, ArrowUp, GripVertical, Plus, Search } from "lucide-react";
import { getSection, studioConfig, type StudioConfig } from "../library/config";
import { StudioHeader } from "./StudioHeader";
import { StudioAssistant } from "./StudioAssistant";
import { ROOT_ZONE, useStudioPuck } from "./use-studio";

function DrawerItem({ name }: { children: ReactNode; name: string }) {
  const section = getSection(name);
  if (!section) return <div className="studio-drawer-item">{name}</div>;
  const Icon = section.icon;
  return (
    <div className="studio-drawer-item">
      <span className="studio-drawer-item__icon"><Icon size={16} /></span>
      <span className="studio-drawer-item__text">
        <span className="studio-drawer-item__label">{section.label}</span>
        <span className="studio-drawer-item__desc">{section.description}</span>
      </span>
      <GripVertical size={14} className="studio-drawer-item__grip" aria-hidden />
    </div>
  );
}

function SectionDrawer() {
  const getPuck = useGetPuck();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const add = (name: string) => {
    const { appState, dispatch } = getPuck();
    const selected = appState.ui.itemSelector;
    const index = selected && (!selected.zone || selected.zone === ROOT_ZONE) ? selected.index + 1 : appState.data.content.length;
    dispatch({ type: "insert", componentType: name, destinationIndex: index, destinationZone: ROOT_ZONE });
    dispatch({ type: "setUi", ui: { itemSelector: { index, zone: ROOT_ZONE }, rightSideBarVisible: true } });
  };

  const groups = Object.entries(studioConfig.categories ?? {})
    .map(([id, category]) => ({
      id,
      title: category?.title ?? id,
      items: (category?.components ?? []).filter((name) => {
        const s = getSection(name);
        return s && (!q || `${s.label} ${s.description}`.toLowerCase().includes(q));
      }),
    }))
    .filter((g) => g.items.length);

  return (
    <div className="studio-drawer">
      <label className="studio-search">
        <Search size={14} aria-hidden />
        <input className="studio-input" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search sections" aria-label="Search sections" />
      </label>
      <p className="studio-hint">Drag a section onto the page, or use + to add it.</p>
      {groups.length === 0 && <p className="studio-hint">No sections match “{query}”.</p>}
      {groups.map((group) => (
        <section key={group.id} className="studio-drawer__group">
          <h3 className="studio-panel__label">{group.title}</h3>
          <Drawer>
            {group.items.map((name) => {
              const label = getSection(name)!.label;
              return (
                <div key={name} className="studio-drawer__row">
                  <Drawer.Item name={name} label={label}>{DrawerItem}</Drawer.Item>
                  <button type="button" className="studio-drawer-item__add" title={`Add ${label}`} aria-label={`Add ${label}`} onClick={() => add(name)}>
                    <Plus size={14} />
                  </button>
                </div>
              );
            })}
          </Drawer>
        </section>
      ))}
    </div>
  );
}

function SectionActionBar({ label, children, parentAction, dragHandle }: { label?: string; children: ReactNode; parentAction: ReactNode; dragHandle?: ReactNode }) {
  const dispatch = useStudioPuck((s) => s.dispatch);
  const selector = useStudioPuck((s) => s.appState.ui.itemSelector);
  const count = useStudioPuck((s) => s.appState.data.content.length);
  const index = selector?.index ?? -1;
  const zone = selector?.zone ?? ROOT_ZONE;

  const move = (delta: number) => {
    const destinationIndex = index + delta;
    dispatch({ type: "reorder", sourceIndex: index, destinationIndex, destinationZone: zone });
    dispatch({ type: "setUi", ui: { itemSelector: { index: destinationIndex, zone } } });
  };

  return (
    <ActionBar>
      <ActionBar.Group>
        {parentAction}
        {label && <ActionBar.Label label={label} />}
      </ActionBar.Group>
      <ActionBar.Group>
        <ActionBar.Action label="Move up" disabled={index <= 0} onClick={() => move(-1)}>
          <ArrowUp size={16} />
        </ActionBar.Action>
        <ActionBar.Action label="Move down" disabled={index < 0 || index >= count - 1} onClick={() => move(1)}>
          <ArrowDown size={16} />
        </ActionBar.Action>
        {children}
      </ActionBar.Group>
      {dragHandle && <ActionBar.Group>{dragHandle}</ActionBar.Group>}
    </ActionBar>
  );
}

function Inspector({ children, itemSelector }: { children: ReactNode; itemSelector?: unknown }) {
  const [panel, setPanel] = useState<"properties" | "assistant">("assistant");
  return (
    <div className="studio-inspector">
      <div className="studio-inspector__tabs" role="tablist" aria-label="Studio panels">
        <button type="button" role="tab" aria-selected={panel === "assistant"} onClick={() => setPanel("assistant")}>AI assistant</button>
        <button type="button" role="tab" aria-selected={panel === "properties"} onClick={() => setPanel("properties")}>Section properties</button>
      </div>
      {panel === "assistant" ? <StudioAssistant /> : (
        <>
          {!itemSelector && <p className="studio-hint">Select a section on the page to edit it, or adjust the whole website here.</p>}
          {children}
        </>
      )}
    </div>
  );
}

export const studioOverrides: Partial<Overrides<StudioConfig>> = {
  header: StudioHeader,
  drawer: SectionDrawer,
  drawerItem: DrawerItem,
  actionBar: SectionActionBar,
  fields: Inspector,
};
