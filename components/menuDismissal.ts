export type MenuPoint = { x: number; y: number };
export type MenuBounds = MenuPoint & { width: number; height: number };
type MenuRegistration = { owner?: object; contains: (point: MenuPoint) => boolean; dismiss: () => void };
const menus = new Set<MenuRegistration>();
export function pointInMenu(point: MenuPoint, bounds: MenuBounds | null) {
  return !!bounds && point.x >= bounds.x && point.x <= bounds.x + bounds.width && point.y >= bounds.y && point.y <= bounds.y + bounds.height;
}
export function registerOpenMenu(menu: MenuRegistration) {
  menus.add(menu);
  return () => { menus.delete(menu); };
}
/** Observe touches without claiming them, so the same touch can activate another control. */
export function dismissMenusOutside(point: MenuPoint) {
  for (const menu of [...menus]) if (!menu.contains(point)) menu.dismiss();
}
export function dismissAllMenus() {
  for (const menu of [...menus]) menu.dismiss();
}

export function dismissOtherMenus(owner: object) {
  for (const menu of [...menus]) if (menu.owner !== owner) menu.dismiss();
}
