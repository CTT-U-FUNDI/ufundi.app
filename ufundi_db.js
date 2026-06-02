/**
 * UFUNDI - Base de données locale (IndexedDB)
 * Stocke les fragments chiffrés dans le navigateur
 * Zéro serveur, zéro disque distant
 */

class UfundiDB {
    constructor() {
        this.db = null;
        this.ready = this.init();
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open("UFUNDI_Quantum", 2);

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Store pour les fragments de l'utilisateur
                if (!db.objectStoreNames.contains("comptes")) {
                    db.createObjectStore("comptes", { keyPath: "email" });
                }

                // Store pour les fragments d'autres utilisateurs (réseau)
                if (!db.objectStoreNames.contains("reseau")) {
                    db.createObjectStore("reseau", { keyPath: "id" });
                }

                // Store pour la session
                if (!db.objectStoreNames.contains("session")) {
                    db.createObjectStore("session", { keyPath: "key" });
                }
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                console.log("[UFUNDI DB] IndexedDB prête");
                resolve(this.db);
            };

            request.onerror = () => {
                console.error("[UFUNDI DB] Erreur IndexedDB");
                reject(new Error("IndexedDB non disponible"));
            };
        });
    }

    // ============================================
    // SAUVEGARDER UN COMPTE
    // ============================================
    async sauvegarderCompte(email, fragments, cle, prenom) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction("comptes", "readwrite");
            const store = tx.objectStore("comptes");

            const compte = {
                email: email,
                prenom: prenom,
                fragments: fragments,
                cle: Array.from(cle),  // Convertir bytes en array pour IndexedDB
                date: new Date().toISOString()
            };

            const request = store.put(compte);
            request.onsuccess = () => {
                console.log(`[UFUNDI DB] Compte sauvegardé : ${email}`);
                resolve(true);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // ============================================
    // CHARGER UN COMPTE
    // ============================================
    async chargerCompte(email) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction("comptes", "readonly");
            const store = tx.objectStore("comptes");
            const request = store.get(email.toLowerCase());

            request.onsuccess = () => {
                if (request.result) {
                    console.log(`[UFUNDI DB] Compte trouvé : ${email}`);
                    resolve(request.result);
                } else {
                    console.log(`[UFUNDI DB] Compte introuvable : ${email}`);
                    resolve(null);
                }
            };
            request.onerror = () => reject(request.error);
        });
    }

    // ============================================
    // LISTER TOUS LES COMPTES LOCAUX
    // ============================================
    async listerComptes() {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction("comptes", "readonly");
            const store = tx.objectStore("comptes");
            const request = store.getAll();

            request.onsuccess = () => {
                resolve(request.result || []);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // ============================================
    // SUPPRIMER UN COMPTE
    // ============================================
    async supprimerCompte(email) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction("comptes", "readwrite");
            const store = tx.objectStore("comptes");
            const request = store.delete(email.toLowerCase());

            request.onsuccess = () => {
                console.log(`[UFUNDI DB] Compte supprimé : ${email}`);
                resolve(true);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // ============================================
    // STOCKER UN FRAGMENT POUR LE RÉSEAU
    // ============================================
    async stockerFragmentReseau(id, fragment, proprietaire) {
        await this.ready;
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction("reseau", "readwrite");
            const store = tx.objectStore("reseau");
            store.put({
                id: id,
                fragment: fragment,
                proprietaire: proprietaire,
                date: new Date().toISOString()
            });
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });
    }

    // ============================================
    // RÉCUPÉRER DES FRAGMENTS RÉSEAU
    // ============================================
    async getFragmentsReseau(proprietaire) {
        await this.ready;
        return new Promise((resolve) => {
            const tx = this.db.transaction("reseau", "readonly");
            const store = tx.objectStore("reseau");
            const request = store.getAll();

            request.onsuccess = () => {
                const fragments = request.result
                    .filter(f => f.proprietaire === proprietaire)
                    .map(f => f.fragment);
                resolve(fragments);
            };
            request.onerror = () => resolve([]);
        });
    }

    // ============================================
    // SAUVEGARDER LA SESSION
    // ============================================
    async sauvegarderSession(email, prenom) {
        await this.ready;
        return new Promise((resolve) => {
            const tx = this.db.transaction("session", "readwrite");
            const store = tx.objectStore("session");
            store.put({
                key: "active",
                email: email,
                prenom: prenom,
                timestamp: new Date().toISOString()
            });
            tx.oncomplete = () => resolve(true);
        });
    }

    // ============================================
    // CHARGER LA SESSION
    // ============================================
    async chargerSession() {
        await this.ready;
        return new Promise((resolve) => {
            const tx = this.db.transaction("session", "readonly");
            const store = tx.objectStore("session");
            const request = store.get("active");

            request.onsuccess = () => {
                resolve(request.result || null);
            };
            request.onerror = () => resolve(null);
        });
    }

    // ============================================
    // EFFACER LA SESSION
    // ============================================
    async effacerSession() {
        await this.ready;
        return new Promise((resolve) => {
            const tx = this.db.transaction("session", "readwrite");
            const store = tx.objectStore("session");
            store.delete("active");
            tx.oncomplete = () => resolve(true);
        });
    }

    // ============================================
    // VIDER TOUT
    // ============================================
    async purger() {
        await this.ready;
        const stores = ["comptes", "reseau", "session"];
        for (const storeName of stores) {
            await new Promise((resolve) => {
                const tx = this.db.transaction(storeName, "readwrite");
                tx.objectStore(storeName).clear();
                tx.oncomplete = () => resolve();
            });
        }
        console.log("[UFUNDI DB] PURGE TOTALE");
    }
}

// Instance globale
const ufundiDB = new UfundiDB();
