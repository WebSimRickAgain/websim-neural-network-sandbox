// Linear interpolation
export function lerp(a, b, t) {
    return a + (b - a) * t;
}

// Check collision between a circle and a polygon (for sword vs player)
export function circlePolygonCollision(circle, polygon) {
    // Check if circle center is inside polygon
    if (isPointInPolygon(circle, polygon)) {
        return true;
    }

    // Check for collision with polygon edges
    for (let i = 0; i < polygon.length; i++) {
        const p1 = polygon[i];
        const p2 = polygon[(i + 1) % polygon.length];
        if (lineCircleCollision(p1, p2, circle)) {
            return true;
        }
    }

    return false;
}

function isPointInPolygon(point, polygon) {
    let isInside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i].x, yi = polygon[i].y;
        const xj = polygon[j].x, yj = polygon[j].y;

        const intersect = ((yi > point.y) !== (yj > point.y))
            && (point.x < (xj - xi) * (point.y - yi) / (yj - yi) + xi);
        if (intersect) isInside = !isInside;
    }
    return isInside;
}

function lineCircleCollision(p1, p2, circle) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenSq = dx * dx + dy * dy;

    const t = ((circle.x - p1.x) * dx + (circle.y - p1.y) * dy) / lenSq;
    const tClamped = Math.max(0, Math.min(1, t));

    const closestX = p1.x + tClamped * dx;
    const closestY = p1.y + tClamped * dy;

    const distX = circle.x - closestX;
    const distY = circle.y - closestY;
    const distSq = distX * distX + distY * distY;

    return distSq < circle.radius * circle.radius;
}