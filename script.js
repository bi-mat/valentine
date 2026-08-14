const canvas = document.getElementById('effect-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Lăn chuột lên trên để quay lại từ đầu
window.addEventListener('wheel', (e) => {
    if (e.deltaY < 0) {
        location.reload();
    }
});

let particles = [];
let stars = [];
let explosions = [];
let targetPositions = [];
let spawnIndex = 0;
let isDrawing = false;
let mouse = { x: -1000, y: -1000, radius: 120 };

window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});
window.addEventListener('mouseleave', () => {
    mouse.x = -1000;
    mouse.y = -1000;
});

// Hiệu ứng pháo hoa khi click chuột
window.addEventListener('mousedown', (e) => {
    for (let i = 0; i < 40; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 8 + 2;
        explosions.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() * 3 + 1,
            color: `hsl(${Math.random() * 60 + 330}, 100%, 75%)`,
            life: 60
        });
    }
});

// 1. Tạo nền sao lơ lửng trôi chậm
for (let i = 0; i < 150; i++) {
    stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.5 + 0.5,
        speed: Math.random() * 0.4 + 0.1 // Sao trôi chậm lại cho lãng mạn
    });
}

// 2. Lớp Hạt Vật Lý (Chỉnh cho bay chậm và mượt)
class Particle {
    constructor(startX, startY, targetX, targetY) {
        this.x = startX;
        this.y = startY;
        this.tx = targetX;
        this.ty = targetY;
        // Lực bắn ban đầu nhẹ nhàng hơn
        this.vx = (Math.random() - 0.2) * 12; 
        this.vy = (Math.random() - 0.5) * 12 - 3;
        this.color = '#ff1a66';
        this.friction = 0.90; // Trượt êm hơn (số càng gần 1 càng trượt dài)
        this.spring = 0.03;   // Lực hút về chữ êm ái hơn
    }

    update() {
        // Tính toán lực kéo về đích
        let dx = this.tx - this.x;
        let dy = this.ty - this.y;
        this.vx += dx * this.spring;
        this.vy += dy * this.spring;

        // Lực đẩy khi đưa chuột vào
        let mdx = this.x - mouse.x;
        let mdy = this.y - mouse.y;
        let dist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (dist < mouse.radius) {
            let force = (mouse.radius - dist) / mouse.radius;
            this.vx += (mdx / dist) * force * 10; // Đẩy nảy nhẹ nhàng
            this.vy += (mdy / dist) * force * 10;
        }

        // Áp dụng ma sát
        this.vx *= this.friction;
        this.vy *= this.friction;
        this.x += this.vx;
        this.y += this.vy;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 2.5, 0, Math.PI * 2); // Kích thước hạt
        ctx.fill();
    }
}

// 3. Hàm phân tích chữ và ép ngắt dòng
function createTextTargets(text) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 85px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let lines = text.split('\n');
    let lineHeight = 100;
    let startY = height / 2 - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, index) => {
        ctx.fillText(line, width / 2, startY + index * lineHeight);
    });

    let imageData = ctx.getImageData(0, 0, width, height).data;
    let targets = [];
    
    for (let y = 0; y < height; y += 4) {
        for (let x = 0; x < width; x += 4) {
            let index = (y * width + x) * 4;
            if (imageData[index + 3] > 128) {
                targets.push({ x: x, y: y });
            }
        }
    }
    ctx.clearRect(0, 0, width, height);

    targets.sort((a, b) => a.x - b.x || a.y - b.y);
    return targets;
}

// 4. Kịch bản xuất hiện chữ
const sequence = [
    "Gửi em,...",
    "Mong sao em\nluôn cười tươi",
    "Valentine vui vẻ\nvà hạnh phúc",
    "I LOVE YOU"
];
let step = 0;

function nextText() {
    if (step >= sequence.length) return;

    let catImg = document.getElementById('cat-img');
    let rect = catImg.getBoundingClientRect();
    let catX = rect.left + rect.width * 0.7; 
    let catY = rect.top + rect.height * 0.3;

    if (rect.width === 0) {
        catX = 100;
        catY = height - 100;
    }

    targetPositions = createTextTargets(sequence[step]);
    spawnIndex = 0;

    function spawnLoop() {
        if (spawnIndex < targetPositions.length) {
            // TỐC ĐỘ NHẢ HẠT: Chỉ 5 hạt mỗi nhịp để chữ hiện ra thật từ từ
            for (let i = 0; i < 5; i++) {
                if (spawnIndex >= targetPositions.length) break;
                let t = targetPositions[spawnIndex];
                particles.push(new Particle(catX, catY, t.x, t.y));
                spawnIndex++;
            }
            requestAnimationFrame(spawnLoop);
        } else {
            // Chờ 5 giây (để người xem kịp đọc) rồi xả hạt rơi xuống chuyển câu mới
            setTimeout(() => {
                step++;
                if (step < sequence.length) {
                    particles.forEach(p => {
                        p.tx = p.x + (Math.random() - 0.5) * 400;
                        p.ty = height + 200;
                    });
                    setTimeout(() => {
                        particles = [];
                        nextText();
                    }, 1000); // Chờ hạt rơi hết rồi mới nhả câu tiếp
                }
            }, 5000);
        }
    }
    spawnLoop();
}

// 5. Sự kiện Click Hộp Quà
const giftScreen = document.getElementById('gift-screen');
const catContainer = document.getElementById('cat-container');

giftScreen.addEventListener('click', () => {
    giftScreen.classList.add('slide-down');
    
    setTimeout(() => {
        giftScreen.style.display = 'none';
        catContainer.classList.add('show');
        setTimeout(nextText, 600);
    }, 1200);
});

// 6. Vòng lặp xuất hình ảnh (Render Loop)
function animate() {
    ctx.clearRect(0, 0, width, height);

    // Vẽ nền sao
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    stars.forEach(s => {
        s.y -= s.speed;
        if (s.y < 0) s.y = height;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    });

    // Vẽ hạt chữ
    particles.forEach(p => {
        p.update();
        p.draw();
    });

    // Vẽ pháo hoa
    explosions.forEach((exp, index) => {
        exp.x += exp.vx;
        exp.y += exp.vy;
        exp.life--;
        ctx.fillStyle = exp.color;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, exp.size, 0, Math.PI * 2);
        ctx.fill();

        if (exp.life <= 0) {
            explosions.splice(index, 1);
        }
    });

    requestAnimationFrame(animate);
}

animate();