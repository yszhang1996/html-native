/**
 * 星空银河模拟器
 * 核心模块：
 * 1. 星空渲染模块 - 银河分布算法、星星绘制
 * 2. 交互控制模块 - 鼠标/触摸事件处理
 * 3. 速度管理模块 - 轨迹移动与静止切换
 */

// ==================== 配置参数 ====================
const CONFIG = {
    STAR_COUNT: 1500,           // 星星总数
    GALAXY_RADIUS_X: 0.45,      // 银河X轴半径比例（相对于画布宽度）
    GALAXY_RADIUS_Y: 0.12,      // 银河Y轴半径比例（相对于画布高度）
    SPIRAL_ARMS: 3,             // 螺旋臂数量
    SPIRAL_TURNS: 2,            // 螺旋圈数
    ARM_WIDTH: 0.3,             // 螺旋臂宽度
    BASE_SPEED: 0,              // 基础速度（静止）
    MOVE_SPEED: 8,              // 移动时的速度
    SPEED_DECAY: 0.92,          // 速度衰减系数
    SPEED_RAMP_UP: 0.08,        // 速度增加系数
    BREATH_SPEED: 0.003,        // 呼吸闪烁速度（加快）
    BREATH_RANGE: 0.5,          // 呼吸亮度变化范围（增大）
    TRAIL_LENGTH: 15,           // 轨迹长度
    STAR_SIZE_MIN: 0.3,         // 最小星星大小（改小）
    STAR_SIZE_MAX: 1.5,         // 最大星星大小（改小）
};

// ==================== 全局变量 ====================
let canvas, ctx;
let stars = [];
let isPressed = false;
let currentSpeed = CONFIG.BASE_SPEED;
let targetSpeed = CONFIG.BASE_SPEED;
let animationId;
let time = 0;

// ==================== 星星类 ====================
class Star {
    constructor() {
        this.reset();
    }

    /**
     * 重置星星位置 - 使用银河分布算法
     * 基于螺旋臂结构生成符合现实世界银河分布的星星位置
     */
    reset() {
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radiusX = canvas.width * CONFIG.GALAXY_RADIUS_X;
        const radiusY = canvas.height * CONFIG.GALAXY_RADIUS_Y;

        // 使用螺旋臂分布算法
        const armIndex = Math.floor(Math.random() * CONFIG.SPIRAL_ARMS);
        const armOffset = (Math.PI * 2 / CONFIG.SPIRAL_ARMS) * armIndex;
        
        // 在螺旋臂上随机分布
        const distance = Math.random();
        const angle = armOffset + distance * CONFIG.SPIRAL_TURNS * Math.PI * 2;
        
        // 添加螺旋臂宽度内的随机偏移
        const armSpread = (Math.random() - 0.5) * CONFIG.ARM_WIDTH;
        const finalAngle = angle + armSpread;
        
        // 计算位置（椭圆分布）
        const r = distance * Math.sqrt(Math.random());
        this.x = centerX + Math.cos(finalAngle) * r * radiusX;
        this.y = centerY + Math.sin(finalAngle) * r * radiusY * 0.3;
        
        // 添加一些随机分布的星星（银河晕）
        if (Math.random() < 0.15) {
            this.x = centerX + (Math.random() - 0.5) * radiusX * 2.5;
            this.y = centerY + (Math.random() - 0.5) * radiusY * 2.5;
        }

        // 星星属性
        this.baseBrightness = 0.15 + Math.random() * 0.45;  // 基础亮度 (0.15-0.6)，整体更暗淡
        this.size = CONFIG.STAR_SIZE_MIN + Math.random() * (CONFIG.STAR_SIZE_MAX - CONFIG.STAR_SIZE_MIN);
        this.breathPhase = Math.random() * Math.PI * 2;   // 呼吸相位
        this.breathSpeed = 0.5 + Math.random() * 0.5;     // 呼吸速度
        
        // 颜色（偏蓝白色调）
        const colorTemp = Math.random();
        if (colorTemp < 0.7) {
            // 白色/蓝白色
            this.color = { r: 220 + Math.random() * 35, g: 230 + Math.random() * 25, b: 255 };
        } else if (colorTemp < 0.9) {
            // 微黄色
            this.color = { r: 255, g: 240 + Math.random() * 15, b: 200 + Math.random() * 30 };
        } else {
            // 微红色
            this.color = { r: 255, g: 180 + Math.random() * 40, b: 160 + Math.random() * 40 };
        }

        // 轨迹相关
        this.trail = [];
        this.angle = Math.atan2(this.y - centerY, this.x - centerX);
        this.distanceFromCenter = Math.sqrt(
            Math.pow(this.x - centerX, 2) + Math.pow(this.y - centerY, 2)
        );
    }

