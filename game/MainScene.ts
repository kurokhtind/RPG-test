
import Phaser from 'phaser';
import { MAP_DIM, TILE_SIZE, ENEMY_TYPES, ITEMS, TRAPS, INTERACTABLES, DECORATION_ICONS, NPC_DATA } from '../constants';
import { FullGameState, Item, Quest } from '../types';
import { gameEvents, gameActions, joystickState } from '../utils/gameEvents';

interface Projectile {
    visual: Phaser.GameObjects.Text;
    tx: number;
    ty: number;
    damage: number;
    ownerType: 'player' | 'enemy';
}

interface Chest {
    visual: Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;
    gx: number;
    gy: number;
    opened: boolean;
    item?: Item;
    gold?: number;
}

interface Room {
    x: number; y: number; w: number; h: number; cx: number; cy: number;
}

interface SavedEnemy {
    typeId: string;
    gx: number;
    gy: number;
    hp: number;
    maxHp: number;
    active: boolean;
}

const ANIM_STATES = ['idle', 'walk', 'attack', 'hit', 'death'];

// CONFIG
const FRAME_DIM = 128; // Standard size for generated textures and spritesheets
const VISUAL_SIZE = 64; // Visual size in game (slightly larger than 48px tile for effect)

export class MainScene extends Phaser.Scene {
    private map: number[][] = [];
    private visited: boolean[][] = [];
    private fog: Phaser.GameObjects.Rectangle[][] = [];
    private mapTiles: Phaser.GameObjects.Image[][] = [];
    
    private player!: Phaser.GameObjects.Sprite & { gx: number, gy: number };
    
    private enemies: any[] = [];
    private objects: any[] = []; 
    private mapProps: any[] = [];
    private decorations: any[] = [];
    private chests: Chest[] = [];
    private activeProjectiles: Projectile[] = [];
    
    private nextMoveTime = 0;
    private lastEmitTime = 0;
    private currentMerchantStock: Item[] = [];
    private currentNpc: any = null;
    private turnCounter = 0;
    private rooms: Room[] = [];
    private turnTimer: any = null;
    
    declare cameras: Phaser.Cameras.Scene2D.CameraManager;
    declare add: Phaser.GameObjects.GameObjectFactory;
    declare children: Phaser.GameObjects.DisplayList;
    declare tweens: Phaser.Tweens.TweenManager;
    declare scene: Phaser.Scenes.ScenePlugin;
    declare input: Phaser.Input.InputPlugin;
    declare sys: Phaser.Scenes.Systems;
    declare make: Phaser.GameObjects.GameObjectCreator;
    declare time: Phaser.Time.Clock;
    declare textures: Phaser.Textures.TextureManager;
    declare anims: Phaser.Animations.AnimationManager;
    declare load: Phaser.Loader.LoaderPlugin;
    
    private gameState!: FullGameState;

    constructor() {
        super('MainScene');
        Object.assign(gameActions, {
            equip: this.equipItem.bind(this),
            unequip: this.unequipItem.bind(this),
            use: this.useConsumable.bind(this),
            wait: this.waitTurn.bind(this),
            save: this.saveGame.bind(this),
            load: this.loadGame.bind(this),
            levelUpBonus: this.chooseLevelUpBonus.bind(this),
            useSkill: this.useSkill.bind(this),
            buyItem: this.buyItem.bind(this),
            sellItem: this.sellItem.bind(this),
            interact: this.interact.bind(this),
            acceptQuest: this.acceptQuest.bind(this),
            completeQuest: this.completeQuest.bind(this),
            restart: this.restartGame.bind(this)
        });
    }

    private getInitialGameState(): FullGameState {
        return {
            level: 1, exp: 0, nextLevelExp: 100, gold: 0, floor: 1,
            hp: 100, maxHp: 100, mp: 50, maxMp: 50, atk: 7, def: 0, 
            equipment: { weapon: null, armor: null, helmet: null, relic: null },
            inventory: { items: [], consumables: [] },
            skills: [
                { id: 'fireball', name: 'Огненный шар', icon: '🔥', description: 'Урон и поджог (DoT)', mpCost: 8, cooldownMax: 3, cooldown: 0, effect: 'burn', levelReq: 1 },
                { id: 'heal', name: 'Исцеление', icon: '✨', description: '+30 HP', mpCost: 15, cooldownMax: 5, cooldown: 0, effect: 'heal', levelReq: 2 },
                { id: 'freeze', name: 'Заморозка', icon: '❄️', description: 'Оглушение', mpCost: 12, cooldownMax: 4, cooldown: 0, effect: 'freeze', levelReq: 4 },
                { id: 'thunder', name: 'Гром', icon: '⚡', description: 'Урон всем', mpCost: 20, cooldownMax: 8, cooldown: 0, effect: 'global_dmg', levelReq: 6 }
            ],
            bonuses: { hp: 0, atk: 0, def: 0 },
            bestiary: {},
            playerPos: { x: 1, y: 1 },
            map: [],
            visited: [],
            entities: [],
            quests: [],
            isHidden: false
        };
    }

    preload() {
        this.load.setPath('/assets/');

        // --- LOAD SINGLE IMAGES (Base) ---
        // Allows user to just drop 'player.png' or 'enemy_goblin.png'
        this.load.image('player_base', 'player.png');
        ENEMY_TYPES.forEach(type => {
            this.load.image(`enemy_${type.id}_base`, `enemy_${type.id}.png`);
        });

        // --- LOAD SPRITESHEETS (If exist) ---
        ['idle', 'walk', 'attack', 'hit'].forEach(state => {
            this.load.spritesheet(`player_${state}`, `player_${state}.png`, { frameWidth: FRAME_DIM, frameHeight: FRAME_DIM });
        });
        
        ENEMY_TYPES.forEach(type => {
            ANIM_STATES.forEach(state => {
                this.load.spritesheet(`enemy_${type.id}_${state}`, `enemy_${type.id}_${state}.png`, { frameWidth: FRAME_DIM, frameHeight: FRAME_DIM });
            });
        });

        // Environment
        this.load.image('tex_floor_custom', 'floor.png');
        this.load.image('tex_wall_custom', 'wall.png');
        this.load.image('tex_door_custom', 'door.png');
        this.load.image('tex_chest_custom', 'chest.png');
        this.load.image('tex_chest_open_custom', 'chest_open.png');
    }

    create() {
        if (this.turnTimer) clearTimeout(this.turnTimer);
        this.gameState = this.getInitialGameState();
        
        // Fix for "Incomplete Attachment": Use Canvas generation instead of WebGL Graphics
        this.generateGameTextures(); 
        
        this.createAnimations();
        this.input.on('pointerdown', this.handleInput, this);
        this.generateLevel();
        this.emitState(true); 
        this.cameras.main.setBackgroundColor('#050505');
        this.cameras.main.fadeIn(1000, 0, 0, 0);
    }

