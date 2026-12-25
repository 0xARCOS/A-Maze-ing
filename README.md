*This project has been created as part of the 42 curriculum by mumehmed, ariarcos.*

# A-Maze-ing

Generador de laberintos en Python con visualización interactiva en la terminal. Proyecto del Common Core de 42.

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-E92063?style=for-the-badge&logo=pydantic&logoColor=white)
![42](https://img.shields.io/badge/42-Madrid-000000?style=for-the-badge&logo=42&logoColor=white)

## Descripción

A-Maze-ing genera laberintos con búsqueda en profundidad (DFS). Admite laberintos **perfectos** (un único camino entre dos celdas cualesquiera) e **imperfectos** (con bucles y varias soluciones). El laberinto se guarda en un archivo de texto, se dibuja en la terminal y se puede resaltar el camino de la entrada a la salida.

El objetivo del proyecto es crear un generador capaz de producir laberintos de distintos tamaños y complejidades, resolverlos y mostrar la solución en la terminal.

## Míralo funcionando

`docs/index.html` es una maqueta en 3D que se abre con doble clic, sin instalar nada:

1. **Excavar:** cómo se tiran paredes hasta visitar todas las casillas.
2. **Encontrar la salida:** la búsqueda en anchura, dibujada como agua que avanza por todos los pasillos a la vez.
3. **Jugar:** lleva el cubo hasta la salida con el dedo o con las flechas.

Los laberintos y cada paso son una grabación real de `mazegen`, sin modificarlo. `make showcase` repite la
grabación y vuelve a generar la página.

La rama `linkedin` es solo para presentar el proyecto. La página y la carpeta `showcase/` están hechas con ayuda de
IA y no forman parte de lo entregado en 42. El código de `mazegen` no cambia.

## Características

- **Generación**: laberintos perfectos o imperfectos con DFS.
- **Visualización interactiva** en la terminal.
- **Solución**: camino de la entrada a la salida (en los imperfectos se calcula con BFS, que da el más corto).
- **Colores**: cinco esquemas de color que se alternan.
- **Configuración** mediante un archivo de texto validado con Pydantic.
- **Reproducible**: semilla opcional para generar siempre el mismo laberinto.
- **Patrón "42"**: si el laberinto mide al menos 7×5, se reserva en el centro un bloque de celdas cerradas con la forma de "42".

## Estructura

```
.
├── a_maze_ing.py          # Programa principal y menú interactivo
├── config.txt             # Configuración de ejemplo
├── maze.txt               # Ejemplo de archivo de salida
├── mazegen/
│   ├── algorithms.py      # DFS perfecto e imperfecto, clase Solution
│   ├── config_check.py    # Lectura y validación de la configuración
│   ├── grid.py            # Clase Cell, bordes y patrón "42"
│   ├── maze_generator.py  # MazeGenerator, BFS y escritura del archivo
│   └── visualization.py   # Dibujo en terminal y colores
├── Makefile
├── requirements.txt
└── setup.py
```

## Instalación

```bash
python3 -m venv .venv
source .venv/bin/activate
make install            # pip install -r requirements.txt
```

O instalar el paquete `mazegen`:

```bash
pip install .
```

## Uso

```bash
python3 a_maze_ing.py config.txt
# o
make run
```

### Controles

- `1`: generar un laberinto nuevo
- `2`: mostrar u ocultar el camino de la solución
- `3`: cambiar los colores
- `4`: salir

### Archivo de configuración

```
#Maze width (number of cells)
WIDTH=40

#Maze height
HEIGHT=20

#Entry coordinates (x,y)
ENTRY=0,3

#Exit coordinates (x,y)
EXIT=39,19

#Output filename
OUTPUT_FILE=maze.txt

#Is the maze perfect?
PERFECT=false

seed=
```

Las líneas que empiezan por `#` se ignoran y las claves no distinguen mayúsculas.

| Opción | Descripción | Obligatoria |
|--------|-------------|-------------|
| `WIDTH` | Celdas en horizontal (entero de 1 a 40) | Sí |
| `HEIGHT` | Celdas en vertical (entero de 1 a 40) | Sí |
| `ENTRY` | Coordenadas de entrada `x,y` (desde 0) | Sí |
| `EXIT` | Coordenadas de salida `x,y` (desde 0) | Sí |
| `OUTPUT_FILE` | Archivo donde se escribe el laberinto | Sí |
| `PERFECT` | `true` para perfecto, `false` para imperfecto | Sí |
| `seed` | Semilla entera; vacía para aleatorio | No |

La entrada y la salida deben ser distintas, estar dentro del laberinto y no caer dentro del patrón "42".

### Formato de salida

Cada fila del laberinto es una línea con un dígito hexadecimal por celda que codifica sus muros: bit 0 norte, bit 1 este, bit 2 sur, bit 3 oeste. Tras una línea en blanco vienen la entrada, la salida y el camino de la solución como secuencia de letras `N`, `E`, `S`, `W`.

### Comandos de desarrollo

```bash
make lint          # flake8 + mypy
make lint-strict   # flake8 + mypy --strict
make debug         # ejecutar con pdb
make clean         # borrar cachés
```

## Algoritmo de generación

### DFS (búsqueda en profundidad)

Se usa **DFS recursivo con backtracking**, en dos variantes:

1. **Laberinto perfecto**: DFS clásico; el resultado es un árbol de expansión, así que hay exactamente un camino entre dos celdas.
2. **Laberinto imperfecto**: DFS que abre pasos adicionales al azar para crear bucles. Después se cierran los espacios abiertos demasiado grandes.

### Por qué DFS

1. **Sencillez**: es fácil de implementar y de entender.
2. **Eficiencia**: coste O(V + E), con V celdas y E conexiones.
3. **Calidad del laberinto**: produce pasillos largos y sinuosos.
4. **Laberintos perfectos**: con backtracking garantiza un árbol de expansión.
5. **Poca memoria**: solo necesita el camino actual, no toda la frontera.

### Búsqueda de la solución

En los laberintos imperfectos la solución se calcula con **BFS (búsqueda en anchura)**, que garantiza el camino más corto en una cuadrícula sin pesos.

## Reutilización del código

### `mazegen/grid.py`
- Clase `Cell`: una celda con sus cuatro muros.
- `grid_bound()`: crea una cuadrícula con borde.
- `clear_bounds()`: quita ese borde.

### `mazegen/algorithms.py`
- Clase `Solution`: guarda las coordenadas objetivo y el camino.
- `check_open()`: direcciones disponibles desde una posición.
- `create_path()`: abre el muro entre dos celdas.
- `dfs()` / `dfs_imp()`: algoritmos de generación.

### `mazegen/config_check.py`
- Lectura y validación de la configuración con Pydantic.

### `mazegen/visualization.py`
- Dibujo del laberinto en la terminal.

### `mazegen/maze_generator.py`
- Clase `MazeGenerator`: orquesta la generación.
- `find_solution()`: BFS reutilizable para cualquier cuadrícula.
- `close_big_spaces()`: posprocesado de los laberintos imperfectos.

## Equipo y gestión del proyecto

### Miembros

| Miembro | Responsabilidades principales |
|---------|-------------------------------|
| mumehmed | Arquitectura, implementación de DFS, representación de la cuadrícula, búsqueda de la solución |
| ariarcos | Sistema de configuración, visualización en terminal, CLI interactiva |

### Planificación

1. **Planificación inicial**: alcance definido, generación con DFS y visualización en terminal.
2. **Algoritmos**: DFS para laberintos perfectos y extensión a imperfectos.
3. **Configuración**: lectura de `config.txt` con validación Pydantic.
4. **Visualización**: dibujo en terminal con caracteres ASCII/Unicode.
5. **Interacción**: alternar la solución y cambiar colores.
6. **Pulido**: patrón "42" y mejoras de experiencia de uso.

### Qué funcionó bien

- Separación clara de responsabilidades en módulos.
- Pydantic evitó errores de configuración en tiempo de ejecución.
- BFS es fiable y rápido para encontrar la solución.
- La CLI interactiva permite explorar los laberintos cómodamente.

### Qué se podría mejorar

- Más algoritmos de generación (Prim, Kruskal, división recursiva).
- Salida gráfica (matplotlib, pygame).
- Tests unitarios.
- Medir la dificultad del laberinto según la solución.

### Herramientas

Python 3, Pydantic, flake8, mypy y Make.

## Recursos

- [Depth-First Search - Wikipedia](https://en.wikipedia.org/wiki/Depth-first_search)
- [Maze Generation Algorithm - Wikipedia](https://en.wikipedia.org/wiki/Maze_generation_algorithm)
- [Breadth-First Search - Wikipedia](https://en.wikipedia.org/wiki/Breadth-first_search)
- [Documentación de Pydantic](https://docs.pydantic.dev/)

### Uso de IA

Se usó IA para:
- Revisar código y sugerir mejoras.
- Orientar la estructura del README y la documentación.
- Explicar conceptos de algoritmos y complejidad.
- Ayuda puntual con la depuración.

No se usó IA para:
- El algoritmo DFS.
- La representación de la cuadrícula.
- La búsqueda de la solución (BFS).
- La CLI interactiva.

Todas las implementaciones algorítmicas son del equipo.

## Autores

- mumehmed
- Ariel Arcos — [@0xARCOS](https://github.com/0xARCOS)
