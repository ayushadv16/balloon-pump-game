const config = {
    type: Phaser.AUTO,
    width: 1280,
    height: 720,
    backgroundColor: '#FFF9C4',
    scale: {
        mode: Phaser.Scale.ENVELOP,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        expandParent: true 
    },
    physics: {
        default: 'arcade',
        arcade: { 
            gravity: { y: 0 }, 
            debug: false 
        }
    },
    scene: {
        preload: preload,
        create: create
    }
};

const game = new Phaser.Game(config);

let pumpHandle, pumpPipe, pumpBody;
let currentBalloon;
let isInflating = false;
let alphabetIndex = 0;
let pumpTween;

function preload() {
    this.load.image('bg', 'assets/Symbol 3 copy.png');
    this.load.image('handle', 'assets/Symbol 320001.png');
    this.load.image('pipe', 'assets/Symbol 320002.png');
    this.load.image('body', 'assets/Symbol 320003.png');
    //this.load.image('burst', 'assets/balloons macking_01 0005.png');

    for (let i = 1; i <= 26; i++) {
        this.load.image(`letter_${i}`, `assets/Symbol ${10000 + i}.png`);
    }
    for (let i = 1; i <= 10; i++) {
        this.load.image(`balloon_${i}`, `assets/Symbol ${100000 + i}.png`);
    }
}

function create() {
    this.add.image(640, 360, 'bg').setDisplaySize(1280, 720);

    // Assembly depths: Handle(1) stays behind Body(2)
    pumpHandle = this.add.image(1050, 360, 'handle').setScale(0.7).setDepth(1);
    pumpBody = this.add.image(1050, 560, 'body').setScale(0.7).setDepth(2);
    pumpPipe = this.add.image(840, 440, 'pipe').setScale(0.7).setDepth(3);

    pumpHandle.setInteractive({ useHandCursor: true });
    spawnNewBalloon.call(this);

    pumpHandle.on('pointerdown', () => {
        if (!isInflating || pumpTween) return;

        pumpTween = this.tweens.add({
            targets: pumpHandle,
            y: 450, 
            duration: 100,
            yoyo: true,
            ease: 'Cubic.easeIn',
            onYoyo: () => inflateBalloon.call(this),
            onComplete: () => { pumpTween = null; }
        });
    });
}

function spawnNewBalloon() {
    isInflating = true;
    const colorNum = (alphabetIndex % 10) + 1;
    const letterNum = (alphabetIndex % 26) + 1;

    currentBalloon = this.add.container(760, 340);
    currentBalloon.setScale(0.01); 
    currentBalloon.setDepth(2);

    const balloonImg = this.add.sprite(0, 0, `balloon_${colorNum}`);
    const letterImg = this.add.sprite(0, -10, `letter_${letterNum}`);
    letterImg.setScale(0.7);
    currentBalloon.add([balloonImg, letterImg]);
}

function inflateBalloon() {
    if (!isInflating || !currentBalloon) return;

    this.tweens.add({
        targets: currentBalloon,
        scale: currentBalloon.scale + 0.08,
        x: currentBalloon.x - 8, 
        y: currentBalloon.y - 3, 
        duration: 100,
        ease: 'Back.easeOut',
        onComplete: () => {
            if (currentBalloon.scale >= 0.4) {
                releaseBalloon.call(this);
            }
        }
    });
}

function releaseBalloon() {
    isInflating = false;
    const b = currentBalloon;
    this.physics.world.enable(b);
    b.body.setSize(200, 250);
    b.body.setOffset(-100, -125); 

    b.body.setVelocity(
        Phaser.Math.Between(-150, -350), 
        Phaser.Math.Between(-100, -300)
    );

    b.body.setBounce(0.8);
    b.body.setCollideWorldBounds(true);
    b.body.setDrag(10, 10);

    const hitArea = new Phaser.Geom.Circle(0, 0, 120);
    b.setInteractive(hitArea, Phaser.Geom.Circle.Contains);
    
    b.on('pointerdown', () => burstBalloon.call(this, b));

    alphabetIndex++;
    this.time.delayedCall(1200, spawnNewBalloon, [], this);
}

function burstBalloon(balloon) {
    // 1. Get the texture key from the sprite inside the container
    // The first object in your container (index 0) is the balloonImg
    const balloonSprite = balloon.list[0];
    const textureKey = balloonSprite.texture.key;

    // 2. Create a particle emitter at the balloon's location
    const emitter = this.add.particles(balloon.x, balloon.y, textureKey, {
        speed: { min: -150, max: 150 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.1, end: 0 },
        lifespan: 500,
        gravityY: 100,
        quantity: 15,
        emitting: false
    });

    // 3. Trigger the explosion
    emitter.explode();

    // 4. Destroy the balloon container immediately
    balloon.destroy();

    // 5. Clean up the emitter after the particles fade out
    this.time.delayedCall(600, () => {
        emitter.destroy();
    });
}