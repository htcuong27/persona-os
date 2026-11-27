import { AssetBiblePanel } from '../assets/AssetBiblePanel';
import { ProjectSwitcher } from '../projects/ProjectSwitcher';

export function LeftSidebar() {
  return (
    <aside className="flex w-[280px] shrink-0 flex-col border-r border-zinc-800/80 bg-[#111114] print:hidden">
      <ProjectSwitcher />
      <AssetBiblePanel />
    </aside>
  );
}
