export class EconomyManager {
    constructor() {
        this.coins = 0;
        this.storageKey = 'physics_drop_2048_coins';
        this.load();
        this.updateUI();
    }

    load() {
        const saved = localStorage.getItem(this.storageKey);
        if (saved) {
            this.coins = parseInt(saved, 10);
        } else {
            // New players start with 350 coins
            this.coins = 350;
        }
    }

    save() {
        localStorage.setItem(this.storageKey, this.coins);
    }

    addCoins(amount) {
        this.coins += amount;
        this.save();
        this.updateUI();
    }

    spendCoins(amount) {
        if (this.hasEnough(amount)) {
            this.coins -= amount;
            this.save();
            this.updateUI();
            return true;
        }
        return false;
    }

    hasEnough(amount) {
        return this.coins >= amount;
    }

    updateUI() {
        const coinElement = document.getElementById('coin-balance');
        if (coinElement) {
            coinElement.textContent = this.coins;
        }
    }
}