    /**
     * 更新星星状态
     * @param {number} deltaTime - 时间增量
     * @param {number} speed - 当前移动速度
     */
    update(deltaTime, speed) {
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;

        // 更新位置（绕中心旋转）- 先更新位置，再记录轨迹
        if (speed > 0) {
            const rotationSpeed = speed * (100 / (this.distanceFromCenter + 50)) * 0.001;
            this.angle += rotationSpeed * deltaTime;

            this.x = centerX + Math.cos(this.angle) * this.distanceFromCenter;
            this.y = centerY + Math.sin(this.angle) * this.distanceFromCenter * 0.3;
        }

        // 保存轨迹点（只在速度足够且已有移动时记录）
        if (speed > 0.5) {
            // 如果轨迹为空或距离上一个点足够远，才添加新点
            const lastPoint = this.trail[this.trail.length - 1];
            if (!lastPoint || Math.abs(this.x - lastPoint.x) > 1 || Math.abs(this.y - lastPoint.y) > 1) {
                this.trail.push({ x: this.x, y: this.y, alpha: 1 });
                if (this.trail.length > CONFIG.TRAIL_LENGTH) {
                    this.trail.shift();
                }
            }
        } else {
            this.trail = [];
        }

        // 更新轨迹透明度
        this.trail.forEach((point, index) => {
            point.alpha = index / this.trail.length;
        });

        // 计算呼吸闪烁效果
        this.breathPhase += CONFIG.BREATH_SPEED * this.breathSpeed * deltaTime;
        const breathFactor = 1 + Math.sin(this.breathPhase) * CONFIG.BREATH_RANGE;
        this.currentBrightness = this.baseBrightness * breathFactor;
    }

    /**
     * 绘制星星
     * @param {CanvasRenderingContext2D} ctx - 画布上下文
     */
    draw(ctx) {
        // 绘制轨迹
        if (this.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.strokeStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, 0.3)`;
            ctx.lineWidth = this.size * 0.5;
            ctx.stroke();
        }

        // 绘制星星本体
        const alpha = Math.min(1, Math.max(0.05, this.currentBrightness));

        // 光晕效果（范围缩小，更柔和）
        const gradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, this.size * 2
        );
        gradient.addColorStop(0, `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha})`);
        gradient.addColorStop(0.5, `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${alpha * 0.15})`);
        gradient.addColorStop(1, `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, 0)`);

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // 核心亮点（更微弱）
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.fill();
    }
}

// ==================== 星空渲染模块 ====================

/**
 * 初始化画布
 */
function initCanvas() {
    canvas = document.getElementById('starCanvas');
    ctx = canvas.getContext('2d');
    resizeCanvas();
}

/**
 * 调整画布尺寸
 */
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

/**
 * 初始化星星
 */
function initStars() {
    stars = [];
    for (let i = 0; i < CONFIG.STAR_COUNT; i++) {
        stars.push(new Star());
    }
}

/**
 * 渲染星空
 */
function render() {
    // 清空画布（使用半透明黑色创建拖尾效果）
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 绘制所有星星
    stars.forEach(star => {
        star.draw(ctx);
    });
}

// ==================== 速度管理模块 ====================

/**
 * 更新速度
 * 实现平滑的速度过渡效果
 */
function updateSpeed() {
    if (isPressed) {
        // 加速到目标速度
        currentSpeed += (CONFIG.MOVE_SPEED - currentSpeed) * CONFIG.SPEED_RAMP_UP;
    } else {
        // 减速到静止
        currentSpeed *= CONFIG.SPEED_DECAY;
        if (currentSpeed < 0.01) {
            currentSpeed = 0;
        }
    }
}

// ==================== 交互控制模块 ====================

/**
 * 处理按下事件
 */
function handlePress() {
    isPressed = true;
}

/**
 * 处理释放事件
 */
function handleRelease() {
    isPressed = false;
}

/**
 * 绑定事件监听器
 */
function bindEvents() {
    // 鼠标事件
    canvas.addEventListener('mousedown', (e) => {
        e.preventDefault();
        handlePress();
    });

    canvas.addEventListener('mouseup', (e) => {
        e.preventDefault();
        handleRelease();
    });

    canvas.addEventListener('mouseleave', (e) => {
        handleRelease();
    });

    // 触摸事件
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        handlePress();
    }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        handleRelease();
    });

    canvas.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        handleRelease();
    });

    // 窗口大小改变
    window.addEventListener('resize', () => {
        resizeCanvas();
        initStars();
    });
}

// ==================== 主循环 ====================

/**
 * 动画主循环
 */
function animate() {
    const deltaTime = 16; // 假设60fps，每帧约16ms
    time += deltaTime;

    // 更新速度
    updateSpeed();

    // 更新所有星星
    stars.forEach(star => {
        star.update(deltaTime, currentSpeed);
    });

    // 渲染
    render();

    animationId = requestAnimationFrame(animate);
}

// ==================== 初始化 ====================

/**
 * 初始化整个应用
 */
function init() {
    initCanvas();
    initStars();
    bindEvents();
    animate();
}

// 页面加载完成后启动
window.addEventListener('DOMContentLoaded', init);
