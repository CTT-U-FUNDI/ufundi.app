/**
 * UFUNDI - Paramètres & Notifications Système
 * Style Telegram - 100% fonctionnel
 * Tout disparaît à la déconnexion
 */

class UfundiSettings {
    constructor() {
        this.settings = this.loadDefaults();
        this.activeTimers = [];
    }

    loadDefaults() {
        return {
            theme: "dark",
            notifications: {
                sound: true,
                preview: true,
                desktop: true,
                vibration: true
            },
            privacy: {
                lastSeen: true,
                onlineStatus: true,
                readReceipts: false
            },
            security: {
                autoLock: 5,        // minutes
                lockOnMinimize: true,
                biometricLock: false
            },
            storage: {
                autoClear: true,
                keepMessages: 0,    // 0 = détruit à la déconnexion
                cacheSize: 0
            },
            display: {
                fontSize: "medium",
                chatBackground: "default",
                messageSpacing: "comfortable"
            }
        };
    }

    get(key) {
        return key.split('.').reduce((obj, k) => obj?.[k], this.settings);
    }

    set(key, value) {
        const keys = key.split('.');
        let obj = this.settings;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!obj[keys[i]]) obj[keys[i]] = {};
            obj = obj[keys[i]];
        }
        obj[keys[keys.length - 1]] = value;
        this.applySetting(key, value);
    }

    applySetting(key, value) {
        switch(key) {
            case 'theme':
                document.body.className = `theme-${value}`;
                break;
            case 'notifications.desktop':
                if (value && "Notification" in window) {
                    Notification.requestPermission();
                }
                break;
            case 'display.fontSize':
                document.documentElement.style.setProperty('--font-size', 
                    value === 'small' ? '13px' : value === 'large' ? '17px' : '15px');
                break;
            case 'security.autoLock':
                this.resetAutoLock(value);
                break;
        }
    }

    resetAutoLock(minutes) {
        this.activeTimers.forEach(clearTimeout);
        this.activeTimers = [];
        if (minutes > 0) {
            const timer = setTimeout(() => {
                if (typeof handleLogout === 'function') handleLogout();
            }, minutes * 60000);
            this.activeTimers.push(timer);
        }
    }

    resetActivity() {
        if (this.settings.security.autoLock > 0) {
            this.resetAutoLock(this.settings.security.autoLock);
        }
    }

    destroy() {
        this.activeTimers.forEach(clearTimeout);
        this.activeTimers = [];
        this.settings = this.loadDefaults();
    }
}

// ==================== GESTIONNAIRE DE MESSAGES SYSTÈME ====================
class SystemMessages {
    constructor() {
        this.messages = [];
        this.container = null;
        this.createContainer();
    }

    createContainer() {
        this.container = document.createElement('div');
        this.container.id = 'systemMessages';
        this.container.style.cssText = `
            position: fixed; bottom: 80px; left: 50%; transform: translateX(-50%);
            z-index: 2000; display: flex; flex-direction: column; gap: 8px;
            pointer-events: none; max-width: 400px; width: 90%;
        `;
        document.body.appendChild(this.container);
    }

    add(type, title, message, duration = 4000) {
        const icons = {
            info: 'ℹ️', success: '✅', warning: '⚠️', error: '❌',
            message: '💬', security: '🔒', network: '📡', wallet: '💰'
        };

        const msg = {
            id: Date.now(),
            type, title, message,
            icon: icons[type] || '📢',
            time: new Date()
        };

        this.messages.unshift(msg);
        this.showToast(msg, duration);
        this.updateSystemTab();
    }

