/**
 * Dumpling Town - Renderer
 * Handles all canvas drawing with cute pixel art style
 */

import { Fillings } from './entities.js';

export class Renderer {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;

        // Color palette - soft kawaii colors
        this.colors = {
            sky: '#87ceeb',
            grass: '#90c96b',
            grassDark: '#7ab85a',
            path: '#e8dcc8',
            pathEdge: '#d4c4a8',
            water: '#7ec8e3',
            waterHighlight: '#a8dff0',
            shadow: 'rgba(0, 0, 0, 0.1)',
            white: '#ffffff',
            cream: '#fff8f0'
        };

        // Base tile size (will be scaled)
        this.baseTileSize = 16;

        // Fixed scale for nice pixel art look (2x makes things visible but not huge)
        this.scale = 2;
        this.tileSize = this.baseTileSize * this.scale;

        // View dimensions (updated on resize)
        this.viewWidth = 800;
        this.viewHeight = 600;
    }

    onResize(width, height) {
        this.viewWidth = width || this.canvas.width;
        this.viewHeight = height || this.canvas.height;
        // Re-get context in case it was reset
        this.ctx = this.canvas.getContext('2d');
    }

    clear() {
        // Fill with grass color
        this.ctx.fillStyle = this.colors.grass;
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);
    }

    drawWorld(world, camera) {
        const baseTile = this.baseTileSize;
        const startTileX = Math.floor(camera.x / baseTile);
        const startTileY = Math.floor(camera.y / baseTile);
        const endTileX = startTileX + Math.ceil(this.viewWidth / this.tileSize) + 1;
        const endTileY = startTileY + Math.ceil(this.viewHeight / this.tileSize) + 1;

        // Draw tiles
        for (let y = startTileY; y < endTileY; y++) {
            for (let x = startTileX; x < endTileX; x++) {
                const tile = world.getTile(x, y);
                this.drawTile(x, y, tile, camera);
            }
        }

        // Draw decorations
        for (const deco of world.decorations) {
            this.drawDecoration(deco, camera);
        }

        // Draw houses
        for (const house of world.houses) {
            this.drawHouse(house, camera);
        }
    }

    drawTile(tileX, tileY, tile, camera) {
        const s = this.scale;
        const base = this.baseTileSize;
        const x = (tileX * base - camera.x) * s;
        const y = (tileY * base - camera.y) * s;
        const size = this.tileSize;

        switch (tile) {
            case 'grass':
                // Base grass
                this.ctx.fillStyle = this.colors.grass;
                this.ctx.fillRect(x, y, size, size);

                // Add grass detail
                if ((tileX + tileY) % 3 === 0) {
                    this.ctx.fillStyle = this.colors.grassDark;
                    this.ctx.fillRect(x + 4 * s, y + 4 * s, 2 * s, 2 * s);
                }
                break;

            case 'path':
                this.ctx.fillStyle = this.colors.path;
                this.ctx.fillRect(x, y, size, size);

                // Path texture
                if ((tileX + tileY) % 5 === 0) {
                    this.ctx.fillStyle = this.colors.pathEdge;
                    this.ctx.fillRect(x + 3 * s, y + 7 * s, 3 * s, 2 * s);
                }
                break;

            case 'water':
                this.ctx.fillStyle = this.colors.water;
                this.ctx.fillRect(x, y, size, size);

                // Water shimmer
                const shimmer = Math.sin(Date.now() / 500 + tileX + tileY) * 0.5 + 0.5;
                if (shimmer > 0.7) {
                    this.ctx.fillStyle = this.colors.waterHighlight;
                    this.ctx.fillRect(x + 2 * s, y + 4 * s, 4 * s, 2 * s);
                }
                break;

            case 'wall':
                this.ctx.fillStyle = '#8b7355';
                this.ctx.fillRect(x, y, size, size);
                break;

            default:
                // Default to grass
                this.ctx.fillStyle = this.colors.grass;
                this.ctx.fillRect(x, y, size, size);
        }
    }

    drawDecoration(deco, camera) {
        const s = this.scale;
        const x = (deco.x - camera.x) * s;
        const y = (deco.y - camera.y) * s;

        switch (deco.type) {
            case 'tree':
                this.drawTree(x, y, s);
                break;
            case 'flower':
                this.drawFlower(x, y, deco.color || '#ff69b4', s);
                break;
            case 'lantern':
                this.drawLantern(x, y, s);
                break;
            case 'rock':
                this.drawRock(x, y, s);
                break;
            case 'fishing_spot':
                this.drawFishingSpot(x, y, s);
                break;
        }
    }

    drawFishingSpot(x, y, s = 1) {
        // Wooden sign post
        this.ctx.fillStyle = '#8b6914';
        this.ctx.fillRect(x + 6 * s, y + 8 * s, 4 * s, 12 * s);

        // Sign board
        this.ctx.fillStyle = '#a67c4e';
        this.ctx.fillRect(x - 2 * s, y + 2 * s, 20 * s, 10 * s);
        this.ctx.strokeStyle = '#6b4e31';
        this.ctx.lineWidth = s;
        this.ctx.strokeRect(x - 2 * s, y + 2 * s, 20 * s, 10 * s);

        // Fish emoji on sign
        this.ctx.font = `${8 * s}px sans-serif`;
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🎣', x + 8 * s, y + 10 * s);
        this.ctx.textAlign = 'left';
    }

    drawTree(x, y, s = 1) {
        // Shadow
        this.ctx.fillStyle = this.colors.shadow;
        this.ctx.beginPath();
        this.ctx.ellipse(x + 12 * s, y + 28 * s, 10 * s, 4 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Trunk
        this.ctx.fillStyle = '#8b6914';
        this.ctx.fillRect(x + 9 * s, y + 16 * s, 6 * s, 12 * s);

        // Foliage (stacked circles for cute look)
        this.ctx.fillStyle = '#5a8a4a';
        this.ctx.beginPath();
        this.ctx.arc(x + 12 * s, y + 10 * s, 10 * s, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#6ba35a';
        this.ctx.beginPath();
        this.ctx.arc(x + 8 * s, y + 12 * s, 7 * s, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.beginPath();
        this.ctx.arc(x + 16 * s, y + 12 * s, 7 * s, 0, Math.PI * 2);
        this.ctx.fill();

        // Highlight
        this.ctx.fillStyle = '#8bc97a';
        this.ctx.beginPath();
        this.ctx.arc(x + 10 * s, y + 7 * s, 3 * s, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawFlower(x, y, color, s = 1) {
        // Stem
        this.ctx.fillStyle = '#6ba35a';
        this.ctx.fillRect(x + 7 * s, y + 10 * s, 2 * s, 6 * s);

        // Petals
        this.ctx.fillStyle = color;
        const petalRadius = 3 * s;
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2 - Math.PI / 2;
            const px = x + 8 * s + Math.cos(angle) * 3 * s;
            const py = y + 7 * s + Math.sin(angle) * 3 * s;
            this.ctx.beginPath();
            this.ctx.arc(px, py, petalRadius, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Center
        this.ctx.fillStyle = '#ffeb3b';
        this.ctx.beginPath();
        this.ctx.arc(x + 8 * s, y + 7 * s, 2 * s, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawLantern(x, y, s = 1) {
        // Post
        this.ctx.fillStyle = '#5d4037';
        this.ctx.fillRect(x + 6 * s, y + 8 * s, 4 * s, 16 * s);

        // Lantern body
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.fillRect(x + 2 * s, y + 2 * s, 12 * s, 10 * s);

        // Glow effect
        this.ctx.fillStyle = 'rgba(255, 200, 100, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(x + 8 * s, y + 7 * s, 10 * s, 0, Math.PI * 2);
        this.ctx.fill();

        // Lantern detail
        this.ctx.fillStyle = '#ffab91';
        this.ctx.fillRect(x + 4 * s, y + 4 * s, 8 * s, 2 * s);
    }

    drawRock(x, y, s = 1) {
        this.ctx.fillStyle = '#9e9e9e';
        this.ctx.beginPath();
        this.ctx.ellipse(x + 8 * s, y + 12 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Highlight
        this.ctx.fillStyle = '#bdbdbd';
        this.ctx.beginPath();
        this.ctx.ellipse(x + 6 * s, y + 10 * s, 3 * s, 2 * s, -0.3, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawHouse(house, camera) {
        const s = this.scale;
        const x = (house.x - camera.x) * s;
        const y = (house.y - camera.y) * s;
        const filling = house.fillingData;

        // Shadow (closer to house base)
        this.ctx.fillStyle = this.colors.shadow;
        this.ctx.beginPath();
        this.ctx.ellipse(x + 32 * s, y + 52 * s, 26 * s, 6 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // House body (dumpling-shaped!)
        this.ctx.fillStyle = '#fff8f0';
        this.ctx.beginPath();
        this.ctx.moveTo(x + 8 * s, y + 50 * s);
        this.ctx.quadraticCurveTo(x + 8 * s, y + 20 * s, x + 32 * s, y + 15 * s);
        this.ctx.quadraticCurveTo(x + 56 * s, y + 20 * s, x + 56 * s, y + 50 * s);
        this.ctx.lineTo(x + 8 * s, y + 50 * s);
        this.ctx.fill();

        // Pleats on top (dumpling style)
        this.ctx.strokeStyle = filling.accent;
        this.ctx.lineWidth = 2 * s;
        for (let i = 0; i < 5; i++) {
            const px = x + (16 + i * 8) * s;
            this.ctx.beginPath();
            this.ctx.moveTo(px, y + 20 * s);
            this.ctx.quadraticCurveTo(px + 2 * s, y + 25 * s, px, y + 30 * s);
            this.ctx.stroke();
        }

        // Door
        this.ctx.fillStyle = filling.color;
        this.ctx.beginPath();
        this.ctx.ellipse(x + 32 * s, y + 45 * s, 8 * s, 10 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Door detail
        this.ctx.fillStyle = filling.accent;
        this.ctx.beginPath();
        this.ctx.arc(x + 35 * s, y + 44 * s, 2 * s, 0, Math.PI * 2);
        this.ctx.fill();

        // Windows
        this.ctx.fillStyle = '#87ceeb';
        this.ctx.fillRect(x + 15 * s, y + 30 * s, 8 * s, 8 * s);
        this.ctx.fillRect(x + 41 * s, y + 30 * s, 8 * s, 8 * s);

        // Window shine
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.fillRect(x + 16 * s, y + 31 * s, 3 * s, 3 * s);
        this.ctx.fillRect(x + 42 * s, y + 31 * s, 3 * s, 3 * s);

        // Chimney with steam
        this.ctx.fillStyle = '#8b6914';
        this.ctx.fillRect(x + 45 * s, y + 8 * s, 6 * s, 12 * s);

        // Steam animation
        const steamOffset = Math.sin(Date.now() / 300) * 2 * s;
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.beginPath();
        this.ctx.arc(x + 48 * s, y + 4 * s + steamOffset, 3 * s, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.arc(x + 50 * s, y - 2 * s + steamOffset * 1.2, 2 * s, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawDumpling(entity, camera, equippedItems = null) {
        const s = this.scale;
        const x = (entity.x - camera.x) * s;
        const y = (entity.y - camera.y - entity.bounceOffset) * s;
        const w = entity.width * s;
        const h = entity.height * s;
        const filling = entity.fillingData;

        // Shadow (stays on ground)
        this.ctx.fillStyle = this.colors.shadow;
        this.ctx.beginPath();
        this.ctx.ellipse(
            x + w / 2,
            (entity.y - camera.y + entity.height - 2) * s,
            w / 2.5,
            4 * s,
            0, 0, Math.PI * 2
        );
        this.ctx.fill();

        // Body - cute dumpling shape
        this.ctx.fillStyle = filling.color;
        this.ctx.beginPath();
        this.ctx.moveTo(x + 4 * s, y + 24 * s);
        this.ctx.quadraticCurveTo(x + 4 * s, y + 8 * s, x + 16 * s, y + 4 * s);
        this.ctx.quadraticCurveTo(x + 28 * s, y + 8 * s, x + 28 * s, y + 24 * s);
        this.ctx.quadraticCurveTo(x + 16 * s, y + 28 * s, x + 4 * s, y + 24 * s);
        this.ctx.fill();

        // Pleats on top
        this.ctx.strokeStyle = filling.accent;
        this.ctx.lineWidth = 1.5 * s;
        for (let i = 0; i < 3; i++) {
            const px = x + (10 + i * 4) * s;
            this.ctx.beginPath();
            this.ctx.moveTo(px, y + 6 * s);
            this.ctx.quadraticCurveTo(px + 1 * s, y + 10 * s, px, y + 14 * s);
            this.ctx.stroke();
        }

        // Face
        this.drawFace(x + 16 * s, y + 18 * s, entity.direction, entity.isBlinking, s);

        // Cheek blush
        this.ctx.fillStyle = 'rgba(255, 150, 150, 0.5)';
        this.ctx.beginPath();
        this.ctx.ellipse(x + 8 * s, y + 19 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.ellipse(x + 24 * s, y + 19 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw equipped items (only for player)
        if (equippedItems) {
            this.drawEquippedItems(x, y, s, equippedItems);
        }

        // Name tag for NPCs
        if (entity.name && entity.name !== 'You') {
            const fontSize = Math.max(12, 8 * s);
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            this.ctx.font = `bold ${fontSize}px "M PLUS Rounded 1c", sans-serif`;
            const nameWidth = this.ctx.measureText(entity.name).width;
            this.ctx.fillRect(x + 16 * s - nameWidth / 2 - 4, y - 12 * s, nameWidth + 8, fontSize + 4);

            this.ctx.fillStyle = '#5d4037';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(entity.name, x + 16 * s, y - 2 * s);
            this.ctx.textAlign = 'left';
        }
    }

    drawEquippedItems(x, y, s, equippedItems) {
        // Draw hat on top of dumpling
        if (equippedItems.hat) {
            const emoji = equippedItems.hat.emoji;
            this.ctx.font = `${14 * s}px sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.fillText(emoji, x + 16 * s, y - 2 * s);
            this.ctx.textAlign = 'left';
        }

        // Draw accessory on the side
        if (equippedItems.accessory) {
            const emoji = equippedItems.accessory.emoji;
            this.ctx.font = `${10 * s}px sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.fillText(emoji, x + 28 * s, y + 8 * s);
            this.ctx.textAlign = 'left';
        }

        // Draw held item in front
        if (equippedItems.held) {
            const emoji = equippedItems.held.emoji;
            this.ctx.font = `${12 * s}px sans-serif`;
            this.ctx.textAlign = 'center';
            this.ctx.fillText(emoji, x + 4 * s, y + 22 * s);
            this.ctx.textAlign = 'left';
        }
    }

    drawFace(x, y, direction, isBlinking, s = 1) {
        // Eyes based on direction
        const eyeOffsetX = (direction === 'left' ? -2 : direction === 'right' ? 2 : 0) * s;
        const eyeOffsetY = (direction === 'up' ? -2 : direction === 'down' ? 1 : 0) * s;

        if (isBlinking) {
            // Closed eyes (happy lines)
            this.ctx.strokeStyle = '#5d4037';
            this.ctx.lineWidth = 1.5 * s;
            this.ctx.lineCap = 'round';

            // Left eye
            this.ctx.beginPath();
            this.ctx.arc(x - 4 * s + eyeOffsetX, y - 2 * s + eyeOffsetY, 2 * s, 0, Math.PI);
            this.ctx.stroke();

            // Right eye
            this.ctx.beginPath();
            this.ctx.arc(x + 4 * s + eyeOffsetX, y - 2 * s + eyeOffsetY, 2 * s, 0, Math.PI);
            this.ctx.stroke();
        } else {
            // Open eyes
            this.ctx.fillStyle = '#5d4037';

            // Left eye
            this.ctx.beginPath();
            this.ctx.arc(x - 4 * s + eyeOffsetX, y - 2 * s + eyeOffsetY, 2 * s, 0, Math.PI * 2);
            this.ctx.fill();

            // Right eye
            this.ctx.beginPath();
            this.ctx.arc(x + 4 * s + eyeOffsetX, y - 2 * s + eyeOffsetY, 2 * s, 0, Math.PI * 2);
            this.ctx.fill();

            // Eye shine
            this.ctx.fillStyle = '#ffffff';
            this.ctx.beginPath();
            this.ctx.arc(x - 3 * s + eyeOffsetX, y - 3 * s + eyeOffsetY, 0.8 * s, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.beginPath();
            this.ctx.arc(x + 5 * s + eyeOffsetX, y - 3 * s + eyeOffsetY, 0.8 * s, 0, Math.PI * 2);
            this.ctx.fill();
        }

        // Mouth - cute small smile
        this.ctx.strokeStyle = '#5d4037';
        this.ctx.lineWidth = 1 * s;
        this.ctx.beginPath();
        this.ctx.arc(x, y + 2 * s, 2 * s, 0.1 * Math.PI, 0.9 * Math.PI);
        this.ctx.stroke();
    }

    drawCoinsHUD(coins, rewardMessage = null) {
        const x = this.viewWidth - 120;
        const y = 20;

        // Background
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.beginPath();
        this.ctx.roundRect(x, y, 100, 36, 18);
        this.ctx.fill();

        // Coin icon
        this.ctx.fillStyle = '#ffd700';
        this.ctx.beginPath();
        this.ctx.arc(x + 22, y + 18, 12, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffec8b';
        this.ctx.beginPath();
        this.ctx.arc(x + 20, y + 16, 4, 0, Math.PI * 2);
        this.ctx.fill();

        // Coin amount
        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(coins.toString(), x + 42, y + 24);

        // Reward message (floating above coins)
        if (rewardMessage) {
            const bounce = Math.sin(Date.now() / 150) * 3;
            this.ctx.fillStyle = 'rgba(76, 175, 80, 0.95)';
            this.ctx.beginPath();
            this.ctx.roundRect(x - 10, y - 35 + bounce, 120, 28, 14);
            this.ctx.fill();

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(rewardMessage, x + 50, y - 15 + bounce);
            this.ctx.textAlign = 'left';
        }

        // Inventory hint
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        this.ctx.beginPath();
        this.ctx.roundRect(x + 10, y + 44, 80, 22, 11);
        this.ctx.fill();

        this.ctx.fillStyle = '#999';
        this.ctx.font = '11px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('[I] Inventory', x + 50, y + 59);
        this.ctx.textAlign = 'left';
    }

    drawInterior(building, playerPos, npcs, player, equippedItems = null, homeData = {}) {
        const isPlayerHome = building.buildingType === 'playerHome';

        // Fill with interior floor color
        this.ctx.fillStyle = isPlayerHome ? '#f8ece0' : '#f5e6d3';
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

        // Draw walls
        this.ctx.fillStyle = isPlayerHome ? '#ffe4d6' : '#e8dcc8';
        this.ctx.fillRect(0, 0, this.viewWidth, 60);

        // Wall decorations based on building type
        const filling = building.fillingData;

        // Wall pattern
        this.ctx.strokeStyle = filling.accent;
        this.ctx.lineWidth = 2;
        for (let i = 0; i < this.viewWidth; i += 40) {
            this.ctx.beginPath();
            this.ctx.moveTo(i, 55);
            this.ctx.lineTo(i + 20, 55);
            this.ctx.stroke();
        }

        // Window
        this.ctx.fillStyle = '#87ceeb';
        this.ctx.fillRect(this.viewWidth / 2 - 30, 15, 60, 35);
        this.ctx.strokeStyle = '#8b6914';
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(this.viewWidth / 2 - 30, 15, 60, 35);
        // Window cross
        this.ctx.beginPath();
        this.ctx.moveTo(this.viewWidth / 2, 15);
        this.ctx.lineTo(this.viewWidth / 2, 50);
        this.ctx.moveTo(this.viewWidth / 2 - 30, 32);
        this.ctx.lineTo(this.viewWidth / 2 + 30, 32);
        this.ctx.stroke();

        // Door at bottom
        this.ctx.fillStyle = '#8b6914';
        this.ctx.fillRect(this.viewWidth / 2 - 25, this.viewHeight - 50, 50, 50);
        this.ctx.fillStyle = '#a67c00';
        this.ctx.beginPath();
        this.ctx.arc(this.viewWidth / 2 + 15, this.viewHeight - 25, 4, 0, Math.PI * 2);
        this.ctx.fill();

        // Player home specific: draw bed
        if (isPlayerHome && building.interior?.hasBed) {
            const bedPos = building.interior.bedPosition;
            this.drawBed(bedPos.x, bedPos.y);
        }

        // Player home: draw placed decorations
        if (isPlayerHome && homeData.homeDecorations) {
            for (const deco of homeData.homeDecorations) {
                this.ctx.font = '24px sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(deco.emoji, deco.x, deco.y);
                this.ctx.textAlign = 'left';
            }
        }

        // Furniture based on building (non-player homes)
        if (!isPlayerHome) {
            if (building.interior?.description) {
                // Empty room - just show description
            } else if (building.interior?.npc) {
                // Room with NPC - add some furniture
                // Table
                this.ctx.fillStyle = '#8b6914';
                this.ctx.fillRect(this.viewWidth / 2 + 60, 100, 50, 30);
                // Rug
                this.ctx.fillStyle = filling.color;
                this.ctx.beginPath();
                this.ctx.ellipse(this.viewWidth / 2 - 40, 120, 40, 25, 0, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }

        // Draw NPCs inside
        for (const npc of npcs) {
            this.drawInteriorDumpling(npc, npc.x, npc.y);
        }

        // Draw player inside
        if (player) {
            const tempEntity = {
                ...player,
                x: playerPos.x,
                y: playerPos.y,
                bounceOffset: player.bounceOffset || 0,
                fillingData: player.fillingData,
                width: player.width,
                height: player.height,
                direction: player.direction,
                isBlinking: player.isBlinking
            };
            this.drawInteriorDumpling(tempEntity, playerPos.x, playerPos.y, equippedItems);
        }

        // Placement mode cursor and preview
        if (homeData.isPlacingItem && homeData.placingItem) {
            // Draw placement cursor
            const cursorX = homeData.placementCursor.x;
            const cursorY = homeData.placementCursor.y;

            // Cursor box
            this.ctx.strokeStyle = '#4caf50';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.strokeRect(cursorX - 20, cursorY - 20, 40, 40);
            this.ctx.setLineDash([]);

            // Item preview
            this.ctx.font = '28px sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.globalAlpha = 0.7;
            this.ctx.fillText(homeData.placingItem.emoji, cursorX, cursorY + 8);
            this.ctx.globalAlpha = 1.0;
            this.ctx.textAlign = 'left';
        }

        // Building name header
        this.ctx.fillStyle = 'rgba(255, 183, 197, 0.9)';
        this.ctx.beginPath();
        this.ctx.roundRect(20, 70, 200, 30, 8);
        this.ctx.fill();

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(building.data.ownerName, 30, 90);

        // Description for empty rooms (non-player homes)
        if (!isPlayerHome && building.interior?.description && npcs.length === 0) {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            this.ctx.beginPath();
            this.ctx.roundRect(30, this.viewHeight / 2 - 30, this.viewWidth - 60, 60, 12);
            this.ctx.fill();

            this.ctx.fillStyle = '#5d4037';
            this.ctx.font = '16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(building.interior.description, this.viewWidth / 2, this.viewHeight / 2 + 5);
            this.ctx.textAlign = 'left';
        }

        // Sleep message
        if (homeData.sleepMessage) {
            this.ctx.fillStyle = 'rgba(100, 100, 150, 0.9)';
            this.ctx.beginPath();
            this.ctx.roundRect(this.viewWidth / 2 - 100, this.viewHeight / 2 - 25, 200, 50, 12);
            this.ctx.fill();

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(homeData.sleepMessage, this.viewWidth / 2, this.viewHeight / 2 + 5);
            this.ctx.textAlign = 'left';
        }

        // Exit/control hints
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';

        if (homeData.isPlacingItem) {
            this.ctx.fillText('Move: WASD • Tab: Next item • Space: Place • ESC: Cancel', this.viewWidth / 2, this.viewHeight - 10);
        } else if (isPlayerHome) {
            this.ctx.fillText('Q: Exit • P: Place item • X: Pick up • Space near bed: Sleep', this.viewWidth / 2, this.viewHeight - 10);
        } else {
            this.ctx.fillText('Press Q or ESC to exit • Space to interact', this.viewWidth / 2, this.viewHeight - 10);
        }
        this.ctx.textAlign = 'left';
    }

    drawBed(x, y) {
        // Bed frame
        this.ctx.fillStyle = '#8b4513';
        this.ctx.fillRect(x - 25, y - 10, 50, 60);

        // Mattress
        this.ctx.fillStyle = '#fff8f0';
        this.ctx.fillRect(x - 22, y - 7, 44, 50);

        // Pillow
        this.ctx.fillStyle = '#ffcccc';
        this.ctx.beginPath();
        this.ctx.ellipse(x, y + 5, 18, 10, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Blanket
        this.ctx.fillStyle = '#ffb7c5';
        this.ctx.fillRect(x - 20, y + 18, 40, 25);

        // Blanket pattern
        this.ctx.strokeStyle = '#ff99aa';
        this.ctx.lineWidth = 1;
        for (let i = 0; i < 3; i++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x - 15 + i * 15, y + 20);
            this.ctx.lineTo(x - 15 + i * 15, y + 40);
            this.ctx.stroke();
        }
    }

    drawInteriorDumpling(entity, x, y, equippedItems = null) {
        const s = 2; // Scale for interior
        y = y - (entity.bounceOffset || 0);

        const filling = entity.fillingData;

        // Shadow
        this.ctx.fillStyle = this.colors.shadow;
        this.ctx.beginPath();
        this.ctx.ellipse(x + 16 * s, y + 30 * s, 12 * s, 4 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Body
        this.ctx.fillStyle = filling.color;
        this.ctx.beginPath();
        this.ctx.moveTo(x + 4 * s, y + 24 * s);
        this.ctx.quadraticCurveTo(x + 4 * s, y + 8 * s, x + 16 * s, y + 4 * s);
        this.ctx.quadraticCurveTo(x + 28 * s, y + 8 * s, x + 28 * s, y + 24 * s);
        this.ctx.quadraticCurveTo(x + 16 * s, y + 28 * s, x + 4 * s, y + 24 * s);
        this.ctx.fill();

        // Pleats
        this.ctx.strokeStyle = filling.accent;
        this.ctx.lineWidth = 1.5 * s;
        for (let i = 0; i < 3; i++) {
            const px = x + (10 + i * 4) * s;
            this.ctx.beginPath();
            this.ctx.moveTo(px, y + 6 * s);
            this.ctx.quadraticCurveTo(px + 1 * s, y + 10 * s, px, y + 14 * s);
            this.ctx.stroke();
        }

        // Face
        this.drawFace(x + 16 * s, y + 18 * s, entity.direction || 'down', entity.isBlinking || false, s);

        // Cheeks
        this.ctx.fillStyle = 'rgba(255, 150, 150, 0.5)';
        this.ctx.beginPath();
        this.ctx.ellipse(x + 8 * s, y + 19 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.ellipse(x + 24 * s, y + 19 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Draw equipped items (only for player)
        if (equippedItems) {
            this.drawEquippedItems(x, y, s, equippedItems);
        }

        // Name
        if (entity.name && entity.name !== 'You') {
            this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            this.ctx.font = 'bold 12px "M PLUS Rounded 1c", sans-serif';
            const nameWidth = this.ctx.measureText(entity.name).width;
            this.ctx.fillRect(x + 16 * s - nameWidth / 2 - 4, y - 10, nameWidth + 8, 16);

            this.ctx.fillStyle = '#5d4037';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(entity.name, x + 16 * s, y + 2);
            this.ctx.textAlign = 'left';
        }
    }

    drawShop(building, items, selectedIndex, playerCoins, purchaseMessage = null) {
        // Background
        this.ctx.fillStyle = '#fff8f0';
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

        // Shop header
        const filling = building.fillingData;
        this.ctx.fillStyle = filling.color;
        this.ctx.fillRect(0, 0, this.viewWidth, 80);

        this.ctx.fillStyle = filling.accent;
        this.ctx.fillRect(0, 75, this.viewWidth, 5);

        // Shop name
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(building.data.ownerName, this.viewWidth / 2, 50);

        // Shopkeeper greeting
        if (building.interior?.shopkeeper) {
            this.ctx.fillStyle = '#5d4037';
            this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(`Welcome! - ${building.interior.shopkeeper.name}`, this.viewWidth / 2, 70);
        }

        // Player coins
        this.ctx.textAlign = 'right';
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 18px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText(`💰 ${playerCoins} coins`, this.viewWidth - 30, 45);

        // Items list
        const startY = 110;
        const itemHeight = 70;

        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            const y = startY + i * itemHeight;
            const isSelected = i === selectedIndex;

            // Item background
            if (isSelected) {
                this.ctx.fillStyle = 'rgba(255, 183, 197, 0.3)';
                this.ctx.strokeStyle = '#ffb7c5';
                this.ctx.lineWidth = 3;
            } else {
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                this.ctx.strokeStyle = '#ddd';
                this.ctx.lineWidth = 1;
            }

            this.ctx.beginPath();
            this.ctx.roundRect(30, y, this.viewWidth - 60, itemHeight - 10, 12);
            this.ctx.fill();
            this.ctx.stroke();

            // Item emoji
            this.ctx.font = '32px sans-serif';
            this.ctx.textAlign = 'left';
            this.ctx.fillText(item.emoji, 50, y + 42);

            // Item name
            this.ctx.fillStyle = '#5d4037';
            this.ctx.font = 'bold 18px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(item.name, 100, y + 28);

            // Item description
            this.ctx.fillStyle = '#999';
            this.ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(item.description, 100, y + 48);

            // Price
            const canAfford = playerCoins >= item.price;
            this.ctx.fillStyle = canAfford ? '#4caf50' : '#f44336';
            this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'right';
            this.ctx.fillText(`${item.price} coins`, this.viewWidth - 50, y + 38);
        }

        // Instructions
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('↑↓ Select • Space/Enter to Buy • Q/ESC to Exit', this.viewWidth / 2, this.viewHeight - 20);
        this.ctx.textAlign = 'left';

        // Purchase message
        if (purchaseMessage) {
            this.ctx.fillStyle = 'rgba(76, 175, 80, 0.95)';
            this.ctx.beginPath();
            this.ctx.roundRect(this.viewWidth / 2 - 100, 90, 200, 40, 12);
            this.ctx.fill();

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(purchaseMessage, this.viewWidth / 2, 116);
            this.ctx.textAlign = 'left';
        }
    }

    drawInventory(inventory, equippedItems, selectedIndex, player) {
        // Background
        this.ctx.fillStyle = '#fff8f0';
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

        // Header
        this.ctx.fillStyle = '#ffb7c5';
        this.ctx.fillRect(0, 0, this.viewWidth, 70);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🎒 Inventory', this.viewWidth / 2, 45);

        // Draw player preview with equipment
        const previewX = this.viewWidth - 120;
        const previewY = 100;
        this.ctx.fillStyle = 'rgba(255, 183, 197, 0.3)';
        this.ctx.beginPath();
        this.ctx.roundRect(previewX - 50, previewY - 20, 120, 140, 12);
        this.ctx.fill();

        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText('Preview', previewX + 10, previewY);

        // Draw dumpling preview
        if (player) {
            const s = 2;
            const x = previewX - 20;
            const y = previewY + 20;
            const filling = player.fillingData;

            // Body
            this.ctx.fillStyle = filling.color;
            this.ctx.beginPath();
            this.ctx.moveTo(x + 4 * s, y + 24 * s);
            this.ctx.quadraticCurveTo(x + 4 * s, y + 8 * s, x + 16 * s, y + 4 * s);
            this.ctx.quadraticCurveTo(x + 28 * s, y + 8 * s, x + 28 * s, y + 24 * s);
            this.ctx.quadraticCurveTo(x + 16 * s, y + 28 * s, x + 4 * s, y + 24 * s);
            this.ctx.fill();

            // Pleats
            this.ctx.strokeStyle = filling.accent;
            this.ctx.lineWidth = 1.5 * s;
            for (let i = 0; i < 3; i++) {
                const px = x + (10 + i * 4) * s;
                this.ctx.beginPath();
                this.ctx.moveTo(px, y + 6 * s);
                this.ctx.quadraticCurveTo(px + 1 * s, y + 10 * s, px, y + 14 * s);
                this.ctx.stroke();
            }

            // Simple face
            this.ctx.fillStyle = '#5d4037';
            this.ctx.beginPath();
            this.ctx.arc(x + 12 * s, y + 16 * s, 2 * s, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.beginPath();
            this.ctx.arc(x + 20 * s, y + 16 * s, 2 * s, 0, Math.PI * 2);
            this.ctx.fill();

            // Equipped items on preview
            this.drawEquippedItems(x, y, s, equippedItems);
        }

        // Equipment slots display
        const slotsX = 30;
        const slotsY = 100;
        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = 'bold 14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('Equipped:', slotsX, slotsY);

        const slots = [
            { key: 'hat', label: 'Head', y: slotsY + 25 },
            { key: 'accessory', label: 'Side', y: slotsY + 55 },
            { key: 'held', label: 'Held', y: slotsY + 85 }
        ];

        for (const slot of slots) {
            this.ctx.fillStyle = 'rgba(255, 183, 197, 0.2)';
            this.ctx.beginPath();
            this.ctx.roundRect(slotsX, slot.y - 5, 150, 26, 6);
            this.ctx.fill();

            this.ctx.fillStyle = '#999';
            this.ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(slot.label + ':', slotsX + 8, slot.y + 12);

            const equipped = equippedItems[slot.key];
            if (equipped) {
                this.ctx.font = '14px sans-serif';
                this.ctx.fillText(equipped.emoji, slotsX + 55, slot.y + 13);
                this.ctx.fillStyle = '#5d4037';
                this.ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
                this.ctx.fillText(equipped.name, slotsX + 75, slot.y + 12);
            } else {
                this.ctx.fillStyle = '#ccc';
                this.ctx.fillText('—', slotsX + 60, slot.y + 12);
            }
        }

        // Items list
        const listStartY = 220;
        const itemHeight = 55;

        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText('Your Items:', 30, listStartY - 10);

        if (inventory.length === 0) {
            this.ctx.fillStyle = '#999';
            this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('No items yet! Visit a shop to buy some~', this.viewWidth / 2, listStartY + 40);
            this.ctx.textAlign = 'left';
        } else {
            for (let i = 0; i < inventory.length; i++) {
                const item = inventory[i];
                const y = listStartY + i * itemHeight;
                const isSelected = i === selectedIndex;
                const isEquipped = equippedItems[item.slot]?.instanceId === item.instanceId;

                // Item background
                if (isSelected) {
                    this.ctx.fillStyle = 'rgba(255, 183, 197, 0.4)';
                    this.ctx.strokeStyle = '#ffb7c5';
                    this.ctx.lineWidth = 3;
                } else {
                    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                    this.ctx.strokeStyle = '#ddd';
                    this.ctx.lineWidth = 1;
                }

                this.ctx.beginPath();
                this.ctx.roundRect(30, y, this.viewWidth - 200, itemHeight - 8, 10);
                this.ctx.fill();
                this.ctx.stroke();

                // Item emoji
                this.ctx.font = '28px sans-serif';
                this.ctx.fillText(item.emoji, 50, y + 35);

                // Item name
                this.ctx.fillStyle = '#5d4037';
                this.ctx.font = 'bold 16px "M PLUS Rounded 1c", sans-serif';
                this.ctx.fillText(item.name, 95, y + 25);

                // Slot type
                this.ctx.fillStyle = '#999';
                this.ctx.font = '11px "M PLUS Rounded 1c", sans-serif';
                this.ctx.fillText(`[${item.slot}]`, 95, y + 42);

                // Equipped badge
                if (isEquipped) {
                    this.ctx.fillStyle = '#4caf50';
                    this.ctx.beginPath();
                    this.ctx.roundRect(this.viewWidth - 280, y + 12, 70, 22, 6);
                    this.ctx.fill();

                    this.ctx.fillStyle = '#fff';
                    this.ctx.font = 'bold 11px "M PLUS Rounded 1c", sans-serif';
                    this.ctx.textAlign = 'center';
                    this.ctx.fillText('EQUIPPED', this.viewWidth - 245, y + 27);
                    this.ctx.textAlign = 'left';
                }
            }
        }

        // Instructions
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('↑↓ Select • Space/Enter to Equip/Unequip • I/Q/ESC to Close', this.viewWidth / 2, this.viewHeight - 20);
        this.ctx.textAlign = 'left';
    }

    drawDialogue(name, text, choices = null) {
        // Calculate box height based on whether we have choices
        const baseHeight = 100;
        const choiceHeight = choices ? choices.length * 35 + 20 : 0;
        const boxHeight = baseHeight + choiceHeight;
        const boxY = this.viewHeight - boxHeight - 30;
        const boxX = 30;
        const boxWidth = this.viewWidth - 60;

        // Background
        this.ctx.fillStyle = 'rgba(255, 248, 240, 0.95)';
        this.ctx.strokeStyle = '#ffb7c5';
        this.ctx.lineWidth = 4;

        // Rounded rectangle
        this.ctx.beginPath();
        this.ctx.roundRect(boxX, boxY, boxWidth, boxHeight, 16);
        this.ctx.fill();
        this.ctx.stroke();

        // Name tag
        this.ctx.fillStyle = '#ffb7c5';
        this.ctx.beginPath();
        this.ctx.roundRect(boxX + 20, boxY - 16, 120, 32, 12);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 18px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(name, boxX + 80, boxY + 6);
        this.ctx.textAlign = 'left';

        // Dialogue text
        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = '20px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText(text, boxX + 30, boxY + 50);

        if (choices && choices.length > 0) {
            // Draw choices
            const choiceStartY = boxY + 80;

            for (let i = 0; i < choices.length; i++) {
                const choiceY = choiceStartY + i * 35;
                const choiceText = choices[i].text;

                // Choice background (subtle)
                this.ctx.fillStyle = 'rgba(255, 183, 197, 0.2)';
                this.ctx.beginPath();
                this.ctx.roundRect(boxX + 25, choiceY - 5, boxWidth - 50, 30, 8);
                this.ctx.fill();

                // Number badge
                this.ctx.fillStyle = '#ffb7c5';
                this.ctx.beginPath();
                this.ctx.arc(boxX + 45, choiceY + 10, 12, 0, Math.PI * 2);
                this.ctx.fill();

                this.ctx.fillStyle = '#ffffff';
                this.ctx.font = 'bold 14px "M PLUS Rounded 1c", sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText((i + 1).toString(), boxX + 45, choiceY + 15);
                this.ctx.textAlign = 'left';

                // Choice text
                this.ctx.fillStyle = '#5d4037';
                this.ctx.font = '16px "M PLUS Rounded 1c", sans-serif';
                this.ctx.fillText(choiceText, boxX + 70, choiceY + 15);
            }

            // Hint text
            this.ctx.fillStyle = '#999';
            this.ctx.font = 'italic 12px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'right';
            this.ctx.fillText('Press 1-' + choices.length + ' to choose', boxX + boxWidth - 30, boxY + boxHeight - 15);
            this.ctx.textAlign = 'left';
        } else {
            // Continue indicator (no choices - just show continue prompt)
            const bounce = Math.sin(Date.now() / 200) * 3;
            this.ctx.fillStyle = '#ffb7c5';
            this.ctx.beginPath();
            this.ctx.moveTo(boxX + boxWidth - 50, boxY + boxHeight - 30 + bounce);
            this.ctx.lineTo(boxX + boxWidth - 35, boxY + boxHeight - 22 + bounce);
            this.ctx.lineTo(boxX + boxWidth - 50, boxY + boxHeight - 14 + bounce);
            this.ctx.fill();

            // Hint text
            this.ctx.fillStyle = '#999';
            this.ctx.font = 'italic 12px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'right';
            this.ctx.fillText('Press Space to continue', boxX + boxWidth - 30, boxY + boxHeight - 15);
            this.ctx.textAlign = 'left';
        }
    }

    // ============================================
    // MINI-GAME RENDERING
    // ============================================

    drawRPS(rps) {
        // Background
        this.ctx.fillStyle = '#fff8f0';
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

        // Title
        this.ctx.fillStyle = '#ffb7c5';
        this.ctx.fillRect(0, 0, this.viewWidth, 70);
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('✊ Rock Paper Scissors ✌️', this.viewWidth / 2, 45);

        // Score
        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = 'bold 20px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText(`Round ${rps.round}/3`, this.viewWidth / 2, 100);
        this.ctx.fillText(`You: ${rps.playerScore} - ${rps.npcScore} :NPC`, this.viewWidth / 2, 130);

        // Choices area
        const centerY = this.viewHeight / 2;
        const choiceEmojis = { rock: '✊', paper: '✋', scissors: '✌️' };

        if (rps.phase === 'choosing') {
            // Show options
            this.ctx.font = '18px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('Choose your move!', this.viewWidth / 2, centerY - 60);

            const options = [
                { key: 'rock', emoji: '✊', label: '[1/A] Rock' },
                { key: 'paper', emoji: '✋', label: '[2/S] Paper' },
                { key: 'scissors', emoji: '✌️', label: '[3/D] Scissors' }
            ];

            for (let i = 0; i < options.length; i++) {
                const x = this.viewWidth / 2 + (i - 1) * 120;

                // Option box
                this.ctx.fillStyle = 'rgba(255, 183, 197, 0.3)';
                this.ctx.beginPath();
                this.ctx.roundRect(x - 45, centerY - 30, 90, 100, 12);
                this.ctx.fill();

                // Emoji
                this.ctx.font = '48px sans-serif';
                this.ctx.fillText(options[i].emoji, x, centerY + 25);

                // Label
                this.ctx.fillStyle = '#5d4037';
                this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
                this.ctx.fillText(options[i].label, x, centerY + 60);
            }
        } else if (rps.phase === 'reveal' || rps.phase === 'gameover') {
            // Show results
            const playerX = this.viewWidth / 2 - 100;
            const npcX = this.viewWidth / 2 + 100;

            // Player choice
            this.ctx.font = '72px sans-serif';
            this.ctx.fillText(choiceEmojis[rps.playerChoice], playerX, centerY + 20);
            this.ctx.fillStyle = '#5d4037';
            this.ctx.font = '16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('You', playerX, centerY + 60);

            // VS
            this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('VS', this.viewWidth / 2, centerY + 10);

            // NPC choice
            this.ctx.font = '72px sans-serif';
            this.ctx.fillText(choiceEmojis[rps.npcChoice], npcX, centerY + 20);
            this.ctx.fillStyle = '#5d4037';
            this.ctx.font = '16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('Little Sprout', npcX, centerY + 60);

            // Result text
            const resultColors = { win: '#4caf50', lose: '#f44336', tie: '#ff9800' };
            const resultText = { win: 'You Win!', lose: 'You Lose!', tie: "It's a Tie!" };
            this.ctx.fillStyle = resultColors[rps.result];
            this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(resultText[rps.result], this.viewWidth / 2, centerY + 110);

            if (rps.phase === 'gameover') {
                const won = rps.playerScore > rps.npcScore;
                this.ctx.fillStyle = won ? '#4caf50' : '#f44336';
                this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
                this.ctx.fillText(won ? '🎉 You Won 40 Coins! 🎉' : '😢 Better Luck Next Time!', this.viewWidth / 2, centerY + 150);
            }
        }

        // Instructions
        this.ctx.fillStyle = '#999';
        this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText('ESC to quit', this.viewWidth / 2, this.viewHeight - 20);
        this.ctx.textAlign = 'left';
    }

    drawRhythm(rhythm) {
        // Background - kitchen theme
        this.ctx.fillStyle = '#ffecd2';
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

        // Title bar
        this.ctx.fillStyle = '#ff9966';
        this.ctx.fillRect(0, 0, this.viewWidth, 60);
        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🥟 Rhythm Cooking 🥟', this.viewWidth / 2, 40);

        // Score and combo
        this.ctx.fillStyle = '#5d4037';
        this.ctx.font = 'bold 18px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`Score: ${rhythm.score}`, 20, 90);
        this.ctx.textAlign = 'right';
        this.ctx.fillText(`Combo: ${rhythm.combo}x`, this.viewWidth - 20, 90);

        if (rhythm.phase === 'ready') {
            this.ctx.fillStyle = '#5d4037';
            this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Press SPACE to Start Cooking!', this.viewWidth / 2, this.viewHeight / 2);
            this.ctx.font = '16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('Use A S D F keys to hit the notes!', this.viewWidth / 2, this.viewHeight / 2 + 40);
        } else if (rhythm.phase === 'playing' || rhythm.phase === 'results') {
            // Draw lanes
            const laneKeys = ['a', 's', 'd', 'f'];
            const laneWidth = 80;
            const startX = this.viewWidth / 2 - (laneWidth * 2);
            const targetY = this.viewHeight - 100;

            // Target line
            this.ctx.strokeStyle = '#ff6600';
            this.ctx.lineWidth = 3;
            this.ctx.beginPath();
            this.ctx.moveTo(startX - 20, targetY);
            this.ctx.lineTo(startX + laneWidth * 4 + 20, targetY);
            this.ctx.stroke();

            // Lane backgrounds and labels
            for (let i = 0; i < 4; i++) {
                const x = startX + i * laneWidth + laneWidth / 2;

                // Lane background
                this.ctx.fillStyle = 'rgba(255, 153, 102, 0.2)';
                this.ctx.fillRect(x - 35, 110, 70, this.viewHeight - 160);

                // Target zone
                this.ctx.fillStyle = 'rgba(255, 102, 0, 0.3)';
                this.ctx.beginPath();
                this.ctx.roundRect(x - 35, targetY - 20, 70, 40, 8);
                this.ctx.fill();

                // Key label
                this.ctx.fillStyle = '#ff6600';
                this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(laneKeys[i].toUpperCase(), x, this.viewHeight - 40);
            }

            // Draw notes
            for (const note of rhythm.notes) {
                if (note.hit || note.missed) continue;

                const laneIndex = laneKeys.indexOf(note.key);
                const x = startX + laneIndex * laneWidth + laneWidth / 2;

                // Calculate Y based on time until hit
                const timeUntilHit = note.time - rhythm.currentTime;
                const y = targetY - (timeUntilHit / 2000) * (targetY - 120);

                // Note
                this.ctx.fillStyle = '#ff6600';
                this.ctx.beginPath();
                this.ctx.arc(x, y, 25, 0, Math.PI * 2);
                this.ctx.fill();

                // Dumpling emoji on note
                this.ctx.font = '20px sans-serif';
                this.ctx.fillText('🥟', x, y + 7);
            }

            // Hit feedback
            if (rhythm.hitFeedback) {
                const feedbackColors = {
                    'Perfect!': '#ff6600',
                    'Good!': '#ffaa00',
                    'OK': '#aaa',
                    'Miss!': '#f44336'
                };
                this.ctx.fillStyle = feedbackColors[rhythm.hitFeedback] || '#5d4037';
                this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(rhythm.hitFeedback, this.viewWidth / 2, 140);
            }

            // Progress bar
            const progress = rhythm.currentTime / rhythm.songLength;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.fillRect(50, this.viewHeight - 20, this.viewWidth - 100, 8);
            this.ctx.fillStyle = '#ff6600';
            this.ctx.fillRect(50, this.viewHeight - 20, (this.viewWidth - 100) * progress, 8);
        }

        if (rhythm.phase === 'results') {
            // Results overlay
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

            this.ctx.fillStyle = '#fff';
            this.ctx.font = 'bold 36px "M PLUS Rounded 1c", sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('🎉 Cooking Complete! 🎉', this.viewWidth / 2, this.viewHeight / 2 - 40);

            this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(`Final Score: ${rhythm.score}`, this.viewWidth / 2, this.viewHeight / 2 + 10);
            this.ctx.fillText(`Max Combo: ${rhythm.maxCombo}x`, this.viewWidth / 2, this.viewHeight / 2 + 50);

            const reward = Math.floor(rhythm.score / 10) * 5 + 20;
            this.ctx.fillStyle = '#4caf50';
            this.ctx.fillText(`+${reward} coins!`, this.viewWidth / 2, this.viewHeight / 2 + 90);
        }

        this.ctx.textAlign = 'left';
    }

    drawFishing(fishing) {
        // Background - pond/water theme
        this.ctx.fillStyle = '#e3f2fd';
        this.ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

        // Water
        this.ctx.fillStyle = '#64b5f6';
        this.ctx.fillRect(0, this.viewHeight / 2, this.viewWidth, this.viewHeight / 2);

        // Waves
        this.ctx.strokeStyle = '#42a5f5';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
            const y = this.viewHeight / 2 + 30 + i * 40;
            const offset = Math.sin(Date.now() / 500 + i) * 10;
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            for (let x = 0; x < this.viewWidth; x += 20) {
                this.ctx.lineTo(x, y + Math.sin((x + offset) / 30) * 5);
            }
            this.ctx.stroke();
        }

        // Title
        this.ctx.fillStyle = '#1976d2';
        this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🎣 Fishing 🐟', this.viewWidth / 2, 50);

        const centerX = this.viewWidth / 2;
        const centerY = this.viewHeight / 2 - 30;

        // Fishing line
        this.ctx.strokeStyle = '#795548';
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(centerX, 80);

        if (fishing.phase === 'casting') {
            const progress = fishing.timer / 0.5;
            this.ctx.lineTo(centerX, 80 + progress * 150);
        } else {
            this.ctx.lineTo(centerX, centerY + 50);

            // Bobber
            const bobberBounce = fishing.phase === 'biting' ? Math.sin(Date.now() / 50) * 10 : Math.sin(Date.now() / 300) * 3;
            this.ctx.stroke();

            this.ctx.fillStyle = fishing.phase === 'biting' ? '#f44336' : '#ff9800';
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY + 50 + bobberBounce, fishing.phase === 'biting' ? 18 : 12, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.stroke();

        // Status text
        this.ctx.fillStyle = '#1976d2';
        this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';

        if (fishing.phase === 'casting') {
            this.ctx.fillText('Casting...', centerX, centerY + 120);
        } else if (fishing.phase === 'waiting') {
            this.ctx.fillText('Waiting for a bite...', centerX, centerY + 120);
            this.ctx.font = '16px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillStyle = '#666';
            this.ctx.fillText('(Watch the bobber!)', centerX, centerY + 150);
        } else if (fishing.phase === 'biting') {
            this.ctx.fillStyle = '#f44336';
            this.ctx.font = 'bold 32px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('🚨 FISH ON! Press SPACE! 🚨', centerX, centerY + 120);
        } else if (fishing.phase === 'reeling') {
            this.ctx.fillText('Reel it in! Mash SPACE!', centerX, centerY + 120);

            // Progress bar
            const barWidth = 200;
            const barX = centerX - barWidth / 2;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
            this.ctx.fillRect(barX, centerY + 140, barWidth, 20);
            this.ctx.fillStyle = '#4caf50';
            this.ctx.fillRect(barX, centerY + 140, barWidth * fishing.reelProgress, 20);

            // Fish emoji pulling
            this.ctx.font = '32px sans-serif';
            this.ctx.fillText(fishing.fishType.emoji, centerX, centerY + 200);
        } else if (fishing.phase === 'caught') {
            this.ctx.fillStyle = '#4caf50';
            this.ctx.font = 'bold 28px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(`🎉 Caught: ${fishing.fishType.name}! 🎉`, centerX, centerY + 100);
            this.ctx.font = '48px sans-serif';
            this.ctx.fillText(fishing.fishType.emoji, centerX, centerY + 160);
            this.ctx.fillStyle = '#4caf50';
            this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(`+${fishing.fishType.value} coins!`, centerX, centerY + 200);
        } else if (fishing.phase === 'escaped') {
            this.ctx.fillStyle = '#f44336';
            this.ctx.font = 'bold 24px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText('The fish got away...', centerX, centerY + 120);
            this.ctx.font = '40px sans-serif';
            this.ctx.fillText('🐟💨', centerX, centerY + 170);
        }

        // Instructions
        this.ctx.fillStyle = '#666';
        this.ctx.font = '14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.fillText('ESC to leave', centerX, this.viewHeight - 20);
        this.ctx.textAlign = 'left';
    }

    drawTreasureHunt(treasure) {
        // Overlay hint at top of screen
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.beginPath();
        this.ctx.roundRect(this.viewWidth / 2 - 150, 10, 300, 60, 12);
        this.ctx.fill();

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 14px "M PLUS Rounded 1c", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🔍 Treasure Hunt!', this.viewWidth / 2, 32);

        // Temperature hint
        this.ctx.font = 'bold 20px "M PLUS Rounded 1c", sans-serif';
        if (treasure.found) {
            this.ctx.fillStyle = '#4caf50';
        } else if (treasure.hintText.includes('HOT') || treasure.hintText.includes('BURNING')) {
            this.ctx.fillStyle = '#ff6b6b';
        } else if (treasure.hintText.includes('Warm') || treasure.hintText.includes('Very Hot')) {
            this.ctx.fillStyle = '#ffaa00';
        } else {
            this.ctx.fillStyle = '#64b5f6';
        }
        this.ctx.fillText(treasure.hintText, this.viewWidth / 2, 58);

        // Prize amount
        if (!treasure.found) {
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '12px "M PLUS Rounded 1c", sans-serif';
            this.ctx.fillText(`Prize: ${treasure.prize} coins | ESC to quit`, this.viewWidth / 2, this.viewHeight - 15);
        }

        this.ctx.textAlign = 'left';
    }
}
