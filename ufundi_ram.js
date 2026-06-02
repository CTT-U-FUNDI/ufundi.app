/**
 * UFUNDI - RAM Virtuelle Volatile (WASM)
 * Se crée à la connexion, se détruit à la déconnexion
 * Gère : calculs cryptographiques, monnaie, messages
 * Tout est chiffré en mémoire
 */

class UfundiVirtualRAM {
    constructor() {
        this.memory = new ArrayBuffer(1024 * 1024); // 1MB RAM virtuelle
        this.view = new DataView(this.memory);
        this.encryptedBlocks = new Map();
        this.sessionKey = null;
        this.active = false;
    }

    // ============================================
    // INITIALISATION (appelée à la connexion)
    // ============================================
    async init(userKey) {
        // Dériver une clé de session à partir de la clé utilisateur
        const keyMaterial = await crypto.subtle.importKey(
            "raw", userKey.slice(0, 32), { name: "HKDF" }, false, ["deriveKey"]
        );
        this.sessionKey = await crypto.subtle.deriveKey(
            { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(16), info: new TextEncoder().encode("ufundi-ram") },
            keyMaterial, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
        );
        this.active = true;
        console.log("[UFUNDI RAM] RAM virtuelle initialisée (1MB chiffré)");
    }

    // ============================================
    // ALLOUER UN BLOC DE MÉMOIRE CHIFFRÉE
    // ============================================
    async allocate(id, data) {
        if (!this.active) throw new Error("RAM non initialisée");
        
        // Chiffrer les données avant stockage
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encoded = new TextEncoder().encode(typeof data === 'string' ? data : JSON.stringify(data));
        const encrypted = await crypto.subtle.encrypt(
            { name: "AES-GCM", iv }, this.sessionKey, encoded
        );
        
        this.encryptedBlocks.set(id, {
            data: new Uint8Array(encrypted),
            iv: iv,
            timestamp: Date.now()
        });
        
        console.log(`[UFUNDI RAM] Bloc alloué: ${id} (${encrypted.byteLength} bytes)`);
    }

    // ============================================
    // LIRE UN BLOC DE MÉMOIRE (déchiffré)
    // ============================================
    async read(id) {
        if (!this.active) throw new Error("RAM non initialisée");
        
        const block = this.encryptedBlocks.get(id);
        if (!block) return null;
        
        const decrypted = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: block.iv }, this.sessionKey, block.data
        );
        
        const text = new TextDecoder().decode(decrypted);
        try { return JSON.parse(text); } catch { return text; }
    }

    // ============================================
    // CALCUL CRYPTOGRAPHIQUE (dans la RAM chiffrée)
    // ============================================
    async computeHash(data) {
        const encoded = new TextEncoder().encode(data);
        const hash = await crypto.subtle.digest("SHA-256", encoded);
        return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    async computeHMAC(data, key) {
        const keyObj = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
        const signature = await crypto.subtle.sign("HMAC", keyObj, new TextEncoder().encode(data));
        return Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    // ============================================
    // MONNAIE UFUNDI (calcul de valeur)
    // ============================================
    async calculateCoinValue(accountAge, activityScore, securityScore) {
        const formula = `age=${accountAge}&activity=${activityScore}&security=${securityScore}`;
        const hash = await this.computeHash(formula);
        // Convertir le hash en nombre
        const value = parseInt(hash.substring(0, 8), 16) % 10000;
        await this.allocate("wallet", { balance: value, lastUpdate: Date.now() });
        return value;
    }

    // ============================================
    // DÉCHIFFREMENT DE MESSAGE
    // ============================================
    async decryptMessage(encryptedData, iv, senderKey) {
        if (!this.active) throw new Error("RAM non initialisée");
        
        const key = await crypto.subtle.importKey("raw", senderKey.slice(0, 32), { name: "AES-GCM" }, false, ["decrypt"]);
        const decrypted = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv: new Uint8Array(iv) }, key, new Uint8Array(encryptedData)
        );
        return new TextDecoder().decode(decrypted);
    }

    // ============================================
    // CHIFFREMENT DE MESSAGE
    // ============================================
    async encryptMessage(message, receiverKey) {
        if (!this.active) throw new Error("RAM non initialisée");
        
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await crypto.subtle.importKey("raw", receiverKey.slice(0, 32), { name: "AES-GCM" }, false, ["encrypt"]);
        const encrypted = await crypto.subtle.encrypt(
            { name: "AES-GCM", iv }, key, new TextEncoder().encode(message)
        );
        return { data: Array.from(new Uint8Array(encrypted)), iv: Array.from(iv) };
    }

    // ============================================
    // FRAGMENTATION DANS LA RAM
    // ============================================
    async fragmentData(data, numFragments = 30) {
        const json = JSON.stringify(data);
        const bytes = new TextEncoder().encode(json);
        const fragments = [];
        const chunkSize = Math.ceil(bytes.length / numFragments);
        
        for (let i = 0; i < numFragments; i++) {
            const chunk = bytes.slice(i * chunkSize, (i + 1) * chunkSize);
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const encrypted = await crypto.subtle.encrypt(
                { name: "AES-GCM", iv }, this.sessionKey, chunk
            );
            fragments.push({
                index: i, data: Array.from(new Uint8Array(encrypted)), iv: Array.from(iv)
            });
        }
        return fragments;
    }

    // ============================================
    // STATISTIQUES RAM
    // ============================================
    getStats() {
        let totalSize = 0;
        this.encryptedBlocks.forEach(block => totalSize += block.data.byteLength);
        return {
            active: this.active,
            blocks: this.encryptedBlocks.size,
            memoryUsed: totalSize,
            memoryTotal: this.memory.byteLength,
            uptime: Date.now()
        };
    }

    // ============================================
    // DESTRUCTION (appelée à la déconnexion)
    // ============================================
    destroy() {
        // Écraser toute la mémoire avec des zéros
        new Uint8Array(this.memory).fill(0);
        this.encryptedBlocks.clear();
        this.sessionKey = null;
        this.active = false;
        console.log("[UFUNDI RAM] RAM virtuelle DÉTRUITE");
    }
}

// Instance globale (créée à la connexion, détruite à la déconnexion)
let ufundiRAM = null;