    showToast(msg, duration) {
        const toast = document.createElement('div');
        toast.style.cssText = `
            background: var(--card); backdrop-filter: blur(20px);
            border: 1px solid var(--border); border-radius: 14px;
            padding: 14px 18px; pointer-events: auto;
            animation: slideUp 0.3s ease forwards;
            display: flex; gap: 12px; align-items: flex-start;
            box-shadow: 0 8px 32px rgba(0,0,0,0.5);
        `;
        toast.innerHTML = `
            <span style="font-size:20px;">${msg.icon}</span>
            <div style="flex:1;">
                <div style="font-weight:600;color:var(--primary);font-size:13px;">${msg.title}</div>
                <div style="color:var(--text-secondary);font-size:12px;margin-top:2px;">${msg.message}</div>
            </div>
        `;

        this.container.appendChild(toast);
        setTimeout(() => {
            toast.style.animation = 'slideDown 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    updateSystemTab() {
        const tab = document.getElementById('viewSystem');
        if (!tab) return;

        tab.innerHTML = `
            <div class="system-header" style="padding:20px;border-bottom:1px solid var(--border);">
                <h3 style="color:#fff;font-family:'Space Grotesk',sans-serif;">📢 Messages Système</h3>
            </div>
            <div class="system-list" style="overflow-y:auto;flex:1;">
                ${this.messages.length === 0 ? `
                    <div style="text-align:center;color:var(--text-secondary);padding:40px;">
                        <div style="font-size:40px;margin-bottom:12px;">📭</div>
                        Aucun message système
                    </div>
                ` : this.messages.map(m => `
                    <div style="padding:14px 20px;border-bottom:1px solid var(--border);display:flex;gap:12px;align-items:flex-start;">
                        <span style="font-size:18px;">${m.icon}</span>
                        <div style="flex:1;">
                            <div style="font-weight:600;color:#fff;font-size:13px;">${m.title}</div>
                            <div style="color:var(--text-secondary);font-size:12px;margin-top:2px;">${m.message}</div>
                            <div style="color:var(--text-secondary);font-size:10px;margin-top:4px;">${m.time.toLocaleTimeString()}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    destroy() {
        this.messages = [];
        if (this.container) this.container.remove();
    }
}

// ==================== PROFIL UTILISATEUR (Style Telegram) ====================
class UserProfile {
    constructor() {
        this.container = null;
    }

    show(prenom, email, avatar) {
        this.container = document.createElement('div');
        this.container.id = 'userProfile';
        this.container.style.cssText = `
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8); backdrop-filter: blur(10px);
            z-index: 3000; display: flex; align-items: center; justify-content: center;
            animation: fadeIn 0.2s ease;
        `;

        this.container.innerHTML = `
            <div style="background:var(--card);border-radius:24px;padding:40px;width:360px;text-align:center;border:1px solid var(--border);">
                <div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--accent));display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;color:#000;margin:0 auto 16px;">${avatar}</div>
                <h2 style="color:#fff;font-family:'Space Grotesk',sans-serif;margin-bottom:4px;">${prenom}</h2>
                <p style="color:var(--text-secondary);font-size:13px;margin-bottom:24px;">${email}</p>
                <div style="display:flex;flex-direction:column;gap:10px;">
                    <button class="btn btn-primary" onclick="document.getElementById('userProfile').remove()">Fermer</button>
                    <button class="btn btn-outline" onclick="handleLogout();document.getElementById('userProfile')?.remove()" style="color:var(--danger);border-color:rgba(255,71,87,0.3);">Déconnexion</button>
                </div>
            </div>
        `;

        document.body.appendChild(this.container);
        this.container.addEventListener('click', (e) => {
            if (e.target === this.container) this.container.remove();
        });
    }
}

// ==================== CHAT AVEC SOI-MÊME ====================
class SelfChat {
    constructor() {
        this.messages = [];
    }

    open(userPrenom) {
        const mainContent = document.getElementById('mainContent');
        const mainTitle = document.getElementById('mainTitle');
        
        mainTitle.textContent = '📝 Notes personnelles';
        mainContent.innerHTML = `
            <div style="display:flex;flex-direction:column;height:100%;">
                <div id="selfChatMessages" style="flex:1;overflow-y:auto;padding:20px;">
                    ${this.messages.length === 0 ? `
                        <div style="text-align:center;color:var(--text-secondary);margin-top:40px;">
                            <div style="font-size:48px;margin-bottom:12px;">📝</div>
                            <p>Vos notes personnelles</p>
                            <p style="font-size:12px;">Elles disparaîtront à la déconnexion</p>
                        </div>
                    ` : this.messages.map(m => `
                        <div class="message-bubble msg-out" style="margin-bottom:8px;">
                            ${m.text}
                            <div style="font-size:10px;color:var(--text-secondary);margin-top:4px;">${m.time}</div>
                        </div>
                    `).join('')}
                </div>
                <div style="display:flex;gap:10px;padding:16px;border-top:1px solid var(--border);">
                    <input type="text" id="selfChatInput" placeholder="Note personnelle..." 
                           style="flex:1;padding:12px 18px;background:rgba(0,0,0,0.3);border:1px solid var(--border);border-radius:14px;color:#fff;font-size:14px;outline:none;"
                           onkeypress="if(event.key==='Enter')selfChat.send()">
                    <button class="btn btn-primary" style="width:auto;padding:12px 20px;" onclick="selfChat.send()">➤</button>
                </div>
            </div>
        `;
    }

    send() {
        const input = document.getElementById('selfChatInput');
        if (!input || !input.value.trim()) return;

        const text = input.value.trim();
        this.messages.push({
            text,
            time: new Date().toLocaleTimeString()
        });

        const chatDiv = document.getElementById('selfChatMessages');
        if (chatDiv) {
            chatDiv.innerHTML += `
                <div class="message-bubble msg-out" style="margin-bottom:8px;">
                    ${text}
                    <div style="font-size:10px;color:var(--text-secondary);margin-top:4px;">${new Date().toLocaleTimeString()}</div>
                </div>
            `;
            chatDiv.scrollTop = chatDiv.scrollHeight;
        }
        input.value = '';
    }

    destroy() {
        this.messages = [];
    }
}

// ==================== INITIALISATION ====================
const ufundiSettings = new UfundiSettings();
const systemMessages = new SystemMessages();
const userProfile = new UserProfile();
const selfChat = new SelfChat();

// ==================== ALERTES SYSTÈME ====================
function showSystemAlert(type, title, message) {
    systemMessages.add(type, title, message);
}

// ==================== OVERRIDE : Clic sur l'avatar ====================
document.addEventListener('DOMContentLoaded', () => {
    const profileBtn = document.getElementById('profileBtn');
    if (profileBtn) {
        profileBtn.addEventListener('click', () => {
            userProfile.show(
                userPrenom || 'Utilisateur',
                userEmail || '---',
                (userPrenom || 'U')[0].toUpperCase()
            );
        });
    }
});

// ==================== OVERRIDE : Message à soi-même ====================
const originalOpenChat = typeof openChat === 'function' ? openChat : null;
openChat = function(prenom) {
    if (prenom === userPrenom) {
        selfChat.open(userPrenom);
    } else if (originalOpenChat) {
        originalOpenChat(prenom);
    }
};

// ==================== ACTIVITÉ (Reset auto-lock) ====================
document.addEventListener('click', () => ufundiSettings.resetActivity());
document.addEventListener('keypress', () => ufundiSettings.resetActivity());
document.addEventListener('mousemove', () => ufundiSettings.resetActivity());

console.log('[UFUNDI] Settings, System Messages, Profile, Self-Chat : OK');
