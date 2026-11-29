// 1. Trục tua-bin trung tâm (tự tính góc xoay theo dòng Steam / Water)
elements.turbine_hub = {
    color: ["#b0bec5", "#90a4ae"],
    behavior: behaviors.WALL,
    category: "machines",
    state: "solid",
    density: 7800,
    tick: function(pixel) {
        if (typeof pixel.angle !== "number") pixel.angle = 0;
        if (typeof pixel.rpm !== "number") pixel.rpm = 0;

        let torque = 0;
        // Quét vùng 4 ô quanh trục để đo dòng Steam và Water
        for (let dx = -4; dx <= 4; dx++) {
            for (let dy = -4; dy <= 4; dy++) {
                if (dx === 0 && dy === 0) continue;
                let x = pixel.x + dx;
                let y = pixel.y + dy;
                if (!isEmpty(x, y, true)) {
                    let p = pixelMap[x][y];
                    if (p.element === "steam" || p.element === "water") {
                        // Lực đẩy tỷ lệ theo tốc độ/nhiệt độ hơi hoặc dòng chảy
                        let push = (p.element === "steam") ? 0.35 : 0.22;
                        // Tạo mô-men xoắn quanh tâm (pixel.x, pixel.y)
                        let cross = dx * (p.vy || 0) - dy * (p.vx || 0);
                        if (Math.abs(cross) < 0.05) {
                            // Nếu hơi nước bốc thẳng từ dưới lên (dy > 0), lệch sang trái/phải sẽ tạo lực quay
                            cross = (dy > 0 ? dx : -dx) * push;
                        }
                        torque += cross * push;
                    }
                }
            }
        }

        // Cập nhật tốc độ quay (có ma sát nhẹ để dừng khi hết hơi)
        pixel.rpm = (pixel.rpm + torque) * 0.92;
        pixel.rpm = Math.max(-18, Math.min(18, pixel.rpm));
        pixel.angle = (pixel.angle + pixel.rpm) % 360;

        // Vẽ vạch chỉ hướng xoay trực tiếp trên trục để nhìn rõ độ quay
        let rad = pixel.angle * Math.PI / 180;
        let tipX = pixel.x + Math.round(Math.cos(rad) * 2);
        let tipY = pixel.y + Math.round(Math.sin(rad) * 2);
        if (Math.abs(pixel.rpm) > 0.4) {
            pixel.color = Math.abs(pixel.rpm) > 6 ? "#ffd54f" : "#4fc3f7";
        } else {
            pixel.color = "#90a4ae";
        }
        // Đánh dấu nhẹ một hạt lân cận làm vạch chỉ góc nếu trống
        if (inBounds(tipX, tipY) && isEmpty(tipX, tipY)) {
            createPixel("spark", tipX, tipY);
            if (pixelMap[tipX][tipY]) {
                pixelMap[tipX][tipY].life = 1;
                pixelMap[tipX][tipY].color = "#ffffff";
            }
        }
    }
};

// 2. Cánh tua-bin (đặt quanh trục để đón luồng Steam / Water)
elements.turbine_blade = {
    color: ["#cfd8dc", "#78909c"],
    behavior: behaviors.WALL,
    category: "machines",
    state: "solid",
    density: 6500,
    tick: function(pixel) {
        // Khi hơi nước chạm cánh, truyền nhiệt nhẹ và đổi sắc độ theo nhiệt độ
        if (pixel.temp > 120) {
            pixel.color = "#ff8a65";
        } else {
            pixel.color = "#b0bec5";
        }
    },
    reactions: {
        "steam": { temp1: 2, chance: 0.15 }
    }
};
