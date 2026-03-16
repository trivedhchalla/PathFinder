from flask import Flask, request, jsonify, send_from_directory
import heapq
from collections import deque
import os

app = Flask(__name__, static_folder='static')

def get_neighbors(row, col, rows, cols, grid):
    neighbors = []
    directions = [(-1,0),(1,0),(0,-1),(0,1)]
    for dr, dc in directions:
        r, c = row + dr, col + dc
        if 0 <= r < rows and 0 <= c < cols and grid[r][c] != 1:
            neighbors.append((r, c))
    return neighbors

def heuristic(a, b):
    return abs(a[0] - b[0]) + abs(a[1] - b[1])

def astar(grid, start, end, rows, cols):
    open_set = []
    heapq.heappush(open_set, (0, start))
    came_from = {}
    g_score = {start: 0}
    f_score = {start: heuristic(start, end)}
    visited_order = []
    closed_set = set()

    while open_set:
        _, current = heapq.heappop(open_set)
        if current in closed_set:
            continue
        closed_set.add(current)

        if current != start and current != end:
            visited_order.append(current)

        if current == end:
            path = []
            while current in came_from:
                current = came_from[current]
                if current != start:
                    path.append(current)
            path.reverse()
            return visited_order, path

        for neighbor in get_neighbors(current[0], current[1], rows, cols, grid):
            tentative_g = g_score[current] + 1
            if tentative_g < g_score.get(neighbor, float('inf')):
                came_from[neighbor] = current
                g_score[neighbor] = tentative_g
                f_score[neighbor] = tentative_g + heuristic(neighbor, end)
                heapq.heappush(open_set, (f_score[neighbor], neighbor))

    return visited_order, []

def bfs(grid, start, end, rows, cols):
    queue = deque([start])
    visited = {start}
    came_from = {}
    visited_order = []

    while queue:
        current = queue.popleft()
        if current != start and current != end:
            visited_order.append(current)

        if current == end:
            path = []
            while current in came_from:
                current = came_from[current]
                if current != start:
                    path.append(current)
            path.reverse()
            return visited_order, path

        for neighbor in get_neighbors(current[0], current[1], rows, cols, grid):
            if neighbor not in visited:
                visited.add(neighbor)
                came_from[neighbor] = current
                queue.append(neighbor)

    return visited_order, []

def dfs(grid, start, end, rows, cols):
    stack = [start]
    visited = set()
    came_from = {}
    visited_order = []

    while stack:
        current = stack.pop()
        if current in visited:
            continue
        visited.add(current)

        if current != start and current != end:
            visited_order.append(current)

        if current == end:
            path = []
            while current in came_from:
                current = came_from[current]
                if current != start:
                    path.append(current)
            path.reverse()
            return visited_order, path

        for neighbor in get_neighbors(current[0], current[1], rows, cols, grid):
            if neighbor not in visited:
                came_from[neighbor] = current
                stack.append(neighbor)

    return visited_order, []

@app.route('/')
def index():
    return send_from_directory('static', 'index.html')

@app.route('/solve', methods=['POST'])
def solve():
    data = request.json
    grid = data['grid']
    start = tuple(data['start'])
    end = tuple(data['end'])
    algorithm = data['algorithm']
    rows = len(grid)
    cols = len(grid[0])

    if algorithm == 'astar':
        visited, path = astar(grid, start, end, rows, cols)
    elif algorithm == 'bfs':
        visited, path = bfs(grid, start, end, rows, cols)
    elif algorithm == 'dfs':
        visited, path = dfs(grid, start, end, rows, cols)
    else:
        return jsonify({'error': 'Unknown algorithm'}), 400

    return jsonify({
        'visited': visited,
        'path': path,
        'visited_count': len(visited),
        'path_length': len(path) + 2 if path else 0
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)