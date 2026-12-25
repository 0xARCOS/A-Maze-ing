"""Ejecuta mazegen sin modificarlo y graba lo que hace, paso a paso."""
import json
import sys
import tempfile
from collections import deque
from importlib import import_module
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from mazegen import MazeGenerator  # noqa: E402

algorithms: Any = import_module("mazegen.algorithms")
maze_generator: Any = import_module("mazegen.maze_generator")

DIRS = {"N": (0, -1), "E": (1, 0), "S": (0, 1), "W": (-1, 0)}
MAZES = [
    ("Un solo camino", 15, 21, True, 50),
    ("Con atajos", 15, 21, False, 150),
    ("Grande", 28, 34, True, 0),
]


def record(width: int, height: int, perfect: bool, seed: int
           ) -> dict[str, Any]:
    """Una generación completa: excavación, búsqueda y archivo final."""
    heads: list[tuple[int, int]] = []
    opened: list[tuple[int, int, int, str]] = []
    reached: dict[tuple[int, int], int] = {}
    check, create = algorithms.check_open, algorithms.create_path

    def spy_check(maze: Any, pos: tuple[int, int]) -> list[str]:
        heads.append((pos[0] - 1, pos[1] - 1))
        ways: list[str] = check(maze, pos)
        return ways

    def spy_create(maze: Any, way: str, pos: tuple[int, int]
                   ) -> tuple[int, int]:
        opened.append((len(heads), pos[0] - 1, pos[1] - 1, way))
        after: tuple[int, int] = create(maze, way, pos)
        return after

    class SpyDeque(deque):  # type: ignore[type-arg]
        def append(self, item: Any) -> None:
            reached[item[0][0] - 1, item[0][1] - 1] = len(item[1])
            super().append(item)

    clear = maze_generator.clear_bounds

    def spy_clear(maze: Any) -> None:
        # En los perfectos el programa ya sabe el camino; aquí se lanza
        # además su búsqueda BFS para poder verla.
        if perfect:
            maze_generator.find_solution(
                maze, algorithms.Solution((width, height)), (1, 1))
        clear(maze)

    algorithms.check_open, algorithms.create_path = spy_check, spy_create
    maze_generator.clear_bounds = spy_clear
    maze_generator.deque = SpyDeque
    try:
        with tempfile.TemporaryDirectory() as tmp:
            name = str(Path(tmp) / "maze.txt")
            MazeGenerator().generate_perfect(
                width, height, (0, 0), (width - 1, height - 1),
                name, perfect, seed)
            lines = Path(name).read_text().split("\n")
    finally:
        algorithms.check_open, algorithms.create_path = check, create
        maze_generator.deque = deque
        maze_generator.clear_bounds = clear
    return {"w": width, "h": height, "seed": seed, "rows": lines[:height],
            "path": lines[-1], "heads": heads, "opened": opened,
            "reached": [[x, y, d] for (x, y), d in reached.items()]}


def coherent(rows: list[str]) -> bool:
    """Las dos celdas de cada muro dicen lo mismo."""
    grid = [[int(c, 16) for c in row] for row in rows]
    across = all((r[x] >> 1 & 1) == (r[x + 1] >> 3 & 1)
                 for r in grid for x in range(len(r) - 1))
    down = all((a[x] >> 2 & 1) == (b[x] & 1)
               for a, b in zip(grid, grid[1:]) for x in range(len(a)))
    return across and down


def pick(width: int, height: int, perfect: bool) -> dict[str, Any]:
    """Semilla de 1 a 400 con el camino más largo y muros coherentes."""
    runs = (record(width, height, perfect, s) for s in range(1, 401))
    good = [r for r in runs if coherent(r["rows"])]
    target = 0 if not perfect else width * height * .38
    return min(good, key=lambda r: abs(len(r["path"]) - target)
               if target else -len(r["path"]))


if __name__ == "__main__":
    out = []
    for name, w, h, perfect, seed in MAZES:
        run = record(w, h, perfect, seed) if seed else pick(w, h, perfect)
        run["name"], run["perfect"] = name, perfect
        out.append(run)
        print(name, "semilla", run["seed"], "camino", len(run["path"]))
    text = json.dumps(out, separators=(",", ":"))
    (ROOT / "showcase/data.json").write_text(text + "\n")