    private generateGameTextures() {
        // SAFE MODE: Use standard HTML5 Canvas to generate textures.
        // This avoids any WebGL Framebuffer operations ("Incomplete Attachment" errors)
        const createTexture = (key: string, width: number, height: number, drawFn: (ctx: CanvasRenderingContext2D) => void) => {
            if (this.textures.exists(key)) return;
            
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                drawFn(ctx);
                this.textures.addCanvas(key, canvas);
            }
        };

        const scale = FRAME_DIM / 128;

        // 1. Procedural Player
        createTexture('proc_player', FRAME_DIM, FRAME_DIM, (ctx) => {
            ctx.fillStyle = '#7C4DFF';
            ctx.fillRect(32 * scale, 40 * scale, 64 * scale, 80 * scale);
            ctx.fillStyle = '#FFCC80';
            ctx.beginPath();
            ctx.arc(64 * scale, 32 * scale, 24 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(36 * scale, 12 * scale, 56 * scale, 8 * scale);
            ctx.font = 'bold 20px monospace';
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'center';
            ctx.fillText('HERO', 64 * scale, 120 * scale);
        });

        // 2. Procedural Enemies
        ENEMY_TYPES.forEach(type => {
            createTexture(`proc_enemy_${type.id}`, FRAME_DIM, FRAME_DIM, (ctx) => {
                ctx.fillStyle = type.color;
                ctx.fillRect(20 * scale, 20 * scale, 88 * scale, 88 * scale);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 4;
                ctx.strokeRect(20 * scale, 20 * scale, 88 * scale, 88 * scale);
                ctx.font = '60px serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(type.icon, 64 * scale, 64 * scale);
            });
        });

        // 3. Environment Tiles
        createTexture('tex_floor', TILE_SIZE, TILE_SIZE, (ctx) => {
            ctx.fillStyle = '#222222'; ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
            ctx.strokeStyle = '#333333'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, TILE_SIZE, TILE_SIZE);
        });

        createTexture('tex_wall', TILE_SIZE, TILE_SIZE, (ctx) => {
            const s = TILE_SIZE / 64;
            ctx.scale(s, s);
            ctx.fillStyle = '#111111'; ctx.fillRect(0, 0, 64, 64);
            ctx.fillStyle = '#222222'; ctx.fillRect(4, 4, 26, 12); ctx.fillRect(34, 4, 26, 12);
        });

        createTexture('tex_door', TILE_SIZE, TILE_SIZE, (ctx) => {
            const s = TILE_SIZE / 64;
            ctx.scale(s, s);
            ctx.fillStyle = '#8D6E63'; ctx.fillRect(8, 8, 48, 48);
        });
        
