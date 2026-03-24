(function() {
    'use strict';

    const canvas = document.getElementById('starfield');
    const ctx = canvas.getContext('2d');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let centerX = width / 2;
    let centerY = height / 2;

    const STAR_COUNT = 800;
    const stars = [];

    let isInteracting = false;
    let interactionX = 0;
    let interactionY = 0;
    let baseSpeed = 0;

    const config = {
        maxSpeed: 3,
        acceleration: 0.02,
        deceleration: 0.01,
        trailLength: 0.85,
        breathingSpeed: 0.003,
        galaxyRadius: 0.45
    };

    function resizeCanvas() {
        width = window.innerWidth;
        height = window.innerHeight;
        centerX = width / 2;
        centerY = height / 2;
        canvas.width = width;
        canvas.height = height;
    }

    function createStar() {
        const angle = Math.random() * Math.PI * 2;
        const minRadius = 50;
        const maxRadius = Math.min(width, height) * config.galaxyRadius;
        
        const radius = minRadius + Math.pow(Math.random(), 0.5) * (maxRadius - minRadius);
        
        const spiralAngle = angle + radius * 0.008;
        const spiralOffset = (Math.random() - 0.5) * radius * 0.3;
        
        const x = centerX + Math.cos(spiralAngle) * (radius + spiralOffset);
        const y = centerY + Math.sin(spiralAngle) * (radius + spiralOffset) * 0.6;
        
        const distanceFromCenter = Math.sqrt(
            Math.pow(x - centerX, 2) + Math.pow(y - centerY, 2)
        );
        const normalizedDistance = distanceFromCenter / maxRadius;
        const brightnessBase = 0.3 + Math.random() * 0.7;
        const brightness = brightnessBase * (1 - normalizedDistance * 0.3);
        
        const starAngle = Math.atan2(y - centerY, x - centerX);

        return {
            x: x,
            y: y,
            originalX: x,
            originalY: y,
            size: Math.random() * 1.5 + 0.5,
            brightness: brightness,
            baseBrightness: brightness,
            breathingPhase: Math.random() * Math.PI * 2,
            breathingSpeed: config.breathingSpeed + Math.random() * 0.002,
            angle: starAngle,
            originalAngle: starAngle,
            distance: distanceFromCenter,
            speed: 0,
            trail: []
        };
    }

    function initStars() {
        stars.length = 0;
        for (let i = 0; i < STAR_COUNT; i++) {
            stars.push(createStar());
        }
    }

    function updateStarBreathing(star, time) {
        star.breathingPhase += star.breathingSpeed;
        const breathingFactor = 0.7 + 0.3 * Math.sin(star.breathingPhase);
        star.brightness = star.baseBrightness * breathingFactor;
    }

    function updateStarPosition(star) {
        if (isInteracting && baseSpeed > 0.01) {
            const rotationSpeed = (star.speed * 0.002) * (200 / (star.distance + 100));
            star.angle += rotationSpeed;
            
            star.trail.push({ 
                x: star.x, 
                y: star.y, 
                brightness: star.brightness 
            });
            
            const maxTrailLength = Math.floor(15 * (baseSpeed / config.maxSpeed));
            if (star.trail.length > maxTrailLength) {
                star.trail.shift();
            }
            
            star.x = centerX + Math.cos(star.angle) * star.distance;
            star.y = centerY + Math.sin(star.angle) * star.distance;
        } else {
            star.trail = [];
            
            const returnSpeed = 0.03;
            star.angle += (star.originalAngle - star.angle) * returnSpeed;
            star.x = centerX + Math.cos(star.angle) * star.distance;
            star.y = centerY + Math.sin(star.angle) * star.distance;
        }
    }

    function drawStar(star) {
        if (star.trail.length > 1 && baseSpeed > 0.1) {
            ctx.beginPath();
            ctx.moveTo(star.trail[0].x, star.trail[0].y);
            
            for (let i = 1; i < star.trail.length; i++) {
                ctx.lineTo(star.trail[i].x, star.trail[i].y);
            }
            ctx.lineTo(star.x, star.y);
            
            const gradient = ctx.createLinearGradient(
                star.trail[0].x, star.trail[0].y,
                star.x, star.y
            );
            gradient.addColorStop(0, `rgba(255, 255, 255, 0)`);
            gradient.addColorStop(1, `rgba(255, 255, 255, ${star.brightness * 0.8 * (baseSpeed / config.maxSpeed)})`);
            
            ctx.strokeStyle = gradient;
            ctx.lineWidth = star.size * 0.8;
            ctx.lineCap = 'round';
            ctx.stroke();
        }

        const gradient = ctx.createRadialGradient(
            star.x, star.y, 0,
            star.x, star.y, star.size * 2
        );
        
        const alpha = star.brightness;
        gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        gradient.addColorStop(0.3, `rgba(200, 220, 255, ${alpha * 0.6})`);
        gradient.addColorStop(1, `rgba(100, 150, 255, 0)`);
        
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 2, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.fill();
    }

    function updateSpeed() {
        if (isInteracting) {
            baseSpeed = Math.min(baseSpeed + config.acceleration, config.maxSpeed);
        } else {
            baseSpeed = Math.max(baseSpeed - config.deceleration, 0);
        }
        
        stars.forEach(star => {
            star.speed = baseSpeed;
        });
    }

    function render() {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.fillRect(0, 0, width, height);

        updateSpeed();

        stars.forEach(star => {
            updateStarBreathing(star);
            updateStarPosition(star);
            drawStar(star);
        });

        requestAnimationFrame(render);
    }

    function handleInteractionStart(x, y) {
        isInteracting = true;
        interactionX = x;
        interactionY = y;
    }

    function handleInteractionEnd() {
        isInteracting = false;
    }

    function handleInteractionMove(x, y) {
        interactionX = x;
        interactionY = y;
    }

    canvas.addEventListener('mousedown', (e) => {
        handleInteractionStart(e.clientX, e.clientY);
    });

    canvas.addEventListener('mouseup', () => {
        handleInteractionEnd();
    });

    canvas.addEventListener('mouseleave', () => {
        handleInteractionEnd();
    });

    canvas.addEventListener('mousemove', (e) => {
        handleInteractionMove(e.clientX, e.clientY);
    });

    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        handleInteractionStart(touch.clientX, touch.clientY);
    }, { passive: false });

    canvas.addEventListener('touchend', (e) => {
        e.preventDefault();
        handleInteractionEnd();
    }, { passive: false });

    canvas.addEventListener('touchcancel', () => {
        handleInteractionEnd();
    });

    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        handleInteractionMove(touch.clientX, touch.clientY);
    }, { passive: false });

    window.addEventListener('resize', () => {
        resizeCanvas();
        initStars();
    });

    function init() {
        resizeCanvas();
        initStars();
        
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, width, height);
        
        render();
    }

    init();
})();
