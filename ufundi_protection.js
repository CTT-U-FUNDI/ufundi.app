// ==================== UFUNDI - ZÉRO PROPOSITION + LÉGER ====================
(function() {
    "use strict";

    // 1. Bloquer le gestionnaire de mots de passe natif
    if (window.PasswordCredential) {
        navigator.credentials.preventSilentAccess();
    }

    // 2. Fonction unique pour blinder un champ
    function blinde(inp) {
        if (inp._ok) return;
        inp._ok = true;
        inp.setAttribute('name', 'u' + Math.random().toString(36).slice(2, 9));
        inp.setAttribute('autocomplete', 'off');
        inp.setAttribute('data-lpignore', 'true');
        
        if (inp.type === 'password') {
            inp.setAttribute('autocomplete', 'new-password');
            var f = document.createElement('input');
            f.type = 'password';
            f.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;';
            f.setAttribute('autocomplete', 'current-password');
            f.setAttribute('name', 'password');
            inp.parentNode.insertBefore(f, inp);
        }
        
        inp.addEventListener('input', function() {
            setTimeout(function() {
                var p = document.querySelectorAll('[role="listbox"], [role="menu"]');
                for (var i = 0; i < p.length; i++) p[i].remove();
            }, 5);
        });
    }

    // 3. Scanner tous les champs une fois
    var inputs = document.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) blinde(inputs[i]);

    // 4. Scanner les nouveaux champs ajoutés dynamiquement
    new MutationObserver(function(mutations) {
        mutations.forEach(function(m) {
            m.addedNodes.forEach(function(node) {
                if (node.tagName === 'INPUT') blinde(node);
                if (node.querySelectorAll) {
                    var more = node.querySelectorAll('input');
                    for (var j = 0; j < more.length; j++) blinde(more[j]);
                }
            });
        });
    }).observe(document.documentElement, { childList: true, subtree: true });

    // 5. Nettoyage
    window.addEventListener('pagehide', function() {
        try { sessionStorage.clear(); } catch(e) {}
    });

})();
