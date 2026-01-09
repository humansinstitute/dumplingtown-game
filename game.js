/**
 * Dumpling Town - Game Controller
 * Manages game state, input, and the main game loop
 */

import { Renderer } from './renderer.js';
import { Player, NPC } from './entities.js';
import { World } from './world.js';

export const GameState = {
    LOADING: 'loading',
    START_SCREEN: 'start_screen',
    FILLING_SELECT: 'filling_select',
    PLAYING: 'playing',
    PAUSED: 'paused',
    DIALOGUE: 'dialogue',
    INSIDE_BUILDING: 'inside_building',
    SHOPPING: 'shopping',
    INVENTORY: 'inventory',
    // Mini-games
    MINIGAME_RPS: 'minigame_rps',           // Rock Paper Scissors
    MINIGAME_RHYTHM: 'minigame_rhythm',     // Rhythm Cooking
    MINIGAME_FISHING: 'minigame_fishing',   // Fishing
    MINIGAME_TREASURE: 'minigame_treasure'  // Hot/Cold Treasure Hunt
};

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.renderer = new Renderer(canvas, this.ctx);

        this.state = GameState.START_SCREEN;
        this.player = null;
        this.world = new World();
        this.npcs = [];

        // Input state
        this.keys = {
            up: false,
            down: false,
            left: false,
            right: false,
            interact: false
        };
        this.tapTarget = null; // For tap-to-move

        // Camera
        this.camera = { x: 0, y: 0 };

        // View dimensions (updated on resize)
        const rect = canvas.getBoundingClientRect();
        this.viewWidth = rect.width || canvas.width;
        this.viewHeight = rect.height || canvas.height;
        this.renderer.onResize(this.viewWidth, this.viewHeight);

        // Dialogue state
        this.currentDialogue = null;
        this.dialogueIndex = 0;
        this.selectedDialogueChoice = 0; // For arrow key navigation

        // Building interior state
        this.currentBuilding = null;
        this.interiorNpcs = [];
        this.playerInteriorPos = { x: 0, y: 0 };

        // Shop state
        this.shopItems = [];
        this.selectedShopItem = 0;
        this.playerCoins = 100; // Start with some coins

        // Inventory and equipment
        this.playerInventory = []; // Items owned
        this.equippedItems = {
            hat: null,       // Hats, bows, etc.
            accessory: null, // Pins, flowers, etc.
            held: null       // Food items being held
        };
        this.selectedInventoryItem = 0;
        this.purchaseMessage = null;
        this.purchaseMessageTimer = 0;
        this.rewardMessage = null;
        this.rewardMessageTimer = 0;

        // Player's home decorations
        this.homeDecorations = []; // Items placed in player's home
        this.isPlacingItem = false;
        this.placingItemIndex = 0;
        this.placementCursor = { x: 120, y: 120 };
        this.sleepMessage = null;
        this.sleepMessageTimer = 0;

        // Quest tracking
        // States: none -> active -> delivered -> complete
        this.activeQuests = {
            ebiDelivery: 'none',      // Ebi-chan -> Grandma Gyoza message
            yasaiGardening: 'none',   // Yasai-san -> Mayor Mochi for fertilizer
            butaBoxes: 'none',        // Buta-kun -> Nikuman for box delivery
            ichigoFeedback: 'none'    // Ichigo -> Tako-san for joke feedback
        };

        // Mini-game states
        this.miniGame = {
            // Rock Paper Scissors
            rps: {
                playerChoice: null,
                npcChoice: null,
                playerScore: 0,
                npcScore: 0,
                round: 1,
                phase: 'choosing', // choosing, reveal, result
                result: null,
                timer: 0
            },
            // Rhythm Cooking
            rhythm: {
                notes: [],          // { key, time, hit }
                currentTime: 0,
                score: 0,
                combo: 0,
                maxCombo: 0,
                phase: 'ready',     // ready, playing, results
                songLength: 8000,   // 8 seconds
                lastSpawn: 0,
                hitFeedback: null,
                hitFeedbackTimer: 0
            },
            // Fishing
            fishing: {
                phase: 'casting',   // casting, waiting, biting, reeling, caught, failed
                timer: 0,
                biteTime: 0,
                reelProgress: 0,
                fishType: null,
                catchWindow: 0
            },
            // Treasure Hunt
            treasure: {
                active: false,
                targetX: 0,
                targetY: 0,
                hintText: '',
                prize: 0,
                found: false
            }
        };

        // Animation
        this.lastTime = 0;
        this.animationId = null;

        // Initialize world and NPCs
        this.initializeWorld();
    }

    initializeWorld() {
        // Create some NPC dumplings around town (relative to world center)
        const cx = this.world.width / 2;
        const cy = this.world.height / 2;

        // Dialogue with choices - each node has text and optional choices
        // Choices lead to other nodes by id
        const npcData = [
            { x: cx - 60, y: cy - 50, filling: 'shrimp', name: 'Ebi-chan', dialogue: {
                start: {
                    text: "Welcome to Dumpling Town! I'm Ebi-chan~",
                    choices: [
                        { text: "Nice to meet you!", next: 'nice' },
                        { text: "Any jobs available?", next: 'jobs' },
                        { text: "What is this place?", next: 'about' }
                    ]
                },
                nice: {
                    text: "Aww, you're so sweet! Just like a dessert dumpling!",
                    choices: [
                        { text: "Tell me about the town", next: 'about' },
                        { text: "Any work I can do?", next: 'jobs' },
                        { text: "Bye bye!", next: null }
                    ]
                },
                jobs: {
                    text: "Hmm, let me think... Oh! I need someone to deliver a message to Grandma Gyoza. 80 coins?",
                    questCheck: 'ebiDelivery',
                    choices: [
                        { text: "I'll do it!", next: 'acceptDelivery' },
                        { text: "Not right now", next: null }
                    ]
                },
                jobs_active: {
                    text: "Did you deliver my message to Grandma Gyoza yet? She lives in the house on the top-left!",
                    next: null
                },
                jobs_delivered: {
                    text: "You delivered it! Thank you so much! Here's your 80 coins as promised!",
                    reward: 80,
                    questComplete: 'ebiDelivery',
                    next: 'delivered'
                },
                acceptDelivery: {
                    text: "Great! Please tell Grandma Gyoza that the town festival is next week. She's in the top-left house!",
                    questStart: 'ebiDelivery',
                    next: null
                },
                delivered: {
                    text: "You're such a reliable helper! Come back later if you want more delivery jobs~",
                    next: null
                },
                about: {
                    text: "This is Dumpling Town! We're all different flavors living together in harmony~",
                    choices: [
                        { text: "That's wonderful!", next: 'wonderful' },
                        { text: "Who else lives here?", next: 'residents' },
                        { text: "Goodbye!", next: null }
                    ]
                },
                wonderful: {
                    text: "Right?! Feel free to explore and make friends!",
                    next: null
                },
                residents: {
                    text: "There's Buta-kun the pork dumpling, Yasai-san who loves veggies, and sweet little Ichigo!",
                    choices: [
                        { text: "I'll go meet them!", next: null },
                        { text: "Thanks for the info!", next: null }
                    ]
                }
            }},
            { x: cx + 80, y: cy + 60, filling: 'veggie', name: 'Yasai-san', dialogue: {
                start: {
                    text: "Ah, a visitor! Welcome to my little garden corner~",
                    choices: [
                        { text: "Hello! Nice garden!", next: 'garden' },
                        { text: "Need any help today?", next: 'work' },
                        { text: "Just passing through!", next: null }
                    ]
                },
                garden: {
                    text: "Thank you! I grow bamboo shoots, cabbage, and mushrooms here.",
                    choices: [
                        { text: "Can I help garden?", next: 'work' },
                        { text: "Sounds peaceful", next: 'peaceful' },
                        { text: "Bye!", next: null }
                    ]
                },
                work: {
                    text: "Actually, yes! I need some special fertilizer from Mayor Mochi at the Community Center. 100 coins if you get it?",
                    questCheck: 'yasaiGardening',
                    choices: [
                        { text: "I'll get it for you!", next: 'acceptWork' },
                        { text: "Maybe another time", next: 'nowork' }
                    ]
                },
                work_active: {
                    text: "Did you get the fertilizer from Mayor Mochi? The Community Center is in the bottom row of houses!",
                    next: null
                },
                work_delivered: {
                    text: "You got the fertilizer! Perfect! Now let's do some gardening together... *You plant and water* Here's 100 coins!",
                    reward: 100,
                    questComplete: 'yasaiGardening',
                    next: 'done'
                },
                acceptWork: {
                    text: "Wonderful! Please ask Mayor Mochi for the organic veggie fertilizer. He keeps it at the Community Center!",
                    questStart: 'yasaiGardening',
                    next: null
                },
                done: {
                    text: "Thank you so much! The garden looks beautiful. Come back anytime you want to help!",
                    next: null
                },
                nowork: {
                    text: "No worries! The offer is always open. Enjoy your day~",
                    next: null
                },
                peaceful: {
                    text: "It really is. Nothing like fresh vegetables and good friends!",
                    next: null
                }
            }},
            { x: cx - 120, y: cy + 80, filling: 'pork', name: 'Buta-kun', dialogue: {
                start: {
                    text: "Hey hey! New friend! Wanna play?",
                    choices: [
                        { text: "Sure! What game?", next: 'game' },
                        { text: "I'm looking for work", next: 'work' },
                        { text: "Maybe later~", next: 'later' }
                    ]
                },
                game: {
                    text: "Hmm... how about hide and seek? Or a race? Winner gets coins!",
                    choices: [
                        { text: "Let's race!", next: 'race' },
                        { text: "Hide and seek!", next: 'hide' },
                        { text: "Another time!", next: null }
                    ]
                },
                race: {
                    text: "Ready... set... GO! *You both run around* Wow, you're fast! You win! Here's 50 coins!",
                    reward: 50,
                    next: 'racewin'
                },
                racewin: {
                    text: "That was so fun! *panting* Let's race again sometime!",
                    next: null
                },
                work: {
                    text: "Work? Hmm... OH! Nikuman needs his protein powder delivered! He's at his house. 75 coins if you take it?",
                    questCheck: 'butaBoxes',
                    choices: [
                        { text: "I'll deliver it!", next: 'acceptBoxes' },
                        { text: "Not right now", next: null }
                    ]
                },
                work_active: {
                    text: "Did you deliver the protein powder to Nikuman yet? His house is in the bottom-left!",
                    next: null
                },
                work_delivered: {
                    text: "You delivered it! Nikuman must be so happy! Here's your 75 coins, delivery champion!",
                    reward: 75,
                    questComplete: 'butaBoxes',
                    next: 'boxesdone'
                },
                acceptBoxes: {
                    text: "*hands you a heavy box* Here! It's Nikuman's special protein powder. His house is bottom-left!",
                    questStart: 'butaBoxes',
                    next: null
                },
                boxesdone: {
                    text: "Thanks for helping! You're really strong for a dumpling!",
                    next: null
                },
                later: {
                    text: "Aww okay! Come back when you wanna have fun!",
                    next: null
                },
                hide: {
                    text: "Yay! Okay okay, you count to 10! ...wait, we're still talking. Later then!",
                    next: null
                }
            }},
            { x: cx + 150, y: cy - 80, filling: 'sweet', name: 'Ichigo', dialogue: {
                start: {
                    text: "Teehee! Hi hi! I'm Ichigo, the sweetest dumpling in town!",
                    choices: [
                        { text: "You seem very cheerful!", next: 'cheerful' },
                        { text: "Need help with anything?", next: 'help' },
                        { text: "Wanna play a game?", next: 'game' }
                    ]
                },
                cheerful: {
                    text: "Life is sweet when you're filled with strawberry jam! Get it? Sweet?",
                    choices: [
                        { text: "Haha, good one!", next: 'laugh' },
                        { text: "That's... a pun", next: 'pun' }
                    ]
                },
                game: {
                    text: "Ooh ooh! I LOVE games! Let's play treasure hunt! I'll hide something and you find it! Prize is 50-100 coins!",
                    choices: [
                        { text: "Let's play!", next: 'treasure_start' },
                        { text: "Maybe later", next: null }
                    ]
                },
                treasure_start: {
                    text: "*hides something* Okay! I hid a special treasure somewhere in town! I'll tell you if you're hot or cold! GO!",
                    startMiniGame: 'treasure'
                },
                help: {
                    text: "Ooh ooh! I need feedback on my jokes for the talent show! Can you ask Tako-san? He's a poet! 60 coins?",
                    questCheck: 'ichigoFeedback',
                    choices: [
                        { text: "I'll ask him!", next: 'acceptFeedback' },
                        { text: "Maybe later", next: null }
                    ]
                },
                help_active: {
                    text: "Did you get feedback from Tako-san yet? He lives in the house in the bottom row! He's super artsy!",
                    next: null
                },
                help_delivered: {
                    text: "He said my jokes are BRILLIANT?! And have... depth?! OMG! Thank you thank you! Here's 60 coins!",
                    reward: 60,
                    questComplete: 'ichigoFeedback',
                    next: 'jokesdone'
                },
                acceptFeedback: {
                    text: "YAY! Tell him my joke: 'Why did the dumpling go to school? To get a little FILLING!' See what he thinks!",
                    questStart: 'ichigoFeedback',
                    next: null
                },
                jokesdone: {
                    text: "You're the best! I'm gonna WIN that talent show! Come see me perform sometime!",
                    next: null
                },
                laugh: {
                    text: "Teehee! I have a million more! What do you call a sad strawberry? A blueberry!",
                    next: null
                },
                pun: {
                    text: "The BEST kind of joke! Puns are the highest form of comedy!",
                    next: null
                }
            }}
        ];

        this.npcs = npcData.map((data, index) => {
            const npc = new NPC(data.x, data.y, data.filling, data.name, data.dialogue);

            // Set up wander areas for each NPC (around their spawn point)
            const wanderRadius = 80;
            npc.setWanderArea(
                data.x - wanderRadius,
                data.y - wanderRadius,
                wanderRadius * 2,
                wanderRadius * 2
            );

            // Assign home houses to some NPCs
            // Ebi-chan -> Dumpling Shop area, Yasai-san -> near her garden
            // Buta-kun -> Nikuman's House, Ichigo -> Anko's Bakery area
            const houseAssignments = [
                1,  // Ebi-chan near Dumpling Shop
                2,  // Yasai-san near Yasai-san's House
                4,  // Buta-kun at Nikuman's House
                7   // Ichigo near Anko's Bakery
            ];

            if (houseAssignments[index] !== undefined) {
                const houseIndex = houseAssignments[index];
                if (this.world.houses[houseIndex]) {
                    npc.setHomeHouse(this.world.houses[houseIndex]);
                }
            }

            return npc;
        });
    }

    setPlayerFilling(filling) {
        // Create player at spawn point
        const spawn = this.world.getSpawnPoint();
        this.player = new Player(spawn.x, spawn.y, filling);

        // Try to load saved game state
        const hadSave = this.loadGame();

        // If no save existed, set up default home furniture
        if (!hadSave) {
            this.initializeDefaultHome();
        }

        // If loaded, update player filling from save (if different)
        if (this.player) {
            this.player.filling = filling;
            this.player.fillingData = this.player.fillingData || {};
        }

        // Save current state
        this.saveGame();
    }

    // Set up default furniture for a new player's home
    initializeDefaultHome() {
        this.homeDecorations = [
            {
                id: 'home_bed',
                name: 'Cozy Futon',
                emoji: '🛏️',
                slot: 'furniture',
                isBed: true,
                x: 280,
                y: 180,
                instanceId: 'bed_default'
            }
        ];
    }

    // ============================================
    // SAVE / LOAD SYSTEM
    // ============================================

    saveGame() {
        const saveData = {
            version: 1,
            savedAt: Date.now(),
            playerFilling: this.player?.filling || 'pork',
            playerCoins: this.playerCoins,
            playerInventory: this.playerInventory,
            equippedItems: this.equippedItems,
            homeDecorations: this.homeDecorations,
            activeQuests: this.activeQuests
        };

        try {
            localStorage.setItem('dumplingtown.save.v1', JSON.stringify(saveData));
        } catch (e) {
            console.warn('Failed to save game:', e);
        }
    }

    loadGame() {
        try {
            const saved = localStorage.getItem('dumplingtown.save.v1');
            if (!saved) return false;

            const saveData = JSON.parse(saved);

            // Load state
            if (saveData.playerCoins !== undefined) {
                this.playerCoins = saveData.playerCoins;
            }
            if (saveData.playerInventory) {
                this.playerInventory = saveData.playerInventory;
            }
            if (saveData.equippedItems) {
                this.equippedItems = saveData.equippedItems;
            }
            if (saveData.homeDecorations) {
                this.homeDecorations = saveData.homeDecorations;
            }
            if (saveData.activeQuests) {
                this.activeQuests = saveData.activeQuests;
            }

            console.log('Game loaded from save');
            return true;
        } catch (e) {
            console.warn('Failed to load game:', e);
            return false;
        }
    }

    // Check if there's a saved game
    hasSavedGame() {
        return localStorage.getItem('dumplingtown.save.v1') !== null;
    }

    // Clear saved game
    clearSave() {
        localStorage.removeItem('dumplingtown.save.v1');
    }

    // Load saved game and start directly (skips filling selection)
    loadAndStart() {
        try {
            const saved = localStorage.getItem('dumplingtown.save.v1');
            if (!saved) {
                console.warn('No save found, cannot continue');
                return false;
            }

            const saveData = JSON.parse(saved);
            const filling = saveData.playerFilling || 'pork';

            // Create player with saved filling
            const spawn = this.world.getSpawnPoint();
            this.player = new Player(spawn.x, spawn.y, filling);

            // Load all saved state
            if (saveData.playerCoins !== undefined) {
                this.playerCoins = saveData.playerCoins;
            }
            if (saveData.playerInventory) {
                this.playerInventory = saveData.playerInventory;
            }
            if (saveData.equippedItems) {
                this.equippedItems = saveData.equippedItems;
            }
            if (saveData.homeDecorations && saveData.homeDecorations.length > 0) {
                this.homeDecorations = saveData.homeDecorations;
            } else {
                // Old save without furniture - initialize default home
                this.initializeDefaultHome();
            }
            if (saveData.activeQuests) {
                this.activeQuests = saveData.activeQuests;
            }

            console.log('Continuing from save with filling:', filling);

            // Start the game
            this.start();
            return true;
        } catch (e) {
            console.error('Failed to load and start:', e);
            return false;
        }
    }

    start() {
        this.state = GameState.PLAYING;
        this.lastTime = performance.now();
        this.gameLoop();
    }

    pause() {
        this.state = GameState.PAUSED;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    resume() {
        if (this.state === GameState.PAUSED) {
            this.state = GameState.PLAYING;
            this.lastTime = performance.now();
            this.gameLoop();
        }
    }

    gameLoop(currentTime = performance.now()) {
        if (this.state !== GameState.PLAYING &&
            this.state !== GameState.DIALOGUE &&
            this.state !== GameState.INSIDE_BUILDING &&
            this.state !== GameState.SHOPPING &&
            this.state !== GameState.INVENTORY &&
            this.state !== GameState.MINIGAME_RPS &&
            this.state !== GameState.MINIGAME_RHYTHM &&
            this.state !== GameState.MINIGAME_FISHING &&
            this.state !== GameState.MINIGAME_TREASURE) {
            return;
        }

        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Update purchase message timer
        if (this.purchaseMessageTimer > 0) {
            this.purchaseMessageTimer -= deltaTime;
            if (this.purchaseMessageTimer <= 0) {
                this.purchaseMessage = null;
            }
        }

        // Update reward message timer
        if (this.rewardMessageTimer > 0) {
            this.rewardMessageTimer -= deltaTime;
            if (this.rewardMessageTimer <= 0) {
                this.rewardMessage = null;
            }
        }

        // Update sleep message timer
        if (this.sleepMessageTimer > 0) {
            this.sleepMessageTimer -= deltaTime;
            if (this.sleepMessageTimer <= 0) {
                this.sleepMessage = null;
            }
        }

        this.update(deltaTime);
        this.render();

        this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
    }

    update(deltaTime) {
        if (this.state === GameState.DIALOGUE ||
            this.state === GameState.SHOPPING ||
            this.state === GameState.INVENTORY) {
            return; // Don't update movement during dialogue, shopping, or inventory
        }

        // Update mini-games
        if (this.state === GameState.MINIGAME_RPS) {
            this.updateRPS(deltaTime);
            return;
        }
        if (this.state === GameState.MINIGAME_RHYTHM) {
            this.updateRhythm(deltaTime);
            return;
        }
        if (this.state === GameState.MINIGAME_FISHING) {
            this.updateFishing(deltaTime);
            return;
        }
        if (this.state === GameState.MINIGAME_TREASURE) {
            this.updateTreasureHunt(deltaTime);
            // Don't return - allow normal movement updates below
        }

        // Update interior NPCs and player movement inside
        if (this.state === GameState.INSIDE_BUILDING) {
            for (const npc of this.interiorNpcs) {
                npc.update(deltaTime);
            }

            // Handle smooth interior movement (unless placing item)
            if (!this.isPlacingItem) {
                let dx = 0, dy = 0;
                if (this.keys.up) dy = -1;
                if (this.keys.down) dy = 1;
                if (this.keys.left) dx = -1;
                if (this.keys.right) dx = 1;

                // Normalize diagonal movement
                if (dx !== 0 && dy !== 0) {
                    dx *= 0.707;
                    dy *= 0.707;
                }

                const speed = 2.5;
                const newX = this.playerInteriorPos.x + dx * speed * deltaTime * 60;
                const newY = this.playerInteriorPos.y + dy * speed * deltaTime * 60;

                // Clamp to interior bounds - match the cozy room layout
                const margin = 40;
                const roomX = margin;
                const roomY = margin + 20;
                const roomW = this.viewWidth - margin * 2;
                const roomH = this.viewHeight - margin * 2 - 40;
                const wallHeight = 80;
                const floorTop = roomY + wallHeight + 20;  // Below wall
                const floorBottom = roomY + roomH - 80;     // Above door

                this.playerInteriorPos.x = Math.max(roomX + 50, Math.min(roomX + roomW - 50, newX));
                this.playerInteriorPos.y = Math.max(floorTop, Math.min(floorBottom, newY));

                // Update player animation
                if (this.player) {
                    this.player.update(deltaTime, dx, dy);
                }
            } else if (this.player) {
                this.player.update(deltaTime, 0, 0);
            }
            return;
        }

        // Update player
        if (this.player) {
            // Handle input
            let dx = 0, dy = 0;
            if (this.keys.up) dy = -1;
            if (this.keys.down) dy = 1;
            if (this.keys.left) dx = -1;
            if (this.keys.right) dx = 1;

            // Tap-to-move: if no keyboard input and we have a tap target
            if (dx === 0 && dy === 0 && this.tapTarget) {
                const targetDx = this.tapTarget.x - (this.player.x + this.player.width / 2);
                const targetDy = this.tapTarget.y - (this.player.y + this.player.height / 2);
                const distance = Math.sqrt(targetDx * targetDx + targetDy * targetDy);

                if (distance < 10) {
                    // Reached target, clear it
                    this.tapTarget = null;
                } else {
                    // Move toward target
                    dx = targetDx / distance;
                    dy = targetDy / distance;
                }
            }

            // Clear tap target if using keyboard
            if (this.keys.up || this.keys.down || this.keys.left || this.keys.right) {
                this.tapTarget = null;
            }

            // Normalize diagonal movement
            if (dx !== 0 && dy !== 0) {
                const len = Math.sqrt(dx * dx + dy * dy);
                dx /= len;
                dy /= len;
            }

            // Try to move
            const newX = this.player.x + dx * this.player.speed * deltaTime * 60;
            const newY = this.player.y + dy * this.player.speed * deltaTime * 60;

            // Check world bounds and collisions
            if (this.world.canMoveTo(newX, newY, this.player.width, this.player.height)) {
                this.player.x = newX;
                this.player.y = newY;
            } else {
                // Try sliding along walls
                if (this.world.canMoveTo(newX, this.player.y, this.player.width, this.player.height)) {
                    this.player.x = newX;
                } else if (this.world.canMoveTo(this.player.x, newY, this.player.width, this.player.height)) {
                    this.player.y = newY;
                }
            }

            // Update animation
            this.player.update(deltaTime, dx, dy);

            // Update camera to follow player
            this.updateCamera();
        }

        // Update NPCs (pass world for collision checking)
        for (const npc of this.npcs) {
            npc.update(deltaTime, this.world);
        }
    }

    updateCamera() {
        // Use scaled view dimensions for camera
        const viewW = this.viewWidth / this.renderer.scale;
        const viewH = this.viewHeight / this.renderer.scale;

        // Center camera on player
        const targetX = this.player.x - viewW / 2 + this.player.width / 2;
        const targetY = this.player.y - viewH / 2 + this.player.height / 2;

        // Smooth camera follow
        this.camera.x += (targetX - this.camera.x) * 0.1;
        this.camera.y += (targetY - this.camera.y) * 0.1;

        // Clamp to world bounds
        const worldBounds = this.world.getBounds();
        this.camera.x = Math.max(0, Math.min(this.camera.x, worldBounds.width - viewW));
        this.camera.y = Math.max(0, Math.min(this.camera.y, worldBounds.height - viewH));
    }

    render() {
        // Render mini-games
        if (this.state === GameState.MINIGAME_RPS) {
            this.renderer.drawRPS(this.miniGame.rps);
            return;
        }
        if (this.state === GameState.MINIGAME_RHYTHM) {
            this.renderer.drawRhythm(this.miniGame.rhythm);
            return;
        }
        if (this.state === GameState.MINIGAME_FISHING) {
            this.renderer.drawFishing(this.miniGame.fishing);
            return;
        }
        if (this.state === GameState.MINIGAME_TREASURE) {
            // Draw normal world but with treasure hunt overlay
            this.renderer.clear();
            this.renderer.drawWorld(this.world, this.camera);
            for (const npc of this.npcs) {
                if (!npc.isIndoors) {
                    this.renderer.drawDumpling(npc, this.camera);
                }
            }
            if (this.player) {
                this.renderer.drawDumpling(this.player, this.camera, this.equippedItems);
            }
            this.renderer.drawCoinsHUD(this.playerCoins, this.rewardMessage);
            this.renderer.drawTreasureHunt(this.miniGame.treasure);
            return;
        }

        // Check if we're inside a building
        if (this.state === GameState.INSIDE_BUILDING ||
            (this.state === GameState.DIALOGUE && this.currentBuilding)) {
            this.renderer.drawInterior(
                this.currentBuilding,
                this.playerInteriorPos,
                this.interiorNpcs,
                this.player,
                this.equippedItems,
                {
                    homeDecorations: this.homeDecorations,
                    isPlacingItem: this.isPlacingItem,
                    placementCursor: this.placementCursor,
                    placingItem: this.isPlacingItem ? this.playerInventory[this.placingItemIndex] : null,
                    sleepMessage: this.sleepMessage
                }
            );

            // Draw dialogue if active inside building
            if (this.state === GameState.DIALOGUE && this.currentDialogue) {
                this.renderer.drawDialogue(
                    this.currentDialogue.name,
                    this.currentDialogue.text,
                    this.currentDialogue.choices,
                    this.selectedDialogueChoice
                );
            }
            return;
        }

        if (this.state === GameState.SHOPPING) {
            this.renderer.drawShop(
                this.currentBuilding,
                this.shopItems,
                this.selectedShopItem,
                this.playerCoins,
                this.purchaseMessage
            );
            return;
        }

        if (this.state === GameState.INVENTORY) {
            this.renderer.drawInventory(
                this.playerInventory,
                this.equippedItems,
                this.selectedInventoryItem,
                this.player
            );
            return;
        }

        this.renderer.clear();
        this.renderer.drawWorld(this.world, this.camera);

        // Draw NPCs (only those who are outdoors)
        for (const npc of this.npcs) {
            if (!npc.isIndoors) {
                this.renderer.drawDumpling(npc, this.camera);
            }
        }

        // Draw player with equipped items
        if (this.player) {
            this.renderer.drawDumpling(this.player, this.camera, this.equippedItems);
        }

        // Draw coins HUD
        this.renderer.drawCoinsHUD(this.playerCoins, this.rewardMessage);

        // Draw dialogue if active
        if (this.state === GameState.DIALOGUE && this.currentDialogue) {
            this.renderer.drawDialogue(
                this.currentDialogue.name,
                this.currentDialogue.text,
                this.currentDialogue.choices,
                this.selectedDialogueChoice
            );
        }
    }

    interact() {
        if (this.state === GameState.DIALOGUE) {
            // If dialogue has choices, select the current one
            if (this.currentDialogue?.choices) {
                this.selectDialogueChoice(this.selectedDialogueChoice);
            } else {
                // Advance dialogue
                this.advanceDialogue();
            }
            return;
        }

        if (this.state === GameState.INSIDE_BUILDING) {
            // Check for interior NPC interaction or exit
            if (this.interiorNpcs.length > 0) {
                for (const npc of this.interiorNpcs) {
                    const dx = Math.abs(this.playerInteriorPos.x - npc.x);
                    const dy = Math.abs(this.playerInteriorPos.y - npc.y);
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < 60) {
                        this.startDialogue(npc);
                        return;
                    }
                }
            }
            // Check if near door to exit (bottom center of room)
            const doorCenterX = this.viewWidth / 2;
            const margin = 40;
            const roomY = margin + 20;
            const roomH = this.viewHeight - margin * 2 - 40;
            const doorY = roomY + roomH - 50;

            const nearDoorX = Math.abs(this.playerInteriorPos.x - doorCenterX) < 60;
            const nearDoorY = this.playerInteriorPos.y > doorY - 30;

            if (nearDoorX && nearDoorY) {
                this.exitBuilding();
            }
            return;
        }

        if (this.state === GameState.SHOPPING) {
            // Buy selected item
            this.buySelectedItem();
            return;
        }

        if (!this.player) return;

        // Check for nearby houses first
        for (const house of this.world.houses) {
            const doorX = house.x + 32;
            const doorY = house.y + 50;
            const dx = Math.abs(this.player.x + 16 - doorX);
            const dy = Math.abs(this.player.y + 16 - doorY);
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 45) {
                this.enterBuilding(house);
                return;
            }
        }

        // Check for nearby NPCs (only those who are outdoors)
        for (const npc of this.npcs) {
            if (npc.isIndoors) continue; // Skip indoor NPCs

            const dx = Math.abs(this.player.x - npc.x);
            const dy = Math.abs(this.player.y - npc.y);
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 50) {
                this.startDialogue(npc);
                return;
            }
        }

        // Check for interactive objects in world
        const interaction = this.world.checkInteraction(this.player.x, this.player.y);
        if (interaction) {
            if (interaction.type === 'fishing_spot') {
                this.startFishing();
                return;
            }
            this.showNotification(interaction.message);
        }
    }

    enterBuilding(house) {
        this.currentBuilding = house;
        // Start in center of room, near door
        const margin = 40;
        const roomY = margin + 20;
        const roomH = this.viewHeight - margin * 2 - 40;
        const wallHeight = 80;
        this.playerInteriorPos = {
            x: this.viewWidth / 2,
            y: roomY + wallHeight + (roomH - wallHeight) / 2  // Middle of floor area
        };
        this.isPlacingItem = false;

        // Set up interior based on building type
        if (house.buildingType === 'shop') {
            this.state = GameState.SHOPPING;
            this.shopItems = house.interior.items;
            this.selectedShopItem = 0;
        } else if (house.buildingType === 'playerHome') {
            this.state = GameState.INSIDE_BUILDING;
            this.interiorNpcs = [];
            // Player's home - no NPCs, but has bed and decorations
        } else {
            this.state = GameState.INSIDE_BUILDING;

            // Create interior NPC if exists (static house NPC)
            // Position near kotatsu in center of room
            const npcX = this.viewWidth / 2 - 50;
            const npcY = 180;

            this.interiorNpcs = [];
            if (house.interior?.npc) {
                const npcData = house.interior.npc;
                const interiorNpc = new NPC(npcX, npcY, npcData.filling, npcData.name, npcData.dialogue);
                this.interiorNpcs.push(interiorNpc);
            }

            // Check if any wandering NPCs are "at home" in this building
            for (const npc of this.npcs) {
                if (npc.isIndoors && npc.homeHouse === house) {
                    // Create a temporary interior NPC based on the wandering NPC
                    const homeNpc = new NPC(npcX + 60, npcY + 20, npc.filling, npc.name, npc.dialogue);
                    this.interiorNpcs.push(homeNpc);
                }
            }
        }
    }

    // Check if player is near the bed (finds bed in homeDecorations)
    isNearBed() {
        if (this.currentBuilding?.buildingType !== 'playerHome') return false;

        // Find the bed in home decorations
        const bed = this.homeDecorations.find(d => d.isBed);
        if (!bed) return false;

        const dx = Math.abs(this.playerInteriorPos.x - bed.x);
        const dy = Math.abs(this.playerInteriorPos.y - bed.y);
        return dx < 50 && dy < 60;
    }

    // Find the bed decoration (for rendering)
    getBedDecoration() {
        return this.homeDecorations.find(d => d.isBed);
    }

    // Sleep in bed
    goToSleep() {
        if (!this.isNearBed()) return;
        // Show sleep message and maybe restore something later
        this.sleepMessage = "Zzz... You had a nice rest!";
        this.sleepMessageTimer = 2;
    }

    // Start placing an item
    startPlacingItem() {
        if (this.currentBuilding?.buildingType !== 'playerHome') return;
        if (this.playerInventory.length === 0) return;

        this.isPlacingItem = true;
        this.placingItemIndex = 0;
        this.placementCursor = { ...this.playerInteriorPos };
    }

    // Place the current item
    placeCurrentItem() {
        if (!this.isPlacingItem) return;

        const item = this.playerInventory[this.placingItemIndex];
        if (!item) return;

        // Add to home decorations
        this.homeDecorations.push({
            ...item,
            x: this.placementCursor.x,
            y: this.placementCursor.y
        });

        // Remove from inventory
        this.playerInventory.splice(this.placingItemIndex, 1);

        // Exit placement mode
        this.isPlacingItem = false;

        // Adjust index if needed
        if (this.placingItemIndex >= this.playerInventory.length) {
            this.placingItemIndex = Math.max(0, this.playerInventory.length - 1);
        }

        // Auto-save after placing furniture
        this.saveGame();
    }

    // Pick up a placed decoration
    pickUpDecoration() {
        if (this.currentBuilding?.buildingType !== 'playerHome') return;

        // Find decoration near player
        for (let i = 0; i < this.homeDecorations.length; i++) {
            const deco = this.homeDecorations[i];
            const dx = Math.abs(this.playerInteriorPos.x - deco.x);
            const dy = Math.abs(this.playerInteriorPos.y - deco.y);
            if (dx < 30 && dy < 30) {
                // Add back to inventory
                this.playerInventory.push({
                    id: deco.id,
                    name: deco.name,
                    price: deco.price,
                    emoji: deco.emoji,
                    slot: deco.slot,
                    description: deco.description,
                    instanceId: deco.instanceId
                });
                // Remove from decorations
                this.homeDecorations.splice(i, 1);
                // Auto-save after picking up
                this.saveGame();
                return true;
            }
        }
        return false;
    }

    exitBuilding() {
        this.state = GameState.PLAYING;
        this.currentBuilding = null;
        this.interiorNpcs = [];
        this.shopItems = [];
    }

    buySelectedItem() {
        if (!this.shopItems.length) return;

        const item = this.shopItems[this.selectedShopItem];
        if (this.playerCoins >= item.price) {
            this.playerCoins -= item.price;
            // Add to inventory (create a copy with unique instance id)
            const purchasedItem = { ...item, instanceId: Date.now() + Math.random() };
            this.playerInventory.push(purchasedItem);

            // Auto-equip if slot is empty
            if (item.slot && !this.equippedItems[item.slot]) {
                this.equippedItems[item.slot] = purchasedItem;
            }

            // Show purchase message
            this.purchaseMessage = `Bought ${item.name}!`;
            this.purchaseMessageTimer = 2; // 2 seconds

            // Auto-save after purchase
            this.saveGame();
        }
    }

    startDialogue(npc) {
        this.state = GameState.DIALOGUE;
        this.selectedDialogueChoice = 0; // Reset choice selection

        // Check for quest-based starting node
        let startNodeId = 'start';
        const startNode = npc.dialogue.start;

        if (startNode.questCheck) {
            const questState = this.activeQuests[startNode.questCheck];
            // Check for state-specific alternate nodes
            if (questState === 'active' && npc.dialogue['start_active']) {
                startNodeId = 'start_active';
            } else if (questState === 'delivered' && npc.dialogue['start_delivered']) {
                startNodeId = 'start_delivered';
            }
        }

        const node = npc.dialogue[startNodeId];
        this.currentDialogue = {
            npc: npc,
            name: npc.name,
            dialogueTree: npc.dialogue,
            currentNode: startNodeId,
            text: node.text,
            choices: node.choices || null
        };
    }

    advanceDialogue() {
        if (!this.currentDialogue) return;

        const node = this.currentDialogue.dialogueTree[this.currentDialogue.currentNode];

        // If there are choices, don't advance - wait for choice selection
        if (this.currentDialogue.choices) {
            return;
        }

        // Check if there's a next node
        if (node.next) {
            this.goToDialogueNode(node.next);
        } else {
            // End dialogue
            this.endDialogue();
        }
    }

    selectDialogueChoice(choiceIndex) {
        if (!this.currentDialogue || !this.currentDialogue.choices) return;

        const choices = this.currentDialogue.choices;
        if (choiceIndex < 0 || choiceIndex >= choices.length) return;

        const choice = choices[choiceIndex];
        if (choice.next) {
            this.goToDialogueNode(choice.next);
        } else {
            // Choice ends dialogue
            this.endDialogue();
        }
    }

    goToDialogueNode(nodeId) {
        let node = this.currentDialogue.dialogueTree[nodeId];
        if (!node) {
            this.endDialogue();
            return;
        }

        // Check for quest-based redirect (e.g., jobs -> jobs_active if quest is active)
        if (node.questCheck) {
            const questState = this.activeQuests[node.questCheck];
            const alternateNodeId = nodeId + '_' + questState;
            if (this.currentDialogue.dialogueTree[alternateNodeId]) {
                nodeId = alternateNodeId;
                node = this.currentDialogue.dialogueTree[nodeId];
            }
        }

        // Handle quest state changes
        let stateChanged = false;
        if (node.questStart) {
            this.activeQuests[node.questStart] = 'active';
            stateChanged = true;
        }
        if (node.questProgress) {
            this.activeQuests[node.questProgress] = 'delivered';
            stateChanged = true;
        }
        if (node.questComplete) {
            this.activeQuests[node.questComplete] = 'complete';
            stateChanged = true;
        }

        // Check for coin reward
        if (node.reward) {
            this.playerCoins += node.reward;
            this.rewardMessage = `+${node.reward} coins!`;
            this.rewardMessageTimer = 2.5;
            stateChanged = true;
        }

        // Auto-save if something important changed
        if (stateChanged) {
            this.saveGame();
        }

        // Check for mini-game trigger
        if (node.startMiniGame) {
            this.endDialogue();
            switch (node.startMiniGame) {
                case 'rps':
                    this.startRPS();
                    break;
                case 'rhythm':
                    this.startRhythm();
                    break;
                case 'fishing':
                    this.startFishing();
                    break;
                case 'treasure':
                    this.startTreasureHunt();
                    break;
            }
            return;
        }

        this.currentDialogue.currentNode = nodeId;
        this.currentDialogue.text = node.text;
        this.currentDialogue.choices = node.choices || null;
        this.selectedDialogueChoice = 0; // Reset selection for new choices
    }

    endDialogue() {
        this.currentDialogue = null;
        // Return to appropriate state
        if (this.currentBuilding) {
            this.state = GameState.INSIDE_BUILDING;
        } else {
            this.state = GameState.PLAYING;
        }
    }

    showNotification(message) {
        // Simple notification - could be enhanced later
        console.log('Notification:', message);
    }

    openInventory() {
        if (this.playerInventory.length === 0) {
            this.showNotification("Your bag is empty!");
            return;
        }
        this.state = GameState.INVENTORY;
        this.selectedInventoryItem = 0;
    }

    closeInventory() {
        this.state = GameState.PLAYING;
    }

    toggleEquipItem() {
        if (!this.playerInventory.length) return;

        const item = this.playerInventory[this.selectedInventoryItem];
        if (!item || !item.slot) return;

        // Check if this item is currently equipped
        const isEquipped = this.equippedItems[item.slot]?.instanceId === item.instanceId;

        if (isEquipped) {
            // Unequip
            this.equippedItems[item.slot] = null;
        } else {
            // Equip (replace current)
            this.equippedItems[item.slot] = item;
        }

        // Auto-save after equip change
        this.saveGame();
    }

    // Input handling
    handleKeyDown(e) {
        // Handle mini-game states
        if (this.state === GameState.MINIGAME_RPS) {
            switch (e.key.toLowerCase()) {
                case '1':
                case 'a':
                    this.handleRPSInput('rock');
                    e.preventDefault();
                    break;
                case '2':
                case 's':
                    this.handleRPSInput('paper');
                    e.preventDefault();
                    break;
                case '3':
                case 'd':
                    this.handleRPSInput('scissors');
                    e.preventDefault();
                    break;
                case 'escape':
                    this.state = GameState.INSIDE_BUILDING;
                    e.preventDefault();
                    break;
            }
            return;
        }

        if (this.state === GameState.MINIGAME_RHYTHM) {
            const key = e.key.toLowerCase();
            if (['a', 's', 'd', 'f'].includes(key)) {
                this.handleRhythmInput(key);
                e.preventDefault();
            } else if (key === ' ' || key === 'enter') {
                if (this.miniGame.rhythm.phase === 'ready') {
                    this.handleRhythmInput(key);
                    e.preventDefault();
                }
            } else if (key === 'escape') {
                this.state = GameState.INSIDE_BUILDING;
                e.preventDefault();
            }
            return;
        }

        if (this.state === GameState.MINIGAME_FISHING) {
            if (e.key === ' ' || e.key.toLowerCase() === 'e') {
                this.handleFishingInput();
                e.preventDefault();
            } else if (e.key.toLowerCase() === 'escape') {
                this.state = GameState.PLAYING;
                e.preventDefault();
            }
            return;
        }

        if (this.state === GameState.MINIGAME_TREASURE) {
            // Movement is handled normally, but ESC exits
            if (e.key.toLowerCase() === 'escape') {
                this.exitTreasureHunt();
                e.preventDefault();
                return;
            }
            // Allow movement keys to pass through
            switch (e.key.toLowerCase()) {
                case 'arrowup':
                case 'w':
                    this.keys.up = true;
                    e.preventDefault();
                    break;
                case 'arrowdown':
                case 's':
                    this.keys.down = true;
                    e.preventDefault();
                    break;
                case 'arrowleft':
                case 'a':
                    this.keys.left = true;
                    e.preventDefault();
                    break;
                case 'arrowright':
                case 'd':
                    this.keys.right = true;
                    e.preventDefault();
                    break;
            }
            return;
        }

        // Handle inventory state
        if (this.state === GameState.INVENTORY) {
            switch (e.key.toLowerCase()) {
                case 'arrowup':
                case 'w':
                    this.selectedInventoryItem = Math.max(0, this.selectedInventoryItem - 1);
                    e.preventDefault();
                    break;
                case 'arrowdown':
                case 's':
                    this.selectedInventoryItem = Math.min(this.playerInventory.length - 1, this.selectedInventoryItem + 1);
                    e.preventDefault();
                    break;
                case ' ':
                case 'e':
                case 'enter':
                    this.toggleEquipItem();
                    e.preventDefault();
                    break;
                case 'escape':
                case 'q':
                case 'i':
                    this.closeInventory();
                    e.preventDefault();
                    break;
            }
            return;
        }

        // Handle shopping state
        if (this.state === GameState.SHOPPING) {
            switch (e.key.toLowerCase()) {
                case 'arrowup':
                case 'w':
                    this.selectedShopItem = Math.max(0, this.selectedShopItem - 1);
                    e.preventDefault();
                    break;
                case 'arrowdown':
                case 's':
                    this.selectedShopItem = Math.min(this.shopItems.length - 1, this.selectedShopItem + 1);
                    e.preventDefault();
                    break;
                case ' ':
                case 'e':
                case 'enter':
                    this.buySelectedItem();
                    e.preventDefault();
                    break;
                case 'escape':
                case 'q':
                    this.exitBuilding();
                    e.preventDefault();
                    break;
            }
            return;
        }

        // Handle inside building state
        if (this.state === GameState.INSIDE_BUILDING) {
            // Placement mode controls
            if (this.isPlacingItem) {
                const roomWidth = this.viewWidth / 2;
                const roomHeight = this.viewHeight / 2;
                switch (e.key.toLowerCase()) {
                    case 'arrowup':
                    case 'w':
                        this.placementCursor.y = Math.max(70, this.placementCursor.y - 10);
                        e.preventDefault();
                        break;
                    case 'arrowdown':
                    case 's':
                        this.placementCursor.y = Math.min(roomHeight - 60, this.placementCursor.y + 10);
                        e.preventDefault();
                        break;
                    case 'arrowleft':
                    case 'a':
                        this.placementCursor.x = Math.max(30, this.placementCursor.x - 10);
                        e.preventDefault();
                        break;
                    case 'arrowright':
                    case 'd':
                        this.placementCursor.x = Math.min(roomWidth - 30, this.placementCursor.x + 10);
                        e.preventDefault();
                        break;
                    case 'tab':
                        // Cycle through items
                        if (this.playerInventory.length > 0) {
                            this.placingItemIndex = (this.placingItemIndex + 1) % this.playerInventory.length;
                        }
                        e.preventDefault();
                        break;
                    case ' ':
                    case 'e':
                    case 'enter':
                        this.placeCurrentItem();
                        e.preventDefault();
                        break;
                    case 'escape':
                    case 'p':
                        this.isPlacingItem = false;
                        e.preventDefault();
                        break;
                }
                return;
            }

            // Normal interior controls
            switch (e.key.toLowerCase()) {
                case 'arrowup':
                case 'w':
                    this.keys.up = true;
                    e.preventDefault();
                    break;
                case 'arrowdown':
                case 's':
                    this.keys.down = true;
                    e.preventDefault();
                    break;
                case 'arrowleft':
                case 'a':
                    this.keys.left = true;
                    e.preventDefault();
                    break;
                case 'arrowright':
                case 'd':
                    this.keys.right = true;
                    e.preventDefault();
                    break;
                case ' ':
                case 'e':
                    // Check for bed first
                    if (this.isNearBed()) {
                        this.goToSleep();
                    } else {
                        this.interact();
                    }
                    e.preventDefault();
                    break;
                case 'p':
                    // Start placement mode (only in player home)
                    if (this.currentBuilding?.buildingType === 'playerHome' && this.playerInventory.length > 0) {
                        this.startPlacingItem();
                    }
                    e.preventDefault();
                    break;
                case 'x':
                    // Pick up decoration
                    this.pickUpDecoration();
                    e.preventDefault();
                    break;
                case 'escape':
                case 'q':
                    this.exitBuilding();
                    e.preventDefault();
                    break;
            }
            return;
        }

        if (this.state !== GameState.PLAYING && this.state !== GameState.DIALOGUE) {
            return;
        }

        // Handle dialogue with choices
        if (this.state === GameState.DIALOGUE && this.currentDialogue?.choices) {
            const choices = this.currentDialogue.choices;
            const key = e.key.toLowerCase();

            // Number keys for direct selection
            const num = parseInt(e.key);
            if (num >= 1 && num <= choices.length) {
                this.selectDialogueChoice(num - 1);
                e.preventDefault();
                return;
            }

            // Arrow keys to navigate choices
            if (key === 'arrowup' || key === 'w') {
                this.selectedDialogueChoice = Math.max(0, this.selectedDialogueChoice - 1);
                e.preventDefault();
                return;
            }
            if (key === 'arrowdown' || key === 's') {
                this.selectedDialogueChoice = Math.min(choices.length - 1, this.selectedDialogueChoice + 1);
                e.preventDefault();
                return;
            }

            // Space/Enter/E to confirm selected choice
            if (key === ' ' || key === 'enter' || key === 'e') {
                this.selectDialogueChoice(this.selectedDialogueChoice);
                e.preventDefault();
                return;
            }

            return; // Don't process other keys during choice selection
        }

        switch (e.key.toLowerCase()) {
            case 'arrowup':
            case 'w':
                this.keys.up = true;
                e.preventDefault();
                break;
            case 'arrowdown':
            case 's':
                this.keys.down = true;
                e.preventDefault();
                break;
            case 'arrowleft':
            case 'a':
                this.keys.left = true;
                e.preventDefault();
                break;
            case 'arrowright':
            case 'd':
                this.keys.right = true;
                e.preventDefault();
                break;
            case ' ':
            case 'e':
                this.interact();
                e.preventDefault();
                break;
            case 'i':
                if (this.state === GameState.PLAYING) {
                    this.openInventory();
                    e.preventDefault();
                }
                break;
            case 'escape':
            case 'p':
                this.togglePause();
                e.preventDefault();
                break;
        }
    }

    handleKeyUp(e) {
        // Key up applies to both outside and inside building movement
        switch (e.key.toLowerCase()) {
            case 'arrowup':
            case 'w':
                this.keys.up = false;
                break;
            case 'arrowdown':
            case 's':
                this.keys.down = false;
                break;
            case 'arrowleft':
            case 'a':
                this.keys.left = false;
                break;
            case 'arrowright':
            case 'd':
                this.keys.right = false;
                break;
        }
    }

    setMobileInput(direction, pressed) {
        // Handle dialogue choice navigation
        if (pressed && this.state === GameState.DIALOGUE && this.currentDialogue?.choices) {
            const choices = this.currentDialogue.choices;
            if (direction === 'up') {
                this.selectedDialogueChoice = Math.max(0, this.selectedDialogueChoice - 1);
                return;
            }
            if (direction === 'down') {
                this.selectedDialogueChoice = Math.min(choices.length - 1, this.selectedDialogueChoice + 1);
                return;
            }
        }

        // Handle shop navigation
        if (pressed && this.state === GameState.SHOPPING) {
            if (direction === 'up') {
                this.selectedShopItem = Math.max(0, this.selectedShopItem - 1);
                return;
            }
            if (direction === 'down') {
                this.selectedShopItem = Math.min(this.shopItems.length - 1, this.selectedShopItem + 1);
                return;
            }
        }

        // Default: set movement keys
        if (this.keys.hasOwnProperty(direction)) {
            this.keys[direction] = pressed;
        }
    }

    handleTap(x, y) {
        // Route tap based on game state
        if (this.state === GameState.PLAYING) {
            this.handleWorldTap(x, y);
        } else if (this.state === GameState.DIALOGUE) {
            this.handleDialogueTap(x, y);
        } else if (this.state === GameState.SHOPPING) {
            this.handleShopTap(x, y);
        } else if (this.state === GameState.MINIGAME_RPS) {
            this.handleRPSTap(x, y);
        } else if (this.state === GameState.MINIGAME_RHYTHM) {
            this.handleRhythmTap(x, y);
        }
    }

    handleWorldTap(x, y) {
        // Tap-to-move disabled for now
        return;

        if (!this.player) return;

        // Convert screen coordinates to world coordinates
        const worldX = x + this.camera.x;
        const worldY = y + this.camera.y;

        // Set target position for player to move toward
        this.tapTarget = { x: worldX, y: worldY };
    }

    handleDialogueTap(x, y) {
        if (!this.currentDialogue?.choices) {
            // No choices - tap advances dialogue
            this.advanceDialogue();
            return;
        }

        // Calculate dialogue box layout (must match renderer)
        const choices = this.currentDialogue.choices;
        const boxX = 30;
        const boxWidth = this.viewWidth - 60;

        // Estimate text height (simplified - assume 2 lines max for tap purposes)
        const textHeight = 48;
        const baseHeight = 60 + textHeight;
        const choiceHeight = choices.length * 35 + 20;
        const boxHeight = baseHeight + choiceHeight;
        const boxY = this.viewHeight - boxHeight - 30;
        const choiceStartY = boxY + 50 + textHeight;

        // Check if tap is on a choice
        for (let i = 0; i < choices.length; i++) {
            const choiceY = choiceStartY + i * 35;
            if (x >= boxX + 25 && x <= boxX + boxWidth - 25 &&
                y >= choiceY - 5 && y <= choiceY + 25) {
                this.selectDialogueChoice(i);
                return;
            }
        }
    }

    handleShopTap(x, y) {
        // Shop items start at y=110, each item is 70px tall
        const startY = 110;
        const itemHeight = 70;

        for (let i = 0; i < this.shopItems.length; i++) {
            const itemY = startY + i * itemHeight;
            if (y >= itemY && y <= itemY + itemHeight) {
                if (this.selectedShopItem === i) {
                    // Double tap to buy
                    this.buySelectedItem();
                } else {
                    // First tap to select
                    this.selectedShopItem = i;
                }
                return;
            }
        }
    }

    handleRPSTap(x, y) {
        const rps = this.miniGame.rps;
        if (rps.phase !== 'choosing') return;

        const centerY = this.viewHeight / 2;
        const options = ['rock', 'paper', 'scissors'];

        for (let i = 0; i < 3; i++) {
            const optX = this.viewWidth / 2 + (i - 1) * 120;
            // Check if tap is within option box (90x100)
            if (x >= optX - 45 && x <= optX + 45 &&
                y >= centerY - 30 && y <= centerY + 70) {
                this.handleRPSInput(options[i]);
                return;
            }
        }
    }

    handleRhythmTap(x, y) {
        const rhythm = this.miniGame.rhythm;

        // Tap anywhere to start if ready
        if (rhythm.phase === 'ready') {
            rhythm.phase = 'playing';
            return;
        }

        if (rhythm.phase !== 'playing') return;

        // Check which lane was tapped (4 columns)
        const laneWidth = 80;
        const startX = this.viewWidth / 2 - (laneWidth * 2);
        const laneKeys = ['a', 's', 'd', 'f'];

        for (let i = 0; i < 4; i++) {
            const laneStart = startX + i * laneWidth;
            const laneEnd = laneStart + laneWidth;
            if (x >= laneStart && x <= laneEnd) {
                this.handleRhythmInput(laneKeys[i]);
                return;
            }
        }
    }

    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.pause();
        } else if (this.state === GameState.PAUSED) {
            this.resume();
        }
    }

    onResize(width, height) {
        // Update logical dimensions
        this.viewWidth = width || this.canvas.width;
        this.viewHeight = height || this.canvas.height;
        // Update renderer with new canvas size
        this.renderer.onResize(this.viewWidth, this.viewHeight);
        // Force a re-render if we're in a static state
        if (this.state !== GameState.PLAYING && this.state !== GameState.DIALOGUE) {
            this.render();
        }
    }

    // ============================================
    // MINI-GAMES
    // ============================================

    // --- ROCK PAPER SCISSORS ---
    startRPS() {
        this.miniGame.rps = {
            playerChoice: null,
            npcChoice: null,
            playerScore: 0,
            npcScore: 0,
            round: 1,
            phase: 'choosing',
            result: null,
            timer: 0
        };
        this.state = GameState.MINIGAME_RPS;
    }

    updateRPS(deltaTime) {
        const rps = this.miniGame.rps;

        if (rps.phase === 'reveal') {
            rps.timer += deltaTime;
            if (rps.timer > 1.5) {
                rps.timer = 0;
                // Check if game is over (best of 3)
                if (rps.playerScore >= 2 || rps.npcScore >= 2) {
                    rps.phase = 'gameover';
                } else {
                    rps.round++;
                    rps.phase = 'choosing';
                    rps.playerChoice = null;
                    rps.npcChoice = null;
                    rps.result = null;
                }
            }
        } else if (rps.phase === 'gameover') {
            rps.timer += deltaTime;
            if (rps.timer > 2) {
                // Give reward if player won
                if (rps.playerScore > rps.npcScore) {
                    this.playerCoins += 40;
                    this.rewardMessage = "You won 40 coins!";
                    this.rewardMessageTimer = 2;
                    this.saveGame();
                }
                this.state = GameState.INSIDE_BUILDING;
            }
        }
    }

    handleRPSInput(choice) {
        const rps = this.miniGame.rps;
        if (rps.phase !== 'choosing') return;

        rps.playerChoice = choice;
        rps.npcChoice = ['rock', 'paper', 'scissors'][Math.floor(Math.random() * 3)];

        // Determine winner
        if (rps.playerChoice === rps.npcChoice) {
            rps.result = 'tie';
        } else if (
            (rps.playerChoice === 'rock' && rps.npcChoice === 'scissors') ||
            (rps.playerChoice === 'paper' && rps.npcChoice === 'rock') ||
            (rps.playerChoice === 'scissors' && rps.npcChoice === 'paper')
        ) {
            rps.result = 'win';
            rps.playerScore++;
        } else {
            rps.result = 'lose';
            rps.npcScore++;
        }

        rps.phase = 'reveal';
        rps.timer = 0;
    }

    // --- RHYTHM COOKING ---
    startRhythm() {
        this.miniGame.rhythm = {
            notes: [],
            currentTime: 0,
            score: 0,
            combo: 0,
            maxCombo: 0,
            phase: 'ready',
            songLength: 10000,
            lastSpawn: 0,
            hitFeedback: null,
            hitFeedbackTimer: 0
        };
        this.state = GameState.MINIGAME_RHYTHM;
    }

    updateRhythm(deltaTime) {
        const rhythm = this.miniGame.rhythm;

        // Update hit feedback timer
        if (rhythm.hitFeedbackTimer > 0) {
            rhythm.hitFeedbackTimer -= deltaTime;
            if (rhythm.hitFeedbackTimer <= 0) {
                rhythm.hitFeedback = null;
            }
        }

        if (rhythm.phase === 'ready') {
            // Waiting for player to start
            return;
        }

        if (rhythm.phase === 'playing') {
            rhythm.currentTime += deltaTime * 1000;

            // Spawn notes at regular intervals
            const spawnInterval = 600; // ms between notes
            if (rhythm.currentTime - rhythm.lastSpawn > spawnInterval && rhythm.currentTime < rhythm.songLength - 1000) {
                const keys = ['a', 's', 'd', 'f'];
                rhythm.notes.push({
                    key: keys[Math.floor(Math.random() * keys.length)],
                    time: rhythm.currentTime + 2000, // 2 seconds to reach target
                    hit: false,
                    missed: false
                });
                rhythm.lastSpawn = rhythm.currentTime;
            }

            // Check for missed notes
            for (const note of rhythm.notes) {
                if (!note.hit && !note.missed && rhythm.currentTime > note.time + 200) {
                    note.missed = true;
                    rhythm.combo = 0;
                    rhythm.hitFeedback = 'Miss!';
                    rhythm.hitFeedbackTimer = 0.3;
                }
            }

            // Remove old notes
            rhythm.notes = rhythm.notes.filter(n => rhythm.currentTime < n.time + 500);

            // Check if song is over
            if (rhythm.currentTime >= rhythm.songLength && rhythm.notes.length === 0) {
                rhythm.phase = 'results';
            }
        }

        if (rhythm.phase === 'results') {
            rhythm.timer = (rhythm.timer || 0) + deltaTime;
            if (rhythm.timer > 3) {
                // Calculate reward based on score
                const reward = Math.floor(rhythm.score / 10) * 5 + 20;
                this.playerCoins += reward;
                this.rewardMessage = `Cooking complete! +${reward} coins!`;
                this.rewardMessageTimer = 2;
                this.saveGame();
                this.state = GameState.INSIDE_BUILDING;
            }
        }
    }

    handleRhythmInput(key) {
        const rhythm = this.miniGame.rhythm;

        if (rhythm.phase === 'ready') {
            rhythm.phase = 'playing';
            return;
        }

        if (rhythm.phase !== 'playing') return;

        // Check if key matches any note in the hit window
        const hitWindow = 150; // ms tolerance
        for (const note of rhythm.notes) {
            if (note.hit || note.missed) continue;
            if (note.key === key) {
                const diff = Math.abs(rhythm.currentTime - note.time);
                if (diff < hitWindow) {
                    note.hit = true;
                    rhythm.combo++;
                    if (rhythm.combo > rhythm.maxCombo) {
                        rhythm.maxCombo = rhythm.combo;
                    }

                    // Score based on timing
                    if (diff < 50) {
                        rhythm.score += 100 + (rhythm.combo * 10);
                        rhythm.hitFeedback = 'Perfect!';
                    } else if (diff < 100) {
                        rhythm.score += 50 + (rhythm.combo * 5);
                        rhythm.hitFeedback = 'Good!';
                    } else {
                        rhythm.score += 25;
                        rhythm.hitFeedback = 'OK';
                    }
                    rhythm.hitFeedbackTimer = 0.3;
                    return;
                }
            }
        }
    }

    // --- FISHING ---
    startFishing() {
        this.miniGame.fishing = {
            phase: 'casting',
            timer: 0,
            biteTime: 2 + Math.random() * 3, // 2-5 seconds wait
            reelProgress: 0,
            fishType: null,
            catchWindow: 1.5
        };
        this.state = GameState.MINIGAME_FISHING;
    }

    updateFishing(deltaTime) {
        const fish = this.miniGame.fishing;

        if (fish.phase === 'casting') {
            fish.timer += deltaTime;
            if (fish.timer > 0.5) {
                fish.phase = 'waiting';
                fish.timer = 0;
            }
        }

        if (fish.phase === 'waiting') {
            fish.timer += deltaTime;
            if (fish.timer >= fish.biteTime) {
                fish.phase = 'biting';
                fish.timer = 0;
                // Determine fish type
                const rand = Math.random();
                if (rand < 0.5) {
                    fish.fishType = { name: 'Small Carp', emoji: '🐟', value: 15 };
                } else if (rand < 0.8) {
                    fish.fishType = { name: 'Koi Fish', emoji: '🐠', value: 30 };
                } else if (rand < 0.95) {
                    fish.fishType = { name: 'Golden Fish', emoji: '🐡', value: 50 };
                } else {
                    fish.fishType = { name: 'Legendary Dumpling Fish', emoji: '🥟', value: 100 };
                }
            }
        }

        if (fish.phase === 'biting') {
            fish.timer += deltaTime;
            if (fish.timer > fish.catchWindow) {
                fish.phase = 'escaped';
                fish.timer = 0;
            }
        }

        if (fish.phase === 'reeling') {
            fish.timer += deltaTime;
            fish.reelProgress -= deltaTime * 0.3; // Slowly loses progress
            if (fish.reelProgress <= 0) fish.reelProgress = 0;
            if (fish.reelProgress >= 1) {
                fish.phase = 'caught';
                fish.timer = 0;
            }
        }

        if (fish.phase === 'caught') {
            fish.timer += deltaTime;
            if (fish.timer > 2) {
                this.playerCoins += fish.fishType.value;
                this.rewardMessage = `Caught ${fish.fishType.name}! +${fish.fishType.value} coins!`;
                this.rewardMessageTimer = 2;
                this.saveGame();
                this.state = GameState.PLAYING;
            }
        }

        if (fish.phase === 'escaped') {
            fish.timer += deltaTime;
            if (fish.timer > 1.5) {
                this.state = GameState.PLAYING;
            }
        }
    }

    handleFishingInput() {
        const fish = this.miniGame.fishing;

        if (fish.phase === 'biting') {
            fish.phase = 'reeling';
            fish.timer = 0;
            fish.reelProgress = 0.3;
        } else if (fish.phase === 'reeling') {
            fish.reelProgress += 0.15;
        } else if (fish.phase === 'waiting') {
            // Too early! Fish scared away
            fish.phase = 'escaped';
            fish.timer = 0;
        }
    }

    // --- TREASURE HUNT ---
    startTreasureHunt() {
        // Pick random location in world
        const margin = 100;
        this.miniGame.treasure = {
            active: true,
            targetX: margin + Math.random() * (this.world.width - margin * 2),
            targetY: margin + Math.random() * (this.world.height - margin * 2),
            hintText: '',
            prize: 50 + Math.floor(Math.random() * 50), // 50-100 coins
            found: false
        };
        this.state = GameState.MINIGAME_TREASURE;
    }

    updateTreasureHunt(deltaTime) {
        const treasure = this.miniGame.treasure;
        if (!treasure.active) return;

        // Update celebration timer if found
        if (treasure.found) {
            if (treasure.celebrationTimer > 0) {
                treasure.celebrationTimer -= deltaTime;
            }
            return;
        }

        // Calculate distance to treasure
        const dx = this.player.x - treasure.targetX;
        const dy = this.player.y - treasure.targetY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Update hint based on distance
        if (distance < 30) {
            treasure.hintText = "🔥 YOU FOUND IT! 🔥";
            treasure.found = true;
            treasure.celebrationTimer = 2; // 2 seconds of celebration
            this.playerCoins += treasure.prize;
            this.rewardMessage = `Found the treasure! +${treasure.prize} coins!`;
            this.rewardMessageTimer = 2;
            // Auto-save after finding treasure
            this.saveGame();
            // Return to playing after celebration
            setTimeout(() => {
                this.miniGame.treasure.active = false;
                this.state = GameState.PLAYING;
            }, 2000);
        } else if (distance < 80) {
            treasure.hintText = "🔥 BURNING HOT! 🔥";
        } else if (distance < 150) {
            treasure.hintText = "🌡️ Very Hot!";
        } else if (distance < 250) {
            treasure.hintText = "☀️ Warm~";
        } else if (distance < 400) {
            treasure.hintText = "😐 Lukewarm";
        } else if (distance < 550) {
            treasure.hintText = "❄️ Cold...";
        } else {
            treasure.hintText = "🥶 Freezing Cold!";
        }
    }

    exitTreasureHunt() {
        this.miniGame.treasure.active = false;
        this.state = GameState.PLAYING;
    }
}