        createTexture('tex_door_locked', TILE_SIZE, TILE_SIZE, (ctx) => {
            const s = TILE_SIZE / 64;
            ctx.scale(s, s);
            ctx.fillStyle = '#B71C1C'; ctx.fillRect(8, 8, 48, 48);
            ctx.strokeStyle = '#FFD700'; ctx.lineWidth = 4; ctx.strokeRect(12, 12, 40, 40);
        });
    }

    private createAnimations() {
        const FPS = 8;
        const createPlayerAnim = (state: string, repeat: number, frameRate: number = FPS) => {
            const textureKey = `player_${state}`;
            const baseKey = 'player_base';
            const animKey = `player-${state}`;
            
            if (this.textures.exists(textureKey)) {
                this.anims.create({
                    key: animKey, frames: this.anims.generateFrameNumbers(textureKey, { start: 0, end: -1 }),
                    frameRate: frameRate, repeat: repeat
                });
            } else {
                 const key = this.textures.exists(baseKey) ? baseKey : 'proc_player';
                 this.anims.create({ key: animKey, frames: [{ key: key }], frameRate: 1, repeat: repeat });
            }
        };

        createPlayerAnim('idle', -1);
        createPlayerAnim('walk', -1);
        createPlayerAnim('attack', 0);
        createPlayerAnim('hit', 0);

        ENEMY_TYPES.forEach(type => {
            ANIM_STATES.forEach(state => {
                const textureKey = `enemy_${type.id}_${state}`;
                const baseKey = `enemy_${type.id}_base`;
                const animKey = `enemy-${type.id}-${state}`;
                const repeat = (state === 'idle' || state === 'walk') ? -1 : 0;

                if (this.textures.exists(textureKey)) {
                     this.anims.create({
                        key: animKey, frames: this.anims.generateFrameNumbers(textureKey, { start: 0, end: -1 }),
                        frameRate: FPS, repeat: repeat
                    });
                } else {
                     const key = this.textures.exists(baseKey) ? baseKey : `proc_enemy_${type.id}`;
                     this.anims.create({ key: animKey, frames: [{ key: key }], frameRate: 1, repeat: repeat });
                }
            });
        });
    }

    private handleInput(pointer: Phaser.Input.Pointer) {
        if (!this.player) return;
        const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const gx = Math.floor(worldPoint.x / TILE_SIZE);
        const gy = Math.floor(worldPoint.y / TILE_SIZE);

        if (gx < 0 || gx >= MAP_DIM || gy < 0 || gy >= MAP_DIM) return;
        if (!this.visited[gy][gx]) return;

        const enemy = this.enemies.find(e => e.gx === gx && e.gy === gy && e.active);
        if (enemy) {
            gameEvents.emit('INSPECT_ENTITY', {
                name: enemy.type.name, icon: enemy.type.icon, description: enemy.type.description,
                type: 'enemy', stats: { hp: enemy.hp, maxHp: enemy.maxHp, atk: enemy.type.baseAtk },
                tags: [enemy.type.isRanged ? 'Дальний бой' : 'Ближний бой', enemy.type.fast ? 'Быстрый' : null, enemy.type.tank ? 'Танк' : null].filter(Boolean)
            });
            return;
        }
        
        const chest = this.chests.find(c => c.gx === gx && c.gy === gy);
        if (chest) {
             gameEvents.emit('INSPECT_ENTITY', {
                name: chest.opened ? 'Пустой сундук' : 'Сундук с сокровищами',
                icon: chest.opened ? '箱' : '🎁',
                description: chest.opened ? 'Здесь больше ничего нет.' : 'Может содержать золото или предметы.',
                type: 'object', tags: ['Лут']
            });
            return;
        }

        const trap = this.mapProps.find(p => p.gx === gx && p.gy === gy);
        if (trap) {
            const trapData = TRAPS.find(t => t.id === trap.type);
            if (trapData) {
                gameEvents.emit('INSPECT_ENTITY', {
                    name: trapData.name, icon: trapData.icon, description: trapData.description,
                    type: 'object', tags: ['Ловушка', 'Опасно']
                });
                return;
            }
        }

        const decor = this.decorations.find(d => d.gx === gx && d.gy === gy);
        if (decor) {
             gameEvents.emit('INSPECT_ENTITY', {
                name: 'Древние руины', icon: decor.text, description: 'Остатки былого величия этого подземелья.',
                type: 'object', tags: ['Декор']
            });
            return;
        }
        
        const obj = this.objects.find(o => o.gx === gx && o.gy === gy);
        if (obj) {
             let name = obj.name;
             let desc = 'Местный житель.';
             if (obj.type === 'merchant') desc = 'Продает снаряжение и припасы.';
             if (obj.type === 'altar') { name = 'Алтарь'; desc = 'Древний магический камень, источающий энергию.'; }
             
             gameEvents.emit('INSPECT_ENTITY', {
                name: name, icon: obj.type === 'merchant' ? '🏪' : (obj.type === 'altar' ? '⛩️' : '🧙‍♂️'),
                description: desc,
                type: 'npc', tags: ['Взаимодействие']
            });
            return;
        }
    }

    update(time: number, delta: number) {
        if (!this.player || !this.sys.isActive()) return;

        // Smart idle logic
        if (!this.player.anims.isPlaying) {
             this.player.play('player-idle', true);
        }

        if (joystickState.active && joystickState.dir && time > this.nextMoveTime) {
            let dx = joystickState.dir === 'left' ? -1 : joystickState.dir === 'right' ? 1 : 0;
            let dy = joystickState.dir === 'up' ? -1 : joystickState.dir === 'down' ? 1 : 0;
            if (dx !== 0 || dy !== 0) {
                this.action(this.player.gx + dx, this.player.gy + dy);
                this.nextMoveTime = time + 120; // Smoother flow
            }
        }
        
        this.player.setAlpha(this.gameState.isHidden ? 0.4 : 1);

        this.enemies.forEach(e => {
            if (!e.active) return;
            
            // Smart idle for enemies
            if (!e.anims.isPlaying) {
                e.play(`enemy-${e.type.id}-idle`, true);
            }

            if (e.hpText) {
                e.hpText.setPosition(e.x, e.y - 40); 
                e.hpText.setText(e.hp.toString());
                e.hpText.setVisible(this.visited[e.gy] && this.visited[e.gy][e.gx]);
            }
            if (e.statusText) {
                const icon = e.frozen > 0 ? '❄️' : e.burn > 0 ? '🔥' : '';
                e.statusText.setPosition(e.x + 24, e.y - 30);
                e.statusText.setText(icon);
                e.statusText.setVisible(!!icon);
            }
        });

        for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
            const p = this.activeProjectiles[i];
            const speed = 0.4 * delta;
            const dx = (p.tx * TILE_SIZE + TILE_SIZE/2) - p.visual.x;
            const dy = (p.ty * TILE_SIZE + TILE_SIZE/2) - p.visual.y;
            const dist = Math.sqrt(dx*dx + dy*dy);

            if (dist < 10) {
                if (p.ownerType === 'enemy' && p.tx === this.player.gx && p.ty === this.player.gy) {
                    this.applyDamageToPlayer(p.damage);
                }
                p.visual.destroy();
                this.activeProjectiles.splice(i, 1);
            } else {
                p.visual.x += (dx / dist) * speed;
                p.visual.y += (dy / dist) * speed;
            }
        }
    }

    private action(x: number, y: number) {
        if (x < 0 || y < 0 || x >= MAP_DIM || y >= MAP_DIM) return;

        // Flip player based on direction
        if (x < this.player.gx) this.player.setFlipX(true);
        if (x > this.player.gx) this.player.setFlipX(false);

        const targetEnemy = this.enemies.find(e => e.gx === x && e.gy === y && e.active);
        if (targetEnemy) {
            this.combat(this.player, targetEnemy);
            this.endTurn();
            return;
        }

        const chest = this.chests.find(c => c.gx === x && c.gy === y);
        if (chest) {
            if (!chest.opened) {
                this.openChest(chest);
                this.endTurn();
                return;
            }
        }

        const prop = this.mapProps.find(p => p.gx === x && p.gy === y);
        if (prop) {
            if (prop.type === 'barrel') {
                this.explodeBarrel(prop);
                this.endTurn();
                return;
            }
        }

        const tile = this.map[y][x];

        if (tile === 2) {
            this.map[y][x] = 3; 
            if(this.mapTiles[y][x]) {
                this.mapTiles[y][x].setTexture(this.getTextureKey(3));
                this.mapTiles[y][x].setDisplaySize(TILE_SIZE, TILE_SIZE);
            }
            this.log('Вы открыли дверь.');
            this.endTurn();
            return;
        }

        if (tile === 4) {
            const hasKeyIndex = this.gameState.inventory.consumables.findIndex(i => i.id === 'key');
            if (hasKeyIndex >= 0) {
                this.gameState.inventory.consumables.splice(hasKeyIndex, 1);
                this.map[y][x] = 3;
                if(this.mapTiles[y][x]) {
                    this.mapTiles[y][x].setTexture(this.getTextureKey(3));
                    this.mapTiles[y][x].setDisplaySize(TILE_SIZE, TILE_SIZE);
                }
                this.log('Дверь отперта!');
                gameEvents.emit('TOAST', { msg: 'Использован Золотой Ключ', type: 'success' });
                this.emitState(true);
                this.endTurn();
            } else {
                this.log('Дверь заперта.');
                gameEvents.emit('TOAST', { msg: 'Нужен Золотой Ключ!', type: 'error' });
                this.cameras.main.shake(50, 0.005);
            }
            return;
        }

        if (tile === 0) return;

        this.player.gx = x;
        this.player.gy = y;
        
        // Play Walk Animation
        this.player.play('player-walk');
        
        this.tweens.add({
            targets: this.player,
            x: x * TILE_SIZE + TILE_SIZE/2,
            y: y * TILE_SIZE + TILE_SIZE/2,
            duration: 120, // Faster tween
            ease: 'Linear', // Linear for continuous feel
            onComplete: () => {
                if(this.player && this.player.anims) {
                    this.player.play('player-idle', true);
                }
            }
        });

        this.checkTraps();
        this.checkStealth();
        this.updateFog();
        this.checkInteractions();
        this.endTurn();
    }

    private openChest(chest: Chest) {
        chest.opened = true;
        
        if (chest.visual instanceof Phaser.GameObjects.Sprite) {
             const key = this.textures.exists('tex_chest_open_custom') ? 'tex_chest_open_custom' : null;
             if (key) {
                 chest.visual.setTexture(key);
                 chest.visual.setDisplaySize(VISUAL_SIZE, VISUAL_SIZE); // RESCALE
             } else chest.visual.setVisible(false);
        } else {
            (chest.visual as Phaser.GameObjects.Text).setText('🪫');
        }
        
        if (chest.gold) {
            this.gameState.gold += chest.gold;
            this.log(`Найдено ${chest.gold} золота!`, 'gold');
            gameEvents.emit('TOAST', { msg: `+${chest.gold} золота`, type: 'gold' });
        }
        if (chest.item) {
            const added = this.addItemToInventory(chest.item);
            if (added) {
                this.log(`Найден предмет: ${chest.item.name}`, 'epic');
                gameEvents.emit('TOAST', { msg: `Найден: ${chest.item.name}`, type: 'epic' });
            }
            else this.log('Рюкзак полон!');
        }
    }

    private addItemToInventory(item: Item): boolean {
        if (item.type === 'consumable') {
            this.gameState.inventory.consumables.push(item);
        } else {
            this.gameState.inventory.items.push(item);
        }
        this.emitState(true);
        return true;
    }

    private checkTraps() {
        const trap = this.mapProps.find(p => p.gx === this.player.gx && p.gy === this.player.gy && (p.type === 'spikes' || p.type === 'web'));
        if (trap) {
            if (trap.type === 'spikes') {
                this.applyDamageToPlayer(15);
                this.log('Вы наступили на шипы!', 'dmg');
            } else if (trap.type === 'web') {
                this.log('Вы запутались в паутине!', 'info');
                gameEvents.emit('TOAST', { msg: 'Паутина!', type: 'error' });
            }
        }
    }

    private checkStealth() {
        const bush = this.mapProps.find(p => p.gx === this.player.gx && p.gy === this.player.gy && p.type === 'bush');
        const wasHidden = this.gameState.isHidden;
        this.gameState.isHidden = !!bush;
        if (this.gameState.isHidden && !wasHidden) {
            gameEvents.emit('TOAST', { msg: 'Скрытность активна', type: 'rare' });
        }
    }

    private explodeBarrel(barrel: any) {
        this.log('ВЗРЫВ БОЧКИ!', 'epic');
        gameEvents.emit('TOAST', { msg: 'БУМ!', type: 'dmg' });
        this.cameras.main.shake(200, 0.02);
        const range = 1.5;
        this.enemies.forEach(e => {
            if (Phaser.Math.Distance.Between(e.gx, e.gy, barrel.gx, barrel.gy) <= range) {
                e.hp -= 30;
                this.addFloatingText(e.x, e.y, '-30', '#FF4500');
                if (e.hp <= 0) this.killEnemy(e);
            }
        });
        if (Phaser.Math.Distance.Between(this.player.gx, this.player.gy, barrel.gx, barrel.gy) <= range) {
             this.applyDamageToPlayer(10);
        }
        barrel.destroy();
        this.mapProps = this.mapProps.filter(p => p !== barrel);
    }

    private endTurn() {
        this.turnCounter++;
        this.updateCooldowns();
        
        if (this.gameState.mp < this.gameState.maxMp) {
            this.gameState.mp = Math.min(this.gameState.maxMp, this.gameState.mp + 1);
        }
        
        this.enemies.forEach(enemy => {
            if (!enemy.active) return;
            if (enemy.frozen > 0) { enemy.frozen--; return; }
            if (enemy.burn > 0) {
                enemy.hp -= 5;
                enemy.burn--;
                this.addFloatingText(enemy.x, enemy.y, '-5', '#FFA500');
                if (enemy.hp <= 0) { this.killEnemy(enemy); return; }
            }
            const dist = Phaser.Math.Distance.Between(enemy.gx, enemy.gy, this.player.gx, this.player.gy);
            if (this.gameState.isHidden && dist > 1.5) return;
            const visible = this.hasLineOfSight(enemy.gx, enemy.gy, this.player.gx, this.player.gy);
            if (visible && dist <= 8) {
                if (enemy.type.isRanged && dist > 1.5 && dist < 6) {
                    this.fireProjectile(enemy, this.player.gx, this.player.gy);
                } else if (dist <= 1.5) {
                    this.combat(enemy, this.player);
                } else {
                    this.moveEnemy(enemy);
                }
            }
        });

        this.emitState();
    }

    private fireProjectile(shooter: any, targetX: number, targetY: number) {
        const visual = this.add.text(shooter.x, shooter.y, shooter.type.projectile || '💀', { fontSize: '20px' }).setOrigin(0.5);
        this.activeProjectiles.push({ visual, tx: targetX, ty: targetY, damage: shooter.type.baseAtk, ownerType: 'enemy' });
    }

    private moveEnemy(enemy: any) {
        let dx = Math.sign(this.player.gx - enemy.gx);
        let dy = Math.sign(this.player.gy - enemy.gy);
        if (enemy.type.coward && enemy.hp < enemy.maxHp / 3) { dx = -dx; dy = -dy; }
        
        let tx = enemy.gx + dx;
        let ty = enemy.gy + dy;
        
        // Flip sprite direction
        if (tx < enemy.gx) enemy.setFlipX(true);
        else if (tx > enemy.gx) enemy.setFlipX(false);

        if (this.isBlocked(tx, ty)) {
            if (!this.isBlocked(enemy.gx + dx, enemy.gy)) { tx = enemy.gx + dx; ty = enemy.gy; }
            else if (!this.isBlocked(enemy.gx, enemy.gy + dy)) { tx = enemy.gx; ty = enemy.gy + dy; }
            else return;
        }
        enemy.gx = tx;
        enemy.gy = ty;
        
        enemy.play(`enemy-${enemy.type.id}-walk`, true);

        this.tweens.add({ 
            targets: enemy, 
            x: tx * TILE_SIZE + TILE_SIZE/2, 
            y: ty * TILE_SIZE + TILE_SIZE/2, 
            duration: 120, 
            onComplete: () => {
                 if(enemy && enemy.active && enemy.anims) {
                     enemy.play(`enemy-${enemy.type.id}-idle`, true);
                 }
            }
        });
    }

    private isBlocked(x: number, y: number): boolean {
        if (this.map[y][x] === 0 || this.map[y][x] === 4) return true;
        if (this.enemies.some(e => e.gx === x && e.gy === y && e.active)) return true;
        if (this.mapProps.some(p => p.gx === x && p.gy === y && p.type === 'barrel')) return true;
        if (this.chests.some(c => c.gx === x && c.gy === y && !c.opened)) return true;
        if (x === this.player.gx && y === this.player.gy) return true;
        return false;
    }

    private applyDamageToPlayer(amount: number) {
        let dodgeChance = 5 + (this.gameState.equipment.relic?.effect === 'dodge' ? (this.gameState.equipment.relic.effectValue || 0) : 0);
        if (Math.random() * 100 < dodgeChance) {
            this.addFloatingText(this.player.x, this.player.y, 'DODGE', '#00BFFF');
            return;
        }
        
        this.player.play('player-hit').chain('player-idle');

        const damage = Math.max(1, amount - this.gameState.def);
        this.gameState.hp -= damage;
        this.log(`Получено ${damage} урона!`, 'dmg');
        this.addFloatingText(this.player.x, this.player.y, `-${damage}`, '#FF0000');
        this.cameras.main.shake(100, 0.01);
        if (this.gameState.hp <= 0) {
            this.gameState.hp = 0;
            gameEvents.emit('GAME_OVER', this.gameState);
        }
    }

    private combat(attacker: any, defender: any) {
        const isPlayer = attacker === this.player;
        let damage = isPlayer ? this.gameState.atk : attacker.type.baseAtk;
        let def = isPlayer ? (defender.type.tank ? 2 : 0) : this.gameState.def;
        const finalDmg = Math.max(1, damage - def);
        
        // Animations
        if (isPlayer) {
            this.player.play('player-attack').chain('player-idle');
            if (defender.type) {
                defender.play(`enemy-${defender.type.id}-hit`).chain(`enemy-${defender.type.id}-idle`);
            }
        } else {
             if (attacker.type) {
                 attacker.play(`enemy-${attacker.type.id}-attack`).chain(`enemy-${attacker.type.id}-idle`);
             }
        }

        if (isPlayer) {
            defender.hp -= finalDmg;
            this.log(`Вы нанесли ${finalDmg} урона ${defender.type.name}`, 'dmg');
            this.addFloatingText(defender.x, defender.y, `-${finalDmg}`, '#FFFFFF');
            if (this.gameState.equipment.relic?.effect === 'vampirism') {
                this.gameState.hp = Math.min(this.gameState.maxHp, this.gameState.hp + 5);
            }
            if (defender.hp <= 0) this.killEnemy(defender);
        } else {
            this.applyDamageToPlayer(finalDmg);
        }
    }

    private getRandomLoot(): Item {
        const rand = Math.random();
        if (rand < 0.3) return ITEMS.weapons[Math.floor(Math.random() * ITEMS.weapons.length)];
        if (rand < 0.5) return ITEMS.armors[Math.floor(Math.random() * ITEMS.armors.length)];
        if (rand < 0.65) return ITEMS.helmets[Math.floor(Math.random() * ITEMS.helmets.length)];
        if (rand < 0.75) return ITEMS.relics[Math.floor(Math.random() * ITEMS.relics.length)];
        return ITEMS.consumables[Math.floor(Math.random() * ITEMS.consumables.length)];
    }

    private killEnemy(enemy: any) {
        enemy.active = false;
        enemy.hpText?.destroy();
        enemy.statusText?.destroy();
        
        enemy.play(`enemy-${enemy.type.id}-death`);
        enemy.once('animationcomplete', () => {
            enemy.setVisible(false);
        });
        
        let gold = Math.floor(Math.random() * 10) + 5;
        if (this.gameState.equipment.relic?.effect === 'gold_bonus') gold = Math.ceil(gold * 1.2);
        this.gameState.exp += enemy.exp;
        this.gameState.gold += gold;
        
        const q = this.gameState.quests.find(q => q.targetEnemyId === enemy.type.id && q.active && !q.completed);
        if (q) {
            q.current++;
            if (q.current >= q.required) {
                gameEvents.emit('TOAST', { msg: 'Задание выполнено!', type: 'success' });
            }
        }
        
        this.gameState.bestiary[enemy.type.id] = (this.gameState.bestiary[enemy.type.id] || 0) + 1;
        this.log(`Убит ${enemy.type.name} (+${enemy.exp} XP)`);
        if (this.gameState.exp >= this.gameState.nextLevelExp) {
            this.gameState.level++;
            this.gameState.exp -= this.gameState.nextLevelExp;
            this.gameState.nextLevelExp = Math.floor(this.gameState.nextLevelExp * 1.5);
            gameEvents.emit('LEVEL_UP', this.gameState.level);
        }
        this.emitState(true);
    }

    private useSkill(id: string) {
        const skill = this.gameState.skills.find(s => s.id === id);
        if (!skill || this.gameState.mp < skill.mpCost || skill.cooldown > 0) return;
        let used = false;
        if (skill.effect === 'heal') {
            this.gameState.hp = Math.min(this.gameState.maxHp, this.gameState.hp + 30);
            this.addFloatingText(this.player.x, this.player.y, '+30 HP', '#00FF00');
            used = true;
        } else {
             const targets = this.enemies.filter(e => e.active && (skill.effect === 'global_dmg' || Phaser.Math.Distance.Between(this.player.gx, this.player.gy, e.gx, e.gy) < 6));
             if (targets.length > 0) {
                 this.player.play('player-attack').chain('player-idle');
                 const t = targets[Math.floor(Math.random()*targets.length)];
                 const dmg = 20 + this.gameState.atk;
                 t.hp -= dmg;
                 
                 t.play(`enemy-${t.type.id}-hit`).chain(`enemy-${t.type.id}-idle`);

                 if (skill.effect === 'global_dmg') {
                    this.cameras.main.shake(300, 0.02);
                    const bolt = this.add.text(t.x, t.y - 40, '⚡', {fontSize: '40px'}).setOrigin(0.5);
                    this.tweens.add({ targets: bolt, y: t.y, alpha: 0, duration: 300, onComplete: () => bolt.destroy() });
                 }
                 this.addFloatingText(t.x, t.y, `-${dmg}`, '#FFFF00');
                 if (skill.effect === 'burn') t.burn = 3;
                 if (skill.effect === 'freeze') t.frozen = 3;
                 if (t.hp <= 0) this.killEnemy(t);
                 used = true;
             }
        }
        if (used) {
            this.gameState.mp -= skill.mpCost;
            skill.cooldown = skill.cooldownMax;
            this.endTurn();
        }
    }

    private equipItem(item: Item) {
        if (!item.slot) return;
        const current = this.gameState.equipment[item.slot];
        if (current) this.gameState.inventory.items.push(current);
        this.gameState.equipment[item.slot] = item;
        const idx = this.gameState.inventory.items.indexOf(item);
        if (idx > -1) this.gameState.inventory.items.splice(idx, 1);
        this.recalculateStats();
        this.emitState(true);
    }

    private unequipItem(slot: string) {
        const item = this.gameState.equipment[slot as keyof typeof this.gameState.equipment];
        if (item) {
            this.gameState.inventory.items.push(item);
            this.gameState.equipment[slot as keyof typeof this.gameState.equipment] = null;
            this.recalculateStats();
            this.emitState(true);
        }
    }

    private useConsumable(item: Item) {
        const idx = this.gameState.inventory.consumables.indexOf(item);
        if (idx === -1) return;
        this.gameState.inventory.consumables.splice(idx, 1);
        if (item.heal) this.gameState.hp = Math.min(this.gameState.maxHp, this.gameState.hp + item.heal);
        if (item.mp) this.gameState.mp = Math.min(this.gameState.maxMp, this.gameState.mp + item.mp);
        if (item.effect === 'teleport') {
            const r = this.rooms[Math.floor(Math.random() * this.rooms.length)];
            this.player.gx = r.cx; this.player.gy = r.cy;
            this.player.x = r.cx * TILE_SIZE + TILE_SIZE/2;
            this.player.y = r.cy * TILE_SIZE + TILE_SIZE/2;
            this.updateFog();
        }
        this.emitState(true);
    }

    private recalculateStats() {
        let hp = 100 + (this.gameState.level - 1) * 10 + this.gameState.bonuses.hp;
        let atk = 5 + (this.gameState.level - 1) * 2 + this.gameState.bonuses.atk;
        let def = this.gameState.bonuses.def;
        Object.values(this.gameState.equipment).forEach(i => {
            if (i) {
                if (i.hp) hp += i.hp;
                if (i.atk) atk += i.atk;
                if (i.def) def += i.def;
            }
        });
        this.gameState.maxHp = hp;
        this.gameState.atk = atk;
        this.gameState.def = def;
        if (this.gameState.hp > hp) this.gameState.hp = hp;
    }

    private chooseLevelUpBonus(type: string) {
        if (type === 'hp') this.gameState.bonuses.hp += 25;
        if (type === 'atk') this.gameState.bonuses.atk += 3;
        if (type === 'def') this.gameState.bonuses.def += 2;
        this.recalculateStats();
        this.gameState.hp = this.gameState.maxHp;
        this.emitState(true);
    }

    private saveGame() {
        const savedEnemies: SavedEnemy[] = this.enemies.map(e => ({
            typeId: e.type.id, gx: e.gx, gy: e.gy, hp: e.hp, maxHp: e.maxHp, active: e.active
        }));
        const save = { state: this.gameState, enemies: savedEnemies, map: this.map, visited: this.visited };
        localStorage.setItem('es_save', JSON.stringify(save));
        gameEvents.emit('TOAST', { msg: 'Игра сохранена', type: 'success' });
    }

    private loadGame() {
        const json = localStorage.getItem('es_save');
        if (!json) { gameEvents.emit('TOAST', { msg: 'Нет сохранений', type: 'error' }); return; }
        try {
            const data = JSON.parse(json);
            this.gameState = data.state;
            this.map = data.map;
            this.visited = data.visited;
            this.restoreLevel(data.enemies);
            gameEvents.emit('TOAST', { msg: 'Игра загружена', type: 'success' });
        } catch (e) { gameEvents.emit('TOAST', { msg: 'Ошибка загрузки', type: 'error' }); }
    }

    private restoreLevel(savedEnemies: SavedEnemy[]) {
        this.children.removeAll();
        this.fog = []; this.enemies = []; this.objects = []; this.mapProps = []; this.chests = []; this.decorations = []; this.activeProjectiles = [];
        this.mapTiles = [];
        
        for (let y = 0; y < MAP_DIM; y++) {
            this.fog[y] = [];
            this.mapTiles[y] = [];
            for (let x = 0; x < MAP_DIM; x++) {
                const t = this.map[y][x];
                const key = this.getTextureKey(t);
                const tile = this.add.image(x*TILE_SIZE+TILE_SIZE/2, y*TILE_SIZE+TILE_SIZE/2, key);
                tile.setDisplaySize(TILE_SIZE, TILE_SIZE);
                this.mapTiles[y][x] = tile;

                this.fog[y][x] = this.add.rectangle(x*TILE_SIZE+TILE_SIZE/2, y*TILE_SIZE+TILE_SIZE/2, TILE_SIZE, TILE_SIZE, 0x000000);
            }
        }
        const { x, y } = this.gameState.playerPos;
        const playerKey = this.textures.exists('player_idle') ? 'player_idle' : (this.textures.exists('player_base') ? 'player_base' : 'proc_player');
        
        this.player = this.add.sprite(x * TILE_SIZE + TILE_SIZE/2, y * TILE_SIZE + TILE_SIZE/2, playerKey) as any;
        this.player.setDisplaySize(VISUAL_SIZE, VISUAL_SIZE); 
        
        if (this.anims.exists('player-idle')) {
             this.player.play('player-idle');
        }
        
        this.player.gx = x; this.player.gy = y; this.player.setDepth(10);
        savedEnemies.forEach(se => {
            if (!se.active) return;
            const t = ENEMY_TYPES.find(et => et.id === se.typeId);
            if (!t) return;
            const enemyKey = this.textures.exists(`enemy_${t.id}_idle`) ? `enemy_${t.id}_idle` : (this.textures.exists(`enemy_${t.id}_base`) ? `enemy_${t.id}_base` : `proc_enemy_${t.id}`);
            const e = this.add.sprite(se.gx*TILE_SIZE+TILE_SIZE/2, se.gy*TILE_SIZE+TILE_SIZE/2, enemyKey) as any;
            e.setDisplaySize(VISUAL_SIZE, VISUAL_SIZE);
            
            const animKey = `enemy-${t.id}-idle`;
            if (this.anims.exists(animKey)) e.play(animKey);

            e.gx = se.gx; e.gy = se.gy; e.type = t; e.hp = se.hp; e.maxHp = se.maxHp; e.exp = t.exp;
            e.frozen = 0; e.burn = 0; e.active = true; e.setVisible(false); e.setDepth(5);
            e.hpText = this.add.text(e.x, e.y - 32, e.hp.toString(), { fontSize: '12px', color: '#f00' }).setOrigin(0.5).setVisible(false);
            e.statusText = this.add.text(e.x+16, e.y-20, '', {fontSize:'14px'}).setOrigin(0.5).setVisible(false);
            this.enemies.push(e);
        });
        this.updateFog();
        this.emitState(true);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    }
    
    private getTextureKey(tileType: number): string {
        if (tileType === 1 || tileType === 3) return this.textures.exists('tex_floor_custom') ? 'tex_floor_custom' : 'tex_floor';
        if (tileType === 2) return this.textures.exists('tex_door_custom') ? 'tex_door_custom' : 'tex_door';
        if (tileType === 4) return 'tex_door_locked';
        if (tileType === 0) return this.textures.exists('tex_wall_custom') ? 'tex_wall_custom' : 'tex_wall';
        return 'tex_floor';
    }

    private generateLevel() {
        this.children.removeAll();
        this.map = []; this.visited = []; this.fog = []; this.enemies = []; this.objects = []; this.mapProps = []; this.chests = []; this.rooms = []; this.decorations = []; this.activeProjectiles = [];
        this.mapTiles = [];

        for (let y = 0; y < MAP_DIM; y++) {
            this.map[y] = Array(MAP_DIM).fill(0);
            this.visited[y] = Array(MAP_DIM).fill(false);
            this.fog[y] = [];
        }
        let attempts = 0;
        const TARGET_ROOMS = 120;
        while (this.rooms.length < TARGET_ROOMS && attempts < 4000) {
            attempts++;
            const w = Phaser.Math.Between(4, 8), h = Phaser.Math.Between(4, 8);
            const x = Phaser.Math.Between(1, MAP_DIM - w - 2), y = Phaser.Math.Between(1, MAP_DIM - h - 2);
            if (!this.rooms.some(r => x < r.x + r.w + 1 && x + w + 1 > r.x && y < r.y + r.h + 1 && y + h + 1 > r.y)) {
                this.rooms.push({ x, y, w, h, cx: x + Math.floor(w/2), cy: y + Math.floor(h/2) });
                for (let ry = y; ry < y + h; ry++) for (let rx = x; rx < x + w; rx++) this.map[ry][rx] = 1;
                if (this.rooms.length > 1) this.createTunnel(this.rooms[this.rooms.length - 2].cx, this.rooms[this.rooms.length - 2].cy, x + Math.floor(w/2), y + Math.floor(h/2));
            }
        }
        for (let y = 0; y < MAP_DIM; y++) {
            this.mapTiles[y] = [];
            for (let x = 0; x < MAP_DIM; x++) {
                const t = this.map[y][x];
                const key = this.getTextureKey(t);
                const tile = this.add.image(x*TILE_SIZE+TILE_SIZE/2, y*TILE_SIZE+TILE_SIZE/2, key);
                tile.setDisplaySize(TILE_SIZE, TILE_SIZE);
                this.mapTiles[y][x] = tile;
                
                this.fog[y][x] = this.add.rectangle(x*TILE_SIZE+TILE_SIZE/2, y*TILE_SIZE+TILE_SIZE/2, TILE_SIZE, TILE_SIZE, 0x000000);
            }
        }
        const start = this.rooms[0];
        
        const playerKey = this.textures.exists('player_idle') ? 'player_idle' : (this.textures.exists('player_base') ? 'player_base' : 'proc_player');
        this.player = this.add.sprite(start.cx * TILE_SIZE + TILE_SIZE/2, start.cy * TILE_SIZE + TILE_SIZE/2, playerKey) as any;
        this.player.setDisplaySize(VISUAL_SIZE, VISUAL_SIZE); 
        
        if (this.anims.exists('player-idle')) {
            this.player.play('player-idle');
        }
        
        this.player.gx = start.cx; this.player.gy = start.cy; this.player.setDepth(10);
        this.gameState.playerPos = { x: start.cx, y: start.cy };
        this.rooms.slice(1).forEach(room => {
            const rand = Math.random();
            const cx = room.cx, cy = room.cy, x = cx * TILE_SIZE + TILE_SIZE/2, y = cy * TILE_SIZE + TILE_SIZE/2;
            if (rand < 0.35) { 
                const t = ENEMY_TYPES[Math.floor(Math.random() * ENEMY_TYPES.length)];
                
                const enemyKey = this.textures.exists(`enemy_${t.id}_idle`) ? `enemy_${t.id}_idle` : (this.textures.exists(`enemy_${t.id}_base`) ? `enemy_${t.id}_base` : `proc_enemy_${t.id}`);
                const e = this.add.sprite(x, y, enemyKey) as any;
                e.setDisplaySize(VISUAL_SIZE, VISUAL_SIZE);
                
                const animKey = `enemy-${t.id}-idle`;
                if (this.anims.exists(animKey)) e.play(animKey);

                e.gx = cx; e.gy = cy; e.type = t; e.hp = t.baseHp; e.maxHp = t.baseHp; e.exp = t.exp;
                e.frozen = 0; e.burn = 0; e.active = true; e.setVisible(false); e.setDepth(5);
                e.hpText = this.add.text(x, y - 32, e.hp.toString(), { fontSize: '12px', color: '#f00' }).setOrigin(0.5).setVisible(false);
                e.statusText = this.add.text(x+16, y-20, '', {fontSize:'14px'}).setOrigin(0.5).setVisible(false);
                this.enemies.push(e);
            } else if (rand < 0.45) { 
                let c: Phaser.GameObjects.Sprite | Phaser.GameObjects.Text;
                if (this.textures.exists('tex_chest_custom')) {
                     c = this.add.sprite(x, y, 'tex_chest_custom');
                     c.setDisplaySize(VISUAL_SIZE, VISUAL_SIZE);
                } else {
                     c = this.add.text(x, y, '🎁', { fontSize: '28px' }).setOrigin(0.5);
                }
                c.setVisible(false);
                const chest: Chest = { visual: c, gx: cx, gy: cy, opened: false };
                if (Math.random() > 0.6) chest.gold = Math.floor(Math.random() * 50) + 10;
                else chest.item = {...this.getRandomLoot()};
                this.chests.push(chest);
            } else if (rand < 0.6) { 
                const pList = Math.random() > 0.5 ? TRAPS : INTERACTABLES;
                const def = pList[Math.floor(Math.random() * pList.length)];
                const p = this.add.text(x, y, def.icon, { fontSize: '24px' }).setOrigin(0.5) as any;
                p.gx = cx; p.gy = cy; p.type = def.id; p.setVisible(false);
                this.mapProps.push(p);
            } else if (rand < 0.8) { 
                const icon = DECORATION_ICONS[Math.floor(Math.random() * DECORATION_ICONS.length)];
                const d = this.add.text(x, y, icon, { fontSize: '22px', color: '#666' }).setOrigin(0.5) as any;
                d.gx = cx; d.gy = cy; d.setVisible(false);
                this.decorations.push(d);
            } else if (rand > 0.96) { 
                const rnd = Math.random();
                let type = 'npc';
                let icon = '🧙‍♂️';
                if (rnd < 0.4) { type = 'merchant'; icon = '🏪'; }
                else if (rnd < 0.7) { type = 'altar'; icon = '⛩️'; }
                
                const o = this.add.text(x, y, icon, { fontSize: '28px' }).setOrigin(0.5) as any;
                o.gx = cx; o.gy = cy; o.type = type; 
                
                if (type === 'merchant') o.name = 'Торговец';
                else if (type === 'altar') o.name = 'Алтарь';
                else {
                    const npcInfo = NPC_DATA[Math.floor(Math.random() * NPC_DATA.length)];
                    o.name = npcInfo.name;
                    o.npcData = npcInfo; 
                }
                
                o.setVisible(false);
                this.objects.push(o);
            }
        });
        const last = this.rooms[this.rooms.length - 1];
        const p = this.add.text(last.cx*TILE_SIZE+TILE_SIZE/2, last.cy*TILE_SIZE+TILE_SIZE/2, '🌀', {fontSize:'32px'}).setOrigin(0.5) as any;
        p.gx = last.cx; p.gy = last.cy; p.type = 'portal'; p.setVisible(false);
        this.objects.push(p);
        this.updateFog();
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    }

    private createTunnel(x1: number, y1: number, x2: number, y2: number) {
        for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) this.map[y1][x] = 1;
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) this.map[y][x2] = 1;
    }

    private updateFog() {
        const r = 6;
        const px = this.player.gx, py = this.player.gy;
        for (let y = Math.max(0, py - r - 2); y <= Math.min(MAP_DIM - 1, py + r + 2); y++) {
            for (let x = Math.max(0, px - r - 2); x <= Math.min(MAP_DIM - 1, px + r + 2); x++) {
                const dist = Phaser.Math.Distance.Between(x, y, px, py);
                if (dist < r && this.hasLineOfSight(px, py, x, y)) {
                    this.visited[y][x] = true;
                    if (this.fog[y][x]) this.fog[y][x].setAlpha(0);
                    [...this.enemies, ...this.objects, ...this.mapProps, ...this.decorations].forEach(e => { if(e.gx===x && e.gy===y && e.active !== false) e.setVisible(true); });
                    this.chests.forEach(c => { if(c.gx===x && c.gy===y) c.visual.setVisible(true); });
                } else if (this.visited[y][x]) {
                    if (this.fog[y][x]) this.fog[y][x].setAlpha(0.65);
                }
            }
        }
    }

    private hasLineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
        let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
        let sx = (x0 < x1) ? 1 : -1, sy = (y0 < y1) ? 1 : -1;
        let err = dx - dy;
        while (true) {
            if (x0 === x1 && y0 === y1) return true;
            if (this.map[y0][x0] === 0) return false;
            let e2 = 2 * err;
            if (e2 > -dy) { err -= dy; x0 += sx; }
            if (e2 < dx) { err += dx; y0 += sy; }
        }
    }

    private addFloatingText(x: number, y: number, text: string, color: string) {
        const t = this.add.text(x, y - 20, text, { fontSize: '16px', color: color, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 800, onComplete: () => t.destroy() });
    }

    private checkInteractions() {
        gameEvents.emit('INTERACTION_AVAILABLE', { type: null, label: '' });
        const obj = this.objects.find(o => o.gx === this.player.gx && o.gy === this.player.gy);
        if (obj) {
            if (obj.type === 'portal') gameEvents.emit('INTERACTION_AVAILABLE', { type: 'portal', label: 'Спуститься' });
            else if (obj.type === 'merchant') gameEvents.emit('INTERACTION_AVAILABLE', { type: 'merchant', label: 'Торговать' });
            else if (obj.type === 'npc') gameEvents.emit('INTERACTION_AVAILABLE', { type: 'npc', label: 'Говорить' });
            else if (obj.type === 'altar') gameEvents.emit('INTERACTION_AVAILABLE', { type: 'altar', label: 'Молиться' });
        }
    }

    private interact() {
        const obj = this.objects.find(o => o.gx === this.player.gx && o.gy === this.player.gy);
        if (!obj) return;
        this.currentNpc = obj;

        if (obj.type === 'portal') {
            this.gameState.floor++;
            this.cameras.main.fadeOut(500);
            this.time.delayedCall(500, () => { this.generateLevel(); this.emitState(true); this.cameras.main.fadeIn(500); });
        } else if (obj.type === 'merchant') {
            this.currentMerchantStock = [ITEMS.consumables[0], ITEMS.consumables[1], ITEMS.consumables[2], ITEMS.weapons[0], ITEMS.armors[0]];
            gameEvents.emit('OPEN_SHOP', this.currentMerchantStock);
        } else if (obj.type === 'altar') {
            this.log('Вы помолились у алтаря.', 'heal');
            this.gameState.hp = this.gameState.maxHp;
            this.gameState.mp = this.gameState.maxMp;
            gameEvents.emit('TOAST', { msg: 'Здоровье и мана восстановлены!', type: 'success' });
            this.emitState(true);
            obj.destroy();
            this.objects = this.objects.filter(o => o !== obj);
            this.checkInteractions();
        } else if (obj.type === 'npc') {
             const data = obj.npcData || NPC_DATA[0];
             const existingQuest = this.gameState.quests.find(q => q.npcName === data.name);
             
             let quest = null;
             if (existingQuest) quest = existingQuest;
             else {
                 quest = {
                     id: Date.now().toString(),
                     npcName: data.name,
                     description: `Убейте ${data.questCount} ${data.questTarget === 'goblin' ? 'Гоблинов' : data.questTarget === 'skeleton' ? 'Скелетов' : 'Слизней'}.`,
                     targetEnemyId: data.questTarget,
                     current: 0,
                     required: data.questCount,
                     rewardGold: data.questReward,
                     completed: false,
                     active: false
                 };
             }

             const line = data.lines[Math.floor(Math.random() * data.lines.length)];
             gameEvents.emit('OPEN_DIALOG', { npcName: data.name, text: line, quest: quest });
        }
    }

    private acceptQuest() {
        if (!this.currentNpc || !this.currentNpc.npcData) return;
        const data = this.currentNpc.npcData;
        const q: Quest = {
             id: Date.now().toString(),
             npcName: data.name,
             description: `Убейте ${data.questCount} ${data.questTarget === 'goblin' ? 'Гоблинов' : data.questTarget === 'skeleton' ? 'Скелетов' : 'Слизней'}.`,
             targetEnemyId: data.questTarget,
             current: 0,
             required: data.questCount,
             rewardGold: data.questReward,
             completed: false,
             active: true
        };
        this.gameState.quests.push(q);
        this.log('Задание принято!', 'quest');
        this.emitState(true);
    }

    private completeQuest() {
        if (!this.currentNpc || !this.currentNpc.npcData) return;
        const q = this.gameState.quests.find(q => q.npcName === this.currentNpc.npcData.name && q.active && !q.completed);
        if (q && q.current >= q.required) {
            q.completed = true;
            this.gameState.gold += q.rewardGold;
            this.log(`Задание завершено! +${q.rewardGold} золота`, 'quest');
            gameEvents.emit('TOAST', { msg: 'Квест сдан!', type: 'success' });
            this.emitState(true);
        }
    }

    private buyItem(item: Item) {
        if (this.gameState.gold >= item.cost) { this.gameState.gold -= item.cost; this.addItemToInventory({...item}); }
    }
    private sellItem(item: Item) {
        this.gameState.gold += Math.floor(item.cost / 2);
        const list = item.type === 'consumable' ? this.gameState.inventory.consumables : this.gameState.inventory.items;
        list.splice(list.indexOf(item), 1);
        this.emitState(true);
    }
    private waitTurn() { this.endTurn(); }
    private restartGame() { this.scene.restart(); }
    private updateCooldowns() { this.gameState.skills.forEach(s => { if (s.cooldown > 0) s.cooldown--; }); }
    private log(msg: string, type: any = 'info') { gameEvents.emit('LOG', { id: Date.now(), text: msg, type }); }
    
    private emitState(force: boolean = false) { 
        const now = Date.now();
        if (!force && now - this.lastEmitTime < 100) return; // Throttle to 10fps for UI
        this.lastEmitTime = now;
        if(this.player) this.gameState.playerPos = {x:this.player.gx, y:this.player.gy};
        this.gameState.map = this.map;
        this.gameState.visited = this.visited;
        this.gameState.entities = [...this.objects.map(o=>({type:o.type,x:o.gx,y:o.gy})), ...this.enemies.filter(e=>e.active).map(e=>({type:'enemy',x:e.gx,y:e.gy}))];
        gameEvents.emit('STATE_UPDATE', { ...this.gameState }); 
    }
}
