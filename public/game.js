const socket = io();

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let players = {};
let myId = null;
let started = false;

const tileSize = 100;
const mapSize = 20;

// Generate grid map
let map = [];
for (let y = 0; y < mapSize; y++) {
    map[y] = [];
    for (let x = 0; x < mapSize; x++) {
        map[y][x] = (x % 2 === 1 || y % 2 === 1) ? 1 : 0; // 1=road, 0=block
    }
}

const keys = {};
document.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
document.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

function startGame() {
    document.getElementById("menu").style.display = "none";
    started = true;
}

socket.on("currentPlayers", (serverPlayers) => {
    players = serverPlayers;
    myId = socket.id;
});

socket.on("newPlayer", (player) => {
    players[player.id] = player;
});

socket.on("playerMoved", (data) => {
    players[data.id] = data;
});

socket.on("playerDisconnected", (id) => {
    delete players[id];
});

function isRoad(x, y) {
    const tileX = Math.floor(x / tileSize);
    const tileY = Math.floor(y / tileSize);

    if (tileX < 0 || tileY < 0 || tileX >= mapSize || tileY >= mapSize)
        return false;

    return map[tileY][tileX] === 1;
}

function update() {
    if (!started || !players[myId]) return;

    const p = players[myId];

    if (!p.speed) p.speed = 0;
    if (!p.angle) p.angle = 0;

    if (keys["w"]) p.speed += 0.3;
    if (keys["s"]) p.speed -= 0.3;
    if (keys["a"]) p.angle -= 0.05;
    if (keys["d"]) p.angle += 0.05;

    p.speed *= 0.97;

    let newX = p.x + Math.cos(p.angle) * p.speed;
    let newY = p.y + Math.sin(p.angle) * p.speed;

    if (isRoad(newX, newY)) {
        p.x = newX;
        p.y = newY;
    }

    socket.emit("updateMovement", p);
}

function drawMap(cameraX, cameraY) {
    for (let y = 0; y < mapSize; y++) {
        for (let x = 0; x < mapSize; x++) {
            ctx.fillStyle = map[y][x] === 1 ? "#333" : "#555";
            ctx.fillRect(
                x * tileSize - cameraX,
                y * tileSize - cameraY,
                tileSize,
                tileSize
            );
        }
    }
}

function drawCar(p, cameraX, cameraY, isMe) {
    ctx.save();
    ctx.translate(p.x - cameraX, p.y - cameraY);
    ctx.rotate(p.angle);
    ctx.fillStyle = isMe ? "lime" : "red";
    ctx.fillRect(-10, -20, 20, 40);
    ctx.restore();
}

function drawMiniMap() {
    ctx.fillStyle = "#000";
    ctx.fillRect(canvas.width - 210, 10, 200, 200);

    const scale = 200 / (mapSize * tileSize);

    for (let id in players) {
        const p = players[id];
        const x = canvas.width - 210 + p.x * scale;
        const y = 10 + p.y * scale;

        ctx.fillStyle = id === myId ? "lime" : "red";
        ctx.fillRect(x, y, 5, 5);
    }
}

function draw() {
    if (!started || !players[myId]) return;

    const me = players[myId];

    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cameraX = me.x - canvas.width / 2;
    const cameraY = me.y - canvas.height / 2;

    drawMap(cameraX, cameraY);

    for (let id in players) {
        drawCar(players[id], cameraX, cameraY, id === myId);
    }

    drawMiniMap();
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();
