
Here is a comprehensive, highly technical prompt designed to be fed into an AI code generator (like ChatGPT with code interpreter, Claude 3.5 Sonnet, or Cursor) to recreate this game.

AI Prompt: Design Document for "Physics Drop 2048"
Role: Act as a Senior Unity Game Developer and Game Designer.
Objective: Create a full design document and code structure for a hypercasual physics puzzle game similar to "Drop the Number / 2048 Physics."
Engine: Unity (C#) or HTML5 (Matter.js/Phaser) - [User: Select your preferred engine]

1. Game Concept Overview
The game is a vertical, 2D physics-based puzzle game. It combines the merging mechanics of "2048" with the dropping mechanics of "Tetris," but utilizing a realistic physics engine where blocks can tumble, bounce, and stack unevenly.

2. Visual Style & Assets
Perspective: 2D, Portrait Mode.

Background: Dark grey/charcoal (#222222). Static.

The Container: A "U" shaped container taking up the bottom 80% of the screen. Walls are dark grey with a slight bevel/shadow to indicate depth.

The Blocks:

Shape: Squares with slightly rounded corners.

Labels: White, bold, sans-serif font centered on the block.

Colors: Each number (power of 2) has a distinct, vibrant color:

2: Cyan

4: Purple

8: Orange

16: Green

32: Pink

64: Red

128: Yellow

(Continue gradient for higher numbers).

3. Core Mechanics & Physics
A. The Grid/Lanes
Divide the play area width into 5 equal vertical columns (lanes).

Input: When the player taps anywhere on the screen, calculate which column the tap occurred in.

B. Spawning & Dropping
Current Block: A block spawns at the very top of the screen (above the container) in the center.

Aiming: If the player holds/drags, the block follows their finger on the X-axis (clamped to the 5 columns).

Release: On touch release (or tap), the block falls affected by gravity.

Cooldown: A short delay (0.5s) before the next block spawns to prevent spamming.

C. Physics Behavior
Engine: Use 2D RigidBody physics.

Properties:

Gravity: Standard downward force.

Bounciness (Restitution): Low (0.1) – blocks should not bounce like rubber balls, they should settle quickly.

Friction: Medium (0.5) – blocks should slide slightly if pushed but stack stably.

Mass: All blocks have equal mass.

Constraint: Freeze rotation on the Z-axis initially, but allow slight rotation if a block lands on a corner/edge to simulate realistic tumbling (optional: keep rotation frozen for an easier, cleaner version).

D. The Merge Logic (Crucial)
Collision Detection: On OnCollisionEnter2D.

Condition: If Block A collides with Block B AND Block A.Value == Block B.Value:

Determine Survivor: The block with the lower Y position (or the one that was stationary) stays; the other is destroyed.

Calculate Position: The merge happens at the midpoint between the two blocks.

Upgrade: The surviving block destroys the other, doubles its value (e.g., 2 -> 4), updates its color, and applies a small upward "pop" force and a particle effect (confetti/glow).

Cascading: This merge can cause surrounding blocks to fall, potentially triggering chain reaction merges (Combos).

E. Game Over Condition
Place a trigger line (invisible or dotted) near the top of the container.

If a block stays inside this trigger zone with a velocity of ~0 for more than 3 seconds (indicating the container is full), trigger Game Over.

4. Progression System
Score:

Score = Sum of merged values.

Example: Merging two 4s gives 8 points.

Difficulty Scaling:

As the score increases, the probability of spawning higher number blocks increases (e.g., start spawning 4s and 8s instead of just 2s) to prevent the game from becoming tedious.

High Score: Save locally using PlayerPrefs.

5. Monetization Strategy & Economy
A. Soft Currency (Coins)
Earning:

Small amount earned for every "Combo" (multi-merge).

Large amount earned for reaching specific milestones (e.g., creating a 512 block).

Spending: Used for "Revives" or purchasing Boosters.

B. The "Piggy Bank" System (Monetization Core)
Mechanic: Every time the player earns points, a separate "shadow" currency is added to a Piggy Bank.

The Hook: The Piggy Bank holds a massive amount of Coins (e.g., 5,000) but is locked.

The Paywall: The player must pay real money (IAP ~$2.99) to "break" the bank and claim the accumulated coins. This creates a sensation of "losing" earned value if they don't buy it.

C. Rewarded Ads
Revive: On Game Over, offer a "Second Chance" button.

Action: Destroy the top 3 rows of blocks.

Cost: Watch a 30-second video ad.

** Multiplier:** At the end of a round, multiply earned coins by 5x by watching an ad.

6. Technical Requirements (For Code Generation)
Create a BlockController script handling value, color mapping, and collision logic.

Create a GameManager script handling spawning, score, and state (Playing/GameOver).

Create an InputManager script handling touch-to-lane mapping.

Use an Object Pool for the blocks to optimize performance (avoiding constant Instantiate/Destroy calls).