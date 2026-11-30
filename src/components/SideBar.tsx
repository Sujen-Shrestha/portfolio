import { ActionButton } from "./common";
import { useStore } from "../state/store";
import * as A from "../state/actions";
import { terminal } from "../shell/terminal";
import Explorer from "./views/Explorer";
import Search from "./views/Search";
import SourceControl from "./views/SourceControl";
import RunDebug from "./views/RunDebug";
import Extensions from "./views/Extensions";

const titles = { explorer: "Explorer", search: "Search", scm: "Source Control", debug: "Run and Debug", extensions: "Extensions" };

export default function SideBar({ width }: { width: number }) {
  const view = useStore((s) => s.sideView);
  return (
    <aside className="sidebar" style={{ width }} aria-label={titles[view]}>
      <div className="sidebar-title">
        <span>{titles[view].toUpperCase()}</span>
        <div className="sidebar-title-actions">
          {view === "search" && <ActionButton icon="clear-all" title="Clear Search Results" onClick={() => A.showView("search")} />}
          {view === "scm" && <ActionButton icon="git-commit" title="View Git Log in Terminal" onClick={() => { A.showPanel("terminal"); terminal.runCommand("git log --oneline"); }} />}
          {view === "debug" && <ActionButton icon="debug-console" title="Debug Console" onClick={() => A.showPanel("debug")} />}
          {view === "extensions" && <ActionButton icon="refresh" title="Refresh" onClick={() => A.log("Extensions: refreshed")} />}
          <ActionButton icon="ellipsis" title="Views and More Actions..." onClick={() => A.openQuick("commands", ">View: ")} />
        </div>
      </div>
      <div className="sidebar-content">
        {view === "explorer" && <Explorer />}
        {view === "search" && <Search />}
        {view === "scm" && <SourceControl />}
        {view === "debug" && <RunDebug />}
        {view === "extensions" && <Extensions />}
      </div>
    </aside>
  );
}
