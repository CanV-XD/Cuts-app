import { useState } from "react";
import { CutsProject } from "../types";
import {
  createHistory,
  pushHistory,
  undo,
  redo,
} from "./historyEngine";

export function useHistory(initialProject: CutsProject) {
  const [history, setHistory] = useState(
    createHistory(initialProject)
  );

  const setProject: React.Dispatch<
    React.SetStateAction<CutsProject>
  > = updater => {
    setHistory(prev => {
      const next =
        typeof updater === "function"
          ? updater(prev.present)
          : updater;
console.log("Has duration?", "duration" in next);

if ("duration" in next) {
  console.trace("Project contains duration");
}

      return pushHistory(prev, next);
    });
  };

  return {
    project: history.present,
    setProject,

    undo: () => setHistory(prev => undo(prev)),
    redo: () => setHistory(prev => redo(prev)),

    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}